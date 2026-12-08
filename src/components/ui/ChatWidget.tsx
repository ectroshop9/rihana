"use client";

import { useState, useRef, useEffect } from "react";

interface Message {
  id?: string;
  role: "user" | "bot" | "admin";
  text: string;
  options?: { label: string; value: string }[];
}

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<"bot" | "live">("bot");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "bot",
      text: "مرحباً! أنا مساعد ريحانة. كيف يمكنني مساعدتك؟",
      options: [
        { label: "أسعار المنتجات", value: "أسعار المنتجات" },
        { label: "التوصيل والولايات", value: "التوصيل" },
        { label: "التحدث مع خدمة العملاء", value: "LIVE_CHAT" },
      ],
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [showForm, setShowForm] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchLiveMessages = async (convId: string) => {
    const res = await fetch(`/api/chat?id=${convId}`);
    const data = await res.json();
    if (data.messages) {
      const dbMessages: Message[] = data.messages.map((m: any) => ({
        id: m.id,
        role: m.sender_type === "admin" ? "admin" : "user",
        text: m.content
      }));
      setMessages(dbMessages);
    }
  };

  useEffect(() => {
    if (mode !== "live" || !conversationId) return;
    fetchLiveMessages(conversationId);
    const interval = setInterval(() => { fetchLiveMessages(conversationId); }, 3000);
    return () => clearInterval(interval);
  }, [mode, conversationId]);

  const sendBotMessage = async (text: string) => {
    if (!text.trim() || loading) return;
    if (text === "LIVE_CHAT") { setShowForm(true); return; }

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
      setMessages((prev) => [...prev, { role: "bot", text: "حدث خطأ." }]);
    }
    setLoading(false);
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
    
    fetchLiveMessages(conversationId);
  };

  // دالة الرجوع للقائمة السابقة (البوت)
  const handleBack = () => {
    setMode("bot");
    setConversationId(null);
    setMessages([
      {
        role: "bot",
        text: "مرحباً! أنا مساعد ريحانة. كيف يمكنني مساعدتك؟",
        options: [
          { label: "أسعار المنتجات", value: "أسعار المنتجات" },
          { label: "التوصيل والولايات", value: "التوصيل" },
          { label: "التحدث مع خدمة العملاء", value: "LIVE_CHAT" },
        ],
      },
    ]);
  };

  return (
    <>
      <button type="button" onClick={() => setIsOpen((v) => !v)} style={{ position: "fixed", bottom: "24px", left: "24px", width: "60px", height: "60px", borderRadius: "50%", background: "linear-gradient(135deg, #4a1c2e, #2f101e)", color: "#f4d3b8", border: "2px solid #d9a07b", fontSize: "1.5rem", cursor: "pointer", zIndex: 90, boxShadow: "0 6px 20px rgba(0,0,0,0.3)" }}>💬</button>

      {isOpen && (
        <div style={{ position: "fixed", bottom: "96px", left: "24px", width: "340px", maxHeight: "500px", background: "#fffaf3", borderRadius: "16px", boxShadow: "0 10px 40px rgba(0,0,0,0.3)", display: "flex", flexDirection: "column", zIndex: 90, overflow: "hidden", border: "1px solid #d9a07b" }}>
          
          {/* Header with Back Button */}
          <div style={{ background: "#2f101e", color: "#f4d3b8", padding: "12px 16px", fontWeight: 800, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              {mode === "live" && (
                <button onClick={handleBack} style={{ background: "transparent", border: "none", color: "#f4d3b8", cursor: "pointer", fontSize: "1.2rem" }}>
                  ➔
                </button>
              )}
              <span>{mode === "bot" ? "مساعد ريحانة" : "خدمة العملاء"}</span>
            </div>
            <button onClick={() => setIsOpen(false)} style={{ background: "transparent", border: "none", color: "#f4d3b8", cursor: "pointer", fontSize: "1.2rem" }}>
              ✕
            </button>
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: "12px", display: "flex", flexDirection: "column", gap: "8px", maxHeight: "350px" }}>
            {showForm ? (
              <form onSubmit={startLiveChat} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <p style={{ fontSize: "0.85rem", color: "#6c4654" }}>يرجى إدخال اسمك للتواصل مع خدمة العملاء:</p>
                <input type="text" placeholder="الاسم الكامل" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} style={{ padding: "8px", borderRadius: "8px", border: "1px solid #ddd" }} />
                <button type="submit" disabled={loading} style={{ background: "#4a1c2e", color: "#fff", padding: "10px", borderRadius: "8px", fontWeight: 700 }}>{loading ? "جاري التحويل..." : "بدء المحادثة"}</button>
              </form>
            ) : (
              messages.map((m, i) => (
                <div key={i}>
                  <div style={{ alignSelf: m.role === "user" ? "flex-end" : "flex-start", background: m.role === "user" ? "#4a1c2e" : m.role === "admin" ? "#d4f5d4" : "#f3dfc5", color: m.role === "user" ? "#fff" : "#2f101e", padding: "8px 12px", borderRadius: "12px", maxWidth: "85%", fontSize: "0.85rem", whiteSpace: "pre-line", marginLeft: m.role === "user" ? "auto" : 0 }}>{m.text}</div>
                  {m.options && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "6px" }}>
                      {m.options.map((opt, idx) => (
                        <button key={idx} onClick={() => sendBotMessage(opt.value)} style={{ background: opt.value === "LIVE_CHAT" ? "#25D366" : "#fff", color: opt.value === "LIVE_CHAT" ? "#fff" : "#4a1c2e", border: "1px solid #d9a07b", borderRadius: "20px", padding: "5px 12px", fontSize: "0.78rem", cursor: "pointer", fontWeight: 600 }}>{opt.label}</button>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
            {loading && <div style={{ fontSize: "0.8rem", color: "#6c4654" }}>جاري الكتابة...</div>}
            <div ref={messagesEndRef} />
          </div>

          {!showForm && (
            <form onSubmit={mode === "bot" ? (e) => { e.preventDefault(); sendBotMessage(input); } : sendLiveMessage} style={{ display: "flex", borderTop: "1px solid #ddd", padding: "8px" }}>
              <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder="اكتبي رسالتك..." style={{ flex: 1, border: "none", outline: "none", padding: "8px", fontSize: "0.88rem", background: "transparent" }} />
              <button type="submit" disabled={loading} style={{ background: "#4a1c2e", color: "#fff", border: "none", borderRadius: "8px", padding: "8px 12px", cursor: "pointer" }}>إرسال</button>
            </form>
          )}
        </div>
      )}
    </>
  );
}
