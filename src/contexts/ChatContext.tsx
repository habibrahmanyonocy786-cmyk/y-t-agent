"use client";

import {
  createContext,
  useContext,
  useReducer,
  useCallback,
  type ReactNode,
} from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "./AuthContext";

export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

export type Conversation = {
  id: string;
  title: string;
  created_at: string;
};

type ChatState = {
  conversations: Conversation[];
  activeConversationId: string | null;
  messages: Message[];
  streamingContent: string;
  isStreaming: boolean;
  loadingConversations: boolean;
  loadingMessages: boolean;
  error: string | null;
};

type ChatAction =
  | { type: "SET_CONVERSATIONS"; payload: Conversation[] }
  | { type: "SET_ACTIVE_CONVERSATION"; payload: string }
  | { type: "SET_MESSAGES"; payload: Message[] }
  | { type: "ADD_MESSAGE"; payload: Message }
  | { type: "START_STREAMING" }
  | { type: "APPEND_STREAM"; payload: string }
  | { type: "STOP_STREAMING" }
  | { type: "SET_LOADING_CONVERSATIONS"; payload: boolean }
  | { type: "SET_LOADING_MESSAGES"; payload: boolean }
  | { type: "SET_ERROR"; payload: string | null }
  | { type: "ADD_CONVERSATION"; payload: Conversation };

const initialState: ChatState = {
  conversations: [],
  activeConversationId: null,
  messages: [],
  streamingContent: "",
  isStreaming: false,
  loadingConversations: true,
  loadingMessages: false,
  error: null,
};

function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case "SET_CONVERSATIONS":
      return { ...state, conversations: action.payload };
    case "SET_ACTIVE_CONVERSATION":
      return { ...state, activeConversationId: action.payload };
    case "SET_MESSAGES":
      return { ...state, messages: action.payload };
    case "ADD_MESSAGE":
      return { ...state, messages: [...state.messages, action.payload] };
    case "START_STREAMING":
      return { ...state, isStreaming: true, streamingContent: "" };
    case "APPEND_STREAM":
      return {
        ...state,
        streamingContent: state.streamingContent + action.payload,
      };
    case "STOP_STREAMING":
      return { ...state, isStreaming: false, streamingContent: "" };
    case "SET_LOADING_CONVERSATIONS":
      return { ...state, loadingConversations: action.payload };
    case "SET_LOADING_MESSAGES":
      return { ...state, loadingMessages: action.payload };
    case "SET_ERROR":
      return { ...state, error: action.payload };
    case "ADD_CONVERSATION":
      return {
        ...state,
        conversations: [action.payload, ...state.conversations],
      };
    default:
      return state;
  }
}

type ChatContextType = {
  state: ChatState;
  dispatch: React.Dispatch<ChatAction>;
  loadConversations: () => Promise<void>;
  loadMessages: (conversationId: string) => Promise<void>;
  sendMessage: (content: string) => Promise<void>;
  newConversation: () => void;
  deleteConversation: (id: string) => Promise<void>;
};

const ChatContext = createContext<ChatContextType | null>(null);

export function ChatProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(chatReducer, initialState);
  const { user } = useAuth();
  const supabase = createClient();

  const loadConversations = useCallback(async () => {
    if (!user) return;
    dispatch({ type: "SET_LOADING_CONVERSATIONS", payload: true });
    const { data } = await supabase
      .from("conversations")
      .select("id, title, created_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false });

    if (data) {
      dispatch({ type: "SET_CONVERSATIONS", payload: data });
    }
    dispatch({ type: "SET_LOADING_CONVERSATIONS", payload: false });
  }, [user]);

  const loadMessages = useCallback(async (conversationId: string) => {
    dispatch({ type: "SET_ACTIVE_CONVERSATION", payload: conversationId });
    dispatch({ type: "SET_LOADING_MESSAGES", payload: true });
    const { data } = await supabase
      .from("messages")
      .select("id, role, content, created_at")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });

    if (data) {
      dispatch({ type: "SET_MESSAGES", payload: data });
    }
    dispatch({ type: "SET_LOADING_MESSAGES", payload: false });
  }, []);

  const sendMessage = useCallback(
    async (content: string) => {
      if (!user || state.isStreaming) return;

      let conversationId = state.activeConversationId;

      if (!conversationId) {
        const title =
          content.length > 50 ? content.slice(0, 50) + "..." : content;
        const { data: conv } = await supabase
          .from("conversations")
          .insert({ user_id: user.id, title })
          .select()
          .single();

        if (conv) {
          conversationId = conv.id;
          dispatch({ type: "SET_ACTIVE_CONVERSATION", payload: conv.id });
          dispatch({ type: "ADD_CONVERSATION", payload: conv });
        } else {
          return;
        }
      }

      const tempId = crypto.randomUUID();
      const userMessage: Message = {
        id: tempId,
        role: "user",
        content,
      };
      dispatch({ type: "ADD_MESSAGE", payload: userMessage });

      await supabase.from("messages").insert({
        id: tempId,
        conversation_id: conversationId,
        role: "user",
        content,
      });

      dispatch({ type: "START_STREAMING" });

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: content,
            conversationId,
            history: [...state.messages, userMessage].map((m) => ({
              role: m.role,
              content: m.content,
            })),
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to get response");
        }

        const reader = response.body?.getReader();
        if (!reader) throw new Error("No reader");

        const decoder = new TextDecoder();
        let fullContent = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const data = line.slice(6);
              if (data === "[DONE]") continue;
              fullContent += data;
              dispatch({ type: "APPEND_STREAM", payload: data });
            }
          }
        }

        const assistantId = crypto.randomUUID();
        const assistantMessage: Message = {
          id: assistantId,
          role: "assistant",
          content: fullContent,
        };
        dispatch({ type: "ADD_MESSAGE", payload: assistantMessage });

        await supabase.from("messages").insert({
          id: assistantId,
          conversation_id: conversationId,
          role: "assistant",
          content: fullContent,
        });
      } catch (err) {
        dispatch({
          type: "SET_ERROR",
          payload: err instanceof Error ? err.message : "Something went wrong",
        });
      } finally {
        dispatch({ type: "STOP_STREAMING" });
        loadConversations();
      }
    },
    [user, state.activeConversationId, state.messages, state.isStreaming]
  );

  const newConversation = useCallback(() => {
    dispatch({ type: "SET_ACTIVE_CONVERSATION", payload: null as any });
    dispatch({ type: "SET_MESSAGES", payload: [] });
  }, []);

  const deleteConversation = useCallback(
    async (id: string) => {
      await supabase.from("conversations").delete().eq("id", id);
      dispatch({
        type: "SET_CONVERSATIONS",
        payload: state.conversations.filter((c) => c.id !== id),
      });
      if (state.activeConversationId === id) {
        dispatch({ type: "SET_ACTIVE_CONVERSATION", payload: null as any });
        dispatch({ type: "SET_MESSAGES", payload: [] });
      }
    },
    [state.conversations, state.activeConversationId]
  );

  return (
    <ChatContext.Provider
      value={{
        state,
        dispatch,
        loadConversations,
        loadMessages,
        sendMessage,
        newConversation,
        deleteConversation,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChat must be used within ChatProvider");
  return ctx;
}
