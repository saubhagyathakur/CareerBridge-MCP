import { useState } from "react";
import { Mic, Sparkles } from "lucide-react";
import api from "../services/api";

export default function InterviewCoach() {
  const [role, setRole] = useState("MERN Stack Developer");
  const [skills, setSkills] = useState("React, Node.js, MongoDB");
  const [questions, setQuestions] = useState("");
  const [practiceQuestion, setPracticeQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);

  async function generateQuestions(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post("/ai/interview", {
        role,
        skills: skills.split(",").map((s) => s.trim()).filter(Boolean)
      });
      setQuestions(res.data.result);
    } finally {
      setLoading(false);
    }
  }

  async function evaluateAnswer(e) {
    e.preventDefault();
    if (!answer.trim()) return;
    setLoading(true);
    try {
      const res = await api.post("/ai/interview", {
        role,
        question: practiceQuestion || "Tell me about your strongest project.",
        answer
      });
      setFeedback(res.data.result);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">AI Interview Coach</h1>
        <p className="text-sm text-slate-600">
          Generate role-specific interview questions and get structured feedback on your answers.
        </p>
      </div>

      <form onSubmit={generateQuestions} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">Target Role</label>
            <input
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Focus Skills</label>
            <input
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Sparkles className="h-4 w-4" />
          Generate Interview Questions
        </button>

        {questions && (
          <pre className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm text-slate-800">
            {questions}
          </pre>
        )}
      </form>

      <form onSubmit={evaluateAnswer} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
          <Mic className="h-5 w-5 text-indigo-600" />
          Practice & Get Feedback
        </h2>
        <input
          value={practiceQuestion}
          onChange={(e) => setPracticeQuestion(e.target.value)}
          placeholder="Paste a question you want to answer..."
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
        />
        <textarea
          rows={4}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="Type your interview answer here..."
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Evaluate My Answer
        </button>

        {feedback && (
          <pre className="whitespace-pre-wrap rounded-xl bg-indigo-50 p-4 text-sm text-indigo-950">
            {feedback}
          </pre>
        )}
      </form>
    </div>
  );
}
