"use client";

const CATEGORIES = [
  { id: "skincare", label: "Skin Care", img: "/assets/images/cat-skincare.jpg" },
  { id: "haircare", label: "منتجات العناية بالشعر", img: "/assets/images/cat-haircare.jpg" },
  { id: "bodyoils", label: "Body Oils", img: "/assets/images/cat-bodyoils.jpg" },
  { id: "makeup", label: "مكياج", img: "/assets/images/cat-makeup.jpg" },
  { id: "perfumes", label: "Perfumes", img: "/assets/images/cat-perfumes.jpg" },
];

export default function CategoryGrid() {
  const handleSelect = (id: string) => {
    document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
    // سيتم تمرير الفئة المختارة إلى ProductSection لاحقاً
    window.dispatchEvent(new CustomEvent("category-select", { detail: id }));
  };

  return (
    <section className="categories-section" aria-label="أقسام المتجر">
      <div className="container">
        <div className="categories-grid">
          {CATEGORIES.map((cat) => (
            <button key={cat.id} type="button" className="category-card" onClick={() => handleSelect(cat.id)}>
              <div className="category-img-wrap">
                <img src={cat.img} alt={cat.label} />
              </div>
              <div className="category-label">{cat.label}</div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
