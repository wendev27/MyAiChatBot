"use client";

import React, { useState, useEffect, useRef } from "react";

type Message = {
  role: "user" | "assistant";
  content: string;
};

export default function ChatBox() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom whenever messages update
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: "user", content: input.trim() };
    const updatedMessages = [...messages, userMessage];

    setMessages(updatedMessages);
    setInput("");
    setIsLoading(true);

    try {
      // Call your API route
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ messages: updatedMessages }), // Send updated messages
      });

      if (!response.ok) {
        throw new Error(`Network response was not ok: ${response.statusText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("No response body");
      }

      const decoder = new TextDecoder();
      let assistantReply = "";

      // Add empty assistant message initially for streaming content
      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        assistantReply += chunk;

        setMessages((prev) => {
          const lastMsg = prev[prev.length - 1];
          if (lastMsg?.role === "assistant") {
            // Replace last assistant message with updated content
            return [
              ...prev.slice(0, -1),
              { role: "assistant", content: assistantReply },
            ];
          }
          // Fallback, just append
          return [...prev, { role: "assistant", content: assistantReply }];
        });
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, there was an error. Please try again.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 600, margin: "auto", padding: 20 }}>
      <div
        style={{
          border: "1px solid #ccc",
          minHeight: 300,
          padding: 10,
          overflowY: "auto",
          backgroundColor: "#fafafa",
          borderRadius: 8,
        }}
      >
        {messages.map((msg, i) => (
          <div
            key={i}
            style={{
              marginBottom: 10,
              textAlign: msg.role === "user" ? "right" : "left",
            }}
          >
            <strong className="text-black">
              {msg.role === "user" ? "You" : "Assistant"}:
            </strong>{" "}
            <span
              style={{
                whiteSpace: "pre-wrap",
                backgroundColor: msg.role === "user" ? "#d1e7dd" : "#e2e3e5",
                padding: "6px 12px",
                borderRadius: 8,
                display: "inline-block",
                maxWidth: "80%",
                color: "black",
              }}
            >
              {msg.content}
            </span>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <textarea
        rows={3}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        disabled={isLoading}
        style={{
          width: "100%",
          marginTop: 10,
          resize: "vertical",
          padding: 10,
          fontSize: 16,
          borderRadius: 6,
          borderColor: "#ccc",
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
          }
        }}
        placeholder="Type your message here..."
      />

      <button
        onClick={sendMessage}
        disabled={isLoading}
        style={{
          marginTop: 10,
          padding: "10px 20px",
          fontSize: 16,
          borderRadius: 6,
          backgroundColor: isLoading ? "#ccc" : "#0070f3",
          color: "white",
          border: "none",
          cursor: isLoading ? "not-allowed" : "pointer",
          transition: "background-color 0.2s",
        }}
      >
        {isLoading ? "Loading..." : "Send"}
      </button>
    </div>
  );
}
