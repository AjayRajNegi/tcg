"use client";

/*
 * Process stepper, adapted from floo.design (the "5 steps from the first call to launch" section).
 * Based on the Marquee portfolio by Andrii Boichuk.
 * © 2026 Andrii Boichuk · https://aboichuk.com · Code: MIT License, keep this notice
 * (https://aboichuk.com/privacy/#license) · ref ab-fbf82ebd
 *
 * Reworked for TCG: funding-stage content, new line art, and a plain sliding pill
 * in place of the original liquid / physics track.
 */

import { useEffect, useId, useRef, useState } from "react";
import { STAGE_ART, StageArt } from "@/components/process-stepper/stage-art";
import {
  FUNDING_STAGES,
  type FundingStage,
  STAGE_SOURCE,
} from "@/lib/fundingStages";
import { cn } from "@/lib/utils";

export type ProcessStepperProps = {
  /** Dark first part of the heading. */
  heading?: string;
  /** Muted second part of the heading. */
  headingMuted?: string;
  /** Up to five stages. The line drawings belong to the stages by position. */
  stages?: FundingStage[];
  /** Scroll length of each step, in svh. The section is 100svh + (steps - 1) * stepLength tall. */
  stepLength?: number;
  className?: string;
};

const TICKS_PER_GAP = 6;
const clamp = (t: number, a = 0, b = 1) => Math.min(b, Math.max(a, t));

export function ProcessStepper({
  heading = "From seed to listing,",
  headingMuted = "how capital moves through India's climate tech.",
  stages = FUNDING_STAGES,
  stepLength = 60,
  className,
}: ProcessStepperProps) {
  const list = stages.slice(0, STAGE_ART.length);
  const n = list.length;
  const uid = useId().replace(/:/g, "");
  const rootRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  // Scroll progress through the tall section picks the step.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || n < 2) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = root.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - innerHeight));
      setActive(Math.min(n - 1, Math.floor(p * n)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
    };
  }, [n]);

  // Clicking a dot scrolls to the middle of that step's range.
  const goTo = (i: number) => {
    const root = rootRef.current;
    if (!root) return;
    const r = root.getBoundingClientRect();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    scrollTo({
      top: scrollY + r.top + (r.height - innerHeight) * ((i + 0.5) / n),
      behavior: reduce ? "auto" : "smooth",
    });
  };

  const pct = (i: number) => (n > 1 ? (i / (n - 1)) * 100 : 0);
  const ticks = Array.from({ length: (n - 1) * TICKS_PER_GAP }, (_, j) => j)
    .filter((j) => j % TICKS_PER_GAP !== 0)
    .map((j) => ({
      at: (j / ((n - 1) * TICKS_PER_GAP)) * 100,
      // The ticks next to a dot crowd it on narrow tracks.
      edge: j % TICKS_PER_GAP === 1 || j % TICKS_PER_GAP === TICKS_PER_GAP - 1,
    }));

  return (
    <section
      ref={rootRef}
      className={cn("relative w-full text-secondary", className)}
      style={{ height: `calc(100svh + ${(n - 1) * stepLength}svh)` }}
    >
      <div className="sticky top-0 flex h-svh flex-col justify-center overflow-x-clip px-4 pt-20 pb-20 sm:px-5 sm:pt-14 sm:pb-[72px]">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col items-center">
          <h2 className="max-w-[30em] text-center text-[clamp(22px,1.5vw+18px,40px)] leading-[1.15] font-light tracking-tight text-balance">
            {heading}{" "}
            <span className="text-muted-foreground">{headingMuted}</span>
          </h2>

          {/* ---- Track ---- */}
          <div className="relative mt-5 h-[52px] w-full sm:mt-6 max-w-[880px] rounded-full border border-black/10 bg-foreground/60">
            {/* Dot centres run from 26px to (100% - 26px), so the pill never touches the ends. */}
            <div className="absolute inset-y-0 right-[26px] left-[26px]">
              {ticks.map((t) => (
                <span
                  key={t.at}
                  aria-hidden="true"
                  className={cn(
                    "absolute top-1/2 h-3.5 w-px -translate-1/2 transition-colors duration-300",
                    t.at <= pct(active) ? "bg-secondary/50" : "bg-black/15",
                    t.edge && "max-sm:hidden",
                  )}
                  style={{ left: `${t.at}%` }}
                />
              ))}

              <ol aria-label="Funding stages">
                {list.map((s, i) => (
                  <li key={s.name}>
                    <button
                      type="button"
                      onClick={() => goTo(i)}
                      aria-label={`Step ${i + 1}: ${s.name}`}
                      aria-current={i === active ? "step" : undefined}
                      className={cn(
                        "absolute top-1/2 grid size-6 -translate-1/2 cursor-pointer place-items-center rounded-full bg-foreground font-mono text-[11px] ring-1 transition-colors duration-300 hover:ring-secondary/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary",
                        i <= active
                          ? "text-secondary ring-secondary/40"
                          : "text-muted-foreground ring-black/15",
                      )}
                      style={{ left: `${pct(i)}%` }}
                    >
                      {i + 1}
                    </button>
                  </li>
                ))}
              </ol>

              {/* Pill: slides to the active dot. It grows rightwards, except on the
							    last dot where it grows leftwards so it stays inside the track. */}
              <span
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute top-1/2 flex h-9 -translate-y-1/2 items-center gap-2 rounded-full bg-primary pr-3.5 pl-1.5 text-secondary shadow-sm transition-[left,translate] duration-300 ease-out max-sm:pr-1.5 motion-reduce:transition-none",
                  active === n - 1
                    ? "-translate-x-[calc(100%-18px)]"
                    : "-translate-x-[18px]",
                )}
                style={{ left: `${pct(active)}%` }}
              >
                <span className="grid size-6 place-items-center rounded-full bg-secondary/10 font-mono text-[12px]">
                  <Swap items={list.map((_, i) => i + 1)} active={active} />
                </span>
                {/* All names share one cell, so the pill keeps the widest one's width. */}
                <span className="text-[15px] font-medium tracking-tight whitespace-nowrap max-sm:hidden">
                  <Swap items={list.map((s) => s.name)} active={active} />
                </span>
              </span>
            </div>
          </div>

          {/* ---- Card ---- */}
          <div
            aria-live="polite"
            className="mt-3 grid w-full rounded-[28px] border border-black/10 bg-foreground p-2 sm:mt-4 sm:p-3"
          >
            {list.map((s, i) => (
              <StageCard
                key={s.name}
                stage={s}
                index={i}
                on={i === active}
                artId={`${uid}-${i}`}
              />
            ))}
          </div>

          <p className="mt-3 text-center text-[11px] text-muted-foreground">
            {STAGE_SOURCE}
          </p>
        </div>
      </div>
    </section>
  );
}

