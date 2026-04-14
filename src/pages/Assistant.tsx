import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/useAuth";
import { useAIConversation } from "@/hooks/useAIConversation";
import { Navbar } from "@/components/layout/Navbar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PawIcon } from "@/components/icons/PawIcon";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  MessageCircle,
  Send,
  Bot,
  User,
  AlertTriangle,
  Sparkles,
  Plus,
  Trash2,
  MessageSquare,
  PanelLeftClose,
  PanelLeft,
  ZoomIn,
  ZoomOut,
  Menu,
  Maximize2,
  Minimize2,
  ArrowDown,
  Copy,
  Check,
  Pencil,
  Globe,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ExportChatHistory } from "@/components/ExportChatHistory";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const languageNames: Record<string, string> = {
  en: "English", es: "Español", fr: "Français", de: "Deutsch", pt: "Português",
  hi: "हिन्दी", bn: "বাংলা", ta: "தமிழ்", te: "తెలుగు", ja: "日本語",
  ko: "한국어", zh: "中文", ar: "العربية", it: "Italiano", ru: "Русский",
  nl: "Nederlands", sv: "Svenska", kn: "ಕನ್ನಡ",
};

const suggestedQuestions = [
  "What should I feed my puppy? 🐶",
  "How do I train my cat? 🐱",
  "My dog seems anxious, any tips?",
  "Best daily routine for a pet owner?",
  "How to stay motivated today? ✨",
  "Fun activities with my pet!",
];

function ConversationList({
  conversations,
  currentConversationId,
  setCurrentConversationId,
  startNewConversation,
  handleDeleteConversation,
  handleDeleteAllConversations,
  onSelectConversation,
  t,
}: {
  conversations: any[];
  currentConversationId: string | null;
  setCurrentConversationId: (id: string) => void;
  startNewConversation: () => void;
  handleDeleteConversation: (id: string) => void;
  handleDeleteAllConversations: () => void;
  onSelectConversation?: () => void;
  t: (key: string) => string;
}) {
  return (
    <>
      <div className="p-3 border-b space-y-2">
        <Button
          onClick={() => {
            startNewConversation();
            onSelectConversation?.();
          }}
          className="w-full"
          variant="outline"
          size="sm"
        >
          <Plus size={16} />
          {t("assistant.newChat")}
        </Button>
        {conversations.length > 0 && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="sm" className="w-full">
                <Trash2 size={14} />
                {t("assistant.deleteAll")}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("assistant.deleteAllTitle")}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t("assistant.deleteAllDescription")}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={handleDeleteAllConversations}
                >
                  {t("common.delete")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {conversations.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-4">
              {t("assistant.noConversations")}
            </p>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv.id}
                className={cn(
                  "group flex items-center gap-2 p-2 rounded-lg cursor-pointer hover:bg-muted transition-colors",
                  currentConversationId === conv.id && "bg-muted"
                )}
                onClick={() => {
                  setCurrentConversationId(conv.id);
                  onSelectConversation?.();
                }}
              >
                <MessageSquare size={14} className="shrink-0 text-muted-foreground" />
                <span className="text-sm truncate flex-1">
                  {conv.title || t("assistant.newChat")}
                </span>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Trash2 size={12} />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                    <AlertDialogHeader>
                      <AlertDialogTitle>{t("assistant.deleteConversation")}</AlertDialogTitle>
                      <AlertDialogDescription>
                        {t("assistant.deleteDescription")}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        onClick={() => handleDeleteConversation(conv.id)}
                      >
                        {t("common.delete")}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            ))
          )}
        </div>
      </ScrollArea>
    </>
  );
}

