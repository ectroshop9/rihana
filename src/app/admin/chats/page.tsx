"use client";

import { useEffect, useState, useRef } from "react";

interface Conversation {
  id: string;
  customer_name: string;
  customer_phone: string;
  updated_at: string;
}

interface Message {
  id: string;
  sender_type: "customer" | "admin";
  content: string;
}

export default function AdminChatsPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedChat, setSelectedChat] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchChats = async () => {
    const res = await fetch("/api/admin/chats");
    const data = await res.json();
    setConversations(data.chats || []);
  };

  useEffect(() => { fetchChats(); }, []);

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
    e.stopPropagation(); // منع فتح المحادثة عند الضغط على الحذف
    if (!confirm("هل أنت متأكد من حذف هذه المحادثة؟")) return;
    await fetch(`/api/admin/chats/${id}`, { method: "DELETE" });
    if (selectedChat?.id === id) setSelectedChat(null);
    fetchChats();
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !selectedChat) return;
    const msgText = input;
    setInput("");
    await fetch("/api/chat/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversation_id: selectedChat.id, sender_type: "admin", content: msgText }),
    });
    setMessages((prev) => [...prev, { id: Date.now().toString(), sender_type: "admin", content: msgText }]);
  };

  return (
    <div style={{ display: "flex", height: "calc(100vh - 120px)", background: "#fffaf3", borderRadius: "16px", overflow: "hidden", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}>
      <div style={{ width: "300px", borderLeft: "1px solid #e8cba6", overflowY: "auto" }}>
        <div style={{ padding: "16px", background: "#4a1c2e", color: "#fff", fontWeight: 800 }}>المحادثات ({conversations.length})</div>
        {conversations.map((chat) => (
          <div key={chat.id} onClick={() => setSelectedChat(chat)} style={{ padding: "12px 16px", borderBottom: "1px solid #e8cba6", cursor: "pointer", background: selectedChat?.id === chat.id ? "#f9eedf" : "transparent", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontWeight: 700, color: "#2f101e" }}>{chat.customer_name}</div>
              <div style={{ fontSize: "0.75rem", color: "#d49873" }}>{new Date(chat.updated_at).toLocaleString("ar-DZ")}</div>
            </div>
            <button onClick={(e) => handleDelete(chat.id, e)} style={{ background: "#a33", color: "#fff", border: "none", borderRadius: "6px", padding: "4px 8px", fontSize: "0.7rem", cursor: "pointer" }}>حذف</button>
          </div>
        ))}
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        {selectedChat ? (
          <>
            <div style={{ padding: "12px 16px", background: "#f9eedf", borderBottom: "1px solid #e8cba6", fontWeight: 700 }}>محادثة مع: {selectedChat.customer_name}</div>
            <div style={{ flex: 1, overflowY: "auto", padding: "16px", display: "flex", flexDirection: "column", gap: "8px" }}>
              {messages.map((m) => (
                <div key={m.id} style={{ alignSelf: m.sender_type === "admin" ? "flex-end" : "flex-start", background: m.sender_type === "admin" ? "#4a1c2e" : "#fff", color: m.sender_type === "admin" ? "#fff" : "#2f101e", padding: "8px 12px", borderRadius: "12px", maxWidth: "70%", border: m.sender_type === "customer" ? "1px solid #e8cba6" : "none" }}>{m.content}</div>
              ))}
              <div ref={messagesEndRef} />
            </div>
            <form onSubmit={sendMessage} style={{ display: "flex", padding: "12px", borderTop: "1px solid #e8cba6", background: "#fff" }}>
              <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder="اكتبي ردك هنا..." style={{ flex: 1, padding: "10px", border: "1px solid #ddd", borderRadius: "8px" }} />
              <button type="submit" style={{ background: "#4a1c2e", color: "#fff", padding: "10px 20px", borderRadius: "8px", marginRight: "8px", fontWeight: 700, border: "none", cursor: "pointer" }}>إرسال</button>
            </form>
          </>
        ) : (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#6c4654" }}>اختاري محادثة</div>
        )}
      </div>
    </div>
  );
}
EOFcat > src/app/admin/chats/page.tsx << 'EOF'
"use client";

