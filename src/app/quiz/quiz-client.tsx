"use client";

import { useState, useEffect } from "react";

// ============================================
// الأنواع
// ============================================
type Category = "brightening" | "glow" | "hydration" | "anti-aging";
type Scores = Record<Category, number>;

type Option = {
  id: string;
  text: string;
  scores: Partial<Scores>;
  excludes: Category[];
};

type Question = {
  id: string;
  text: string;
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

type QuizData = {
  questions: Question[];
  categories: { id: number; slug: Category; label: string }[];
  packs: Record<string, Pack[]>;
};

// ============================================
// دوال مساعدة
// ============================================
const toArabicDigits = (num: number | string) =>
  String(num).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);

function calculateScores(answers: Record<string, string>, questions: Question[]): Scores {
  const scores: Scores = { brightening: 0, glow: 0, hydration: 0, "anti-aging": 0 };
  const excluded = new Set<Category>();

  questions.forEach((q) => {
    const answerId = answers[q.id];
    if (!answerId) return;
    const option = q.options.find((o) => o.id === answerId);
    if (!option) return;

    Object.entries(option.scores).forEach(([cat, val]) => {
      scores[cat as Category] += val || 0;
    });

    option.excludes?.forEach((cat) => excluded.add(cat));
  });

  excluded.forEach((cat) => {
    scores[cat] = -999;
  });

  return scores;
}

function getTopCategories(scores: Scores, count = 2): Category[] {
  const cats: Category[] = ["brightening", "glow", "hydration", "anti-aging"];
  return cats
    .sort((a, b) => scores[b] - scores[a])
    .filter((cat) => scores[cat] > -999)
    .slice(0, count);
}

// ============================================
// المكون الرئيسي
// ============================================
export default function QuizClient() {
  const [data, setData] = useState<QuizData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [screen, setScreen] = useState<"intro" | "quiz" | "results">("intro");
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [routineOpen, setRoutineOpen] = useState(false);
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

  // حالة التحميل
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

  const { questions, categories, packs } = data;

  if (questions.length === 0) {
    return (
      <div className="quiz-root">
        <div style={{ color: "#faf5ef", textAlign: "center", padding: "40px" }}>
          لا توجد أسئلة بعد. أضف أسئلة من لوحة التحكم.
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentQ];
  const selectedAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;
  const progress = ((currentQ + 1) / questions.length) * 100;

  const handleSelect = (optionId: string) => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionId }));
  };

  const handleNext = () => {
    if (currentQ < questions.length - 1) {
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
    setRoutineOpen(false);
    setScreen("intro");
  };

  // منتجات السلة: نحتاج خريطة id → pack
  const allPacks: Record<string, Pack> = {};
  Object.values(packs).forEach((list) => {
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

  // النتيجة
  const scores = calculateScores(answers, questions);
  const topCategories = getTopCategories(scores, 2);
  const primaryPacks = topCategories[0] ? packs[topCategories[0]] || [] : [];
  const primaryPack = primaryPacks[0] || null;
  const secondaryPacks = topCategories.slice(1).flatMap((cat) => (packs[cat] || []).slice(0, 2));
  const catLabel = (slug: string) => categories.find((c) => c.slug === slug)?.label || slug;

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
            <span className="brand-badge">استشارة البشرة</span>
            <button type="button" className="cart-trigger" onClick={() => setCartOpen(true)} aria-label="عرض السلة">
              <span>السلة</span>
              <span className="cart-count">{cartCount}</span>
            </button>
          </div>

          {screen === "intro" && (
            <div className="screen active">
              <div className="intro-body">
                <h1 className="intro-title">اكتشفي روتينك المثالي</h1>
                <p className="intro-subtitle">اختبار تجميلي لاقتراح المنتجات المناسبة لبشرتك</p>
                <div className="notice-box">
                  <span className="notice-icon" aria-hidden="true">!</span>
                  <p className="notice-text">
                    ملاحظة: هذا الاختبار يقترح المنتجات بناءً على إجاباتك ولا يغني عن استشارة <strong>طبيب الجلدية.</strong>
                  </p>
                </div>
              </div>
              <button type="button" className="btn-rose" onClick={() => setScreen("quiz")}>
                فهمت، ابدأ الاختبار
              </button>
            </div>
          )}

          {screen === "quiz" && currentQuestion && (
            <div className="screen active">
              <div>
                <div className="quiz-header">
                  <div className="quiz-counter">
                    السؤال {toArabicDigits(currentQ + 1)} من {toArabicDigits(questions.length)}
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
                  {currentQ === questions.length - 1 ? "عرض النتيجة" : "التالي"}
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
                  <div className="results-kicker">روتينك المقترح</div>
                  <h2 className="results-title">النتيجة: روتينك المثالي!</h2>

                  <div className="pack-showcase">
                    <img src={primaryPack.img} alt={primaryPack.name} />
                  </div>
                  <div className="pack-name">{primaryPack.nameEn}</div>
                  <div className="pack-price">{primaryPack.price.toLocaleString("ar-DZ")} دج</div>
                  <p className="pack-reason">
                    {primaryPack.reason || `مناسب لفئة: ${catLabel(topCategories[0])}`}
                  </p>

                  <div className="routine-toggle">
                    <button type="button" className="routine-toggle-btn" onClick={() => setRoutineOpen(!routineOpen)}>
                      <span>خطوات الروتين اليومي المقترح</span>
                      <span>{routineOpen ? "▴" : "▾"}</span>
                    </button>
                    <ol className={`routine-steps ${routineOpen ? "open" : ""}`}>
                      <li>اغسلي وجهك بغسول لطيف صباحاً ومساءً.</li>
                      <li>ضعي كمية صغيرة من المنتج على بشرة نظيفة.</li>
                      <li>دلكي بلطف بحركات دائرية حتى يمتصه الجلد.</li>
                      <li>استخدمي واقي الشمس صباحاً للحفاظ على النتائج.</li>
                    </ol>
                  </div>

                  <button type="button" className="btn-rose" onClick={() => addToCart(primaryPack.productId)}>
                    أضيفي للسلة
                  </button>

                  {secondaryPacks.length > 0 && (
                    <div className="also-section">
                      <div className="also-title">قد يناسبك أيضاً</div>
                      <div className="also-grid">
                        {secondaryPacks.map((p) => (
                          <div key={p.productId} className="mini-card">
                            <img src={p.img} alt={p.name} />
                            <div className="mini-info">
                              <div className="mini-name">{p.nameEn}</div>
                              <div className="mini-price">{p.price.toLocaleString("ar-DZ")} دج</div>
                            </div>
                            <button type="button" className="mini-add" onClick={() => addToCart(p.productId)}>+</button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ textAlign: "center", padding: "40px 20px", color: "#6e4e5b" }}>
                  <p style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: "10px" }}>
                    لم نجد منتجاً مناسباً لفئتك بعد.
                  </p>
                  <p style={{ fontSize: "0.9rem" }}>
                    يرجى إضافة منتجات لهذه الفئة من لوحة التحكم.
                  </p>
                </div>
              )}

              <div className="results-footer">
                <button type="button" className="retake-link" onClick={handleRetake}>
                  إعادة الاختبار
                </button>
                <p className="disclaimer-small">هذه الأداة تجميلية ولا تغني عن استشارة طبيب الجلدية</p>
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
