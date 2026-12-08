import { useMemo, useState } from 'react';
import { Bookmark, CheckCircle2, Search, Sparkles } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type {
  InternshipListing,
  InternshipMatchAIItem,
  TrackedInternship,
} from '../types';

interface InternshipMatcherViewProps {
  token: string | null;
  targetRole: string;
  skills: string[];
  resumeSummary: string;
  internships: InternshipListing[];
  tracked: TrackedInternship[];
  onTrackedChange: (tracked: TrackedInternship[]) => void;
  onOpenAuth: () => void;
}

export function InternshipMatcherView({
  token,
  targetRole,
  skills,
  resumeSummary,
  internships,
  tracked,
  onTrackedChange,
  onOpenAuth,
}: InternshipMatcherViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [trackFilter, setTrackFilter] = useState('All');
  const [modeFilter, setModeFilter] = useState('All');
  const [selectedId, setSelectedId] = useState<string>(internships[0]?.id ?? '');
  const [aiMatches, setAiMatches] = useState<Record<string, InternshipMatchAIItem>>({});
  const [scoring, setScoring] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const tracks = useMemo(() => {
    const set = new Set(internships.map((i) => i.track));
    return ['All', ...Array.from(set)];
  }, [internships]);

  const normSkills = useMemo(() => skills.map((s) => s.toLowerCase().trim()), [skills]);

  const enrichedListings = useMemo(() => {
    return internships
      .map((item) => {
        const ai = aiMatches[item.id];
        if (ai) {
          return { ...item, score: ai.matchScore, ai };
        }
        const reqHits = item.requiredSkills.filter((req) =>
          normSkills.some((u) => req.toLowerCase().includes(u) || u.includes(req.toLowerCase())),
        );
        const prefHits = item.preferredSkills.filter((pref) =>
          normSkills.some((u) => pref.toLowerCase().includes(u) || u.includes(pref.toLowerCase())),
        );
        const denom = item.requiredSkills.length * 2 + item.preferredSkills.length;
        const score = denom > 0 ? Math.round(((reqHits.length * 2 + prefHits.length) / denom) * 100) : 50;
        return { ...item, score, ai: undefined };
      })
      .filter((item) => {
        const matchesTrack = trackFilter === 'All' || item.track === trackFilter;
        const matchesMode = modeFilter === 'All' || item.workMode === modeFilter;
        const q = searchQuery.trim().toLowerCase();
        const matchesQuery =
          !q ||
          item.title.toLowerCase().includes(q) ||
          item.company.toLowerCase().includes(q) ||
          item.requiredSkills.some((s) => s.toLowerCase().includes(q));
        return matchesTrack && matchesMode && matchesQuery;
      })
      .sort((a, b) => b.score - a.score);
  }, [internships, aiMatches, normSkills, trackFilter, modeFilter, searchQuery]);

  const selectedItem =
    enrichedListings.find((i) => i.id === selectedId) ?? enrichedListings[0] ?? null;

  async function handleComputeAiFit() {
    setError('');
    setScoring(true);
    try {
      const res = await apiRequest<{ matches: InternshipMatchAIItem[] }>(
        '/api/ai/internship-match',
        {
          method: 'POST',
          token,
          body: {
            targetRole,
            skills,
            experienceSummary: resumeSummary,
          },
        },
      );
      const map: Record<string, InternshipMatchAIItem> = {};
      for (const m of res.matches) {
        map[m.internshipId] = m;
      }
      setAiMatches(map);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI internship matching failed.');
    } finally {
      setScoring(false);
    }
  }

  async function handleTrackStatus(
    internshipId: string,
    status: TrackedInternship['status'],
    matchScore?: number,
  ) {
    if (!token) {
      onOpenAuth();
      return;
    }
    setError('');
    setSavingId(internshipId);
    try {
      const res = await apiRequest<{ tracked: TrackedInternship }>('/api/internships/track', {
        method: 'POST',
        token,
        body: { internshipId, status, matchScore },
      });
      const exists = tracked.some((t) => t.internshipId === internshipId);
      const next = exists
        ? tracked.map((t) => (t.internshipId === internshipId ? res.tracked : t))
        : [...tracked, res.tracked];
      onTrackedChange(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update application status.');
    } finally {
      setSavingId(null);
    }
  }

  function getTrackedRecord(internshipId: string): TrackedInternship | undefined {
    return tracked.find((t) => t.internshipId === internshipId);
  }

  return (
    <div className="space-y-6">
      {/* Search & Filter Toolbar */}
      <section className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by role, company, or required skill..."
              className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['All', 'Remote', 'Hybrid', 'On-site'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setModeFilter(mode)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    modeFilter === mode
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={scoring}
              onClick={handleComputeAiFit}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{scoring ? 'Scoring Fit...' : 'Score Personalized AI Fit'}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          {tracks.map((track) => (
            <button
              key={track}
              type="button"
              onClick={() => setTrackFilter(track)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                trackFilter === track
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {track}
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}
      </section>

      {/* Master-Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List */}
        <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 divide-y divide-slate-100 overflow-hidden">
          {enrichedListings.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No internships match your current filters.
            </div>
          ) : (
            enrichedListings.map((item) => {
              const active = selectedItem?.id === item.id;
              const trackedRow = getTrackedRecord(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full text-left p-5 transition-colors flex items-start justify-between gap-4 ${
                    active ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {item.company} · {item.location} · {item.workMode} · {item.stipend}
                    </p>
                    <p className="mt-2 text-xs text-slate-600">
                      Core stack: {item.requiredSkills.join(' · ')}
                    </p>
                    {trackedRow && (
                      <p className="mt-1.5 text-[11px] font-medium text-emerald-700 inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" />
                        <span>Status: {trackedRow.status}</span>
                      </p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className={`font-mono tabular-nums text-base font-semibold ${
                        item.score >= 75
                          ? 'text-emerald-700'
                          : item.score >= 50
                            ? 'text-amber-700'
                            : 'text-slate-600'
                      }`}
                    >
                      {item.score}%
                    </span>
                    <p className="text-[11px] text-slate-500">
                      {item.ai ? 'AI fit' : 'Skill overlap'}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right Detail Panel */}
        <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-6">
          {selectedItem ? (
            <div className="space-y-5">
              <div>
                <p className="text-xs text-slate-500">
                  {selectedItem.track} · {selectedItem.duration}
                </p>
                <h3 className="mt-1 text-lg font-semibold text-slate-900">
                  {selectedItem.title}
                </h3>
                <p className="text-sm text-slate-600 mt-0.5">
                  {selectedItem.company} · {selectedItem.location} · {selectedItem.stipend}
                </p>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">{selectedItem.description}</p>

              {selectedItem.ai ? (
                <div className="pt-4 border-t border-slate-100 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">AI Fit Assessment</span>
                    <span className="font-mono tabular-nums font-semibold text-blue-700">
                      {selectedItem.ai.matchScore}% Match
                    </span>
                  </div>
                  <p className="text-slate-700 leading-relaxed">{selectedItem.ai.fitSummary}</p>
                  <p className="text-slate-600">
                    <span className="font-medium text-emerald-700">Matched:</span>{' '}
                    {selectedItem.ai.matchedSkills.join(', ') || 'None yet'}
                  </p>
                  <p className="text-slate-600">
                    <span className="font-medium text-red-700">To build:</span>{' '}
                    {selectedItem.ai.missingSkills.join(', ') || 'No major gaps'}
                  </p>
                  <p className="text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <span className="font-semibold text-slate-900">Prep tip:</span>{' '}
                    {selectedItem.ai.prepTip}
                  </p>
                </div>
              ) : (
                <div className="pt-4 border-t border-slate-100 space-y-2 text-xs">
                  <p className="text-slate-600">
                    <span className="font-semibold text-slate-800">Required:</span>{' '}
                    {selectedItem.requiredSkills.join(' · ')}
                  </p>
                  <p className="text-slate-600">
                    <span className="font-semibold text-slate-800">Preferred:</span>{' '}
                    {selectedItem.preferredSkills.join(' · ')}
                  </p>
                  <p className="text-slate-500">
                    Application deadline: <span className="font-mono">{selectedItem.deadline}</span>
                  </p>
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 space-y-2">
                <p className="text-xs font-medium text-slate-700">Application Tracker</p>
                <div className="grid grid-cols-3 gap-2">
                  {(['saved', 'applied', 'interviewing'] as const).map((status) => {
                    const active = getTrackedRecord(selectedItem.id)?.status === status;
                    return (
                      <button
                        key={status}
                        type="button"
                        disabled={savingId === selectedItem.id}
                        onClick={() => void handleTrackStatus(selectedItem.id, status, selectedItem.score)}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-slate-900 border-slate-900 text-white'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <Bookmark className="h-3 w-3" />
                        <span>{status}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500">Select an internship to view fit details.</p>
          )}
        </div>
      </div>
    </div>
  );
}
