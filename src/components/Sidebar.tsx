"use client";

import { useChat } from "@/contexts/ChatContext";
import { useAuth } from "@/contexts/AuthContext";

export default function Sidebar() {
  const { state, loadMessages, newConversation, deleteConversation } =
    useChat();
  const { signOut } = useAuth();

  return (
    <aside className="flex w-[260px] flex-col bg-zinc-900">
      <div className="border-b border-zinc-700 p-4">
        <button
          onClick={newConversation}
          className="w-full rounded-lg border border-zinc-600 px-4 py-2.5 text-sm text-zinc-300 transition-colors hover:bg-zinc-800"
        >
          + New Chat
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-2">
        {state.loadingConversations ? (
          <p className="px-2 text-sm text-zinc-500">Loading...</p>
        ) : state.conversations.length === 0 ? (
          <p className="px-2 text-sm text-zinc-500">No conversations yet</p>
        ) : (
          <ul className="space-y-1">
            {state.conversations.map((conv) => (
              <li key={conv.id}>
                <button
                  onClick={() => loadMessages(conv.id)}
                  className={`w-full truncate rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                    state.activeConversationId === conv.id
                      ? "bg-zinc-700 text-zinc-100"
                      : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
                  }`}
                >
                  {conv.title}
                </button>
              </li>
            ))}
          </ul>
        )}
      </nav>

      <div className="border-t border-zinc-700 p-4">
        <button
          onClick={signOut}
          className="w-full rounded-lg px-3 py-2 text-left text-sm text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
        >
          Sign Out
        </button>
      </div>
    </aside>
  );
}
