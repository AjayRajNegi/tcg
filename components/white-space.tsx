"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ChartNoAxesColumn } from "lucide-react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  type Metric,
  POOL_HEADLINE,
  POOL_STAGES,
  POOL_STATS,
  type PoolStage,
} from "@/lib/whiteSpace";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const METRICS: { id: Metric; label: string }[] = [
  { id: "capital", label: "Capital" },
  { id: "rounds", label: "Rounds" },
];

const metricValue = (s: PoolStage, m: Metric) =>
  m === "capital" ? s.capitalMn : s.rounds;
const labelOf = (s: PoolStage, m: Metric) =>
  m === "capital" ? s.capital : `${s.rounds} rounds`;

// Bar build: each bar grows a beat after the previous one, lit neon, then
// settles to grey. Only the last bar keeps the neon.
const STAGGER = 0.12;
const GROW = 0.6;
const SETTLE_AT = 0.3; // after a bar starts growing
const SETTLE = 0.35;

export default function WhiteSpace() {
  const root = useRef<HTMLElement>(null);
  const chart = useRef<HTMLDivElement>(null);
  const played = useRef(false);
  const pending = useRef<ScrollTrigger | null>(null);
  const [metric, setMetric] = useState<Metric>("capital");
  const n = POOL_STAGES.length;
  const last = n - 1;
  const headline = POOL_HEADLINE[metric];

  useGSAP(
    () => {
      const fills = gsap.utils.toArray<HTMLElement>(".pool-fill");
      const glows = gsap.utils.toArray<HTMLElement>(".pool-glow");
      const max = Math.max(...POOL_STAGES.map((s) => metricValue(s, metric)));
      const heights = POOL_STAGES.map(
        (s) => `${(metricValue(s, metric) / max) * 100}%`,
      );

      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        fills.forEach((f, i) => {
          gsap.set(f, { height: heights[i] });
        });
        glows.forEach((g, i) => {
          gsap.set(g, { opacity: i === last ? 1 : 0 });
        });
        return;
      }

      const build = () => {
        played.current = true;
        const tl = gsap.timeline({ defaults: { overwrite: "auto" } });
        fills.forEach((fill, i) => {
          const at = i * STAGGER;
          tl.to(
            fill,
            { height: heights[i], duration: GROW, ease: "power3.out" },
            at,
          );
          tl.fromTo(
            glows[i],
            { opacity: 1 },
            {
              opacity: i === last ? 1 : 0,
              duration: SETTLE,
              ease: "power1.out",
            },
            at + SETTLE_AT,
          );
        });
      };

      // First time: wait until the chart scrolls into view. Metric switches
      // after that rebuild straight away.
      pending.current?.kill();
      if (played.current) build();
      else
        pending.current = ScrollTrigger.create({
          trigger: chart.current,
          start: "top 80%",
          once: true,
          onEnter: build,
        });
    },
    { scope: root, dependencies: [metric] },
  );

  return (
    <section
      ref={root}
      id="white-space"
      data-toc="White Space"
      className="mx-auto my-12 w-full max-w-[1200px] px-4 md:px-0"
    >
      <div className="rounded-[2rem] bg-secondary p-5 text-foreground md:p-8">
        {/* ---- Header ---- */}
        <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-md border border-white/15 px-2.5 py-1 font-mono text-[11px] tracking-widest uppercase">
              <ChartNoAxesColumn className="size-3.5" strokeWidth={2.5} />
              White space
            </span>
            <h2 className="mt-4 text-4xl leading-[0.95] font-light tracking-tighter md:text-5xl">
              Where is the
              <br />
              <em className="italic">white space?</em>
            </h2>
          </div>
          <p className="max-w-md text-sm leading-snug font-light text-foreground/60 md:text-base">
            335 companies have entered at seed and Series A across every climate
            sector. The growth-stage pool that scales them is thin. For the
            right capital, the window is open.
          </p>
        </header>

        <div className="mt-6 flex flex-col gap-3">
          {/* ---- Chart ---- */}
          <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-4 md:px-6 md:py-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-[11px] tracking-widest text-foreground/60 uppercase">
                Funding by stage · Jan 2024 – Jun 2026
              </span>
              <div className="flex gap-1.5">
                {METRICS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={metric === m.id}
                    onClick={() => setMetric(m.id)}
                    className={cn(
                      "cursor-pointer rounded-full border px-3 py-1 text-xs transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                      metric === m.id
                        ? "border-primary bg-primary text-secondary"
                        : "border-white/15 text-foreground/70 hover:border-white/30",
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-2">
              <p className="flex items-baseline gap-2 leading-none">
                <span className="text-4xl font-light tracking-tighter tabular-nums md:text-5xl">
                  {headline.value}
                </span>
                {headline.unit && (
                  <span className="text-xl font-light tracking-tight text-foreground/50 md:text-2xl">
                    {headline.unit}
                  </span>
                )}
              </p>
              <div className="flex flex-col items-start gap-1 pb-0.5">
                <span className="rounded-full bg-primary px-2.5 py-0.5 font-mono text-[11px] text-secondary">
                  {headline.chip}
                </span>
                <span className="text-xs text-foreground/60">
                  {headline.note}
                </span>
              </div>
              <span className="ml-auto flex items-center gap-2 pb-0.5 font-mono text-[11px] tracking-widest text-foreground/60 uppercase">
                <span className="inline-block h-3 w-2 rounded-full border border-dashed border-white/40" />
                Growth-stage gap
              </span>
            </div>

            <div ref={chart} className="mt-4">
              <ol
                aria-label={`${metric === "capital" ? "Capital" : "Rounds"} by funding stage`}
                className="grid h-[clamp(130px,24svh,230px)] grid-cols-5 gap-2 md:gap-4"
              >
                {POOL_STAGES.map((s) => (
                  <li key={s.name} className="flex justify-center">
                    <span className="sr-only">
                      {s.name}: {labelOf(s, metric)}
                    </span>
                    {/* Track */}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "relative flex h-full w-full max-w-20 items-end overflow-hidden rounded-full bg-white/[0.06]",
                        s.gap && "border border-dashed border-white/30",
                      )}
                    >
                      {/* Fill: grey, with a neon layer that fades out (except on the last bar) */}
                      <span
                        className="pool-fill relative w-full overflow-hidden rounded-full bg-white/25"
                        style={{ height: 0 }}
                      >
                        <span className="pool-glow absolute inset-0 bg-primary" />
                      </span>
                    </span>
                  </li>
                ))}
              </ol>

              <ol
                aria-hidden="true"
                className="mt-2.5 grid grid-cols-5 gap-2 text-center md:gap-4"
              >
                {POOL_STAGES.map((s, i) => (
                  <li key={s.name} className="flex flex-col gap-0.5">
                    <span
                      className={cn(
                        "font-mono text-[10px] tracking-wider uppercase md:text-[11px]",
                        i === last ? "text-primary" : "text-foreground/60",
                      )}
                    >
                      {s.name}
                    </span>
                    <span
                      className={cn(
                        "text-xs tabular-nums md:text-[13px]",
                        i === last ? "text-primary" : "text-foreground",
                      )}
                    >
                      {labelOf(s, metric)}
                    </span>
                    <span className="hidden text-[11px] text-foreground/50 md:block">
                      Avg {s.avgTicket}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* ---- Numbers ---- */}
          <div className="grid divide-y divide-white/10 rounded-3xl border border-white/10 bg-white/[0.03] px-5 md:grid-cols-3 md:divide-x md:divide-y-0 md:px-0 md:py-5">
            {POOL_STATS.map((st) => (
              <div key={st.value} className="py-4 md:px-6 md:py-0">
                <p className="text-4xl leading-none font-light tracking-tighter tabular-nums">
                  {st.value}
                  <span className="text-primary">%</span>
                </p>
                <p className="mt-2 text-[13px] leading-snug font-light text-foreground/60">
                  {st.parts.map((p) =>
                    typeof p === "string" ? (
                      p
                    ) : (
                      <strong key={p.b} className="font-medium text-foreground">
                        {p.b}
                      </strong>
                    ),
                  )}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
