"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { supabase } from "@/lib/supabase";

interface Category {
  id: number;
  name: string;
  label: string;
  image_url: string | null;
}

export default function CategoryGrid() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCategories = async () => {
      const { data } = await supabase
        .from("categories")
        .select("id, name, label, image_url")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (data) setCategories(data);
      setLoading(false);
    };
    fetchCategories();
  }, []);

  const handleSelect = (id: number) => {
    document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
    window.dispatchEvent(new CustomEvent("category-select", { detail: id.toString() }));
  };

  if (loading) {
    return (
      <section className="categories-section">
        <div className="container">
          <div className="categories-grid">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="category-card" style={{ opacity: 0.5 }}>
                <div className="category-img-wrap" style={{ background: "#e8cba6" }}></div>
                <div className="category-label">جاري التحميل...</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="categories-section" aria-label="أقسام المتجر">
      <div className="container">
        <div className="categories-grid">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className="category-card"
              onClick={() => handleSelect(cat.id)}
            >
              <div className="category-img-wrap">
                {cat.image_url ? (
                  <Image
                    src={cat.image_url}
                    alt={cat.label}
                    width={300}
                    height={225}
                    loading="lazy"
                    sizes="(max-width: 768px) 50vw, 20vw"
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : (
                  <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "2rem", background: "#f9eedf" }}>🧴</div>
                )}
              </div>
              <div className="category-label">{cat.label}</div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
