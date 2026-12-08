import type { SkillGapItem } from '../types';

interface SkillRadarChartProps {
  breakdown: SkillGapItem[];
}

const CATEGORIES: Array<SkillGapItem['category']> = ['Core', 'Tooling', 'Architecture', 'Domain'];

export function SkillRadarChart({ breakdown }: SkillRadarChartProps) {
  const stats = CATEGORIES.map((category) => {
    const items = breakdown.filter((b) => b.category === category);
    if (items.length === 0) {
      return { category, score: 0, count: 0 };
    }
    const earned = items.reduce((acc, item) => {
      if (item.status === 'matched') return acc + 100;
      if (item.status === 'developing') return acc + 55;
      return acc + 15;
    }, 0);
    return {
      category,
      score: Math.round(earned / items.length),
      count: items.length,
    };
  });

  const cx = 130;
  const cy = 118;
  const maxR = 76;
  const angles = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];

  const pointAt = (angle: number, ratio: number) => {
    const r = maxR * ratio;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const polygonPoints = stats
    .map((stat, i) => {
      const pt = pointAt(angles[i], Math.max(0.12, stat.score / 100));
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <svg
        viewBox="0 0 260 236"
        className="w-56 h-52 shrink-0"
        role="img"
        aria-label="Competency coverage across Core, Tooling, Architecture, and Domain"
      >
        {[0.25, 0.5, 0.75, 1].map((ring) => {
          const pts = angles
            .map((a) => {
              const p = pointAt(a, ring);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(' ');
          return (
            <polygon
              key={ring}
              points={pts}
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="1"
            />
          );
        })}

        {angles.map((a, idx) => {
          const end = pointAt(a, 1);
          return (
            <line
              key={idx}
              x1={cx}
              y1={cy}
              x2={end.x}
              y2={end.y}
              stroke="#E2E8F0"
              strokeWidth="1"
            />
          );
        })}

        <polygon
          points={polygonPoints}
          fill="rgba(37, 99, 235, 0.14)"
          stroke="#2563EB"
          strokeWidth="2"
        />

        {stats.map((stat, i) => {
          const pt = pointAt(angles[i], Math.max(0.12, stat.score / 100));
          const labelPt = pointAt(angles[i], 1.24);
          return (
            <g key={stat.category}>
              <circle cx={pt.x} cy={pt.y} r="4" fill="#2563EB" />
              <text
                x={labelPt.x}
                y={labelPt.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-slate-700 text-[11px] font-medium"
              >
                {stat.category}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex-1 w-full space-y-3">
        {stats.map((stat) => (
          <div key={stat.category} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-800">{stat.category}</span>
              <span className="font-mono tabular-nums text-slate-600">
                {stat.count > 0 ? `${stat.score}%` : 'N/A'} · {stat.count} skills
              </span>
            </div>
            <div className="h-2 w-full rounded-sm bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${stat.score}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
