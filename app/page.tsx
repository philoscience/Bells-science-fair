"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import {
  ArrowUp,
  CalendarDays,
  Clock3,
  Code2,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Moon,
  Paperclip,
  Plus,
  Settings2,
  Sparkles,
  Sun,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";


interface Message {
  id?: string;
  role: "user" | "assistant";
  content: string;
  created_at?: string;
}

interface Conversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  messages: Message[];
}


interface Suggestion {
  title: string;
  description: string;
  icon: LucideIcon;
  prompt: string;
}

const suggestions: Suggestion[] = [
  {
    title: "Explain a topic",
    description: "in simple terms",
    icon: MessageSquare,
    prompt: "Explain a topic in simple terms",
  },
  {
    title: "Draft an email",
    description: "polite and short",
    icon: Mail,
    prompt: "Help me draft a polite, short email",
  },
  {
    title: "Plan my week",
    description: "around my priorities",
    icon: CalendarDays,
    prompt: "Help me plan my week around my priorities",
  },
  {
    title: "Fix some code",
    description: "find the bug",
    icon: Code2,
    prompt: "Help me find a bug in my code",
  },
];

export default function Home() {
  const supabase = createClient();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [showAllChats, setShowAllChats] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    checkUser();
  }, []);

  useEffect(() => {
    if (user) {
      loadConversations();
    }
  }, [user]);

  useEffect(() => {
    if (conversations.length > 0) {
      localStorage.setItem("spike_conversations", JSON.stringify(conversations));
    }
  }, [conversations]);

  async function checkUser() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
    } else {
      setUser(user);
    }
    setLoading(false);
  }

  function loadConversations() {
    try {
      const stored = localStorage.getItem("spike_conversations");
      if (stored) {
        setConversations(JSON.parse(stored));
      }
    } catch (error) {
      console.error("Failed to load conversations:", error);
    }
  }

  function loadConversationMessages(conversationId: string) {
    const conversation = conversations.find(c => c.id === conversationId);
    if (conversation) {
      setMessages([...(conversation.messages || [])]);
      setCurrentConversationId(conversationId);
    }
  }

  function createNewConversation() {
    const newConversation: Conversation = {
      id: Date.now().toString(),
      title: "New Conversation",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      messages: [],
    };
    setConversations([newConversation, ...conversations]);
    setCurrentConversationId(newConversation.id);
    setMessages([]);
  }

  function deleteConversation(conversationId: string) {
    setConversations(conversations.filter(c => c.id !== conversationId));
    if (currentConversationId === conversationId) {
      setCurrentConversationId(null);
      setMessages([]);
    }
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || sending) return;

    const userMessage = input.trim();
    setInput("");
    setSending(true);
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);

    // Create a new conversation if none exists
    let conversationId = currentConversationId;
    if (!conversationId) {
      const newConversation: Conversation = {
        id: Date.now().toString(),
        title: userMessage.slice(0, 50),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        messages: [{ role: "user", content: userMessage }],
      };
      setConversations([newConversation, ...conversations]);
      setCurrentConversationId(newConversation.id);
      conversationId = newConversation.id;
    }

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage,
          history: messages,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        const assistantMessage = { role: "assistant" as const, content: data.response };
        setMessages((prev) => [...prev, assistantMessage]);

        // Update conversation in localStorage
        setConversations(prev => prev.map(conv => {
          if (conv.id === conversationId) {
            return {
              ...conv,
              updated_at: new Date().toISOString(),
              messages: [...conv.messages, { role: "user", content: userMessage }, assistantMessage],
            };
          }
          return conv;
        }));
      } else {
        setMessages((prev) => [...prev, { role: "assistant", content: `Error: ${data.error}` }]);
      }
    } catch (error) {
      setMessages((prev) => [...prev, { role: "assistant", content: "Failed to send message" }]);
    } finally {
      setSending(false);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const pageColors = darkMode
    ? "bg-[#0B1117] text-[#F8FAFC]"
    : "bg-[#F7F8FA] text-[#101828]";
  const subtleText = darkMode ? "text-[#98A2B3]" : "text-[#667085]";
  const borderColor = darkMode ? "border-[#263341]" : "border-[#EAECF0]";
  const sidebarColors = darkMode
    ? "border-[#263341] bg-[#111820]"
    : "border-[#EAECF0] bg-white";
  const hoverBg = darkMode ? "hover:bg-white/5" : "hover:bg-black/5";

  if (loading) {
    return (
      <div className={`flex h-dvh w-full items-center justify-center font-sans ${pageColors}`}>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 animate-pulse items-center justify-center rounded-full bg-[#0F766E] text-white">
            <Sparkles size={18} strokeWidth={1.7} />
          </div>
          <p className={`text-sm ${subtleText}`}>Loading...</p>
        </div>
      </div>
    );
  }

  const visibleConversations = showAllChats ? conversations : conversations.slice(0, 8);
  const hasMessages = messages.length > 0 || sending;

  return (
    <div
      className={`flex h-dvh min-h-[520px] w-full overflow-hidden font-sans ${pageColors}`}
    >
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[260px] shrink-0 flex-col border-r px-[15px] py-[19px] transition-transform duration-200 lg:static lg:translate-x-0 ${sidebarColors} ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-[15px] flex h-[32px] items-center gap-[10px] px-[3px]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/Teal Cyberburst Eye Emblem.png"
                alt="Spike logo"
                className="h-8 w-8 object-contain"
              />
            </div>

            <span className="text-2xl font-bold tracking-tight">Spike</span>
          </div>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
            className={`ml-auto rounded-md p-1 ${subtleText} ${hoverBg} lg:hidden`}
          >
            <X size={18} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setSidebarOpen(false);
            createNewConversation();
          }}
          className="flex h-[43px] w-full shrink-0 items-center gap-[10px] rounded-[12px] bg-[#0F766E] px-[13px] text-[12px] font-semibold text-white transition-colors hover:bg-[#115E59]"
        >
          <Plus size={17} strokeWidth={1.7} />
          New chat
        </button>

        <div className="mt-[23px] px-[7px] text-[9px] font-bold tracking-[0.01em] text-[#667085]">
          {showAllChats ? "ALL CHATS" : "RECENT"}
        </div>
        <nav
          aria-label="Recent chats"
          className="mt-[15px] min-h-0 flex-1 space-y-[3px] overflow-y-auto"
        >
          {conversations.length === 0 ? (
            <p className={`px-[11px] text-[10px] ${subtleText}`}>No conversations yet</p>
          ) : (
            visibleConversations.map((conv) => (
              <div
                key={conv.id}
                className={`group flex min-h-[42px] w-full items-center rounded-[9px] transition-colors ${
                  currentConversationId === conv.id
                    ? darkMode
                      ? "bg-[#1B2A31] text-white"
                      : "bg-[#F2F4F7] text-[#101828]"
                    : `${subtleText} ${hoverBg}`
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    loadConversationMessages(conv.id);
                  }}
                  className="flex min-w-0 flex-1 flex-col items-start px-[11px] py-[6px] text-left"
                >
                  <span className="w-full truncate text-[10px]">{conv.title}</span>
                  <span className={`text-[8px] ${subtleText}`}>
                    {new Date(conv.updated_at).toLocaleDateString()}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${conv.title}`}
                  onClick={() => deleteConversation(conv.id)}
                  className="mr-[6px] rounded-md p-1 text-red-400 opacity-0 transition hover:text-red-500 focus:opacity-100 group-hover:opacity-100"
                >
                  <Trash2 size={13} strokeWidth={1.6} />
                </button>
              </div>
            ))
          )}
        </nav>

        <div className={`mt-[15px] border-t pt-[15px] ${borderColor}`}>
          {conversations.length > 8 && (
            <button
              type="button"
              onClick={() => setShowAllChats((value) => !value)}
              className={`flex h-[42px] w-full items-center gap-[11px] rounded-lg px-[11px] text-[10px] transition-colors ${hoverBg} ${subtleText}`}
            >
              <Clock3 size={16} strokeWidth={1.5} />
              {showAllChats ? "Recent chats" : "All chats"}
            </button>
          )}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className={`flex h-[42px] w-full items-center gap-[11px] rounded-lg px-[11px] text-[10px] transition-colors ${hoverBg} ${subtleText}`}
          >
            <Settings2 size={16} strokeWidth={1.5} />
            Settings
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className={`flex h-[42px] w-full items-center gap-[11px] rounded-lg px-[11px] text-[10px] transition-colors ${hoverBg} ${subtleText}`}
          >
            <LogOut size={16} strokeWidth={1.5} />
            Log out
          </button>
        </div>
      </aside>

      <main className="relative flex min-w-0 flex-1 flex-col">
        <header className="absolute inset-x-0 top-0 z-20 flex h-[58px] items-center justify-between px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
            className={`flex h-9 w-9 items-center justify-center rounded-full transition ${hoverBg} lg:hidden ${subtleText}`}
          >
            <Menu size={19} />
          </button>

          <button
            type="button"
            onClick={() => setDarkMode((value) => !value)}
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            className={`ml-auto flex h-9 w-9 items-center justify-center rounded-full border transition ${
              darkMode
                ? "border-[#344054] bg-[#111820] text-yellow-400 hover:bg-[#1F2937]"
                : "border-[#EAECF0] bg-white text-[#475467] hover:bg-gray-100"
            }`}
          >
            {darkMode ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </header>

        <section
          className={`flex min-h-0 flex-1 justify-center overflow-y-auto px-5 pb-4 pt-[66px] sm:px-8 ${
            hasMessages ? "items-start" : "items-center"
          }`}
        >
          <div className="w-full max-w-[632px]">
            {hasMessages ? (
              <div className="mx-auto w-full max-w-[620px] space-y-5 pb-2">
                {messages.map((msg, idx) =>
                  msg.role === "user" ? (
                    <div key={msg.id || idx} className="flex justify-end">
                      <div
                        className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md px-5 py-3 text-sm leading-6 ${
                          darkMode ? "bg-[#1B2A31]" : "bg-white shadow-sm"
                        }`}
                      >
                        {msg.content}
                      </div>
                    </div>
                  ) : (
                    <div key={msg.id || idx} className="flex items-start gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0F766E] text-white">
                        <Sparkles size={15} strokeWidth={1.7} />
                      </div>
                      <div className="min-w-0 flex-1 whitespace-pre-wrap break-words pt-1 text-sm leading-6">
                        {msg.content}
                      </div>
                    </div>
                  ),
                )}
                {sending && (
                  <div className="flex items-start gap-3">
                    <div className="flex h-8 w-8 shrink-0 animate-pulse items-center justify-center rounded-full bg-[#0F766E] text-white">
                      <Sparkles size={15} strokeWidth={1.7} />
                    </div>
                    <p className={`pt-1 text-sm leading-6 ${subtleText}`}>Thinking...</p>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            ) : (
              <div className="w-full">
                <div className="mx-auto mb-[31px] flex h-[61px] w-[61px] items-center justify-center rounded-full bg-[#0F766E] text-white">
                  <Sparkles size={25} strokeWidth={1.7} />
                </div>
                <h1 className="mb-[31px] text-center text-[24px] font-bold leading-tight tracking-[-0.04em] sm:text-[27px]">
                  How can I help today?
                </h1>
                <div className="grid grid-cols-1 gap-[10px] sm:grid-cols-2">
                  {suggestions.map(({ title, description, icon: Icon, prompt: suggestion }: Suggestion) => (
                    <button
                      type="button"
                      key={title}
                      onClick={() => setInput(suggestion)}
                      className={`flex min-h-[109px] flex-col items-start rounded-[16px] border px-[17px] py-[17px] text-left transition hover:-translate-y-0.5 hover:border-[#0F766E]/40 hover:shadow-sm ${
                        darkMode
                          ? "border-[#263341] bg-[#111820] hover:bg-[#151F26]"
                          : "border-[#EAECF0] bg-white hover:bg-[#FCFDFD]"
                      }`}
                    >
                      <Icon size={18} strokeWidth={1.55} className="mb-[17px] text-[#0F9488]" />
                      <span className="text-[11px] font-semibold">{title}</span>
                      <span className={`mt-[5px] text-[10px] ${subtleText}`}>{description}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        <footer className="shrink-0 px-4 pb-[17px] sm:px-8">
          <form
            onSubmit={sendMessage}
            className={`mx-auto flex min-h-[62px] max-w-[670px] items-center gap-2 rounded-full border px-[14px] py-[7px] transition focus-within:border-[#0F766E]/50 ${
              darkMode ? "border-[#344054] bg-[#111820]" : "border-[#DDE2E8] bg-white"
            }`}
          >
            <label
              className={`flex h-9 w-7 shrink-0 cursor-pointer items-center justify-center ${subtleText}`}
              aria-label="Attach a file"
            >
              <Paperclip size={18} strokeWidth={1.6} />
              <input type="file" className="sr-only" aria-label="Attach a file" />
            </label>
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              rows={1}
              maxLength={4000}
              disabled={sending}
              aria-label="Message Spike"
              placeholder="Message Spike..."
              className={`max-h-28 min-h-9 flex-1 resize-none bg-transparent py-[10px] text-[12px] outline-none placeholder:text-[#98A2B3] disabled:opacity-60 ${
                darkMode ? "text-white" : "text-[#101828]"
              }`}
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className={`flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full transition ${
                input.trim() && !sending
                  ? "bg-[#0F766E] text-white hover:bg-[#115E59]"
                  : darkMode
                    ? "bg-[#344054] text-[#98A2B3]"
                    : "bg-[#D0D5DD] text-white"
              }`}
            >
              <ArrowUp size={19} strokeWidth={1.7} />
            </button>
          </form>
          <p className={`mt-[12px] text-center text-[9px] ${subtleText}`}>
            Spike can make mistakes. Check important details.
          </p>
        </footer>
      </main>

      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-title"
            className={`w-full max-w-[400px] rounded-2xl border p-5 shadow-xl ${
              darkMode ? "border-[#263341] bg-[#111820]" : "border-[#EAECF0] bg-white"
            }`}
          >
            <div className="flex items-center justify-between">
              <h2 id="settings-title" className="text-base font-semibold">
                Settings
              </h2>
              <button
                type="button"
                aria-label="Close settings"
                onClick={() => setSettingsOpen(false)}
                className={`rounded-full p-2 transition ${hoverBg} ${subtleText}`}
              >
                <X size={18} />
              </button>
            </div>
            <div className={`mt-5 flex items-center justify-between border-t pt-4 ${borderColor}`}>
              <div>
                <p className="text-sm font-medium">Dark mode</p>
                <p className={`mt-1 text-xs ${subtleText}`}>Choose the appearance for Spike.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={darkMode}
                aria-label="Dark mode"
                onClick={() => setDarkMode((value) => !value)}
                className={`flex h-6 w-11 items-center rounded-full p-1 transition-colors ${
                  darkMode ? "bg-[#0F766E]" : "bg-[#D0D5DD]"
                }`}
              >
                <span
                  className={`h-4 w-4 rounded-full bg-white transition-transform ${
                    darkMode ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
            <div className={`mt-4 flex items-center justify-between border-t pt-4 ${borderColor}`}>
              <div className="min-w-0">
                <p className="text-sm font-medium">Account</p>
                <p className={`mt-1 truncate text-xs ${subtleText}`}>{user?.email}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex shrink-0 items-center gap-2 rounded-full border border-red-300 px-3 py-1.5 text-xs font-medium text-red-500 transition hover:bg-red-50/10"
              >
                <LogOut size={14} />
                Log out
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
