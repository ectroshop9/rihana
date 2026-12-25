"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

interface Message {
  id?: string;
  role: "user" | "bot" | "admin";
  text: string;
  options?: { label: string; value: string }[];
}

interface LiveMessageRow {
  id: string;
  sender_type: string;
  content: string;
}

export default function ChatWidget() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<"bot" | "live">("bot");
  const [conversationId, setConversationId] = useState<string | null>(null);

  // رسالة الترحيب الاحترافية مع زر الاختبار
  const initialMessage: Message = {
    role: "bot",
    text: "أهلاً بكِ في متجر ريحانة للصحة والجمال! 🌸\nأنا مساعدك الشخصي. كيف يمكنني خدمتك اليوم؟",
    options: [
      { label: "✨ اكتشفي روتينك المثالي", value: "QUIZ" },
      { label: "🛍️ تصفح المنتجات", value: "أسعار المنتجات" },
      { label: "📖 كتالوج Ultimate", value: "الكتالوج" },
      { label: "📦 تتبع طلبي", value: "طلباتي" },
      { label: "💬 التحدث مع الدعم", value: "LIVE_CHAT" },
    ],
  };

  const [messages, setMessages] = useState<Message[]>([initialMessage]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [showForm, setShowForm] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchLiveMessages = useCallback(async (convId: string) => {
    const res = await fetch(`/api/chat?id=${convId}`);
    const data = await res.json();
    if (Array.isArray(data.messages)) {
      const dbMessages: Message[] = (data.messages as LiveMessageRow[]).map((m) => ({
        id: m.id,
        role: m.sender_type === "admin" ? "admin" : "user",
        text: m.content,
      }));
      setMessages(dbMessages);
    }
  }, []);

  useEffect(() => {
    if (mode !== "live" || !conversationId) return;
    const initialTimer = setTimeout(() => {
      void fetchLiveMessages(conversationId);
    }, 0);
    const interval = setInterval(() => {
      void fetchLiveMessages(conversationId);
    }, 3000);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [mode, conversationId, fetchLiveMessages]);

  const sendBotMessage = useCallback(async (text: string) => {
    if (!text.trim() || loading) return;

    setMessages((prev) => [...prev, { role: "user", text }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/bot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { role: "bot", text: data.reply, options: data.options }]);
    } catch {
      setMessages((prev) => [...prev, { role: "bot", text: "حدث خطأ، جربي مرة أخرى." }]);
    }
    setLoading(false);
  }, [loading]);

  const handleOptionClick = (value: string) => {
    if (value === "LIVE_CHAT") {
      setShowForm(true);
      return;
    }

    // التوجيه لصفحة الاختبار
    if (value === "QUIZ") {
      router.push("/quiz");
      return;
    }

    // التعامل مع الأزرار السريعة الأخرى
    if (value === "الكتالوج") {
      router.push("/account/catalog");
      return;
    }
    if (value === "طلباتي") {
      router.push("/account/orders");
      return;
    }

    // إذا كان سؤالاً نصياً، أرسله للبوت
    void sendBotMessage(value);
  };

  const startLiveChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName) return;

    setLoading(true);
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: customerName, phone: "غير مسجل" }),
    });
    const data = await res.json();

    if (data.success) {
      setConversationId(data.conversation.id);
      setMode("live");
      setMessages([]);
      setShowForm(false);
    }
    setLoading(false);
  };

  const sendLiveMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !conversationId) return;

    const msgText = input;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: msgText }]);

    await fetch("/api/chat/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversation_id: conversationId, sender_type: "customer", content: msgText }),
    });

    void fetchLiveMessages(conversationId);
  };

  const handleBack = () => {
    setMode("bot");
    setConversationId(null);
    setMessages([initialMessage]);
  };

  return (
    <>
      <button type="button" className="chat-fab" aria-label="المحادثة" onClick={() => setIsOpen((v) => !v)} style={{ position: "fixed", bottom: "24px", left: "24px", width: "60px", height: "60px", borderRadius: "50%", background: "linear-gradient(135deg, #4a1c2e, #2f101e)", color: "#f4d3b8", border: "2px solid #d9a07b", fontSize: "1.5rem", cursor: "pointer", zIndex: 90, boxShadow: "0 6px 20px rgba(0,0,0,0.3)" }}>💬</button>

      {isOpen && (
        <div className="chat-panel" style={{ position: "fixed", bottom: "96px", left: "24px", width: "350px", maxHeight: "550px", background: "#fffaf3", borderRadius: "20px", boxShadow: "0 10px 40px rgba(0,0,0,0.4)", display: "flex", flexDirection: "column", zIndex: 90, overflow: "hidden", border: "1px solid #d9a07b" }}>

          <div style={{ background: "#2f101e", color: "#f4d3b8", padding: "16px", fontWeight: 800, display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "2px solid #d9a07b" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div style={{ width: "35px", height: "35px", borderRadius: "50%", background: "#d9a07b", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.2rem" }}>🌸</div>
              <div>
                <div style={{ fontSize: "0.95rem" }}>مساعد ريحانة</div>
                <div style={{ fontSize: "0.7rem", color: "#d9a07b" }}>{mode === "live" ? "متصل الآن" : "متاح دائماً"}</div>
              </div>
            </div>
            <div style={{ display: "flex", gap: "10px" }}>
              {mode === "live" && (
                <button onClick={handleBack} style={{ background: "transparent", border: "none", color: "#f4d3b8", cursor: "pointer", fontSize: "1.2rem" }}>➔</button>
              )}
              <button onClick={() => setIsOpen(false)} style={{ background: "transparent", border: "none", color: "#f4d3b8", cursor: "pointer", fontSize: "1.2rem" }}>✕</button>
            </div>
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: "16px", display: "flex", flexDirection: "column", gap: "12px", maxHeight: "400px", background: "#f5eadd" }}>
            {showForm ? (
              <form onSubmit={startLiveChat} style={{ display: "flex", flexDirection: "column", gap: "12px", background: "#fff", padding: "16px", borderRadius: "12px", border: "1px solid #e8cba6" }}>
                <p style={{ fontSize: "0.9rem", color: "#4a1c2e", fontWeight: 700 }}>يرجى إدخال اسمك للتواصل مع الدعم:</p>
                <input type="text" placeholder="الاسم الكامل" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} style={{ padding: "10px", borderRadius: "8px", border: "1px solid #ddd", outline: "none" }} />
                <button type="submit" disabled={loading} style={{ background: "#4a1c2e", color: "#fff", padding: "12px", borderRadius: "8px", fontWeight: 700, cursor: "pointer" }}>{loading ? "جاري التحويل..." : "بدء المحادثة"}</button>
              </form>
            ) : (
              messages.map((m, i) => (
                <div key={i}>
                  <div style={{ alignSelf: m.role === "user" ? "flex-end" : "flex-start", background: m.role === "user" ? "#4a1c2e" : m.role === "admin" ? "#d4f5d4" : "#fff", color: m.role === "user" ? "#fff" : "#2f101e", padding: "10px 14px", borderRadius: "16px", borderBottomRightRadius: m.role === "user" ? "4px" : "16px", borderBottomLeftRadius: m.role === "bot" ? "4px" : "16px", maxWidth: "85%", fontSize: "0.9rem", whiteSpace: "pre-line", marginLeft: m.role === "user" ? "auto" : 0, boxShadow: "0 2px 5px rgba(0,0,0,0.05)" }}>{m.text}</div>

                  {m.options && (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginTop: "8px" }}>
                      {m.options.map((opt, idx) => (
                        <button key={idx} onClick={() => handleOptionClick(opt.value)} style={{ background: "#fff", color: "#4a1c2e", border: "1px solid #d9a07b", borderRadius: "10px", padding: "8px", fontSize: "0.8rem", cursor: "pointer", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: "5px", boxShadow: "0 2px 4px rgba(0,0,0,0.05)" }}>
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
            {loading && <div style={{ fontSize: "0.8rem", color: "#6c4654", alignSelf: "flex-start" }}>جاري الكتابة...</div>}
            <div ref={messagesEndRef} />
          </div>

          {!showForm && (
            <form onSubmit={mode === "bot" ? (e) => { e.preventDefault(); void sendBotMessage(input); } : (e) => { void sendLiveMessage(e); }} style={{ display: "flex", borderTop: "1px solid #e8cba6", padding: "12px", background: "#fff" }}>
              <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder="اكتبي رسالتك هنا..." style={{ flex: 1, border: "1px solid #ddd", outline: "none", padding: "10px 14px", fontSize: "0.9rem", background: "#f5eadd", borderRadius: "20px" }} />
              <button type="submit" disabled={loading} style={{ background: "#4a1c2e", color: "#fff", border: "none", borderRadius: "50%", width: "40px", height: "40px", marginRight: "10px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>➤</button>
            </form>
          )}
        </div>
      )}
    </>
  );
}