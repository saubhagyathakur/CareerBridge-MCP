import { useState } from "react";
import api from "../services/api";

export default function InterviewCoach() {
  const [role, setRole] = useState("");
  const [level, setLevel] = useState("entry-level");
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!role.trim()) return;
    setLoading(true);
    setFeedback("");
    try {
      const res = await api.post("/ai/interview", { role, level, answer });
      setFeedback(res.data.feedback);
    } catch {
      setFeedback("Unable to contact Interview Coach.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page">
      <h1>AI Interview Coach</h1>
      <form onSubmit={handleSubmit} className="card form-card">
        <input
          value={role}
          onChange={(e) => setRole(e.target.value)}
          placeholder="Target role (e.g. MERN Stack Developer)"
          required
        />
        <select value={level} onChange={(e) => setLevel(e.target.value)}>
          <option value="internship">Internship</option>
          <option value="entry-level">Entry-level</option>
          <option value="mid-level">Mid-level</option>
        </select>
        <textarea
          rows={4}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="Optional: Paste your practice answer to get feedback, or leave blank to generate 5 interview questions."
        />
        <button type="submit" disabled={loading}>
          {loading ? "Generating..." : "Get Questions / Feedback"}
        </button>
      </form>
      {feedback && (
        <section className="card">
          <h2>Coach Response</h2>
          <pre className="coach-output">{feedback}</pre>
        </section>
      )}
    </main>
  );
}
