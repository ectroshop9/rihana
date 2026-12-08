"use client";

import { useEffect, useState, useRef, useMemo } from "react";

interface Conversation {
  id: string;
  customer_name: string;
  customer_phone: string;
  status: string;
  updated_at: string;
}

interface Message {
  id: string;
  sender_type: "customer" | "admin";
  content: string;
  created_at: string;
}

export default function AdminChatsPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedChat, setSelectedChat] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [isMobile, setIsMobile] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const fetchChats = async () => {
    const res = await fetch("/api/admin/chats");
    const data = await res.json();
    setConversations(data.chats || []);
  };

  useEffect(() => {
    fetchChats();
  }, []);

  useEffect(() => {
    if (!selectedChat) return;
    const fetchMessages = async () => {
      const res = await fetch(`/api/chat?id=${selectedChat.id}`);
      const data = await res.json();
      setMessages(data.messages || []);
    };
    fetchMessages();
  }, [selectedChat]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("هل أنت متأكد من حذف هذه المحادثة نهائياً؟")) return;
    await fetch(`/api/admin/chats/${id}`, { method: "DELETE" });
    if (selectedChat?.id === id) setSelectedChat(null);
    fetchChats();
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !selectedChat) return;
    const msgText = input;
    setInput("");
    
    // إضافة الرسالة محلياً للسرعة
    const tempMsg: Message = { id: Date.now().toString(), sender_type: "admin", content: msgText, created_at: new Date().toISOString() };
    setMessages((prev) => [...prev, tempMsg]);

    await fetch("/api/chat/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversation_id: selectedChat.id, sender_type: "admin", content: msgText }),
    });
    fetchChats();
  };

  // تصفية المحادثات حسب البحث
  const filteredChats = useMemo(() => {
    return conversations.filter(c => 
      c.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      c.customer_phone?.includes(searchTerm)
    );
  }, [conversations, searchTerm]);

  return (
    <div style={{ display: "flex", height: "calc(100vh - 120px)", background: "#fffaf3", borderRadius: "16px", overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,0.08)", flexDirection: isMobile && selectedChat ? "column" : "row" }}>
      
      {/* القائمة الجانبية للمحادثات */}
      {(!isMobile || !selectedChat) && (
        <div style={{ width: isMobile ? "100%" : "320px", borderLeft: isMobile ? "none" : "1px solid #e8cba6", display: "flex", flexDirection: "column", background: "#fff" }}>
          
          {/* رأس القائمة والبحث */}
          <div style={{ padding: "16px", background: "#4a1c2e", color: "#fff" }}>
            <h2 style={{ fontSize: "1.1rem", fontWeight: 800, marginBottom: "12px" }}>صندوق الوارد</h2>
            <input 
              type="text" 
              placeholder="بحث بالاسم أو الهاتف..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "none", outline: "none", fontSize: "0.85rem" }}
            />
          </div>

          {/* قائمة المحادثات */}
          <div style={{ flex: 1, overflowY: "auto" }}>
            {filteredChats.length === 0 ? (
              <div style={{ padding: "20px", textAlign: "center", color: "#6c4654", fontSize: "0.9rem" }}>لا توجد محادثات مطابقة.</div>
            ) : (
              filteredChats.map((chat) => (
                <div 
                  key={chat.id} 
                  onClick={() => setSelectedChat(chat)} 
                  style={{ 
                    padding: "16px", 
                    borderBottom: "1px solid #f0e6d2", 
                    cursor: "pointer", 
                    background: selectedChat?.id === chat.id ? "#f9eedf" : "transparent", 
                    display: "flex", 
                    justifyContent: "space-between", 
                    alignItems: "center",
                    transition: "background 0.2s"
                  }}
                >
                  <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                    <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: "#e8cba6", color: "#4a1c2e", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: "1.1rem" }}>
                      {chat.customer_name?.charAt(0).toUpperCase() || "?"}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, color: "#2f101e", fontSize: "0.95rem" }}>{chat.customer_name}</div>
                      <div style={{ fontSize: "0.75rem", color: "#6c4654" }}>{new Date(chat.updated_at).toLocaleDateString("ar-DZ")}</div>
                    </div>
                  </div>
                  <button 
                    onClick={(e) => handleDelete(chat.id, e)} 
                    style={{ background: "transparent", color: "#a33", border: "1px solid #a33", borderRadius: "6px", padding: "4px 8px", fontSize: "0.7rem", cursor: "pointer" }}
                  >
                    حذف
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* منطقة الدردشة */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#f5eadd" }}>
        {selectedChat ? (
          <>
            {/* رأس الدردشة */}
            <div style={{ padding: "16px 20px", background: "#fff", borderBottom: "1px solid #e8cba6", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                {isMobile && (
                  <button onClick={() => setSelectedChat(null)} style={{ background: "transparent", border: "none", fontSize: "1.2rem", cursor: "pointer", color: "#4a1c2e" }}>➔</button>
                )}
                <div>
                  <div style={{ fontWeight: 800, color: "#2f101e", fontSize: "1.05rem" }}>{selectedChat.customer_name}</div>
                  <div style={{ fontSize: "0.8rem", color: "#2a7a2a", fontWeight: 700 }}>● متصل الآن</div>
                </div>
              </div>
            </div>

            {/* الرسائل */}
            <div style={{ flex: 1, overflowY: "auto", padding: "20px", display: "flex", flexDirection: "column", gap: "12px" }}>
              {messages.map((m) => {
                const isAdmin = m.sender_type === "admin";
                return (
                  <div key={m.id} style={{ display: "flex", flexDirection: "column", alignItems: isAdmin ? "flex-end" : "flex-start" }}>
                    <div style={{ 
                      background: isAdmin ? "#4a1c2e" : "#fff", 
                      color: isAdmin ? "#fff" : "#2f101e", 
                      padding: "12px 16px", 
                      borderRadius: "16px", 
                      borderBottomRightRadius: isAdmin ? "4px" : "16px",
                      borderBottomLeftRadius: !isAdmin ? "4px" : "16px",
                      maxWidth: isMobile ? "85%" : "60%", 
                      fontSize: "0.9rem", 
                      lineHeight: 1.5,
                      border: !isAdmin ? "1px solid #e8cba6" : "none",
                      boxShadow: "0 2px 4px rgba(0,0,0,0.05)"
                    }}>
                      {m.content}
                    </div>
                    <span style={{ fontSize: "0.65rem", color: "#6c4654", marginTop: "4px", marginLeft: isAdmin ? 0 : "4px", marginRight: isAdmin ? "4px" : 0 }}>
                      {new Date(m.created_at).toLocaleTimeString("ar-DZ", { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* حقل الإدخال */}
            <form onSubmit={sendMessage} style={{ padding: "16px", background: "#fff", borderTop: "1px solid #e8cba6", display: "flex", gap: "12px" }}>
              <input 
                type="text" 
                value={input} 
                onChange={(e) => setInput(e.target.value)} 
                placeholder="اكتبي ردك هنا..." 
                style={{ flex: 1, padding: "12px 16px", border: "1px solid #ddd", borderRadius: "24px", outline: "none", fontSize: "0.9rem", background: "#f5eadd" }} 
              />
              <button type="submit" style={{ background: "#4a1c2e", color: "#fff", padding: "12px 24px", borderRadius: "24px", fontWeight: 700, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}>
                إرسال <span style={{ transform: "rotate(180deg)" }}>➤</span>
              </button>
            </form>
          </>
        ) : (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#6c4654" }}>
            <div style={{ fontSize: "3rem", marginBottom: "16px" }}>💬</div>
            <p style={{ fontSize: "1rem", fontWeight: 700 }}>اختاري محادثة من القائمة لبدء الرد</p>
          </div>
        )}
      </div>
    </div>
  );
}
