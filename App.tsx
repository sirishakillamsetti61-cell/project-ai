import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  MessageSquare,
  Bot,
  Sparkles,
  Plus,
  Trash2,
  Send,
  Image as ImageIcon,
  Menu,
  X,
  Code,
  User,
  Info,
  AlertCircle,
  Clock,
  ArrowRight,
  LogOut,
  GraduationCap
} from "lucide-react";
import Markdown from "react-markdown";
import { ChatSession, Message, Persona } from "./types";
import { PERSONAS } from "./personas";
import LoginPage from "./components/LoginPage";
import StudentSpace from "./components/StudentSpace";

// Local storage keys
const SESSIONS_STORAGE_KEY = "ai_chatbot_sessions";
const ACTIVE_SESSION_KEY = "ai_chatbot_active_id";

export default function App() {
  const isLoadedRef = useRef<boolean>(false);
  const [currentUser, setCurrentUser] = useState<{ name: string; email: string } | null>(() => {
    try {
      const stored = localStorage.getItem("ai_chatbot_user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [activeView, setActiveView] = useState<"chat" | "student">("chat");
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>("");
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  
  // Input fields
  const [inputText, setInputText] = useState<string>("");
  const [selectedImage, setSelectedImage] = useState<{ base64: string; mimeType: string } | null>(null);
  
  // File upload input ref
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const handleLoginSuccess = (user: { name: string; email: string }) => {
    setCurrentUser(user);
    localStorage.setItem("ai_chatbot_user", JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("ai_chatbot_user");
  };

  // Load chat sessions from local storage on initial mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(SESSIONS_STORAGE_KEY);
      const activeId = localStorage.getItem(ACTIVE_SESSION_KEY);
      
      if (stored) {
        const parsed = JSON.parse(stored) as ChatSession[];
        setSessions(parsed);
        if (activeId && parsed.some(s => s.id === activeId)) {
          setActiveSessionId(activeId);
        } else if (parsed.length > 0) {
          setActiveSessionId(parsed[0].id);
        }
      } else {
        // Create initial default session
        const defaultSession: ChatSession = {
          id: "session-default",
          title: "New Conversation",
          messages: [],
          personaId: "general",
          createdAt: new Date().toLocaleDateString()
        };
        setSessions([defaultSession]);
        setActiveSessionId(defaultSession.id);
        localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify([defaultSession]));
        localStorage.setItem(ACTIVE_SESSION_KEY, defaultSession.id);
      }
    } catch (e) {
      console.error("Error loading chat history:", e);
    } finally {
      isLoadedRef.current = true;
    }
  }, []);

  // Save session changes to local storage when sessions update
  useEffect(() => {
    if (isLoadedRef.current && sessions.length > 0) {
      localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
    }
  }, [sessions]);

  const saveSessions = (updatedSessions: ChatSession[]) => {
    setSessions(updatedSessions);
  };

  const handleSetActiveSession = (id: string) => {
    setActiveSessionId(id);
    localStorage.setItem(ACTIVE_SESSION_KEY, id);
    // On mobile, close sidebar automatically when choosing a chat session
    if (window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };

  // Create a new session
  const handleCreateSession = (personaId: string = "general") => {
    const persona = PERSONAS.find(p => p.id === personaId) || PERSONAS[0];
    const newSession: ChatSession = {
      id: "session-" + Date.now(),
      title: `Chat with ${persona.name}`,
      messages: [],
      personaId: personaId,
      createdAt: new Date().toLocaleDateString()
    };
    
    const updated = [newSession, ...sessions];
    saveSessions(updated);
    handleSetActiveSession(newSession.id);
  };

  // Delete a session
  const handleDeleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const filtered = sessions.filter(s => s.id !== id);
    if (filtered.length === 0) {
      // Recreate default session to avoid empty state
      const defaultSession: ChatSession = {
        id: "session-default",
        title: "New Conversation",
        messages: [],
        personaId: "general",
        createdAt: new Date().toLocaleDateString()
      };
      saveSessions([defaultSession]);
      handleSetActiveSession(defaultSession.id);
    } else {
      saveSessions(filtered);
      if (activeSessionId === id) {
        handleSetActiveSession(filtered[0].id);
      }
    }
  };

  // Switch persona of current session
  const handleSwitchPersona = (personaId: string) => {
    const persona = PERSONAS.find(p => p.id === personaId);
    if (!persona) return;

    const updated = sessions.map(session => {
      if (session.id === activeSessionId) {
        return {
          ...session,
          personaId,
          title: session.messages.length === 0 ? `Chat with ${persona.name}` : session.title
        };
      }
      return session;
    });

    saveSessions(updated);
  };

  // Clean active session
  const activeSession = sessions.find(s => s.id === activeSessionId);
  const activePersonaId = activeSession?.personaId || "general";
  const activePersona = PERSONAS.find(p => p.id === activePersonaId) || PERSONAS[0];

  // Auto scroll logic
  const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    scrollToBottom("smooth");
  }, [activeSession?.messages?.length, activeSession?.messages?.some(m => m.isPending)]);

  // Handle uploading/reading image files
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!file.type.startsWith("image/")) {
        console.warn("Invalid file selection. Please select an image file.");
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target && typeof event.target.result === "string") {
          setSelectedImage({
            base64: event.target.result,
            mimeType: file.type
          });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Trigger file dialog
  const triggerImageUpload = () => {
    fileInputRef.current?.click();
  };

  // Clear loaded image selection
  const removeSelectedImage = () => {
    setSelectedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Send message
  const handleSendMessage = async (textToSend?: string) => {
    const textMsg = (textToSend || inputText).trim();
    if (!textMsg && !selectedImage) return;

    if (!activeSession) return;

    const userMessageTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: Message = {
      id: "msg-user-" + Date.now(),
      role: "user",
      text: textMsg,
      timestamp: userMessageTime,
      imageData: selectedImage ? { ...selectedImage } : undefined
    };

    // Construct the updated messages list
    const updatedMessages = [...activeSession.messages, userMsg];

    // Determine new title based on first message
    let updatedTitle = activeSession.title;
    if (activeSession.messages.length === 0 && textMsg) {
      updatedTitle = textMsg.length > 26 ? textMsg.substring(0, 25) + "..." : textMsg;
    }

    const currentSessionId = activeSession.id;

    // Temporary update state with pending model answer
    const pendingMsgId = "msg-model-pending-" + Date.now();
    const pendingMsg: Message = {
      id: pendingMsgId,
      role: "model",
      text: "",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isPending: true
    };

    const finalClientMessages = [...updatedMessages, pendingMsg];

    // Save chat session with user message and pending state
    const sessionsWithPending = sessions.map(s => {
      if (s.id === currentSessionId) {
        return {
          ...s,
          title: updatedTitle,
          messages: finalClientMessages
        };
      }
      return s;
    });
    saveSessions(sessionsWithPending);

    // Reset input fields immediately
    setInputText("");
    setSelectedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    try {
      // Create request payload. Send all history for this session for full continuity
      // Skip the last pending entry from the array we send to the backend
      const serverPayload = updatedMessages.map(m => {
        const payloadMsg: any = { role: m.role, text: m.text };
        if (m.imageData) {
          payloadMsg.imageData = m.imageData;
        }
        return payloadMsg;
      });

      // API request to server-side endpoint
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          messages: serverPayload,
          systemInstruction: activePersona.systemInstruction
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status} Server Error`);
      }

      if (!response.body) {
        throw new Error("Readable stream is not supported on this response.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let accumulatedText = "";
      let modelUsed = "gemini-3.5-flash";
      let streamBuffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        streamBuffer += decoder.decode(value, { stream: true });

        // Split by the event boundary '\n\n'
        let boundaryIndex = streamBuffer.indexOf("\n\n");
        while (boundaryIndex !== -1) {
          const eventBlock = streamBuffer.substring(0, boundaryIndex).trim();
          streamBuffer = streamBuffer.substring(boundaryIndex + 2);

          const lines = eventBlock.split("\n");
          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const dataStr = line.substring(6).trim();
              if (dataStr) {
                try {
                  const parsed = JSON.parse(dataStr);
                  if (parsed.error) {
                    throw new Error(parsed.error);
                  }
                  if (parsed.text !== undefined) {
                    accumulatedText += parsed.text;
                  }
                  if (parsed.model) {
                    modelUsed = parsed.model;
                  }

                  // Update current message state in real-time chunk-by-chunk!
                  setSessions(prevSessions => prevSessions.map(s => {
                    if (s.id === currentSessionId) {
                      return {
                        ...s,
                        messages: s.messages.map(m => {
                          if (m.id === pendingMsgId) {
                            return {
                              ...m,
                              text: accumulatedText,
                              isPending: false,
                              model: modelUsed
                            };
                          }
                          return m;
                        })
                      };
                    }
                    return s;
                  }));
                } catch (e: any) {
                  if (e.message && (e.message.includes("busy") || e.message.includes("demand") || e.message.includes("limit") || e.message.includes("error"))) {
                    throw e;
                  }
                  console.error("Failed to parse chunk:", dataStr, e);
                }
              }
            }
          }

          boundaryIndex = streamBuffer.indexOf("\n\n");
        }
      }

      // Finalize message once stream completes successfully
      setSessions(prevSessions => prevSessions.map(s => {
        if (s.id === currentSessionId) {
          return {
            ...s,
            title: updatedTitle,
            messages: s.messages.map(m => {
              if (m.id === pendingMsgId) {
                return {
                  ...m,
                  id: "msg-model-" + Date.now(),
                  text: accumulatedText || "No response received.",
                  isPending: false,
                  model: modelUsed
                };
              }
              return m;
            })
          };
        }
        return s;
      }));

    } catch (err: any) {
      console.error("AI interaction error:", err);
      // Replace pending message with error feedback
      const errorModelMsg: Message = {
        id: "msg-model-error-" + Date.now(),
        role: "model",
        text: "",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        error: err.message || "Something went wrong while connecting with Gemini."
      };

      setSessions(prevSessions => prevSessions.map(s => {
        if (s.id === currentSessionId) {
          // Remove pending state indicator and append error message
          return {
            ...s,
            messages: s.messages.filter(m => m.id !== pendingMsgId).concat(errorModelMsg)
          };
        }
        return s;
      }));
    }
  };

  const handleQuickPromptClick = (promptText: string) => {
    handleSendMessage(promptText);
  };

  if (!currentUser) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#0a0d14] text-slate-100 font-sans antialiased">
      {/* BACKGROUND DECORATIONS */}
      <div className="absolute top-0 left-0 w-80 h-80 bg-blue-500/5 rounded-full filter blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-indigo-500/5 rounded-full filter blur-[150px] pointer-events-none" />

      {/* MOBILE HEADER BAR */}
      {activeView !== "student" && (
        <div className="md:hidden absolute top-0 left-0 right-0 h-16 bg-[#0f1420]/90 backdrop-blur-md border-b border-slate-800/80 flex items-center justify-between px-4 z-40">
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-800/60 active:bg-slate-800 transition"
            id="btn-sidebar-toggle-open"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <Bot className="w-6 h-6 text-indigo-400" />
            <span className="font-semibold text-sm tracking-tight text-slate-200">AI Chatbot</span>
          </div>
          <button
            onClick={() => handleCreateSession("general")}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-800/60 active:bg-slate-800 transition"
            id="btn-mobile-new-chat"
          >
            <Plus className="w-5 h-5 text-indigo-400" />
          </button>
        </div>
      )}

      {/* SIDEBAR COMPONENT */}
      <AnimatePresence initial={false}>
        {isSidebarOpen && (
          <motion.div
            initial={{ x: -320, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -320, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="fixed md:static inset-y-0 left-0 w-80 bg-[#0c101b] border-r border-[#1a1f30] z-50 flex flex-col h-full"
            id="sidebar-container"
          >
            {/* Sidebar header */}
            <div className="p-4 border-b border-[#1a1f30] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-600/25 border border-indigo-500/30 flex items-center justify-center">
                  <Bot className="w-4.5 h-4.5 text-indigo-400" />
                </div>
                <div>
                  <h1 className="font-semibold text-sm tracking-tight text-slate-200">AI Chatbot</h1>
                  <p className="text-[10px] text-slate-500 font-mono">POWERED BY GEMINI</p>
                </div>
              </div>
              <button
                onClick={() => setIsSidebarOpen(false)}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-800/60 transition cursor-pointer"
                id="btn-sidebar-close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* NAVIGATION TABS */}
            <div className="px-3 pt-3 space-y-1 border-b border-[#1a1f30] pb-3">
              <button
                onClick={() => setActiveView("chat")}
                className={`w-full py-2 px-3 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition cursor-pointer border ${
                  activeView === "chat"
                    ? "bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/10"
                    : "bg-transparent border-transparent text-slate-400 hover:bg-slate-900 hover:text-slate-200"
                }`}
                id="tab-view-chat"
              >
                <MessageSquare className="w-4 h-4" />
                AI Chatbot Workspace
              </button>
              <button
                onClick={() => setActiveView("student")}
                className={`w-full py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-between transition cursor-pointer border ${
                  activeView === "student"
                    ? "bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/10"
                    : "bg-transparent border-transparent text-slate-400 hover:bg-slate-900 hover:text-slate-200"
                }`}
                id="tab-view-student"
              >
                <div className="flex items-center gap-2.5">
                  <GraduationCap className="w-4 h-4" />
                  Student Space
                </div>
                <span className="text-[9px] bg-indigo-500/25 text-indigo-300 font-bold px-1.5 py-0.5 rounded-md border border-indigo-500/30">
                  New
                </span>
              </button>
            </div>

            {activeView === "chat" ? (
              <>
                {/* Quick action: Create new convo */}
                <div className="p-3">
                  <button
                    onClick={() => handleCreateSession("general")}
                    className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-indigo-600/10 border border-indigo-500/20"
                    id="btn-sidebar-new-chat"
                  >
                    <Plus className="w-4 h-4" />
                    New Chat Session
                  </button>
                </div>

                {/* Conversations list */}
                <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
                  <div className="text-[10px] font-bold text-slate-500 px-3 py-1 uppercase tracking-wider">
                    Conversations
                  </div>
                  {sessions.length === 0 ? (
                    <div className="text-xs text-slate-500 text-center py-6">
                      No chat history
                    </div>
                  ) : (
                    sessions.map((session) => {
                      const sPersona = PERSONAS.find(p => p.id === session.personaId) || PERSONAS[0];
                      const isActive = session.id === activeSessionId;
                      return (
                        <div
                          key={session.id}
                          onClick={() => handleSetActiveSession(session.id)}
                          className={`group relative w-full p-3 rounded-xl flex items-center gap-2.5 cursor-pointer select-none transition border ${
                            isActive
                              ? "bg-slate-800/40 border-slate-700/60 text-slate-100"
                              : "bg-transparent border-transparent text-slate-400 hover:bg-slate-900 hover:text-slate-200"
                          }`}
                          id={`session-item-${session.id}`}
                        >
                          <div className="text-xl shrink-0">{sPersona.avatar}</div>
                          <div className="flex-1 min-w-0 pr-6">
                            <div className="text-xs font-medium truncate">
                              {session.title}
                            </div>
                            <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                              <Clock className="w-3 h-3 grayscale opacity-60" />
                              {session.createdAt}
                            </div>
                          </div>
                          <button
                            onClick={(e) => handleDeleteSession(session.id, e)}
                            className={`absolute right-2 p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-slate-800/80 transition opacity-0 group-hover:opacity-100 ${
                              isActive ? "opacity-100" : ""
                            }`}
                            title="Delete chat session"
                            id={`btn-delete-session-${session.id}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            ) : (
              <div className="flex-1 p-5 flex flex-col justify-center items-center text-center space-y-4">
                <div className="w-12 h-12 rounded-xl bg-indigo-500/5 border border-indigo-500/10 flex items-center justify-center text-indigo-400">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-300">Student Space Active</h4>
                  <p className="text-[10px] text-slate-500 mt-1 max-w-[180px] leading-relaxed mx-auto">
                    Track courses, study schedules, deadlines, and generate customized quiz/revision files.
                  </p>
                </div>
              </div>
            )}

            {/* User credentials / environment info footer */}
            <div className="p-4 border-t border-[#1a1f30] bg-[#090c14]/40 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-slate-400 min-w-0 flex-1">
                <User className="w-4 h-4 text-slate-500 shrink-0" />
                <div className="min-w-0 truncate">
                  <p className="font-medium text-[11px] text-slate-300 truncate">
                    {currentUser?.name || "Sirisha Killamsetti"}
                  </p>
                  <p className="text-[10px] text-slate-500 truncate mt-0.5">
                    {currentUser?.email || "sirishakillamsetti61@gmail.com"}
                  </p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-slate-800/60 transition shrink-0 cursor-pointer"
                title="Sign Out"
                id="btn-user-logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CHAT CONTAINER */}
      <div className={`flex-1 flex flex-col h-full overflow-hidden relative ${activeView === "student" ? "pt-0" : "pt-16 md:pt-0"}`}>
        {/* Toggle Sidebar handle when closed (Only outside of Student Workspace) */}
        {!isSidebarOpen && activeView !== "student" && (
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="absolute top-4 left-4 z-30 p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 transition shadow-lg cursor-pointer hidden md:flex items-center gap-1.5 text-xs font-medium"
            id="btn-sidebar-toggle-reveal"
          >
            <Menu className="w-4 h-4" />
            Open Sidebar
          </button>
        )}

        {activeView === "student" ? (
          <StudentSpace 
            user={currentUser} 
            isSidebarOpen={isSidebarOpen} 
            onOpenSidebar={() => setIsSidebarOpen(true)} 
          />
        ) : (
          <>
            {/* UPPER TITLE BAR */}
            {activeSession && (
              <div className="h-16 shrink-0 bg-[#0c101b]/60 backdrop-blur-md border-b border-[#1a1f30] px-6 flex items-center justify-between gap-4 z-20">
            {/* Persona Display */}
            <div className="flex items-center gap-3">
              <span className="text-2.5xl hidden sm:inline" role="img" aria-label="avatar">
                {activePersona.avatar}
              </span>
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="font-semibold text-xs text-slate-200">{activePersona.name}</h2>
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-medium bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                    Gemini 3.5 Flash
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 truncate max-w-sm sm:max-w-md">
                  {activePersona.description}
                </p>
              </div>
            </div>

            {/* Persona Switch dropdown */}
            <div className="flex items-center gap-2">
              <div className="text-xs text-slate-400 font-medium hidden lg:inline">
                Persona:
              </div>
              <select
                value={activePersonaId}
                onChange={(e) => handleSwitchPersona(e.target.value)}
                className="bg-[#121826] border border-[#1e273a] text-xs font-medium rounded-xl px-3 py-1.5 text-slate-300 hover:text-slate-100 hover:border-slate-700/60 transition cursor-pointer outline-none focus:ring-1 focus:ring-indigo-500"
                id="select-chatbot-persona"
              >
                {PERSONAS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.avatar} {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* CHAT LOGS */}
        <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6 space-y-6">
          {!activeSession || activeSession.messages.length === 0 ? (
            /* EMPTY STATE INSTRUCTIONAL LAYOUT */
            <div className="max-w-2xl mx-auto py-12 flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center mb-6">
                <Bot className="w-8 h-8 text-indigo-400" />
              </div>
              
              <h3 className="text-lg font-semibold tracking-tight text-slate-200 text-center">
                Welcome to your AI Chatbot Workspace
              </h3>
              
              <p className="text-sm text-slate-400 text-center mt-2 max-w-md">
                Select a persona, attach an optional image, and draft a message to begin. Conversations represent real, server-side calls connected to Gemini.
              </p>

              {/* Persona Showcase Card */}
              <div className="w-full grid sm:grid-cols-2 gap-3 mt-10">
                {PERSONAS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handleSwitchPersona(p.id)}
                    className={`p-4 text-left rounded-2xl border transition cursor-pointer hover:scale-[1.01] ${
                      activePersonaId === p.id
                        ? "bg-indigo-600/10 border-indigo-500/40 shadow-lg shadow-indigo-600/5"
                        : "bg-[#101422]/60 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="text-lg">{p.avatar}</span>
                      <span className="text-xs font-semibold text-slate-200">{p.name}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-normal">{p.description}</p>
                  </button>
                ))}
              </div>

              {/* Suggested Starters list */}
              <div className="w-full mt-8">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-3.5 px-1">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  Suggested conversation Starters
                </div>
                <div className="space-y-2">
                  {activePersona.suggestedPrompts.map((prompt, i) => (
                    <button
                      key={i}
                      onClick={() => handleQuickPromptClick(prompt)}
                      className="w-full p-3.5 text-left rounded-xl bg-slate-900/60 border border-slate-800/80 hover:bg-slate-800/35 hover:border-slate-700 hover:text-slate-100 text-xs text-slate-400 font-medium flex items-center justify-between group transition cursor-pointer"
                    >
                      <span>"{prompt}"</span>
                      <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-indigo-400 group-hover:translate-x-1 transition shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* CONVERSATION STREAM */
            <div className="max-w-3xl mx-auto space-y-6">
              {activeSession.messages.map((message) => {
                const isUser = message.role === "user";
                return (
                  <div
                    key={message.id}
                    className={`flex gap-3.5 ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    {/* Bot Avatar */}
                    {!isUser && (
                      <div className="w-8 h-8 rounded-xl bg-[#121826] border border-slate-800/80 flex items-center justify-center text-base shrink-0 self-start shadow-sm shadow-[#0a0d14]">
                        {activePersona.avatar}
                      </div>
                    )}

                    {/* Chat Bubble Container */}
                    <div className={`max-w-[85%] flex flex-col ${isUser ? "items-end" : "items-start"}`}>
                      {/* Attached image preview inside chat message */}
                      {message.imageData && (
                        <div className="mb-2 max-w-sm rounded-lg overflow-hidden border border-[#2a3044] shadow-md bg-[#0d101d]">
                          <img
                            src={message.imageData.base64}
                            alt="Attached file"
                            className="max-h-56 object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      )}

                      {/* Text content card */}
                      <div
                        className={`rounded-2xl px-4 py-3 leading-relaxed text-sm ${
                          isUser
                            ? "bg-indigo-600 border border-indigo-500 text-slate-100 shadow-md shadow-indigo-600/5 rounded-tr-none"
                            : "bg-[#101422] border border-[#1e2538] text-slate-300 rounded-tl-none"
                        }`}
                      >
                        {message.isPending ? (
                          /* Loading skeleton indicators */
                          <div className="flex items-center gap-1.5 py-1 px-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: '300ms' }} />
                          </div>
                        ) : message.error ? (
                          /* Error Indicator */
                          <div className="flex items-start gap-2 text-red-400 text-xs font-medium py-1">
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                            <div>
                              <p className="font-semibold uppercase tracking-wider text-[10px] text-red-500">Service Alert</p>
                              <p className="mt-0.5 text-[#fca5a5]">{message.error}</p>
                            </div>
                          </div>
                        ) : (
                          /* Output Message Content formatted with Markdown */
                          <div className="markdown-body">
                            <Markdown>{message.text}</Markdown>
                          </div>
                        )}
                      </div>

                      {/* Timestamp labels & used model model label */}
                      <div className="flex items-center gap-2 mt-1.5 px-1.5 text-[10px] text-slate-500 font-mono">
                        <span>{message.timestamp}</span>
                        {!isUser && message.model && (
                          <>
                            <span>•</span>
                            <span className="text-indigo-400/80 bg-indigo-500/5 px-1.5 py-0.5 rounded border border-indigo-500/10">
                              {message.model}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* User Avatar */}
                    {isUser && (
                      <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-sm shrink-0 self-start shadow-sm text-indigo-400">
                        <User className="w-4.5 h-4.5" />
                      </div>
                    )}
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* INPUT AND ACTIONS TRAY */}
        {activeSession && (
          <div className="shrink-0 bg-[#070b13]/80 backdrop-blur-md border-t border-[#1a1f30] px-4 md:px-8 py-4">
            <div className="max-w-3xl mx-auto">
              
              {/* Image attachment thumbnail tray */}
              <AnimatePresence>
                {selectedImage && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="mb-3 flex items-center gap-3 bg-[#111624] border border-[#20293d] p-2 rounded-xl"
                  >
                    <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-[#2D3748]">
                      <img
                        src={selectedImage.base64}
                        alt="Selected payload upload"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-300">Ready to upload</p>
                      <p className="text-[10px] text-slate-500 font-mono">
                        {selectedImage.mimeType}
                      </p>
                    </div>
                    <button
                      onClick={removeSelectedImage}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800 transition cursor-pointer"
                      title="Remove image"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Message Typing Panel */}
              <div className="relative flex items-end gap-2 bg-[#101422] border border-[#1e2538] hover:border-slate-700/60 transition duration-150 rounded-2xl p-2 focus-within:ring-1 focus-within:ring-indigo-500 focus-within:border-indigo-500">
                {/* Hidden File Input */}
                <input
                  type="file"
                  accept="image/*"
                  ref={fileInputRef}
                  onChange={handleImageChange}
                  className="hidden"
                />

                {/* Attach Button */}
                <button
                  onClick={triggerImageUpload}
                  className={`p-2.5 rounded-xl cursor-pointer text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 active:bg-slate-800 transition shrink-0 ${
                    selectedImage ? "text-indigo-400 hover:text-indigo-300" : ""
                  }`}
                  title="Attach screenshot or photo"
                  id="btn-upload-trigger"
                >
                  <ImageIcon className="w-5 h-5" />
                </button>

                {/* Main typing area */}
                <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  placeholder={`Send a message to ${activePersona.name}... (Press Enter to send)`}
                  rows={1}
                  className="flex-1 bg-transparent border-0 text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:ring-0 py-2.5 resize-none max-h-24 font-sans leading-relaxed"
                  id="textarea-chat-input"
                />

                {/* Send Button */}
                <button
                  onClick={() => handleSendMessage()}
                  disabled={!inputText.trim() && !selectedImage}
                  className={`p-2.5 rounded-xl cursor-pointer shrink-0 transition ${
                    inputText.trim() || selectedImage
                      ? "bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white"
                      : "bg-[#111524] text-slate-600 cursor-not-allowed"
                  }`}
                  id="btn-chat-send"
                >
                  <Send className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* Tips / Info row */}
              <div className="flex items-center gap-1 text-[10px] text-slate-500 mt-2 px-1">
                <Info className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                <span>Shift + Enter is supported for paragraph breaks. Attached images are read automatically by Gemini.</span>
              </div>

            </div>
          </div>
        )}
      </>
    )}
      </div>
    </div>
  );
}
