import { TrendingUp, ShieldCheck, Truck, BarChart3, HeartHandshake, Camera } from "lucide-react";

const steps = [
  { step: "1", title: "سجل حسابك", desc: "املأ نموذج التسجيل البسيط عبر الرابط الترويجي." },
  { step: "2", title: "اختر منتجاتك", desc: "اختر المنتجات التي تريد الترويج لها من الكتالوج." },
  { step: "3", title: "ابدأ الترويج", desc: "شارك رابطك مع متابعيك وأصدقائك وابدأ بتحقيق الأرباح." },
];

const benefits = [
  { Icon: TrendingUp, title: "أرباح عالية", desc: "عمولات مجزية على كل عملية بيع تتم من خلال رابطك." },
  { Icon: ShieldCheck, title: "منتجات أصلية", desc: "جميع منتجاتنا أصلية 100% ومضمونة من المورد." },
  { Icon: Truck, title: "توصيل سريع", desc: "شحن سريع لجميع الولايات الـ 58، مما يرضي عملاءك." },
  { Icon: BarChart3, title: "لوحة تحكم", desc: "تابع أرباحك وإحصائياتك بسهولة من أي مكان." },
  { Icon: HeartHandshake, title: "دعم مستمر", desc: "فريقنا جاهز لمساعدتك في أي وقت." },
  { Icon: Camera, title: "مواد ترويجية", desc: "نوفر لك صوراً وفيديوهات جاهزة للترويج." },
];

export default function BecomeDistributorPage() {
  return (
    <div style={{ direction: "rtl", fontFamily: "inherit", background: "#fdfbf7" }}>
      {/* Hero Section with Makeup Image */}
      <div
        style={{
          position: "relative",
          backgroundImage:
            "url('https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?q=80&w=1920&auto=format&fit=crop')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          padding: "120px 20px",
          textAlign: "center",
          color: "#fff",
        }}
      >
        <div style={{ position: "absolute", inset: 0, background: "rgba(47, 16, 30, 0.75)" }} />

        <div style={{ position: "relative", maxWidth: "800px", margin: "0 auto", zIndex: 1 }}>
          <h1 style={{ fontSize: "2.8rem", fontWeight: 900, marginBottom: "20px", color: "#f4d3b8" }}>
            كن معنا موزعاً
          </h1>
          <p style={{ fontSize: "1.2rem", lineHeight: 1.8, color: "#e8d5c4", marginBottom: "30px" }}>
            انضم إلى شبكة موزعي <strong style={{ color: "#fff" }}>Rihana Team DZ</strong> وابدأ بتحقيق دخل إضافي مجزٍ. نحن نوفر لك كل ما تحتاجه للنجاح: منتجات أصلية، دعماً كاملاً، وعمولات تنافسية.
          </p>
          <a
            href="https://ultimatedz.com/sponsor/499d9afe5b4f88f2585fbff224d8c0f5"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-block",
              background: "#f4d3b8",
              color: "#4a1c2e",
              padding: "16px 48px",
              borderRadius: "12px",
              fontWeight: "bold",
              fontSize: "1.1rem",
              textDecoration: "none",
            }}
          >
            ابدأ الآن مجاناً ←
          </a>
        </div>
      </div>

      {/* Steps Section */}
      <div style={{ padding: "80px 20px", background: "#fff" }}>
        <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
          <h2 style={{ textAlign: "center", fontSize: "2rem", fontWeight: 900, color: "#2f101e", marginBottom: "50px" }}>
            كيف تصبح موزعاً؟
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "30px" }}>
            {steps.map((item) => (
              <div key={item.step} style={{ textAlign: "center", padding: "20px" }}>
                <div
                  style={{
                    width: "60px",
                    height: "60px",
                    borderRadius: "50%",
                    background: "#4a1c2e",
                    color: "#fff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "1.5rem",
                    fontWeight: 900,
                    margin: "0 auto 20px",
                  }}
                >
                  {item.step}
                </div>
                <h3 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#2f101e", marginBottom: "10px" }}>
                  {item.title}
                </h3>
                <p style={{ color: "#6c4654", lineHeight: 1.6 }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Benefits Section with Lucide Icons */}
      <div style={{ padding: "80px 20px", background: "#f9eedf" }}>
        <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
          <h2 style={{ textAlign: "center", fontSize: "2rem", fontWeight: 900, color: "#2f101e", marginBottom: "50px" }}>
            لماذا تختار Rihana Team DZ؟
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "20px" }}>
            {benefits.map((item) => (
              <div
                key={item.title}
                style={{
                  background: "#fff",
                  padding: "24px",
                  borderRadius: "16px",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
                  textAlign: "center",
                }}
              >
                <div style={{ display: "flex", justifyContent: "center", marginBottom: "16px", color: "#8a2b4a" }}>
                  <item.Icon size={40} strokeWidth={1.5} />
                </div>
                <h3 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#2f101e", marginBottom: "8px" }}>
                  {item.title}
                </h3>
                <p style={{ fontSize: "0.95rem", color: "#6c4654", lineHeight: 1.6 }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Final CTA with Background Image */}
      <div
        style={{
          position: "relative",
          backgroundImage: "url('/assets/images/hero-bg.png')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          padding: "100px 20px",
          textAlign: "center",
        }}
      >
        <div style={{ position: "absolute", inset: 0, background: "rgba(74, 28, 46, 0.85)" }} />

        <div style={{ position: "relative", maxWidth: "800px", margin: "0 auto", zIndex: 1 }}>
          <h2 style={{ fontSize: "2rem", fontWeight: 900, color: "#fffaf3", marginBottom: "20px" }}>
            جاهز لبدء رحلتك؟
          </h2>
          <p style={{ fontSize: "1.1rem", color: "#e8d5c4", marginBottom: "30px" }}>
            سجل الآن كموزع وابدأ بتحقيق دخلك الإضافي اليوم.
          </p>
          <a
            href="https://ultimatedz.com/sponsor/499d9afe5b4f88f2585fbff224d8c0f5"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-block",
              background: "#f4d3b8",
              color: "#4a1c2e",
              padding: "16px 48px",
              borderRadius: "12px",
              fontWeight: "bold",
              fontSize: "1.1rem",
              textDecoration: "none",
            }}
          >
            سجل الآن كموزع ←
          </a>
        </div>
      </div>
    </div>
  );
}