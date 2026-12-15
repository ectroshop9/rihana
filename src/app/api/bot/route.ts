import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

interface KnowledgeItem {
  title: string;
  content: string;
  keywords: string[] | string | null;
}

function normalizeKeywords(keywords: KnowledgeItem["keywords"]): string[] {
  if (Array.isArray(keywords)) {
    return keywords.filter((item): item is string => typeof item === "string");
  }
  if (typeof keywords === "string") {
    return keywords
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

export async function POST(req: NextRequest) {
  try {
    const { message } = await req.json();
    if (!message || typeof message !== "string") {
      return NextResponse.json({ reply: "عذراً، لم أفهم سؤالك.", options: [] });
    }

    const q = message.toLowerCase().trim();

    // 0. التحيات
    const greetings = [
      "مرحبا",
      "مرحباً",
      "أهلا",
      "أهلاً",
      "سلام",
      "السلام",
      "صباح",
      "مساء",
      "هاي",
      "hello",
      "hi",
    ];
    if (greetings.some((g) => q.includes(g))) {
      return NextResponse.json({
        reply: "أهلاً وسهلاً بكِ في ريحانة! 🌸\nكيف يمكنني مساعدتك؟",
        options: [
          { label: "🛍️ تصفح المنتجات", value: "أسعار المنتجات" },
          { label: "📖 كتالوج Ultimate", value: "الكتالوج" },
          { label: "📦 تتبع طلبي", value: "طلباتي" },
          { label: "💬 التحدث مع الدعم", value: "LIVE_CHAT" },
        ],
      });
    }

    // 1. طلب الكتالوج
    if (q.includes("كتالوج")) {
      return NextResponse.json({
        reply: "يمكنك تصفح كتالوج Ultimate التفاعلي من صفحة حسابك.",
        options: [],
      });
    }

    // 2. طلب الطلبات
    if (q.includes("طلباتي") || q.includes("تتبع")) {
      return NextResponse.json({
        reply: "يمكنك رؤية طلباتك من صفحة (حسابي > طلباتي).",
        options: [],
      });
    }

    // 3. باقي الردود
    if (
      q.includes("سعر") ||
      q.includes("كم") ||
      q.includes("ثمن") ||
      q.includes("منتج") ||
      q.includes("عطر") ||
      q.includes("كريم")
    ) {
      const { data: products } = await supabase
        .from("products")
        .select("name, ar_name, price, size, description")
        .eq("is_active", true);

      if (products && products.length > 0) {
        const matched = products.find((p) => {
          const hay = `${p.name} ${p.ar_name}`.toLowerCase();
          return q.split(" ").some((word) => word.length > 2 && hay.includes(word));
        });
        if (matched) {
          return NextResponse.json({
            reply: `سعر ${matched.ar_name} هو ${matched.price.toLocaleString("fr-DZ")} دج.\nالحجم: ${matched.size}\n${matched.description}`,
          });
        }
        const list = products
          .slice(0, 5)
          .map((p) => `• ${p.ar_name} - ${p.price.toLocaleString("fr-DZ")} دج`)
          .join("\n");
        return NextResponse.json({
          reply: `لدينا مجموعة من المنتجات، منها:\n${list}\n\nيمكنك سؤالي عن أي منتج بالاسم.`,
        });
      }
    }

    if (q.includes("توصيل") || q.includes("ولاية") || q.includes("شحن")) {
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
            const options = methods
              .map(
                (m) =>
                  `• ${m.company} (${m.delivery_type === "home" ? "للمنزل" : "للمكتب"}): ${m.fee} دج - ${m.estimated_days}`
              )
              .join("\n");
            return NextResponse.json({
              reply: `نعم، نوصل إلى ${matched.name}. الخيارات المتاحة:\n${options}`,
            });
          }
        }
      }
      return NextResponse.json({
        reply:
          "نوفر التوصيل لجميع الولايات الـ 58. يمكنك سؤالي عن ولاية محددة (مثلاً: وهران، الجزائر، قسنطينة).",
      });
    }

    const { data: knowledge } = await supabase
      .from("bot_knowledge")
      .select("title, content, keywords")
      .eq("is_active", true);

    if (knowledge) {
      const items = knowledge as KnowledgeItem[];
      const matched = items.find((k) =>
        normalizeKeywords(k.keywords).some((kw: string) =>
          q.includes(kw.toLowerCase())
        )
      );
      if (matched) {
        return NextResponse.json({
          reply: `${matched.title}\n${matched.content}`,
        });
      }
    }

    return NextResponse.json({
      reply: "عذراً، لم أفهم سؤالك. يمكنك اختيار أحد الخيارات التالية:",
      options: [
        { label: "🛍️ تصفح المنتجات", value: "أسعار المنتجات" },
        { label: "📞 التوصيل", value: "التوصيل" },
        { label: "💬 التحدث مع الدعم", value: "LIVE_CHAT" },
      ],
    });
  } catch (error) {
    console.error("Bot error:", error);
    return NextResponse.json(
      { reply: "حدث خطأ، حاولي مرة أخرى." },
      { status: 500 }
    );
  }
}