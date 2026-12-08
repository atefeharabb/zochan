import { cn } from "@/lib/utils";

export type FlowStep = { title: string; body?: string };

export function TechnologyFlow({ steps, className }: { steps: FlowStep[]; className?: string }) {
  return (
    <ol className={cn("relative grid gap-4 sm:grid-cols-2 lg:grid-cols-4", className)}>
      {steps.map((step, index) => (
        <li
          key={`${step.title}-${index}`}
          className="group relative rounded-card border border-white/10 bg-white/[0.03] p-5 transition-colors duration-300 hover:border-copper-500/40 hover:bg-white/[0.06]"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10.5px] tracking-[0.2em] text-copper-400">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-white/20 transition-colors group-hover:bg-copper-500" aria-hidden="true" />
          </div>
          <h3 className="mt-4 text-[14.5px] font-semibold leading-snug text-white">{step.title}</h3>
          {step.body ? <p className="mt-2 text-[12.5px] leading-relaxed text-slate-400">{step.body}</p> : null}
          <span
            className="absolute inset-x-5 bottom-0 h-px scale-x-0 bg-copper-500/60 transition-transform duration-500 group-hover:scale-x-100"
            aria-hidden="true"
          />
        </li>
      ))}
    </ol>
  );
}
