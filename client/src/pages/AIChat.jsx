import { useState } from "react";
import api from "../services/api";

export default function AIChat() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  async function sendMessage(e) {
    e.preventDefault();
    if (!question.trim() || loading) return;
    const currentQuestion = question;
    setMessages((old) => [...old, { role: "user", text: currentQuestion }]);
    setQuestion("");
    setLoading(true);
    try {
      const response = await api.post("/ai/chat", {
        question: currentQuestion
      });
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

  return (
    <main className="chat-container">
      <h1>CareerBridge AI</h1>
      <p className="muted">
        Powered by OpenAI Responses API & CareerBridge MCP Server
      </p>
      <div className="messages">
        {messages.length === 0 && (
          <p className="muted">
            Try asking: &ldquo;Find jobs matching my skills and explain my skill
            gaps.&rdquo;
          </p>
        )}
        {messages.map((message, index) => (
          <div key={index} className={message.role}>
            <strong>{message.role}:</strong>
            <p>{message.text}</p>
          </div>
        ))}
      </div>
      <form onSubmit={sendMessage} className="search-bar">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about jobs, skills or career..."
        />
        <button disabled={loading}>
          {loading ? "Thinking..." : "Send"}
        </button>
      </form>
    </main>
  );
}
