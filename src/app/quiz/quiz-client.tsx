"use client";

import { useState, useEffect } from "react";

// ============================================
// الأنواع
// ============================================
type Option = {
  id: string;
  text: string;
  scores: Record<string, number>;
  excludes: string[];
};

type Question = {
  id: string;
  text: string;
  categoryId: number;
  options: Option[];
};

type Pack = {
  linkId: number;
  productId: string;
  name: string;
  nameEn: string;
  price: number;
  img: string;
  link: string;
  reason: string;
  priority: number;
};

type Category = {
  id: number;
  name: string;
  label: string;
  hasQuestions: boolean;
};

type QuizData = {
  categories: Category[];
  questionsByCategory: Record<string, Question[]>;
  packsByCategory: Record<string, Pack[]>;
};

// ============================================
// دوال مساعدة
// ============================================
const toArabicDigits = (num: number | string) =>
  String(num).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);

// ============================================
// المكون الرئيسي
// ============================================
export default function QuizClient() {
  const [data, setData] = useState<QuizData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [screen, setScreen] = useState<"intro" | "category" | "quiz" | "results">("intro");
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [routineOpen, setRoutineOpen] = useState(false);
  const [showAllAlternatives, setShowAllAlternatives] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    fetch("/api/quiz/data")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) throw new Error(d.error);
        setData(d);
      })
      .catch((e) => setError(e.message || "فشل تحميل البيانات"))
      .finally(() => setLoading(false));
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  if (loading) {
    return (
      <div className="quiz-root">
        <div style={{ color: "#faf5ef", fontSize: "1.2rem", textAlign: "center", padding: "40px" }}>
          جارٍ التحميل...
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="quiz-root">
        <div style={{ color: "#faf5ef", fontSize: "1rem", textAlign: "center", padding: "40px" }}>
          {error || "لا توجد بيانات"}
        </div>
      </div>
    );
  }

  const { categories, questionsByCategory, packsByCategory } = data;

  const currentQuestions = selectedCategory ? questionsByCategory[selectedCategory.name] || [] : [];
  const currentQuestion = currentQuestions[currentQ];
  const selectedAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;
  const progress = currentQuestions.length > 0 ? ((currentQ + 1) / currentQuestions.length) * 100 : 0;

  const handleCategorySelect = (cat: Category) => {
    setSelectedCategory(cat);
    setScreen("quiz");
    setCurrentQ(0);
  };

  const handleSelect = (optionId: string) => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionId }));
  };

  const handleNext = () => {
    if (currentQ < currentQuestions.length - 1) {
      setCurrentQ(currentQ + 1);
    } else {
      setScreen("results");
    }
  };

  const handlePrev = () => {
    if (currentQ > 0) setCurrentQ(currentQ - 1);
  };

  const handleRetake = () => {
    setAnswers({});
    setCurrentQ(0);
    setSelectedCategory(null);
    setRoutineOpen(false);
    setScreen("intro");
  };

  const allPacks: Record<string, Pack> = {};
  Object.values(packsByCategory).forEach((list) => {
    list.forEach((p) => {
      allPacks[p.productId] = p;
    });
  });

  const addToCart = (productId: string) => {
    setCart((prev) => ({ ...prev, [productId]: (prev[productId] || 0) + 1 }));
    showToast("تمت الإضافة إلى السلة");
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => {
      const next = { ...prev };
      if (next[productId] > 1) next[productId]--;
      else delete next[productId];
      return next;
    });
  };

  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);
  const cartTotal = Object.entries(cart).reduce((sum, [id, qty]) => {
    return sum + (allPacks[id]?.price || 0) * qty;
  }, 0);

  const copyOrder = () => {
    const lines = Object.entries(cart).map(([id, qty]) => {
      const p = allPacks[id];
      return `- ${p.name} × ${qty} = ${p.price * qty} دج`;
    });
    const text = `ملخص الطلب:\n${lines.join("\n")}\n\nالمجموع: ${cartTotal} دج`;
    navigator.clipboard.writeText(text);
    showToast("تم نسخ ملخص الطلب");
  };

  const primaryPacks = selectedCategory ? packsByCategory[selectedCategory.name] || [] : [];
  const primaryPack = primaryPacks[0] || null;
  const alternativePacks = primaryPacks.slice(1); // بقية المنتجات
  const visibleAlternatives = showAllAlternatives ? alternativePacks : alternativePacks.slice(0, 2);

  return (
    <div className="quiz-root">
      <div className="ambient-glow"></div>
      <div className="ambient-ring"></div>
      <div className="ambient-ring-outer"></div>
      <div className="bg-bokeh" aria-hidden="true">
        <span className="bokeh-dot" style={{ width: 22, height: 22, top: "10%", left: "14%", animationDelay: "0s" }}></span>
        <span className="bokeh-dot" style={{ width: 14, height: 14, top: "18%", right: "16%", animationDelay: "1.2s" }}></span>
        <span className="bokeh-dot" style={{ width: 28, height: 28, top: "38%", left: "7%", animationDelay: "2.1s" }}></span>
        <span className="bokeh-dot" style={{ width: 16, height: 16, top: "46%", right: "8%", animationDelay: "0.7s" }}></span>
        <span className="bokeh-dot" style={{ width: 24, height: 24, bottom: "16%", left: "12%", animationDelay: "1.8s" }}></span>
        <span className="bokeh-dot" style={{ width: 18, height: 18, bottom: "12%", right: "14%", animationDelay: "2.6s" }}></span>
      </div>

      <main className="app-frame">
        <section className="app-card">
          <div className="top-bar">
            <span className="brand-badge">استشارة الجمال</span>
            <button type="button" className="cart-trigger" onClick={() => setCartOpen(true)} aria-label="عرض السلة">
              <span>السلة</span>
              <span className="cart-count">{cartCount}</span>
            </button>
          </div>

          {screen === "intro" && (
            <div className="screen active">
              <div className="intro-body">
                <img 
                  src="/assets/images/rihana-logo.jpg" 
                  alt="Rihana Logo" 
                  style={{ 
                    width: "160px", 
                    height: "160px", 
                    objectFit: "cover", 
                    borderRadius: "20px", 
                    marginBottom: "16px",
                    boxShadow: "0 10px 25px rgba(59, 26, 40, 0.2)",
                    border: "2px solid rgba(174, 113, 89, 0.3)"
                  }} 
                />
                <h1 className="intro-title">اكتشفي روتينك المثالي</h1>
                <p className="intro-subtitle">اختبار تجميلي لاقتراح المنتجات المناسبة لك</p>
                <div className="notice-box">
                  <span className="notice-icon" aria-hidden="true">!</span>
                  <p className="notice-text">
                    ملاحظة: هذا الاختبار يقترح المنتجات بناءً على إجاباتك ولا يغني عن استشارة <strong>المختص.</strong>
                  </p>
                </div>
              </div>
              <button type="button" className="btn-rose" onClick={() => setScreen("category")}>
                فهمت، ابدأ الاختبار
              </button>
            </div>
          )}

          {screen === "category" && (
            <div className="screen active">
              <div className="intro-body">
                <h2 className="question-title">ماذا تبحثين عنه؟</h2>
                <div className="options-list" style={{ width: "100%" }}>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      className="option-btn"
                      onClick={() => cat.hasQuestions && handleCategorySelect(cat)}
                      disabled={!cat.hasQuestions}
                      style={{ opacity: cat.hasQuestions ? 1 : 0.5, cursor: cat.hasQuestions ? "pointer" : "not-allowed" }}
                    >
                      {cat.label}
                      {!cat.hasQuestions && " (قريباً)"}
                    </button>
                  ))}
                </div>
              </div>
              <button type="button" className="btn-ghost" onClick={() => setScreen("intro")}>
                رجوع
              </button>
            </div>
          )}

          {screen === "quiz" && currentQuestion && (
            <div className="screen active">
              <div>
                <div className="quiz-header">
                  <div className="quiz-counter">
                    {selectedCategory?.label} — السؤال {toArabicDigits(currentQ + 1)} من {toArabicDigits(currentQuestions.length)}
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${progress}%` }}></div>
                  </div>
                </div>
                <h2 className="question-title">{currentQuestion.text}</h2>
                <div className="options-list">
                  {currentQuestion.options.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`option-btn ${selectedAnswer === opt.id ? "selected" : ""}`}
                      onClick={() => handleSelect(opt.id)}
                    >
                      {opt.text}
                    </button>
                  ))}
                </div>
              </div>
              <div className="quiz-footer">
                <button
                  type="button"
                  className="btn-rose"
                  onClick={handleNext}
                  disabled={!selectedAnswer}
                >
                  {currentQ === currentQuestions.length - 1 ? "عرض النتيجة" : "التالي"}
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={handlePrev}
                  disabled={currentQ === 0}
                >
                  السابق
                </button>
              </div>
            </div>
          )}

          {screen === "results" && (
            <div className="screen active">
              {primaryPack ? (
                <div className="results-scroll">
                  <div className="results-kicker">اقتراحنا لك</div>
                  <h2 className="results-title">النتيجة!</h2>

                  <div className="pack-showcase">
                    <img src={primaryPack.img} alt={primaryPack.name} />
                  </div>
                  <div className="pack-name">{primaryPack.nameEn}</div>
                  <div className="pack-price">{primaryPack.price.toLocaleString("ar-DZ")} دج</div>
                  <p className="pack-reason">
                    {primaryPack.reason || `مناسب لاحتياجك في ${selectedCategory?.label}`}
                  </p>

                  <div className="routine-toggle" style={{ marginBottom: "20px" }}>
                    <button type="button" className="routine-toggle-btn" onClick={() => setRoutineOpen(!routineOpen)}>
                      <span>خطوات الاستخدام المقترحة</span>
                      <span>{routineOpen ? "▴" : "▾"}</span>
                    </button>
                    <ol className={`routine-steps ${routineOpen ? "open" : ""}`}>
                      <li>اقرئي تعليمات الاستخدام على العبوة.</li>
                      <li>ضعي كمية صغيرة على منطقة نظيفة.</li>
                      <li>دلكي بلطف حتى يمتصه الجلد.</li>
                      <li>استخدمي بانتظام للحصول على أفضل النتائج.</li>
                    </ol>
                  </div>

                  <div style={{ display: "flex", gap: "10px", width: "100%", marginBottom: "20px" }}>
                    <button type="button" className="btn-rose" onClick={() => addToCart(primaryPack.productId)} style={{ flex: 1 }}>
                      أضيفي للسلة
                    </button>
                    <a 
                      href={primaryPack.link} 
                      className="btn-rose" 
                      style={{ 
                        flex: 1, 
                        display: "flex", 
                        alignItems: "center", 
                        justifyContent: "center", 
                        textDecoration: "none",
                        background: "transparent",
                        border: "2px solid var(--rose-deep)",
                        color: "var(--rose-deep)",
                        boxShadow: "none"
                      }}
                    >
                      عرض المنتج
                    </a>
                  </div>

                  {/* قسم المنتجات البديلة */}
                  {alternativePacks.length > 0 && (
                    <div className="also-section" style={{ borderTop: "1px solid var(--rose-border)", paddingTop: "15px", width: "100%" }}>
                      <div className="also-title" style={{ marginBottom: "10px", textAlign: "center" }}>خيارات أخرى قد تناسبك</div>
                      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                        {visibleAlternatives.map((p) => (
                          <div key={p.productId} className="mini-card" style={{ padding: "10px" }}>
                            <img src={p.img} alt={p.name} style={{ width: "50px", height: "50px" }} />
                            <div className="mini-info">
                              <div className="mini-name">{p.nameEn}</div>
                              <div className="mini-price">{p.price.toLocaleString("ar-DZ")} دج</div>
                            </div>
                            <a href={p.link} style={{ background: "transparent", border: "1px solid var(--rose-deep)", color: "var(--rose-deep)", padding: "4px 10px", borderRadius: "6px", textDecoration: "none", fontSize: "0.75rem", fontWeight: 700 }}>
                              عرض
                            </a>
                          </div>
                        ))}
                      </div>
                      {alternativePacks.length > 2 && !showAllAlternatives && (
                        <button 
                          type="button" 
                          onClick={() => setShowAllAlternatives(true)}
                          style={{ width: "100%", marginTop: "10px", background: "transparent", border: "none", color: "var(--rose-deep)", fontWeight: 700, fontSize: "0.85rem", cursor: "pointer", textDecoration: "underline" }}
                        >
                          عرض كل المنتجات ({alternativePacks.length})
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ textAlign: "center", padding: "40px 20px", color: "#6e4e5b" }}>
                  <p style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: "10px" }}>
                    لم نجد منتجاً مناسباً لهذا التصنيف بعد.
                  </p>
                  <p style={{ fontSize: "0.9rem" }}>
                    يرجى إضافة منتجات لهذا التصنيف من لوحة التحكم.
                  </p>
                </div>
              )}

              <div className="results-footer">
                <button type="button" className="retake-link" onClick={handleRetake}>
                  إعادة الاختبار
                </button>
                <p className="disclaimer-small">هذه الأداة تجميلية ولا تغني عن استشارة المختص</p>
              </div>
            </div>
          )}
        </section>
      </main>

      <div className={`modal-backdrop ${cartOpen ? "open" : ""}`} role="dialog" aria-modal="true">
        <div className="modal-card">
          <div className="modal-header">
            <h3 className="modal-title">سلة المشتريات</h3>
            <button type="button" className="close-btn" onClick={() => setCartOpen(false)}>✕</button>
          </div>
          <div className="cart-items">
            {Object.entries(cart).length === 0 && (
              <p style={{ textAlign: "center", color: "var(--text-muted)", padding: "20px 0" }}>
                السلة فارغة
              </p>
            )}
            {Object.entries(cart).map(([id, qty]) => {
              const p = allPacks[id];
              if (!p) return null;
              return (
                <div key={id} className="cart-item">
                  <img src={p.img} alt={p.name} />
                  <div className="cart-item-info">
                    <div className="cart-item-name">{p.nameEn}</div>
                    <div className="cart-item-price">{p.price.toLocaleString("ar-DZ")} دج</div>
                  </div>
                  <div className="qty-controls">
                    <button type="button" className="qty-btn" onClick={() => removeFromCart(id)}>−</button>
                    <span style={{ minWidth: 20, textAlign: "center", fontWeight: 700 }}>{qty}</span>
                    <button type="button" className="qty-btn" onClick={() => addToCart(id)}>+</button>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="cart-total-row">
            <span>المجموع:</span>
            <span>{cartTotal.toLocaleString("ar-DZ")} دج</span>
          </div>
          <button type="button" className="btn-rose" onClick={copyOrder} disabled={cartCount === 0}>
            نسخ ملخص الطلب
          </button>
        </div>
      </div>

      <div className={`toast ${toast ? "show" : ""}`}>{toast}</div>
    </div>
  );
}
