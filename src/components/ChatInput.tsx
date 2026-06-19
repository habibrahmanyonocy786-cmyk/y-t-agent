"use client";

import { useState } from "react";
import { useChat } from "@/contexts/ChatContext";

export default function ChatInput() {
  const [input, setInput] = useState("");
  const { sendMessage, state } = useChat();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || state.isStreaming) return;
    setInput("");
    sendMessage(trimmed);
  };

  return (
    <div className="border-t border-zinc-700 bg-zinc-900 p-4">
      <form onSubmit={handleSubmit} className="mx-auto flex max-w-3xl gap-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Send a message..."
          disabled={state.isStreaming}
          className="flex-1 rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition-colors focus:border-zinc-500 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!input.trim() || state.isStreaming}
          className="rounded-lg bg-zinc-100 px-4 py-3 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-300 disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </div>
  );
}
