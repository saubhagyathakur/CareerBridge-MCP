import { useState, type FormEvent } from 'react';
import { CheckCircle2, Send, Trash2, Wrench } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { UserAvatar } from './UserAvatar';
import type { GuidanceMessage } from '../types';

interface GuidanceViewProps {
  token: string | null;
  targetRole: string;
  skills: string[];
  messages: GuidanceMessage[];
  onMessagesChange: (messages: GuidanceMessage[]) => void;
}

const QUICK_PROMPTS = [
  'What is my biggest skill gap for this target role and how do I close it in 4 weeks?',
  'Which open internships best match my current stack right now?',
  'How should I structure my capstone project to stand out to technical recruiters?',
  'Give me a focused interview prep plan covering data structures and system design.',
];

export function GuidanceView({
  token,
  targetRole,
  skills,
  messages,
  onMessagesChange,
}: GuidanceViewProps) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastMcpPreview, setLastMcpPreview] = useState('');

  async function sendQuestion(questionText: string) {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    setError('');
    setLoading(true);
    setInput('');

    const userMsg: GuidanceMessage = {
      id: `local_${Date.now()}`,
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    onMessagesChange(nextHistory);

    try {
      const res = await apiRequest<{
        reply: string;
        actionItems: string[];
        mcpToolsUsed: string[];
        mcpContextPreview: string;
      }>('/api/ai/guidance', {
        method: 'POST',
        token,
        body: {
          message: trimmed,
          targetRole,
          skills,
          history: messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        },
      });

      const assistantMsg: GuidanceMessage = {
        id: `local_ai_${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        actionItems: res.actionItems,
        mcpToolsUsed: res.mcpToolsUsed,
        createdAt: new Date().toISOString(),
      };
      onMessagesChange([...nextHistory, assistantMsg]);
      setLastMcpPreview(res.mcpContextPreview || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI career strategist.');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void sendQuestion(input);
  }

  async function handleClear() {
    setError('');
    setLastMcpPreview('');
    if (token) {
      try {
        await apiRequest('/api/guidance/history', { method: 'DELETE', token });
      } catch {
        // ignore if empty
      }
    }
    onMessagesChange([]);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Chat Column */}
      <div className="lg:col-span-8 rounded-xl bg-white border border-slate-200 flex flex-col min-h-[620px]">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <UserAvatar
              src="/src/assets/images/avatar_career_strategist_1796722506147.jpg"
              alt="Engineering career mentor portrait"
              sizeClass="h-10 w-10"
            />
            <div>
              <h2 className="text-base font-semibold text-slate-900">AI Career Strategist</h2>
              <p className="text-xs text-slate-500">
                Grounded in live MCP tools · Target: {targetRole}
              </p>
            </div>
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear Thread</span>
            </button>
          )}
        </div>

        <div className="flex-1 p-6 space-y-5 overflow-y-auto max-h-[520px]">
          {messages.length === 0 ? (
            <div className="py-8 max-w-xl">
              <h3 className="text-base font-semibold text-slate-900">
                Ask for tailored role advice, roadmap planning, or internship strategy
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                Every prompt automatically queries relevant Model Context Protocol tools on the
                server so guidance reflects your actual skill inventory and open internship catalog.
              </p>
              <div className="mt-5 grid grid-cols-1 gap-2">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendQuestion(q)}
                    className="text-left rounded-lg border border-slate-200 px-4 py-3 text-sm text-slate-700 hover:border-blue-300 hover:bg-blue-50/40 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-50 border border-slate-200 text-slate-800'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{msg.content}</div>

                  {msg.actionItems && msg.actionItems.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-slate-200 space-y-1.5">
                      <p className="text-xs font-semibold text-slate-900">Recommended Next Steps</p>
                      {msg.actionItems.map((item) => (
                        <div key={item} className="flex items-start gap-2 text-xs text-slate-700">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {msg.mcpToolsUsed && msg.mcpToolsUsed.length > 0 && (
                    <div className="mt-3 pt-2 border-t border-slate-200/80 flex items-center gap-2 text-[11px] font-mono text-slate-500">
                      <Wrench className="h-3 w-3" />
                      <span>MCP tools invoked: {msg.mcpToolsUsed.join(' · ')}</span>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-xs text-slate-600 max-w-xs">
              Querying MCP server tools and synthesizing guidance...
            </div>
          )}
        </div>

        {error && (
          <div className="mx-6 mb-3 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-4 border-t border-slate-200 flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about skill gaps, resume projects, or interview prep..."
            className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="h-4 w-4" />
            <span>Send</span>
          </button>
        </form>
      </div>

      {/* Right Context Sidebar */}
      <aside className="lg:col-span-4 space-y-4">
        <div className="rounded-xl bg-white border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900">Active Mentorship Context</h3>
          <dl className="mt-3 space-y-2.5 text-xs">
            <div>
              <dt className="text-slate-500">Target Role</dt>
              <dd className="font-medium text-slate-900 mt-0.5">{targetRole}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Declared Skills</dt>
              <dd className="text-slate-700 mt-0.5 leading-relaxed">
                {skills.length > 0 ? skills.join(' · ') : 'No skills configured yet'}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900">Live MCP Grounding Trace</h3>
          <p className="text-xs text-slate-500 mt-1">
            Structured tool payload sent to the AI mentor on your latest turn.
          </p>
          {lastMcpPreview ? (
            <pre className="mt-3 max-h-72 overflow-auto rounded-lg bg-slate-900 p-3 text-[11px] font-mono text-slate-100 leading-relaxed">
              {lastMcpPreview}
            </pre>
          ) : (
            <p className="mt-3 text-xs text-slate-500">
              Send a message to inspect the live MCP tool outputs injected into the strategist context.
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}
