export default function BrandBanner() {
  return (
    <section className="brand-banner-section">
      <div className="container brand-banner-inner">
        <div className="banner-slogan">
          <span className="gold-text">♡</span>
          <span>مع ريحانة... أنتِ أجمل</span>
        </div>

        <div className="banner-center-badge">
          <div className="brand-script" style={{ fontSize: "1.75rem", lineHeight: 1 }}>Rihana</div>
          <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#522037" }}>Santé &amp; Beauté</div>
        </div>

        <div className="banner-slogan">
          <span>جمالك... مسؤوليتنا</span>
          <span className="gold-text">✦</span>
        </div>
      </div>
    </section>
  );
}
