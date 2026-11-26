import { cn } from "@/lib/utils";

/**
 * Authentic technical terminal component for the Hero section.
 * Displays genuine architecture parameters of the portfolio (Next.js 15, PostgreSQL, Prisma, React 19).
 * Strictly enforced dir="ltr" to prevent RTL punctuation inversion.
 *
 * @param {Object} props
 * @param {string} [props.className=""]
 * @param {string} [props.locale="fa"]
 */
export function HeroTerminal({ className = "", locale = "fa" }) {
  return (
    <div
      dir="ltr"
      className={cn(
        "relative rounded-2xl border border-border-strong/90 bg-surface-elevated/90 p-1 backdrop-blur-xl shadow-2xl glow-subtle-violet",
        className
      )}
    >
      {/* Top Window Bar */}
      <div className="flex items-center justify-between border-b border-border/80 px-4 py-2.5 bg-surface/80 rounded-t-xl">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-red-500/70 border border-red-600/40" aria-hidden="true" />
          <span className="h-3 w-3 rounded-full bg-yellow-500/70 border border-yellow-600/40" aria-hidden="true" />
          <span className="h-3 w-3 rounded-full bg-emerald-500/70 border border-emerald-600/40" aria-hidden="true" />
        </div>
        <div className="text-[11px] font-mono text-muted tracking-tight select-none">
          mohamad@portfolio-v2:~
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-mono text-muted select-none">
          <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" aria-hidden="true" />
          <span>LIVE</span>
        </div>
      </div>

      {/* Terminal Code Body */}
      <div className="p-4 sm:p-5 font-mono text-xs sm:text-[13px] leading-relaxed text-foreground/90 overflow-x-auto">
        <div className="text-muted/70 select-none mb-3">
          {"// Mohamad_MTJ Portfolio Architecture"}
        </div>

        <div>
          <span className="text-primary font-semibold">const</span>{" "}
          <span className="text-accent font-semibold">portfolioStack</span> = {"{"}
        </div>

        <div className="ps-4 space-y-1 my-1">
          <div>
            <span className="text-muted">core:</span>{" "}
            <span className="text-emerald-400">&quot;Next.js 15 (App Router)&quot;</span>,
          </div>
          <div>
            <span className="text-muted">rendering:</span>{" "}
            <span className="text-emerald-400">&quot;React 19 Server Components&quot;</span>,
          </div>
          <div>
            <span className="text-muted">database:</span>{" "}
            <span className="text-emerald-400">&quot;PostgreSQL + Prisma ORM&quot;</span>,
          </div>
          <div>
            <span className="text-muted">styling:</span>{" "}
            <span className="text-emerald-400">&quot;Tailwind CSS v4&quot;</span>,
          </div>
          <div>
            <span className="text-muted">languages:</span>{" "}
            <span className="text-foreground">[</span>
            <span className="text-emerald-400">&quot;fa (RTL)&quot;</span>,{" "}
            <span className="text-emerald-400">&quot;en (LTR)&quot;</span>
            <span className="text-foreground">]</span>,
          </div>
          <div>
            <span className="text-muted">motion:</span>{" "}
            <span className="text-emerald-400">&quot;Motion 14&quot;</span>,
          </div>
          <div>
            <span className="text-muted">architecture:</span>{" "}
            <span className="text-emerald-400">&quot;Modular Monolith&quot;</span>
          </div>
        </div>

        <div>
          {"};"}
        </div>

        {/* Terminal Command Line Execution */}
        <div className="mt-4 pt-3 border-t border-border/50 text-[11px] text-muted space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="text-primary font-bold select-none">&gt;</span>
            <span className="text-foreground">status</span>
            <span className="text-muted">--environment production</span>
          </div>
          <div className="text-emerald-400/90 ps-3">
            ✔ Next.js App Router active · 38 routes initialized
          </div>
        </div>
      </div>
    </div>
  );
}

export default HeroTerminal;
