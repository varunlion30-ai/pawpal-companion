import { useState, useEffect } from "react";
import { firebaseService } from "@/integrations/firebase/client";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface Conversation {
  id: string;
  title: string | null;
  created_at: string;
}

export function useAIConversation(userId: string | undefined) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  // Load conversations list
  useEffect(() => {
    if (!userId) return;
    
    const loadConversations = async () => {
      const { data, error } = await firebaseService
        .from("ai_conversations")
        .select("id, title, created_at")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false });

      if (!error && data) {
        setConversations(data);
        // Auto-select the most recent conversation
        if (data.length > 0 && !currentConversationId) {
          setCurrentConversationId(data[0].id);
        }
      }
      setLoading(false);
    };

    loadConversations();
  }, [userId]);

  // Load messages for current conversation
  useEffect(() => {
    if (!currentConversationId) {
      setMessages([]);
      return;
    }

    const loadMessages = async () => {
      const { data, error } = await firebaseService
        .from("ai_messages")
        .select("role, content")
        .eq("conversation_id", currentConversationId)
        .eq("user_id", userId)
        .order("created_at", { ascending: true });

      if (!error && data) {
        setMessages(data as Message[]);
      }
    };

    loadMessages();
  }, [currentConversationId, userId]);

  const createConversation = async (firstMessage: string): Promise<string | null> => {
    if (!userId) return null;

    const title = firstMessage.slice(0, 50) + (firstMessage.length > 50 ? "..." : "");
    
    const { data, error } = await firebaseService
      .from("ai_conversations")
      .insert({ user_id: userId, title })
      .select("id")
      .single();

    if (error || !data) {
      console.error("Error creating conversation:", error);
      return null;
    }

    setConversations((prev) => [{ id: data.id, title, created_at: new Date().toISOString() }, ...prev]);
    setCurrentConversationId(data.id);
    return data.id;
  };

  const saveMessage = async (conversationId: string, role: "user" | "assistant", content: string) => {
    if (!userId) return;
    const { error } = await firebaseService.from("ai_messages").insert({
      conversation_id: conversationId,
      user_id: userId,
      role,
      content,
    });

    if (error) throw error;

    // Update conversation timestamp
    await firebaseService
      .from("ai_conversations")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", conversationId)
      .eq("user_id", userId);
  };

  const deleteConversation = async (conversationId: string) => {
    const { error } = await firebaseService
      .from("ai_conversations")
      .delete()
      .eq("id", conversationId);

    if (!error) {
      setConversations((prev) => prev.filter((c) => c.id !== conversationId));
      if (currentConversationId === conversationId) {
        setCurrentConversationId(null);
        setMessages([]);
      }
    }
  };

  const deleteAllConversations = async () => {
    if (!userId) return;
    const { error } = await firebaseService
      .from("ai_conversations")
      .delete()
      .eq("user_id", userId);

    if (!error) {
      setConversations([]);
      setCurrentConversationId(null);
      setMessages([]);
    }
  };

  const clearConversation = async (conversationId: string) => {
    // Delete all messages from the conversation but keep the conversation
    const { error } = await firebaseService
      .from("ai_messages")
      .delete()
      .eq("conversation_id", conversationId)
      .eq("user_id", userId);

    if (!error) {
      setMessages([]);
    }
    return !error;
  };

  const startNewConversation = () => {
    setCurrentConversationId(null);
    setMessages([]);
  };

  const getCurrentConversationTitle = () => {
    if (!currentConversationId) return null;
    return conversations.find(c => c.id === currentConversationId)?.title || null;
  };

  return {
    conversations,
    currentConversationId,
    setCurrentConversationId,
    messages,
    setMessages,
    loading,
    createConversation,
    saveMessage,
    deleteConversation,
    deleteAllConversations,
    clearConversation,
    startNewConversation,
    getCurrentConversationTitle,
  };
}
