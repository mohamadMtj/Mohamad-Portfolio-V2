import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Premium developer portrait composition for the Hero section.
 * Features a large gradient orb, foreground natural cutout portrait with 3D breakout,
 * authentic laptop workstation base, floating code panel, and atmospheric geometric accents.
 *
 * @param {Object} props
 * @param {string} [props.className=""] - Optional wrapper styling
 * @param {string} [props.locale="fa"] - Current locale ("fa" | "en")
 */
export function HeroPortraitComposition({ className = "", locale = "fa" }) {
  const isEn = locale === "en";

  const altText = isEn
    ? "Mohamad Motaghi - Full-Stack Developer & AI Engineering Enthusiast"
    : "محمد متاجی - توسعه‌دهنده فول‌استک و علاقه‌مند به مهندسی هوش مصنوعی";

  return (
    <div
      className={cn(
        "relative mx-auto flex w-full max-w-[420px] sm:max-w-[460px] lg:max-w-[490px] items-end justify-center select-none pt-10 pb-4",
        className
      )}
    >
      {/* 1. Deep Atmospheric Ambient Lighting */}
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[320px] w-[320px] sm:h-[400px] sm:w-[400px] lg:h-[440px] lg:w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-tr from-primary/25 via-secondary/20 to-accent/25 blur-3xl"
        aria-hidden="true"
      />

      {/* 2. Geometric Accent: Dotted Matrix Pattern */}
      <div
        className={cn(
          "pointer-events-none absolute -top-1 sm:-top-2 z-0 grid grid-cols-4 gap-2 opacity-40",
          isEn ? "-right-2 sm:-right-4" : "-left-2 sm:-left-4"
        )}
        aria-hidden="true"
      >
        {Array.from({ length: 16 }).map((_, i) => (
          <span
            key={i}
            className={cn(
              "h-1 w-1 rounded-full",
              i % 3 === 0 ? "bg-accent" : i % 2 === 0 ? "bg-primary" : "bg-text-secondary/50"
            )}
          />
        ))}
      </div>

      {/* 3. Geometric Accent: Outer Orbit Ring with Accent Nodes */}
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 z-0 h-[310px] w-[310px] sm:h-[370px] sm:w-[370px] lg:h-[410px] lg:w-[410px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-primary/25"
        aria-hidden="true"
      >
        <span
          className="absolute top-[10%] right-[14%] h-2 w-2 rounded-full bg-accent glow-subtle-cyan"
          aria-hidden="true"
        />
        <span
          className="absolute bottom-[18%] left-[10%] h-2 w-2 rounded-full bg-primary glow-subtle-violet"
          aria-hidden="true"
        />
      </div>

      {/* 4. Geometric Accent: Subtle Crosshairs */}
      <div
        className={cn(
          "pointer-events-none absolute top-6 z-0 font-mono text-xs text-border-focus/80 select-none",
          isEn ? "-left-4 sm:-left-6" : "-right-4 sm:-right-6"
        )}
        aria-hidden="true"
      >
        +
      </div>
      <div
        className={cn(
          "pointer-events-none absolute bottom-20 z-0 font-mono text-xs text-primary/65 select-none",
          isEn ? "-right-3 sm:-right-5" : "-left-3 sm:-left-5"
        )}
        aria-hidden="true"
      >
        ◇
      </div>

      {/* 5. Signature Theme-Aware Gradient Circle (Backdrop) */}
      <div
        className="relative z-10 h-[260px] w-[260px] sm:h-[310px] sm:w-[310px] lg:h-[350px] lg:w-[350px] rounded-full bg-halo-gradient overflow-hidden"
        aria-hidden="true"
      >
        {/* Inner Highlight Ring & Depth Gradient */}
        <div className="absolute inset-0 rounded-full border-2 border-border-highlight" />
        <div className="absolute inset-0 rounded-full bg-gradient-to-b from-transparent via-transparent to-black/25" />
      </div>

      {/* 6. Foreground Natural Cutout Portrait with 3D Breakout Effect */}
      <div
        className="pointer-events-none absolute bottom-5 sm:bottom-6 left-1/2 z-20 w-[260px] sm:w-[310px] lg:w-[340px] -translate-x-1/2 flex justify-center"
      >
        <Image
          src="/images/profile.webp"
          alt={altText}
          width={652}
          height={1068}
          priority
          sizes="(max-width: 640px) 260px, (max-width: 1024px) 310px, 340px"
          className="h-[340px] sm:h-[400px] lg:h-[445px] w-auto object-contain portrait-shadow [mask-image:linear-gradient(to_bottom,black_82%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_bottom,black_82%,transparent_100%)]"
        />
      </div>

      {/* 7. Natural Laptop Keyboard Deck (Anchors Portrait Base) */}
      <div
        className="relative z-30 -mt-6 sm:-mt-7 w-[260px] sm:w-[310px] lg:w-[340px] mx-auto pointer-events-none"
        aria-hidden="true"
      >
        {/* Sleek Anodized Aluminum Chassis Deck */}
        <div className="relative rounded-t-xl bg-gradient-to-b from-[#20344D] via-[#172941] to-[#0F1B2D] border-t border-x border-[#30445C] shadow-lg px-4 pt-1.5 pb-2.5 overflow-hidden">
          {/* Display Opening Notch Reflection */}
          <div className="mx-auto h-0.5 w-10 sm:w-12 rounded-b-xs bg-white/25 shadow-xs" />

          {/* Recessed Keyboard Plate */}
          <div className="mt-1 h-5 sm:h-6 rounded-md bg-[#0A1320] border border-white/5 p-1 flex flex-col justify-between shadow-inner">
            {/* Upper Key Segment with Backlit Reflection */}
            <div className="flex gap-1 h-1.5">
              <div className="flex-1 rounded-xs bg-white/[0.1] shadow-[0_0_5px_rgba(55,224,208,0.25)]" />
              <div className="flex-1 rounded-xs bg-white/[0.1] shadow-[0_0_5px_rgba(184,196,214,0.25)]" />
              <div className="flex-1 rounded-xs bg-white/[0.1] shadow-[0_0_5px_rgba(255,176,32,0.25)]" />
              <div className="flex-1 rounded-xs bg-white/[0.08]" />
              <div className="flex-1 rounded-xs bg-white/[0.08]" />
            </div>
            {/* Spacebar Row */}
            <div className="flex gap-1 h-1.5 items-center justify-center">
              <div className="w-3 rounded-xs bg-white/[0.06] h-full" />
              <div className="w-16 sm:w-20 rounded-xs bg-white/[0.12] h-full" />
              <div className="w-3 rounded-xs bg-white/[0.06] h-full" />
            </div>
          </div>

          {/* Sleek Glass Touchpad Outline */}
          <div className="mx-auto mt-1 h-2 w-12 sm:w-14 rounded-xs border border-white/10 bg-white/[0.03]" />

          {/* Front Bevel Highlight */}
          <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />
        </div>

        {/* Laptop Shadow Projection */}
        <div className="mx-auto h-2.5 w-[92%] rounded-b-full bg-gradient-to-b from-black/50 to-transparent blur-xs" />
      </div>

      {/* 8. Floating Tech Status Badge */}
      <div
        className={cn(
          "absolute top-4 sm:top-6 z-40 animate-hero-float-reverse",
          isEn ? "-right-2 sm:-right-4 lg:-right-6" : "-left-2 sm:-left-4 lg:-left-6"
        )}
      >
        <div className="flex items-center gap-2 rounded-full border border-border-strong bg-surface-glass-elevated px-3 py-1.5 shadow-lg backdrop-blur-md glow-subtle-cyan">
          <span
            className="inline-block h-2 w-2 rounded-full bg-success animate-pulse ring-4 ring-success/20"
            aria-hidden="true"
          />
          <span className="text-xs font-semibold tracking-tight text-foreground" dir={isEn ? "ltr" : "rtl"}>
            {isEn ? "Full-Stack + AI" : "فول‌استک + هوش مصنوعی"}
          </span>
        </div>
      </div>

      {/* 9. Floating Glassmorphic Code Editor Panel */}
      <div
        dir="ltr"
        className={cn(
          "absolute -bottom-3 sm:-bottom-4 z-40 w-[210px] sm:w-[235px] lg:w-[250px] animate-hero-float rounded-xl border border-[#30445C] bg-[#0F1B2D]/95 p-3 shadow-2xl backdrop-blur-xl text-left text-[#F1ECE3]",
          isEn ? "-left-2 sm:-left-5 lg:-left-8" : "-right-2 sm:-right-5 lg:-right-8"
        )}
      >
        {/* Editor Window Header Bar */}
        <div className="flex items-center justify-between border-b border-[#30445C] pb-2 mb-2">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2 w-2 rounded-full bg-[#FF5F56]" />
            <span className="h-2 w-2 rounded-full bg-[#FFB020]" />
            <span className="h-2 w-2 rounded-full bg-[#37E0D0]" />
          </div>
          <span className="font-mono text-[10px] text-[#8495AC] tracking-tight select-none">
            mohamad_ai.py
          </span>
          <span className="font-mono text-[9px] text-[#37E0D0] select-none">
            Python
          </span>
        </div>

        {/* Code Snippet */}
        <div className="font-mono text-[11px] leading-relaxed select-none overflow-x-hidden">
          <div className="text-[#8495AC] text-[10px]"># AI Architecture Pipeline</div>
          <div>
            <span className="text-[#FFB020] font-semibold">@app</span>
            <span className="text-[#F1ECE3]">.post(</span>
            <span className="text-[#37E0D0]">&quot;/ai/stream&quot;</span>
            <span className="text-[#F1ECE3]">)</span>
          </div>
          <div>
            <span className="text-[#B8C4D6] font-semibold">async def </span>
            <span className="text-[#37E0D0]">generate</span>
            <span className="text-[#F1ECE3]">(task):</span>
          </div>
          <div className="ps-3">
            <span className="text-[#8495AC]">ai = </span>
            <span className="text-[#B8C4D6]">Model</span>
            <span className="text-[#F1ECE3]">(</span>
            <span className="text-[#FFB020]">&quot;fastapi+llm&quot;</span>
            <span className="text-[#F1ECE3]">)</span>
          </div>
          <div className="ps-3">
            <span className="text-[#B8C4D6] font-semibold">return await </span>
            <span className="text-[#F1ECE3]">ai.stream(task)</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HeroPortraitComposition;
