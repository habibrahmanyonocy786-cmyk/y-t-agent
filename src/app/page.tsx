"use client";

import Sidebar from "@/components/Sidebar";
import ChatArea from "@/components/ChatArea";
import { ChatProvider, useChat } from "@/contexts/ChatContext";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect, useState } from "react";

function ChatApp() {
  const { loadConversations } = useChat();
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      loadConversations();
    }
  }, [user]);

  return (
    <div className="flex h-screen">
      <Sidebar />
      <ChatArea />
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="flex h-screen items-center justify-center bg-zinc-950">
      <p className="text-sm text-zinc-500">Loading...</p>
    </div>
  );
}

function AuthenticatedApp() {
  return (
    <ChatProvider>
      <ChatApp />
    </ChatProvider>
  );
}

export default function Home() {
  const { user, loading } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || loading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <LoadingScreen />;
  }

  return <AuthenticatedApp />;
}
