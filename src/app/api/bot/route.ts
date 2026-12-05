import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

interface BotOption {
  label: string;
  value: string;
}

export async function POST(req: NextRequest) {
  try {
    const { message } = await req.json();
    if (!message || typeof message !== "string") {
      return NextResponse.json({ reply: "عذراً، لم أفهم سؤالك.", options: [] });
    }

    const q = message.toLowerCase().trim();

    // 0. التحيات
    const greetings = ["مرحبا", "مرحباً", "أهلا", "أهلاً", "سلام", "السلام", "صباح", "مساء", "هاي", "hello", "hi"];
    if (greetings.some((g) => q.includes(g))) {
      return NextResponse.json({
        reply: "أهلاً وسهلاً بكِ في ريحانة! 🌸\nكيف يمكنني مساعدتك؟",
        options: [
          { label: "أسعار المنتجات", value: "أسعار المنتجات" },
          { label: "التوصيل والولايات", value: "التوصيل" },
          { label: "سياسة الاسترجاع", value: "سياسة الاسترجاع" },
          { label: "الدفع عند الاستلام", value: "الدفع عند الاستلام" },
        ],
      });
    }

    // 0.1 الشكر
    const thanks = ["شكرا", "شكراً", "بارك", "مشكور", "thanks", "thank"];
    if (thanks.some((t) => q.includes(t))) {
      return NextResponse.json({ reply: "على الرحب والسعة! 🌸 نحن هنا دائماً لخدمتك.", options: [] });
    }

    // 0.2 الوداع
    const goodbyes = ["باي", "وداعا", "إلى اللقاء", "bye", "goodbye"];
    if (goodbyes.some((g) => q.includes(g))) {
      return NextResponse.json({ reply: "إلى اللقاء! نتمنى لكِ يوماً جميلاً. 🌸", options: [] });
    }

    // 1. البحث عن تصنيف محدد
    const { data: categories } = await supabase
      .from("categories")
      .select("id, name, label")
      .eq("is_active", true);

    if (categories) {
      const matchedCategory = categories.find((c) =>
        q.includes(c.label.toLowerCase()) || q.includes(c.name.toLowerCase())
      );

      if (matchedCategory) {
        const { data: categoryProducts } = await supabase
          .from("products")
          .select("name, ar_name, price, size")
          .eq("category_id", matchedCategory.id)
          .eq("is_active", true);

        if (categoryProducts && categoryProducts.length > 0) {
          const list = categoryProducts.map((p) => `• ${p.ar_name} - ${p.price.toLocaleString("fr-DZ")} دج`).join("\n");
          const options: BotOption[] = categoryProducts.map((p) => ({
            label: p.ar_name,
            value: `سعر ${p.ar_name}`,
          }));
          options.push({ label: "العودة للتصنيفات", value: "أسعار المنتجات" });
          return NextResponse.json({
            reply: `منتجات قسم ${matchedCategory.label}:\n${list}\n\nاضغطي على منتج لمعرفة تفاصيله:`,
            options,
          });
        }
        return NextResponse.json({ reply: `لا توجد منتجات حالياً في قسم ${matchedCategory.label}.`, options: [] });
      }
    }

    // 2. إذا سأل عن "أسعار" أو "منتجات" -> اعرض التصنيفات
    if (q.includes("سعر") || q.includes("أسعار") || q.includes("منتج") || q.includes("منتجات") || q.includes("كم")) {
      const { data: products } = await supabase
        .from("products")
        .select("name, ar_name, price, size, description")
        .eq("is_active", true);

      if (products && products.length > 0) {
        const matchedProduct = products.find((p) => {
          const hay = `${p.name} ${p.ar_name}`.toLowerCase();
          return q.split(" ").some((word) => word.length > 2 && hay.includes(word));
        });

        if (matchedProduct) {
          return NextResponse.json({
            reply: `سعر ${matchedProduct.ar_name} هو ${matchedProduct.price.toLocaleString("fr-DZ")} دج.\nالحجم: ${matchedProduct.size}\n${matchedProduct.description}`,
            options: [
              { label: "العودة للتصنيفات", value: "أسعار المنتجات" },
              { label: "التوصيل والولايات", value: "التوصيل" },
            ],
          });
        }
      }

      if (categories && categories.length > 0) {
        const options: BotOption[] = categories.map((c) => ({
          label: c.label,
          value: c.label,
        }));
        return NextResponse.json({
          reply: "لدينا الأقسام التالية. اختاري القسم الذي تريدين معرفة منتجاته:",
          options,
        });
      }
    }

    // 3. التوصيل والولايات
    if (q.includes("توصيل") || q.includes("ولاية") || q.includes("شحن") || q.includes("وصل")) {
      const { data: wilayas } = await supabase
        .from("wilayas")
        .select("id, name")
        .eq("is_active", true);

      if (wilayas) {
        const matched = wilayas.find((w) => {
          const wilayaName = w.name.split(" - ")[1]?.toLowerCase() || "";
          return wilayaName && q.includes(wilayaName);
        });

        if (matched) {
          const { data: methods } = await supabase
            .from("shipping_methods")
            .select("company, delivery_type, fee, estimated_days")
            .eq("wilaya_id", matched.id)
            .eq("is_active", true);

          if (methods && methods.length > 0) {
            const optionsText = methods.map((m) =>
              `• ${m.company} (${m.delivery_type === "home" ? "للمنزل" : "للمكتب"}): ${m.fee} دج - ${m.estimated_days}`
            ).join("\n");
            return NextResponse.json({
              reply: `نعم، نوصل إلى ${matched.name}. الخيارات المتاحة:\n${optionsText}`,
              options: [{ label: "العودة للتصنيفات", value: "أسعار المنتجات" }],
            });
          }
        }
      }
      return NextResponse.json({
        reply: "نوفر التوصيل لجميع الولايات الـ 58. يمكنك سؤالي عن ولاية محددة (مثلاً: وهران، الجزائر، قسنطينة).",
        options: [
          { label: "وهران", value: "توصيل وهران" },
          { label: "الجزائر العاصمة", value: "توصيل الجزائر العاصمة" },
          { label: "قسنطينة", value: "توصيل قسنطينة" },
        ],
      });
    }

    // 4. قاعدة معرفة البوت
    const { data: knowledge } = await supabase
      .from("bot_knowledge")
      .select("title, content, keywords")
      .eq("is_active", true);

    if (knowledge) {
      const matched = knowledge.find((k) =>
        k.keywords.some((kw) => q.includes(kw.toLowerCase()))
      );
      if (matched) {
        return NextResponse.json({
          reply: `${matched.title}\n${matched.content}`,
          options: [{ label: "العودة للتصنيفات", value: "أسعار المنتجات" }],
        });
      }
    }

    // 5. رد افتراضي
    return NextResponse.json({
      reply: "عذراً، لم أفهم سؤالك. يمكنك اختيار أحد الخيارات التالية:",
      options: [
        { label: "أسعار المنتجات", value: "أسعار المنتجات" },
        { label: "التوصيل والولايات", value: "التوصيل" },
        { label: "سياسة الاسترجاع", value: "سياسة الاسترجاع" },
        { label: "الدفع عند الاستلام", value: "الدفع عند الاستلام" },
      ],
    });
  } catch (error) {
    console.error("Bot error:", error);
    return NextResponse.json({ reply: "حدث خطأ، حاولي مرة أخرى.", options: [] }, { status: 500 });
  }
}
