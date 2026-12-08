import type { Dictionary } from "@/i18n/dictionaries/fa";
import { cn } from "@/lib/utils";

/**
 * Schematic of a horizontal continuous casting line. Drawn in a fixed LTR
 * direction because it represents physical equipment order, with localized
 * labels. It is explicitly schematic — not to scale.
 */
export function HccDiagram({ dict, className }: { dict: Dictionary; className?: string }) {
  const parts = dict.technology.diagramParts;

  return (
    <div className={cn("overflow-hidden rounded-panel border border-slate-200 bg-white", className)}>
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3">
        <span className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-500">
          HCC · {parts.product}
        </span>
        <span className="hidden text-[10.5px] text-slate-400 sm:block">{parts.note}</span>
      </div>

      <div className="overflow-x-auto p-4 sm:p-6" dir="ltr">
        <svg viewBox="0 0 900 260" role="img" aria-label={dict.technology.diagramTitle} className="h-auto w-full min-w-[640px]">
          <defs>
            <linearGradient id="melt" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#F97316" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#FBBF24" stopOpacity="0.75" />
            </linearGradient>
            <linearGradient id="bar" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
            <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#94A3B8" />
            </marker>
          </defs>

          {/* base rail */}
          <line x1="30" y1="196" x2="870" y2="196" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="4 6" />

          {/* holding furnace */}
          <rect x="34" y="92" width="150" height="104" rx="6" fill="#0F172A" />
          <rect x="48" y="120" width="122" height="60" rx="4" fill="url(#melt)" opacity="0.9" />
          <rect x="34" y="82" width="150" height="14" rx="4" fill="#1E293B" />
          <text x="109" y="214" textAnchor="middle" fontSize="12" fill="#475569" fontFamily="Segoe UI, sans-serif">
            01
          </text>

          {/* launder / transfer */}
          <rect x="184" y="140" width="60" height="14" rx="3" fill="#F97316" opacity="0.8" />

          {/* die */}
          <rect x="244" y="106" width="86" height="84" rx="4" fill="#334155" />
          <rect x="262" y="136" width="50" height="24" rx="3" fill="#0F172A" />
          <circle cx="287" cy="148" r="9" fill="#F97316" opacity="0.9" />

          {/* cooling */}
          <rect x="330" y="112" width="150" height="72" rx="6" fill="#EFF6FF" stroke="#BFDBFE" />
          {[0, 1, 2, 3, 4].map((index) => (
            <line
              key={index}
              x1={342 + index * 28}
              y1="120"
              x2={342 + index * 28}
              y2="176"
              stroke="#60A5FA"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.75"
            />
          ))}

          {/* bar */}
          <rect x="480" y="138" width="230" height="20" rx="3" fill="url(#bar)" />

          {/* withdrawal unit */}
          {[496, 536, 576, 616, 656].map((x) => (
            <g key={x}>
              <circle cx={x} cy="128" r="13" fill="#94A3B8" stroke="#64748B" />
              <circle cx={x} cy="168" r="13" fill="#94A3B8" stroke="#64748B" />
            </g>
          ))}

          {/* saw */}
          <rect x="716" y="110" width="34" height="76" rx="4" fill="#1E293B" />
          <circle cx="733" cy="148" r="16" fill="none" stroke="#F97316" strokeWidth="3" />
          <line x1="733" y1="148" x2="733" y2="132" stroke="#F97316" strokeWidth="3" strokeLinecap="round" />

          {/* finished section */}
          <rect x="766" y="140" width="96" height="16" rx="3" fill="#B45309" />
          <rect x="766" y="162" width="72" height="14" rx="3" fill="#B45309" opacity="0.55" />

          {/* flow arrow */}
          <line x1="196" y1="64" x2="806" y2="64" stroke="#94A3B8" strokeWidth="1.4" markerEnd="url(#arrow)" strokeDasharray="3 5" />

          {/* callout numbers */}
          {[
            [109, "01"],
            [287, "02"],
            [405, "03"],
            [595, "04"],
            [733, "05"],
            [814, "06"],
          ].map(([x, label]) => (
            <text key={label as string} x={x as number} y="228" textAnchor="middle" fontSize="11" fill="#94A3B8" fontFamily="ui-monospace, monospace">
              {label}
            </text>
          ))}
        </svg>
      </div>

      <ol className="grid gap-x-6 gap-y-2 border-t border-slate-200 px-5 py-4 text-[12px] text-slate-600 sm:grid-cols-2 lg:grid-cols-3">
        {[parts.furnace, parts.mold, parts.cooling, parts.withdrawal, parts.saw, parts.product].map((label, index) => (
          <li key={label} className="flex items-start gap-2">
            <span className="font-mono text-[10px] text-copper-600">{String(index + 1).padStart(2, "0")}</span>
            {label}
          </li>
        ))}
      </ol>
    </div>
  );
}
