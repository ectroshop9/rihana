export default function BecomeDistributorPage() {
  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(135deg, #fdfbf7 0%, #f5eadd 100%)", padding: "40px 20px", direction: "rtl", fontFamily: "inherit" }}>
      <div style={{ maxWidth: "900px", margin: "0 auto" }}>
        
        <div style={{ textAlign: "center", marginBottom: "40px" }}>
          <h1 style={{ fontSize: "2.5rem", fontWeight: 900, color: "#2f101e", marginBottom: "16px" }}>
            كن معنا موزعاً
          </h1>
          <p style={{ fontSize: "1.2rem", color: "#6c4654", maxWidth: "700px", margin: "0 auto", lineHeight: 1.8 }}>
            انضم إلى شبكة موزعي <strong style={{ color: "#4a1c2e" }}>Rihana</strong> وابدأ بتحقيق أرباح إضافية من خلال الترويج لمنتجاتنا الأصلية. نحن نبحث دائماً عن شركاء طموحين يريدون النجاح.
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "20px", marginBottom: "40px" }}>
          {[
            { icon: "💰", title: "أرباح مجزية", desc: "عمولة على كل عملية بيع تتم من خلال رابطك الترويجي." },
            { icon: "📦", title: "منتجات أصلية", desc: "نوفر لك منتجات أصلية 100% من موردين موثوقين." },
            { icon: "🤝", title: "دعم مستمر", desc: "فريقنا جاهز لمساعدتك في أي وقت." },
            { icon: "📈", title: "لوحة تحكم", desc: "تابع أرباحك وإحصائياتك بسهولة." }
          ].map((item, index) => (
            <div key={index} style={{ background: "#fff", padding: "24px", borderRadius: "16px", boxShadow: "0 4px 12px rgba(0,0,0,0.05)", textAlign: "center" }}>
              <div style={{ fontSize: "2.5rem", marginBottom: "12px" }}>{item.icon}</div>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#2f101e", marginBottom: "8px" }}>{item.title}</h3>
              <p style={{ fontSize: "0.95rem", color: "#6c4654" }}>{item.desc}</p>
            </div>
          ))}
        </div>

        <div style={{ background: "#4a1c2e", padding: "40px 20px", borderRadius: "20px", textAlign: "center" }}>
          <h2 style={{ fontSize: "1.8rem", fontWeight: 900, color: "#fffaf3", marginBottom: "16px" }}>
            جاهز للبدء؟
          </h2>
          <p style={{ fontSize: "1.1rem", color: "#e8d5c4", marginBottom: "24px" }}>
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
              transition: "background 0.3s"
            }}
          >
            سجل الآن كموزع ←
          </a>
        </div>

      </div>
    </div>
  );
}