export default function Assistant() {
  const { t, i18n } = useTranslation();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const {
    conversations,
    currentConversationId,
    setCurrentConversationId,
    messages,
    setMessages,
    createConversation,
    saveMessage,
    deleteConversation,
    deleteAllConversations,
    clearConversation,
    startNewConversation,
    getCurrentConversationTitle,
  } = useAIConversation(user?.id);

  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [fontSize, setFontSize] = useState(14);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editText, setEditText] = useState("");

  const handleZoomIn = () => setFontSize(prev => Math.min(prev + 2, 24));
  const handleZoomOut = () => setFontSize(prev => Math.max(prev - 2, 10));

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleScroll = useCallback(() => {
    const container = chatContainerRef.current;
    if (!container) return;
    const { scrollTop, scrollHeight, clientHeight } = container;
    setShowScrollButton(scrollHeight - scrollTop - clientHeight > 100);
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleEditStart = (index: number, content: string) => {
    setEditingIndex(index);
    setEditText(content);
  };

  const handleEditSend = async () => {
    if (editingIndex === null || !editText.trim()) return;
    // Remove all messages from editingIndex onwards and resend
    const trimmedMessages = messages.slice(0, editingIndex);
    setMessages(trimmedMessages);
    setEditingIndex(null);
    
    const text = editText.trim();
    setEditText("");
    await handleSend(text);
  };

  const streamChat = async (userMessages: Message[], conversationId: string) => {
    const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/pet-assistant`;

    const resp = await fetch(CHAT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
      },
      body: JSON.stringify({ messages: userMessages, language: i18n.language }),
    });

    if (!resp.ok) {
      const errorData = await resp.json().catch(() => ({}));
      throw new Error(errorData.error || "Failed to get response");
    }

    if (!resp.body) throw new Error("No response body");

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let textBuffer = "";
    let assistantContent = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      textBuffer += decoder.decode(value, { stream: true });

      let newlineIndex: number;
      while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
        let line = textBuffer.slice(0, newlineIndex);
        textBuffer = textBuffer.slice(newlineIndex + 1);

        if (line.endsWith("\r")) line = line.slice(0, -1);
        if (line.startsWith(":") || line.trim() === "") continue;
        if (!line.startsWith("data: ")) continue;

        const jsonStr = line.slice(6).trim();
        if (jsonStr === "[DONE]") break;

        try {
          const parsed = JSON.parse(jsonStr);
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) {
            assistantContent += content;
            setMessages((prev) => {
              const last = prev[prev.length - 1];
              if (last?.role === "assistant") {
                return prev.map((m, i) =>
                  i === prev.length - 1 ? { ...m, content: assistantContent } : m
                );
              }
              return [...prev, { role: "assistant", content: assistantContent }];
            });
          }
        } catch {
          textBuffer = line + "\n" + textBuffer;
          break;
        }
      }
    }

    // Save assistant message to database
    if (assistantContent) {
      await saveMessage(conversationId, "assistant", assistantContent);
    }
  };

  const handleSend = async (messageText?: string) => {
    const text = messageText || input.trim();
    if (!text || isLoading) return;

    const userMessage: Message = { role: "user", content: text };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      let convId = currentConversationId;
      
      // Create new conversation if none exists
      if (!convId) {
        convId = await createConversation(text);
        if (!convId) throw new Error("Failed to create conversation");
      }

      // Save user message
      await saveMessage(convId, "user", text);

      await streamChat([...messages, userMessage], convId);
    } catch (error) {
      console.error("Chat error:", error);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "I'm sorry, I had trouble processing your request. Please try again! 🐾",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleDeleteConversation = async (convId: string) => {
    await deleteConversation(convId);
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <PawIcon className="text-primary animate-paw-bounce mx-auto mb-4" size={48} />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("bg-background flex flex-col", isFullscreen ? "fixed inset-0 z-50" : "min-h-screen")}>
      {!isFullscreen && <Navbar />}

      <main className={cn("flex-1 flex gap-4", isFullscreen ? "p-4 max-h-screen" : "container py-6 max-h-[calc(100vh-4rem)]")}>
        {/* Desktop Sidebar Toggle Button */}
        <Button
          variant="ghost"
          size="icon"
          className="hidden md:flex shrink-0 h-10 w-10"
          onClick={() => setSidebarOpen(!sidebarOpen)}
        >
          {sidebarOpen ? <PanelLeftClose size={20} /> : <PanelLeft size={20} />}
        </Button>

        {/* Desktop Sidebar - Conversation History */}
        {sidebarOpen && (
          <Card className="w-64 shrink-0 hidden md:flex flex-col">
            <ConversationList
              conversations={conversations}
              currentConversationId={currentConversationId}
              setCurrentConversationId={setCurrentConversationId}
              startNewConversation={startNewConversation}
              handleDeleteConversation={handleDeleteConversation}
              handleDeleteAllConversations={deleteAllConversations}
              t={t}
            />
          </Card>
        )}

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Mobile Menu Button */}
              <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="md:hidden">
                    <Menu size={20} />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-80 p-0">
                  <SheetHeader className="p-4 border-b">
                    <SheetTitle className="flex items-center gap-2">
                      <MessageCircle className="text-primary" size={20} />
                      {t("assistant.conversations")}
                    </SheetTitle>
                  </SheetHeader>
                  <div className="flex flex-col h-[calc(100vh-80px)]">
                    <ConversationList
                      conversations={conversations}
                      currentConversationId={currentConversationId}
                      setCurrentConversationId={setCurrentConversationId}
                      startNewConversation={startNewConversation}
                      handleDeleteConversation={handleDeleteConversation}
                      handleDeleteAllConversations={deleteAllConversations}
                      onSelectConversation={() => setMobileSheetOpen(false)}
                      t={t}
                    />
                  </div>
                </SheetContent>
              </Sheet>

              <div>
                <h1 className="text-2xl font-bold font-quicksand flex items-center gap-2">
                  <MessageCircle className="text-primary hidden sm:block" size={28} />
                  {t("assistant.title")}
                </h1>
                <p className="text-muted-foreground text-sm hidden sm:block">
                  {t("assistant.subtitle")}
                </p>
              </div>
              <Badge variant="secondary" className="hidden sm:flex items-center gap-1 text-xs">
                <Globe size={12} />
                {languageNames[i18n.language] || i18n.language}
              </Badge>
            </div>

            <div className="flex items-center gap-2">
              {/* Export Chat */}
              <ExportChatHistory 
                messages={messages} 
                conversationTitle={getCurrentConversationTitle()}
              />

              {/* Zoom Controls */}
              <div className="hidden sm:flex items-center gap-1 border rounded-lg p-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={handleZoomOut}
                  disabled={fontSize <= 10}
                >
                  <ZoomOut size={14} />
                </Button>
                <span className="text-xs w-8 text-center">{fontSize}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={handleZoomIn}
                  disabled={fontSize >= 24}
                >
                  <ZoomIn size={14} />
                </Button>
              </div>

              {/* Fullscreen / Minimize */}
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setIsFullscreen(!isFullscreen)}
              >
                {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              </Button>

              <Button
                onClick={startNewConversation}
                variant="outline"
                size="sm"
                className="md:hidden"
              >
                <Plus size={16} />
              </Button>
            </div>
          </div>

          {/* Disclaimer */}
          <Card className="mb-4 border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-900">
            <CardContent className="p-3 flex items-start gap-3">
              <AlertTriangle className="text-amber-600 shrink-0 mt-0.5" size={18} />
              <p className="text-xs text-amber-800 dark:text-amber-200">
                <strong>Disclaimer:</strong> {t("assistant.disclaimer")}
              </p>
            </CardContent>
          </Card>

          {/* Chat Area */}
          <Card className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <CardContent className="flex-1 flex flex-col p-4 overflow-hidden">
              {/* Messages */}
              <div className="flex-1 overflow-y-auto space-y-4 pr-2 relative" ref={chatContainerRef} onScroll={handleScroll}>
                {messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center py-8">
                    <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                      <Bot className="text-primary" size={40} />
                    </div>
                    <h3 className="text-lg font-semibold mb-2">{t("assistant.greeting")}</h3>
                    <p className="text-muted-foreground text-sm mb-2 max-w-md">
                      {t("assistant.greetingSubtitle")}
                    </p>
                    <p className="text-xs text-muted-foreground/70 mb-6">
                      {t("assistant.autoSave")}
                    </p>

                    {/* Suggested Questions */}
                    <div className="w-full max-w-lg">
                      <p className="text-xs text-muted-foreground mb-3 flex items-center justify-center gap-1">
                        <Sparkles size={12} />
                        {t("assistant.tryAsking")}
                      </p>
                      <div className="flex flex-wrap gap-2 justify-center">
                        {suggestedQuestions.map((question, i) => (
                          <Button
                            key={i}
                            variant="outline"
                            size="sm"
                            className="text-xs"
                            onClick={() => handleSend(question)}
                          >
                            {question}
                          </Button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  messages.map((message, i) => (
                    <div
                      key={i}
                      className={cn(
                        "group/msg flex gap-3 animate-fade-in-up",
                        message.role === "user" ? "justify-end" : "justify-start"
                      )}
                    >
                      {message.role === "assistant" && (
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <Bot className="text-primary" size={16} />
                        </div>
                      )}
                      <div className="flex flex-col gap-1 max-w-[80%]">
                        {editingIndex === i ? (
                          <div className="space-y-2">
                            <Textarea
                              value={editText}
                              onChange={(e) => setEditText(e.target.value)}
                              className="min-h-[60px] resize-none"
                              onKeyDown={(e) => {
                                if (e.key === "Enter" && !e.shiftKey) {
                                  e.preventDefault();
                                  handleEditSend();
                                }
                              }}
                            />
                            <div className="flex gap-1">
                              <Button size="sm" onClick={handleEditSend} className="text-xs h-7">
                                <Send size={12} />
                                {t("assistant.editAndResend")}
                              </Button>
                              <Button size="sm" variant="ghost" onClick={() => setEditingIndex(null)} className="text-xs h-7">
                                {t("common.cancel")}
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div
                            className={cn(
                              "rounded-2xl px-4 py-3",
                              message.role === "user"
                                ? "bg-primary text-primary-foreground"
                                : "bg-muted"
                            )}
                          >
                            <p className="whitespace-pre-wrap" style={{ fontSize: `${fontSize}px` }}>{message.content}</p>
                          </div>
                        )}
                        {editingIndex !== i && (
                          <div className="flex gap-0.5 opacity-0 group-hover/msg:opacity-100 transition-opacity">
                            <TooltipProvider delayDuration={300}>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-6 w-6"
                                    onClick={() => handleCopy(message.content, i)}
                                  >
                                    {copiedIndex === i ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent side="bottom" className="text-xs">
                                  {copiedIndex === i ? t("assistant.copied") : t("assistant.copy")}
                                </TooltipContent>
                              </Tooltip>
                              {message.role === "user" && (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-6 w-6"
                                      onClick={() => handleEditStart(i, message.content)}
                                    >
                                      <Pencil size={12} />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent side="bottom" className="text-xs">
                                    {t("assistant.editMessage")}
                                  </TooltipContent>
                                </Tooltip>
                              )}
                            </TooltipProvider>
                          </div>
                        )}
                      </div>
                      {message.role === "user" && (
                        <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center shrink-0">
                          <User className="text-secondary-foreground" size={16} />
                        </div>
                      )}
                    </div>
                  ))
                )}
                {isLoading && messages[messages.length - 1]?.role !== "assistant" && (
                  <div className="flex gap-3 justify-start animate-fade-in-up">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <Bot className="text-primary" size={16} />
                    </div>
                    <div className="bg-muted rounded-2xl px-4 py-3">
                      <div className="flex gap-1">
                        <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                        <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                        <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
                <AnimatePresence>
                  {showScrollButton && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.8, y: 10 }}
                      transition={{ duration: 0.2, ease: "easeOut" }}
                      className="sticky bottom-2 flex justify-center z-10"
                    >
                      <Button
                        onClick={scrollToBottom}
                        size="icon"
                        className="rounded-full h-9 w-9 shadow-lg opacity-90 hover:opacity-100"
                      >
                        <ArrowDown size={16} />
                      </Button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Input Area */}
              <div className="mt-4 flex gap-2">
                <Textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about pet care, diet, behavior..."
                  className="min-h-[48px] max-h-[120px] resize-none"
                  disabled={isLoading}
                />
                <Button
                  onClick={() => handleSend()}
                  disabled={!input.trim() || isLoading}
                  className="h-12 w-12 shrink-0"
                >
                  <Send size={18} />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
