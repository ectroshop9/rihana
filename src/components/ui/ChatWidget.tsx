"use client";

import { useState, useRef, useEffect } from "react";

interface BotOption {
  label: string;
  value: string;
}

interface Message {
  role: "user" | "bot";
  text: string;
  options?: BotOption[];
}

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "bot",
      text: "مرحباً! أنا مساعد ريحانة. كيف يمكنني مساعدتك؟",
      options: [
        { label: "أسعار المنتجات", value: "أسعار المنتجات" },
        { label: "التوصيل والولايات", value: "التوصيل" },
        { label: "سياسة الاسترجاع", value: "سياسة الاسترجاع" },
        { label: "الدفع عند الاستلام", value: "الدفع عند الاستلام" },
      ],
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (text: string) => {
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
      setMessages((prev) => [...prev, { role: "bot", text: data.reply, options: data.options || [] }]);
    } catch {
      setMessages((prev) => [...prev, { role: "bot", text: "حدث خطأ، حاولي مرة أخرى." }]);
    }
    setLoading(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const resetChat = () => {
    setMessages([
      {
        role: "bot",
        text: "مرحباً! أنا مساعد ريحانة. كيف يمكنني مساعدتك؟",
        options: [
          { label: "أسعار المنتجات", value: "أسعار المنتجات" },
          { label: "التوصيل والولايات", value: "التوصيل" },
          { label: "سياسة الاسترجاع", value: "سياسة الاسترجاع" },
          { label: "الدفع عند الاستلام", value: "الدفع عند الاستلام" },
        ],
      },
    ]);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        style={{
          position: "fixed",
          bottom: "24px",
          left: "24px",
          width: "60px",
          height: "60px",
          borderRadius: "50%",
          background: "linear-gradient(135deg, #4a1c2e, #2f101e)",
          color: "#f4d3b8",
          border: "2px solid #d9a07b",
          fontSize: "1.5rem",
          cursor: "pointer",
          zIndex: 90,
          boxShadow: "0 6px 20px rgba(0,0,0,0.3)",
        }}
        aria-label="فتح المحادثة"
      >
        💬
      </button>

      {isOpen && (
        <div
          style={{
            position: "fixed",
            bottom: "96px",
            left: "24px",
            width: "340px",
            maxHeight: "500px",
            background: "#fffaf3",
            borderRadius: "16px",
            boxShadow: "0 10px 40px rgba(0,0,0,0.3)",
            display: "flex",
            flexDirection: "column",
            zIndex: 90,
            overflow: "hidden",
            border: "1px solid #d9a07b",
          }}
        >
          <div style={{ background: "#2f101e", color: "#f4d3b8", padding: "12px 16px", fontWeight: 800, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>مساعد ريحانة</span>
            <button type="button" onClick={resetChat} style={{ background: "transparent", color: "#f4d3b8", fontSize: "0.8rem", cursor: "pointer" }} title="محادثة جديدة">🔄</button>
          </div>
          <div style={{ flex: 1, overflowY: "auto", padding: "12px", display: "flex", flexDirection: "column", gap: "8px", maxHeight: "350px" }}>
            {messages.map((m, i) => (
              <div key={i}>
                <div
                  style={{
                    alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                    background: m.role === "user" ? "#4a1c2e" : "#f3dfc5",
                    color: m.role === "user" ? "#fff" : "#2f101e",
                    padding: "8px 12px",
                    borderRadius: "12px",
                    maxWidth: "85%",
                    fontSize: "0.85rem",
                    whiteSpace: "pre-line",
                    marginLeft: m.role === "user" ? "auto" : 0,
                  }}
                >
                  {m.text}
                </div>
                {m.role === "bot" && m.options && m.options.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "6px" }}>
                    {m.options.map((opt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => sendMessage(opt.value)}
                        style={{
                          background: "#fff",
                          color: "#4a1c2e",
                          border: "1px solid #d9a07b",
                          borderRadius: "20px",
                          padding: "5px 12px",
                          fontSize: "0.78rem",
                          cursor: "pointer",
                          fontWeight: 600,
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && <div style={{ fontSize: "0.8rem", color: "#6c4654" }}>جاري الكتابة...</div>}
            <div ref={messagesEndRef} />
          </div>
          <form onSubmit={handleSubmit} style={{ display: "flex", borderTop: "1px solid #ddd", padding: "8px" }}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="اكتبي سؤالك..."
              style={{ flex: 1, border: "none", outline: "none", padding: "8px", fontSize: "0.88rem", background: "transparent" }}
            />
            <button type="submit" disabled={loading} style={{ background: "#4a1c2e", color: "#fff", border: "none", borderRadius: "8px", padding: "8px 12px", cursor: "pointer" }}>
              إرسال
            </button>
          </form>
        </div>
      )}
    </>
  );
}
