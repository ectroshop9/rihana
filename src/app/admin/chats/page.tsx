"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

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

const QUICK_REPLIES: string[] = [
  "أهلاً بك، تم استلام رسالتك وسيتم الرد عليك فوراً.",
  "تم تأكيد طلبك وسيتم شحنه في أقرب وقت.",
  "يرجى تأكيد العنوان الكامل ورقم الهاتف لإتمام التوصيل.",
  "التوصيل متوفر إلى باب المنزل أو إلى مكتب شركة التوصيل.",
];

function formatChatDate(dateStr: string): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("ar-DZ", {
    month: "2-digit",
    day: "2-digit",
  });
}

function formatMessageTime(dateStr: string): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("ar-DZ", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminChatsPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedChat, setSelectedChat] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);

  const [loadingChats, setLoadingChats] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteChat, setConfirmDeleteChat] = useState<Conversation | null>(null);

  const [input, setInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [toast, setToast] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const showToast = useCallback((text: string, type: "success" | "error" = "success") => {
    setToast({ text, type });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 2600);
  }, []);

  const closeActiveChat = useCallback(() => {
    setSelectedChat(null);
    setMessages([]);
  }, []);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const fetchConversations = useCallback(
    async (showInitialLoader = false) => {
      try {
        if (showInitialLoader) setLoadingChats(true);
        const res = await fetch("/api/admin/chats", { cache: "no-store" });
        if (!res.ok) throw new Error("فشل تحميل المحادثات");
        const data = await res.json();
        const list = Array.isArray(data?.chats) ? (data.chats as Conversation[]) : [];
        setConversations(list);
        setSelectedChat((prev) => {
          if (!prev) return null;
          const updated = list.find((c) => c.id === prev.id);
          return updated ?? prev;
        });
      } catch {
        if (showInitialLoader) {
          showToast("تعذر تحميل قائمة المحادثات.", "error");
        }
      } finally {
        if (showInitialLoader) setLoadingChats(false);
      }
    },
    [showToast]
  );

  const fetchMessages = useCallback(
    async (chatId: string, showLoader = false) => {
      try {
        if (showLoader) setLoadingMessages(true);
        const res = await fetch(`/api/chat?id=${encodeURIComponent(chatId)}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error("فشل تحميل الرسائل");
        const data = await res.json();
        setMessages(Array.isArray(data?.messages) ? (data.messages as Message[]) : []);
      } catch {
        if (showLoader) {
          showToast("تعذر تحميل رسائل المحادثة.", "error");
        }
      } finally {
        if (showLoader) setLoadingMessages(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    let active = true;
    void (async () => {
      await fetchConversations(true);
    })();

    const interval = setInterval(() => {
      if (active) {
        void fetchConversations(false);
      }
    }, 15000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [fetchConversations]);

  useEffect(() => {
    if (!selectedChat) return;

    let active = true;
    const chatId = selectedChat.id;

    void (async () => {
      await fetchMessages(chatId, true);
    })();

    const interval = setInterval(() => {
      if (active) {
        void fetchMessages(chatId, false);
      }
    }, 6000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [selectedChat, fetchMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, selectedChat?.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (confirmDeleteChat && !deletingId) {
        setConfirmDeleteChat(null);
      } else if (isMobile && selectedChat) {
        closeActiveChat();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmDeleteChat, deletingId, isMobile, selectedChat, closeActiveChat]);

  const confirmAndDeleteChat = async () => {
    if (!confirmDeleteChat || deletingId) return;
    const target = confirmDeleteChat;
    setDeletingId(target.id);

    try {
      const res = await fetch(`/api/admin/chats/${encodeURIComponent(target.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("فشل حذف المحادثة");

      setConversations((prev) => prev.filter((c) => c.id !== target.id));
      if (selectedChat?.id === target.id) {
        closeActiveChat();
      }
      setConfirmDeleteChat(null);
      showToast("تم حذف المحادثة بنجاح.");
    } catch {
      showToast("تعذر حذف المحادثة، حاول مرة أخرى.", "error");
    } finally {
      setDeletingId(null);
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || !selectedChat || sending) return;

    const chatId = selectedChat.id;
    const tempId = `temp-${Date.now()}`;
    const optimisticMsg: Message = {
      id: tempId,
      sender_type: "admin",
      content: trimmed,
      created_at: new Date().toISOString(),
    };

    setSending(true);
    setInput("");
    setMessages((prev) => [...prev, optimisticMsg]);

    try {
      const res = await fetch("/api/chat/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversation_id: chatId,
          sender_type: "admin",
          content: trimmed,
        }),
      });

      if (!res.ok) throw new Error("فشل إرسال الرسالة");

      await fetchMessages(chatId, false);
      await fetchConversations(false);
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setInput(trimmed);
      showToast("تعذر إرسال الرسالة، أعد المحاولة.", "error");
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const copyCustomerPhone = async (phone: string) => {
    if (!phone) return;
    try {
      await navigator.clipboard.writeText(phone);
      setCopiedPhone(true);
      showToast(`تم نسخ الرقم ${phone}`);
      setTimeout(() => setCopiedPhone(false), 1600);
    } catch {
      showToast("تعذر نسخ رقم الهاتف.", "error");
    }
  };

  const handleQuickReply = (replyText: string) => {
    setInput(replyText);
    inputRef.current?.focus();
  };

  const statusOptions = useMemo(() => {
    const unique = Array.from(
      new Set(conversations.map((c) => c.status).filter((s): s is string => Boolean(s)))
    );
    return unique;
  }, [conversations]);

  const filteredChats = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return conversations.filter((c) => {
      const matchesStatus = statusFilter === "all" || c.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        (c.customer_name || "").toLowerCase().includes(q) ||
        (c.customer_phone || "").toLowerCase().includes(q)
      );
    });
  }, [conversations, searchTerm, statusFilter]);

  const showSidebar = !isMobile || !selectedChat;
  const showChatPane = !isMobile || Boolean(selectedChat);

  return (
    <div
      style={{
        display: "flex",
        height: isMobile ? "calc(100dvh - 88px)" : "calc(100dvh - 120px)",
        minHeight: "480px",
        background: "#fffaf3",
        borderRadius: isMobile ? "14px" : "16px",
        overflow: "hidden",
        boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
        color: "#2f101e",
        position: "relative",
      }}
    >
      {showSidebar && (
        <aside
          style={{
            width: isMobile ? "100%" : "330px",
            maxWidth: isMobile ? "100%" : "360px",
            borderLeft: isMobile ? "none" : "1px solid #e8cba6",
            display: "flex",
            flexDirection: "column",
            background: "#fff",
          }}
        >
          <div style={{ padding: "14px 16px", background: "#4a1c2e", color: "#fffaf3" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "10px",
              }}
            >
              <h2 style={{ fontSize: "1.05rem", fontWeight: 800, margin: 0 }}>
                صندوق الوارد ({filteredChats.length})
              </h2>
              <button
                type="button"
                onClick={() => void fetchConversations(false)}
                style={{
                  background: "rgba(255,250,243,0.16)",
                  color: "#fffaf3",
                  border: "none",
                  borderRadius: "7px",
                  padding: "4px 9px",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                تحديث
              </button>
            </div>

            <input
              type="text"
              placeholder="بحث بالاسم أو رقم الهاتف..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "9px 12px",
                borderRadius: "9px",
                border: "none",
                outline: "none",
                fontSize: "0.85rem",
                background: "#fffaf3",
                color: "#2f101e",
              }}
            />

            {statusOptions.length > 1 && (
              <div
                style={{
                  display: "flex",
                  gap: "6px",
                  marginTop: "8px",
                  overflowX: "auto",
                  paddingBottom: "2px",
                }}
              >
                <button
                  type="button"
                  onClick={() => setStatusFilter("all")}
                  style={{
                    flexShrink: 0,
                    padding: "4px 9px",
                    borderRadius: "7px",
                    border: "none",
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    background: statusFilter === "all" ? "#e8cba6" : "rgba(255,255,255,0.14)",
                    color: statusFilter === "all" ? "#2f101e" : "#fffaf3",
                  }}
                >
                  الكل
                </button>
                {statusOptions.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    style={{
                      flexShrink: 0,
                      padding: "4px 9px",
                      borderRadius: "7px",
                      border: "none",
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      cursor: "pointer",
                      background: statusFilter === st ? "#e8cba6" : "rgba(255,255,255,0.14)",
                      color: statusFilter === st ? "#2f101e" : "#fffaf3",
                    }}
                  >
                    {st}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div style={{ flex: 1, overflowY: "auto" }}>
            {loadingChats ? (
              <div style={{ padding: "28px 16px", textAlign: "center", color: "#6c4654", fontSize: "0.85rem" }}>
                جاري تحميل المحادثات...
              </div>
            ) : filteredChats.length === 0 ? (
              <div style={{ padding: "28px 16px", textAlign: "center", color: "#6c4654", fontSize: "0.88rem" }}>
                لا توجد محادثات مطابقة.
              </div>
            ) : (
              filteredChats.map((chat) => {
                const isActive = selectedChat?.id === chat.id;
                return (
                  <div
                    key={chat.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedChat(chat)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedChat(chat);
                      }
                    }}
                    style={{
                      padding: "13px 15px",
                      borderBottom: "1px solid #f0e6d2",
                      cursor: "pointer",
                      background: isActive ? "#f9eedf" : "transparent",
                      borderRight: isActive ? "4px solid #4a1c2e" : "4px solid transparent",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "10px",
                      transition: "background 0.15s",
                    }}
                  >
                    <div style={{ display: "flex", gap: "11px", alignItems: "center", minWidth: 0 }}>
                      <div
                        style={{
                          width: "40px",
                          height: "40px",
                          flexShrink: 0,
                          borderRadius: "50%",
                          background: "#e8cba6",
                          color: "#4a1c2e",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: 800,
                          fontSize: "1.05rem",
                        }}
                      >
                        {(chat.customer_name || "؟").charAt(0).toUpperCase()}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontWeight: 700,
                            color: "#2f101e",
                            fontSize: "0.92rem",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {chat.customer_name || "زبون"}
                        </div>
                        <div style={{ fontSize: "0.75rem", color: "#6c4654" }}>
                          {chat.customer_phone ? `${chat.customer_phone} • ` : ""}
                          {formatChatDate(chat.updated_at)}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmDeleteChat(chat);
                      }}
                      style={{
                        background: "#fff5f5",
                        color: "#a33",
                        border: "1px solid #f3c2c2",
                        borderRadius: "7px",
                        padding: "5px 9px",
                        fontSize: "0.72rem",
                        fontWeight: 700,
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                    >
                      حذف
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </aside>
      )}

      {showChatPane && (
        <section
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            background: "#f5eadd",
            minWidth: 0,
          }}
        >
          {selectedChat ? (
            <>
              <div
                style={{
                  padding: isMobile ? "12px 14px" : "14px 20px",
                  background: "#fff",
                  borderBottom: "1px solid #e8cba6",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "10px",
                  flexWrap: "wrap",
                }}
              >
                <div style={{ display: "flex", gap: "10px", alignItems: "center", minWidth: 0 }}>
                  {isMobile && (
                    <button
                      type="button"
                      onClick={closeActiveChat}
                      aria-label="العودة إلى قائمة المحادثات"
                      style={{
                        background: "#f9eedf",
                        border: "1px solid #e2c59e",
                        borderRadius: "8px",
                        padding: "5px 10px",
                        fontSize: "0.95rem",
                        fontWeight: 800,
                        cursor: "pointer",
                        color: "#4a1c2e",
                      }}
                    >
                      ➔
                    </button>
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 800, color: "#2f101e", fontSize: "1rem" }}>
                      {selectedChat.customer_name || "زبون"}
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "#6c4654", direction: "ltr", textAlign: "right" }}>
                      {selectedChat.customer_phone || "بدون رقم هاتف"}
                    </div>
                  </div>
                </div>

                {selectedChat.customer_phone && (
                  <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                    <a
                      href={`tel:${selectedChat.customer_phone}`}
                      style={{
                        background: "#d4f5d4",
                        color: "#1f661f",
                        padding: "6px 11px",
                        borderRadius: "8px",
                        fontSize: "0.76rem",
                        fontWeight: 700,
                        textDecoration: "none",
                      }}
                    >
                      اتصال
                    </a>
                    <button
                      type="button"
                      onClick={() => void copyCustomerPhone(selectedChat.customer_phone)}
                      style={{
                        background: "#f9eedf",
                        color: "#2f101e",
                        border: "1px solid #d8b48a",
                        padding: "6px 11px",
                        borderRadius: "8px",
                        fontSize: "0.76rem",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {copiedPhone ? "تم النسخ" : "نسخ الرقم"}
                    </button>
                  </div>
                )}
              </div>

              <div
                style={{
                  flex: 1,
                  overflowY: "auto",
                  padding: isMobile ? "14px" : "20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                {loadingMessages ? (
                  <div style={{ textAlign: "center", color: "#6c4654", fontSize: "0.86rem", marginTop: "24px" }}>
                    جاري تحميل الرسائل...
                  </div>
                ) : messages.length === 0 ? (
                  <div style={{ textAlign: "center", color: "#6c4654", fontSize: "0.88rem", marginTop: "24px" }}>
                    لا توجد رسائل بعد في هذه المحادثة.
                  </div>
                ) : (
                  messages.map((m) => {
                    const isAdmin = m.sender_type === "admin";
                    const timeStr = formatMessageTime(m.created_at);
                    return (
                      <div
                        key={m.id}
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: isAdmin ? "flex-start" : "flex-end",
                        }}
                      >
                        <div
                          style={{
                            background: isAdmin ? "#4a1c2e" : "#fff",
                            color: isAdmin ? "#fffaf3" : "#2f101e",
                            padding: "11px 15px",
                            borderRadius: "16px",
                            borderBottomLeftRadius: isAdmin ? "4px" : "16px",
                            borderBottomRightRadius: !isAdmin ? "4px" : "16px",
                            maxWidth: isMobile ? "85%" : "65%",
                            fontSize: "0.9rem",
                            lineHeight: 1.55,
                            border: !isAdmin ? "1px solid #e8cba6" : "none",
                            boxShadow: "0 2px 5px rgba(0,0,0,0.05)",
                            wordBreak: "break-word",
                          }}
                        >
                          {m.content}
                        </div>
                        {timeStr && (
                          <span style={{ fontSize: "0.66rem", color: "#6c4654", marginTop: "4px", padding: "0 4px" }}>
                            {timeStr}
                          </span>
                        )}
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              <div style={{ background: "#fff", borderTop: "1px solid #e8cba6" }}>
                <div
                  style={{
                    display: "flex",
                    gap: "6px",
                    padding: "8px 14px 0",
                    overflowX: "auto",
                    WebkitOverflowScrolling: "touch",
                  }}
                >
                  {QUICK_REPLIES.map((reply) => (
                    <button
                      key={reply}
                      type="button"
                      onClick={() => handleQuickReply(reply)}
                      style={{
                        flexShrink: 0,
                        background: "#f9eedf",
                        color: "#4a1c2e",
                        border: "1px solid #e2c59e",
                        borderRadius: "999px",
                        padding: "5px 11px",
                        fontSize: "0.73rem",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {reply}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={sendMessage}
                  style={{
                    padding: isMobile ? "10px 12px" : "14px 16px",
                    display: "flex",
                    gap: "10px",
                    alignItems: "center",
                  }}
                >
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    disabled={sending}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="اكتب ردك هنا..."
                    style={{
                      flex: 1,
                      minWidth: 0,
                      padding: "11px 15px",
                      border: "1px solid #dec3a1",
                      borderRadius: "24px",
                      outline: "none",
                      fontSize: "0.9rem",
                      background: "#f5eadd",
                      color: "#2f101e",
                    }}
                  />
                  <button
                    type="submit"
                    disabled={sending || !input.trim()}
                    style={{
                      background: "#4a1c2e",
                      color: "#fffaf3",
                      padding: isMobile ? "11px 16px" : "11px 22px",
                      borderRadius: "24px",
                      fontWeight: 700,
                      border: "none",
                      cursor: sending || !input.trim() ? "not-allowed" : "pointer",
                      opacity: sending || !input.trim() ? 0.6 : 1,
                      fontSize: "0.86rem",
                      flexShrink: 0,
                    }}
                  >
                    {sending ? "جاري الإرسال..." : "إرسال"}
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                color: "#6c4654",
                padding: "20px",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "2.8rem", marginBottom: "12px" }}>💬</div>
              <p style={{ fontSize: "0.98rem", fontWeight: 700, margin: 0 }}>
                اختر محادثة من القائمة لبدء الرد
              </p>
            </div>
          )}
        </section>
      )}

      {confirmDeleteChat && (
        <div
          onClick={() => {
            if (!deletingId) setConfirmDeleteChat(null);
          }}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.55)",
            zIndex: 120,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#fffaf3",
              borderRadius: "16px",
              padding: "22px",
              maxWidth: "390px",
              width: "100%",
              color: "#2f101e",
              boxShadow: "0 12px 30px rgba(0,0,0,0.22)",
            }}
          >
            <h3 style={{ fontSize: "1.02rem", fontWeight: 800, margin: "0 0 8px" }}>
              تأكيد حذف المحادثة
            </h3>
            <p style={{ fontSize: "0.86rem", lineHeight: 1.6, color: "#573643", margin: "0 0 18px" }}>
              هل أنت متأكد من حذف محادثة{" "}
              <strong>{confirmDeleteChat.customer_name || "هذا الزبون"}</strong> نهائياً؟
            </p>
            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={() => setConfirmDeleteChat(null)}
                style={{
                  background: "#f3e5d0",
                  color: "#2f101e",
                  padding: "8px 14px",
                  borderRadius: "9px",
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                تراجع
              </button>
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={() => void confirmAndDeleteChat()}
                style={{
                  background: "#b91c1c",
                  color: "#fff",
                  padding: "8px 14px",
                  borderRadius: "9px",
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  cursor: deletingId ? "wait" : "pointer",
                  opacity: deletingId ? 0.65 : 1,
                }}
              >
                {deletingId ? "جاري الحذف..." : "حذف نهائي"}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: "18px",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 130,
            background: toast.type === "error" ? "#991b1b" : "#1f5e24",
            color: "#fff",
            padding: "9px 16px",
            borderRadius: "999px",
            fontSize: "0.82rem",
            fontWeight: 700,
            boxShadow: "0 6px 20px rgba(0,0,0,0.22)",
            maxWidth: "90vw",
            textAlign: "center",
          }}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