import { useEffect, useState, useRef } from "react";

interface Conversation {
  id: string;
  customer_name: string;
  customer_phone: string;
  updated_at: string;
}

interface Message {
  id: string;
  sender_type: "customer" | "admin";
  content: string;
}

export default function AdminChatsPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedChat, setSelectedChat] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchChats = async () => {
    const res = await fetch("/api/admin/chats");
    const data = await res.json();
    setConversations(data.chats || []);
  };

  useEffect(() => { fetchChats(); }, []);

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
    e.stopPropagation(); // منع فتح المحادثة عند الضغط على الحذف
    if (!confirm("هل أنت متأكد من حذف هذه المحادثة؟")) return;
    await fetch(`/api/admin/chats/${id}`, { method: "DELETE" });
    if (selectedChat?.id === id) setSelectedChat(null);
    fetchChats();
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !selectedChat) return;
    const msgText = input;
    setInput("");
    await fetch("/api/chat/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversation_id: selectedChat.id, sender_type: "admin", content: msgText }),
    });
    setMessages((prev) => [...prev, { id: Date.now().toString(), sender_type: "admin", content: msgText }]);
  };

  return (
    <div style={{ display: "flex", height: "calc(100vh - 120px)", background: "#fffaf3", borderRadius: "16px", overflow: "hidden", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}>
      <div style={{ width: "300px", borderLeft: "1px solid #e8cba6", overflowY: "auto" }}>
        <div style={{ padding: "16px", background: "#4a1c2e", color: "#fff", fontWeight: 800 }}>المحادثات ({conversations.length})</div>
        {conversations.map((chat) => (
          <div key={chat.id} onClick={() => setSelectedChat(chat)} style={{ padding: "12px 16px", borderBottom: "1px solid #e8cba6", cursor: "pointer", background: selectedChat?.id === chat.id ? "#f9eedf" : "transparent", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontWeight: 700, color: "#2f101e" }}>{chat.customer_name}</div>
              <div style={{ fontSize: "0.75rem", color: "#d49873" }}>{new Date(chat.updated_at).toLocaleString("ar-DZ")}</div>
            </div>
            <button onClick={(e) => handleDelete(chat.id, e)} style={{ background: "#a33", color: "#fff", border: "none", borderRadius: "6px", padding: "4px 8px", fontSize: "0.7rem", cursor: "pointer" }}>حذف</button>
          </div>
        ))}
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        {selectedChat ? (
          <>
            <div style={{ padding: "12px 16px", background: "#f9eedf", borderBottom: "1px solid #e8cba6", fontWeight: 700 }}>محادثة مع: {selectedChat.customer_name}</div>
            <div style={{ flex: 1, overflowY: "auto", padding: "16px", display: "flex", flexDirection: "column", gap: "8px" }}>
              {messages.map((m) => (
                <div key={m.id} style={{ alignSelf: m.sender_type === "admin" ? "flex-end" : "flex-start", background: m.sender_type === "admin" ? "#4a1c2e" : "#fff", color: m.sender_type === "admin" ? "#fff" : "#2f101e", padding: "8px 12px", borderRadius: "12px", maxWidth: "70%", border: m.sender_type === "customer" ? "1px solid #e8cba6" : "none" }}>{m.content}</div>
              ))}
              <div ref={messagesEndRef} />
            </div>
            <form onSubmit={sendMessage} style={{ display: "flex", padding: "12px", borderTop: "1px solid #e8cba6", background: "#fff" }}>
              <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder="اكتبي ردك هنا..." style={{ flex: 1, padding: "10px", border: "1px solid #ddd", borderRadius: "8px" }} />
              <button type="submit" style={{ background: "#4a1c2e", color: "#fff", padding: "10px 20px", borderRadius: "8px", marginRight: "8px", fontWeight: 700, border: "none", cursor: "pointer" }}>إرسال</button>
            </form>
          </>
        ) : (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#6c4654" }}>اختاري محادثة</div>
        )}
      </div>
    </div>
  );
}
