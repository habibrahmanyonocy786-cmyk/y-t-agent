"use client";

import { useChat } from "@/contexts/ChatContext";
import { useAuth } from "@/contexts/AuthContext";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useEffect, useRef } from "react";
import ChatInput from "@/components/ChatInput";

function UserBubble({ content }: { content: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[75%] rounded-2xl bg-zinc-700 px-4 py-2.5">
        <p className="whitespace-pre-wrap text-sm text-zinc-100">{content}</p>
      </div>
    </div>
  );
}

function AICard({ content }: { content: string }) {
  return (
    <div className="prose prose-invert max-w-none text-sm leading-relaxed text-zinc-200">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
    </div>
  );
}

export default function ChatArea() {
  const { state } = useChat();
  const { user } = useAuth();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [state.messages, state.streamingContent]);

  return (
    <div className="flex flex-1 flex-col bg-zinc-950">
      {state.activeConversationId || state.messages.length > 0 ? (
        <>
          <div className="flex-1 overflow-y-auto px-4 py-6">
            <div className="mx-auto max-w-3xl space-y-6">
              {state.messages.map((msg) =>
                msg.role === "user" ? (
                  <UserBubble key={msg.id} content={msg.content} />
                ) : (
                  <AICard key={msg.id} content={msg.content} />
                )
              )}

              {state.isStreaming && (
                <AICard content={state.streamingContent} />
              )}
            </div>
            <div ref={bottomRef} />
          </div>
          <ChatInput />
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center px-4">
          <div className="text-center">
            <h1 className="text-3xl font-semibold text-zinc-100">
              YonocyChat
            </h1>
            <p className="mt-2 text-sm text-zinc-500">
              AI Agent Workflows & Database Solutions
            </p>
            <div className="mt-8 mx-auto max-w-3xl">
              <ChatInput />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
