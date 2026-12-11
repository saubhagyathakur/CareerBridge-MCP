import { useState } from "react";
import { Send, Bot, User } from "lucide-react";
import api from "../services/api";

const suggestions = [
  "Find jobs matching my skills and explain my skill gaps.",
  "Show my saved resumes.",
  "What is the status of my applications?",
  "Recommend a learning roadmap for becoming a backend developer."
];

export default function AIChat() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hello! I'm CareerBridge AI, connected to your profile, resumes, applications, and job listings via MCP. How can I help your career today?"
    }
  ]);
  const [loading, setLoading] = useState(false);

  async function sendQuestion(textToSend) {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setMessages((old) => [...old, { role: "user", text: trimmed }]);
    setQuestion("");
    setLoading(true);

    try {
      const response = await api.post("/ai/chat", { question: trimmed });
      setMessages((old) => [
        ...old,
        { role: "assistant", text: response.data.answer }
      ]);
    } catch {
      setMessages((old) => [
        ...old,
        { role: "assistant", text: "Unable to contact CareerBridge AI." }
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    sendQuestion(question);
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">CareerBridge AI Assistant</h1>
        <p className="text-sm text-slate-600">
          Ask career questions backed by real database tools over Model Context Protocol (MCP).
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {suggestions.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => sendQuestion(item)}
            className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
          >
            {item}
          </button>
        ))}
      </div>

      <div className="min-h-[400px] space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {message.role === "assistant" && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white">
                <Bot className="h-4 w-4" />
              </div>
            )}
            <div
              className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm ${
                message.role === "user"
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-800"
              }`}
            >
              {message.text}
            </div>
            {message.role === "user" && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700">
                <User className="h-4 w-4" />
              </div>
            )}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about jobs, skills, resumes, or career planning..."
          className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm focus:border-indigo-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          <Send className="h-4 w-4" />
          {loading ? "Thinking..." : "Send"}
        </button>
      </form>
    </div>
  );
}
