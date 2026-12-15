"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Turnstile } from "nextjs-turnstile";
import { registerUser, loginUser } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // التحقق مما إذا كنا في بيئة التطوير
  const isDev = process.env.NODE_ENV === "development";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    // في بيئة الإنتاج، يجب أن يكون هناك توكن
    if (!isDev && !token) {
      setError("يرجى إكمال التحقق الأمني");
      setLoading(false);
      return;
    }

    // نمرر التوكن (أو نصاً وهمياً في بيئة التطوير)
    const turnstileToken = isDev ? "DEV_BYPASS_TOKEN" : token!;

    if (isSignUp) {
      const data = await registerUser(username, password, turnstileToken);
      if (data.error) {
        setError(data.error);
        setLoading(false);
        return;
      }
      setMessage("تم إنشاء الحساب بنجاح! يمكنك الآن تسجيل الدخول.");
      setIsSignUp(false);
      setLoading(false);
      return;
    }

    const { ok, data } = await loginUser(username, password, turnstileToken);
    if (!ok) {
      setError(data.error || "حدث خطأ");
      setLoading(false);
      return;
    }

    router.push("/");
    router.refresh();
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg, #2f101e, #4a1c2e)", padding: "20px" }}>
      <div style={{ background: "#fffaf3", borderRadius: "20px", padding: "32px", width: "100%", maxWidth: "420px", boxShadow: "0 20px 60px rgba(0,0,0,0.4)" }}>
        <div style={{ textAlign: "center", marginBottom: "24px" }}>
          <h1 className="brand-script gold-text" style={{ fontSize: "2.5rem", lineHeight: 1 }}>Rihana</h1>
          <p style={{ fontSize: "0.8rem", color: "#6c4654", marginTop: "4px" }}>Santé &amp; Beauté</p>
        </div>

        <h2 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#2f101e", marginBottom: "20px", textAlign: "center" }}>
          {isSignUp ? "إنشاء حساب جديد" : "تسجيل الدخول"}
        </h2>

        {error && <div style={{ background: "#ffe0e0", color: "#a33", padding: "10px", borderRadius: "8px", marginBottom: "12px", fontSize: "0.85rem" }}>{error}</div>}
        {message && <div style={{ background: "#e0ffe0", color: "#2a7a2a", padding: "10px", borderRadius: "8px", marginBottom: "12px", fontSize: "0.85rem" }}>{message}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="username">اسم المستخدم *</label>
            <input type="text" id="username" required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="مثال: sara" />
          </div>
          <div className="form-group">
            <label htmlFor="password">كلمة المرور *</label>
            <input type="password" id="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="6 أحرف على الأقل" />
          </div>

          {/* إخفاء Turnstile في بيئة التطوير */}
          {!isDev && (
            <div style={{ margin: "16px 0" }}>
              <Turnstile
                siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY!}
                onSuccess={setToken}
                onError={() => setError("فشل التحقق الأمني، حاولي مرة أخرى")}
                onExpire={() => setToken(null)}
              />
            </div>
          )}

          {isDev && (
            <div style={{ background: "#fff3c4", color: "#8a6d00", padding: "10px", borderRadius: "8px", marginBottom: "12px", fontSize: "0.8rem", textAlign: "center" }}>
              ⚠️ وضع التطوير: تم تعطيل التحقق الأمني (Turnstile) مؤقتاً.
            </div>
          )}

          <button type="submit" className="rose-pill-btn" style={{ width: "100%", padding: "12px", fontSize: "1rem", marginTop: "8px" }} disabled={loading || (!isDev && !token)}>
            {loading ? "جاري المعالجة..." : isSignUp ? "إنشاء الحساب" : "تسجيل الدخول"}
          </button>
        </form>

        <div style={{ textAlign: "center", marginTop: "16px", fontSize: "0.85rem", color: "#6c4654" }}>
          {isSignUp ? "لديك حساب بالفعل؟" : "ليس لديك حساب؟"}{" "}
          <button type="button" onClick={() => { setIsSignUp(!isSignUp); setError(""); setMessage(""); }} style={{ color: "#4a1c2e", fontWeight: 700, textDecoration: "underline" }}>
            {isSignUp ? "تسجيل الدخول" : "إنشاء حساب"}
          </button>
        </div>
        <div style={{ textAlign: "center", marginTop: "16px" }}>
          <Link href="/" style={{ fontSize: "0.82rem", color: "#6c4654" }}>← العودة إلى المتجر</Link>
        </div>
      </div>
    </div>
  );
}