/** Stacks every item in one grid cell and crossfades to the active one. */
function Swap({
  items,
  active,
}: {
  items: (string | number)[];
  active: number;
}) {
  return (
    <span className="grid">
      {items.map((item, i) => (
        <span
          key={item}
          className={cn(
            "col-start-1 row-start-1 transition-opacity duration-200",
            i === active ? "opacity-100" : "opacity-0",
          )}
        >
          {item}
        </span>
      ))}
    </span>
  );
}

function StageCard({
  stage,
  index,
  on,
  artId,
}: {
  stage: FundingStage;
  index: number;
  on: boolean;
  artId: string;
}) {
  // Steps whose big stats are already capital / rounds skip the chips.
  const statValues = stage.stats.map((s) => s.value);
  const chips = [
    { label: "Capital", value: stage.capital },
    { label: "Rounds", value: stage.rounds },
  ].filter((c) => !statValues.includes(c.value));

  return (
    <article
      aria-hidden={!on}
      inert={!on}
      className={cn(
        "col-start-1 row-start-1 grid grid-cols-1 gap-3 transition-opacity md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]",
        on ? "opacity-100 duration-300" : "opacity-0 duration-150",
      )}
    >
      <div className="order-2 flex flex-col gap-2.5 p-3 md:order-none md:gap-3 md:p-6">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span className="grid size-8 place-items-center rounded-full bg-background font-mono text-[12px]">
            {index + 1}
          </span>
          <span className="font-medium">{stage.name}</span>
          <span className="text-muted-foreground">
            <span className="max-sm:hidden">· </span>
            {stage.tagline}
          </span>
        </div>

        <h3 className="text-[clamp(18px,1vw+12px,22px)] leading-tight font-medium tracking-tight text-balance">
          {stage.lead}
        </h3>
        <p className="text-[13px] leading-relaxed text-pretty text-secondary/80 md:text-sm">
          {stage.body}
        </p>

        <dl className="mt-auto grid grid-cols-2 gap-3 pt-2">
          {stage.stats.map((st) => (
            <div
              key={st.label}
              className="rounded-2xl bg-background/60 p-2.5 sm:p-3"
            >
              <dt className="sr-only">{st.label}</dt>
              <dd className="text-[clamp(22px,1.4vw+14px,30px)] leading-none font-medium tracking-tight tabular-nums">
                {st.value}
              </dd>
              <dd className="mt-1.5 text-[11px] leading-snug text-muted-foreground md:text-xs">
                {st.label}
              </dd>
            </div>
          ))}
        </dl>

        {chips.length > 0 && (
          <div className="flex flex-wrap gap-2 max-sm:hidden">
            {chips.map((c) => (
              <span
                key={c.label}
                className="rounded-full border border-black/10 px-3 py-1 text-xs"
              >
                <span className="text-muted-foreground">{c.label}</span>{" "}
                <span className="font-medium tabular-nums">{c.value}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="relative aspect-[616/486] max-h-[50svh] w-full justify-self-end overflow-hidden rounded-2xl bg-background/50 text-secondary/80 max-md:max-h-[20svh] max-md:[@media(max-height:700px)]:hidden">
        <StageArt art={STAGE_ART[index]} on={on} id={artId} />
      </div>
    </article>
  );
}

export default ProcessStepper;
