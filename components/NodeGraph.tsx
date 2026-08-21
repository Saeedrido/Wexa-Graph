"use client";

import type { Neighborhood } from "@/lib/types";

const colorFor = (label: string) =>
  label === "Developer" ? "#6366f1" : label === "Project" ? "#0ea5e9" : "#f59e0b";

export function NodeGraph({ data }: { data: Neighborhood }) {
  const size = 520;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 190;
  const neighbors = data.neighbors;

  return (
    <div>
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-xl mx-auto">
        {neighbors.map((n, i) => {
          const angle = (2 * Math.PI * i) / Math.max(neighbors.length, 1);
          const x = cx + radius * Math.cos(angle);
          const y = cy + radius * Math.sin(angle);
          return (
            <g key={n.id}>
              <line x1={cx} y1={cy} x2={x} y2={y} stroke="#cbd5e1" strokeWidth={1.5} />
              <circle cx={x} cy={y} r={11} fill={colorFor(n.label)} />
              <text x={x} y={y - 16} textAnchor="middle" className="text-[11px] fill-slate-600">
                {n.name}
              </text>
            </g>
          );
        })}
        <circle cx={cx} cy={cy} r={18} fill={colorFor(data.node.label)} />
        <text x={cx} y={cy + 34} textAnchor="middle" className="text-xs font-semibold fill-slate-800">
          {data.node.name}
        </text>
      </svg>
      <div className="flex justify-center gap-4 text-xs text-slate-500 mt-2">
        <Legend color="#6366f1" label="Developer" />
        <Legend color="#f59e0b" label="Skill" />
        <Legend color="#0ea5e9" label="Project" />
      </div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className="h-3 w-3 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}
