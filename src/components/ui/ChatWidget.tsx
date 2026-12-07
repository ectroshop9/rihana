"use client";

import { useState, useRef, useEffect } from "react";
import { supabase } from "@/lib/supabase";

interface BotOption {
  label: string;
  value: string;
}

interface Message {
  id?: string;
  role: "user" | "bot" | "admin";
  text: string;
  options?: BotOption[];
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
  const [customerPhone, setCustomerPhone] = useState("");
  const [showForm, setShowForm] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<any>(null); // لحفظ القناة

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // الاستماع للرسائل الجديدة
  useEffect(() => {
    if (mode !== "live" || !conversationId) return;

    console.log("✅ Setting up Realtime for conversation:", conversationId);

    // إذا كانت هناك قناة قديمة، قم بإزالتها
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }

    const channel = supabase
      .channel(`chat-${conversationId}`)
      .on(
        "postgres_changes",
        { 
          event: "INSERT", 
          schema: "public", 
          table: "messages", 
          filter: `conversation_id=eq.${conversationId}` 
        },
        (payload) => {
          console.log("📩 New message received from Admin:", payload);
          const newMsg = payload.new;
          if (newMsg.sender_type === "admin") {
            setMessages((prev) => [...prev, { role: "admin", text: newMsg.content }]);
          }
        }
      )
      .subscribe((status) => {
        console.log("📡 Realtime subscription status:", status);
      });

    channelRef.current = channel;

    return () => {
      console.log("❌ Removing Realtime channel for:", conversationId);
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [mode, conversationId]);

  const sendBotMessage = async (text: string) => {
    if (!text.trim() || loading) return;
    
    if (text === "LIVE_CHAT") {
      setShowForm(true);
      return;
    }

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

  const startLiveChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !customerPhone) return;

    setLoading(true);
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: customerName, phone: customerPhone }),
    });
    const data = await res.json();
    
    if (data.success) {
      setConversationId(data.conversation.id);
      setMode("live");
      setMessages([{ role: "bot", text: "تم تحويلك إلى خدمة العملاء. كيف يمكننا مساعدتك؟" }]);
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
      body: JSON.stringify({
        conversation_id: conversationId,
        sender_type: "customer",
        content: msgText,
      }),
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        style={{
          position: "fixed", bottom: "24px", left: "24px", width: "60px", height: "60px",
          borderRadius: "50%", background: "linear-gradient(135deg, #4a1c2e, #2f101e)",
          color: "#f4d3b8", border: "2px solid #d9a07b", fontSize: "1.5rem",
          cursor: "pointer", zIndex: 90, boxShadow: "0 6px 20px rgba(0,0,0,0.3)",
        }}
      >
        💬
      </button>

      {isOpen && (
        <div
          style={{
            position: "fixed", bottom: "96px", left: "24px", width: "340px", maxHeight: "500px",
            background: "#fffaf3", borderRadius: "16px", boxShadow: "0 10px 40px rgba(0,0,0,0.3)",
            display: "flex", flexDirection: "column", zIndex: 90, overflow: "hidden", border: "1px solid #d9a07b",
          }}
        >
          <div style={{ background: "#2f101e", color: "#f4d3b8", padding: "12px 16px", fontWeight: 800 }}>
            {mode === "bot" ? "مساعد ريحانة" : "خدمة العملاء"}
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: "12px", display: "flex", flexDirection: "column", gap: "8px", maxHeight: "350px" }}>
            {showForm ? (
              <form onSubmit={startLiveChat} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <p style={{ fontSize: "0.85rem", color: "#6c4654" }}>يرجى إدخال بياناتك للتواصل مع خدمة العملاء:</p>
                <input
                  type="text" placeholder="الاسم الكامل" required value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  style={{ padding: "8px", borderRadius: "8px", border: "1px solid #ddd" }}
                />
                <input
                  type="tel" placeholder="رقم الهاتف" required value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  style={{ padding: "8px", borderRadius: "8px", border: "1px solid #ddd" }}
                />
                <button type="submit" disabled={loading} style={{ background: "#4a1c2e", color: "#fff", padding: "10px", borderRadius: "8px", fontWeight: 700 }}>
                  {loading ? "جاري التحويل..." : "بدء المحادثة"}
                </button>
              </form>
            ) : (
              messages.map((m, i) => (
                <div key={i}>
                  <div
                    style={{
                      alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                      background: m.role === "user" ? "#4a1c2e" : m.role === "admin" ? "#d4f5d4" : "#f3dfc5",
                      color: m.role === "user" ? "#fff" : "#2f101e",
                      padding: "8px 12px", borderRadius: "12px", maxWidth: "85%",
                      fontSize: "0.85rem", whiteSpace: "pre-line", marginLeft: m.role === "user" ? "auto" : 0,
                    }}
                  >
                    {m.text}
                  </div>
                  {m.role === "bot" && m.options && m.options.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "6px" }}>
                      {m.options.map((opt, idx) => (
                        <button
                          key={idx} type="button" onClick={() => sendBotMessage(opt.value)}
                          style={{
                            background: opt.value === "LIVE_CHAT" ? "#25D366" : "#fff",
                            color: opt.value === "LIVE_CHAT" ? "#fff" : "#4a1c2e",
                            border: "1px solid #d9a07b", borderRadius: "20px",
                            padding: "5px 12px", fontSize: "0.78rem", cursor: "pointer", fontWeight: 600,
                          }}
                        >
                          {opt.label}
                        </button>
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
              <input
                type="text" value={input} onChange={(e) => setInput(e.target.value)}
                placeholder={mode === "bot" ? "اكتبي سؤالك..." : "اكتبي رسالتك..."}
                style={{ flex: 1, border: "none", outline: "none", padding: "8px", fontSize: "0.88rem", background: "transparent" }}
              />
              <button type="submit" disabled={loading} style={{ background: "#4a1c2e", color: "#fff", border: "none", borderRadius: "8px", padding: "8px 12px", cursor: "pointer" }}>
                إرسال
              </button>
            </form>
          )}
        </div>
      )}
    </>
  );
}
