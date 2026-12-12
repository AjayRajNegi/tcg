/** biome-ignore-all lint/suspicious/noArrayIndexKey: <explanation> */
"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMemo, useRef } from "react";
import { CARD_CAPTION, SCENES, STEPS } from "@/lib/content";
import {
  buildScene,
  CARD_VALUE,
  COLORS,
  type Scene,
  STATS,
} from "@/lib/dotPlan";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Timeline positions in timeline-seconds. Scrub maps the whole timeline onto
// the pinned scroll distance, so only the proportions matter.
const T = {
  litStart: 0.3, // scene 1: dots start lighting up
  litSpread: 1.1, // random scatter spread
  litDur: 0.25,
  swap: 1.9, // text slides, step 2 activates, card leaves
  swapDur: 0.55,
  morphStart: 2.1,
  morphSpread: 0.5, // wave across the map
  moveDur: 1.2,
  frames: 3.2, // dashed grid frames appear
  labels: 3.4, // +37% / +13% appear and count up
  labelDur: 0.7,
  end: 4.5, // hold before the pin releases
};
const SCROLL_LENGTH = "+=400%";
const BREAKPOINT = 820; // keep in sync with the story-sm variant in globals.css

const fmtCard = (v: number) => `${v.toFixed(1)}B $`;
const fmtPct = (v: number) => `+${Math.round(v)}%`;

export default function DotStory() {
  const root = useRef<HTMLElement>(null);
  const scenes = useMemo(
    () => ({ wide: buildScene("wide"), tall: buildScene("tall") }),
    [],
  );

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        {
          wide: `(min-width: ${BREAKPOINT + 1}px)`,
          tall: `(max-width: ${BREAKPOINT}px)`,
        },
        (ctx) => {
          const scene = ctx.conditions?.wide ? scenes.wide : scenes.tall;
          buildTimeline(root.current!, scene);
        },
      );
    },
    { scope: root, dependencies: [scenes] },
  );

  return (
    <section
      ref={root}
      className="flex h-svh p-[clamp(10px,2vw,28px)]"
      aria-label="India market story"
    >
      <div className="flex min-h-0 flex-1 flex-col gap-[clamp(14px,2.4vh,28px)] rounded-[clamp(20px,2.4vw,32px)] border-[1.5px] border-dot-line bg-[radial-gradient(120%_90%_at_0%_0%,#133544_0%,var(--color-dot-bg)_60%)] p-[clamp(18px,3vw,44px)] text-dot-text">
        <header className="flex flex-col gap-[clamp(8px,1.4vh,16px)]">
          {/* Both scenes' text sits in the same grid cell, so swapping never shifts layout. */}
          <div className="grid">
            {SCENES.map((s, i) => (
              <div
                key={s.primary[0]}
                className={cn(
                  `scene-${i + 1}`,
                  "col-start-1 row-start-1 max-w-[24ch] text-[clamp(28px,4.2vw,60px)] leading-[1.04] font-semibold tracking-[-0.02em] text-balance",
                  i > 0 && "invisible opacity-0",
                )}
                aria-hidden={i > 0 || undefined}
              >
                {s.primary}
              </div>
            ))}
          </div>
          <div className="grid border-b border-dot-line pb-[clamp(10px,1.6vh,18px)]">
            {SCENES.map((s, i) => (
              <p
                key={s.primary[0]}
                className={cn(
                  `scene-${i + 1}`,
                  "col-start-1 row-start-1 max-w-[68ch] text-[clamp(14px,1.25vw,18px)] leading-normal text-dot-muted",
                  i > 0 && "invisible opacity-0",
                )}
                aria-hidden={i > 0 || undefined}
              >
                {s.secondary}
              </p>
            ))}
          </div>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-[minmax(220px,0.38fr)_1fr] gap-[clamp(20px,3vw,48px)] story-sm:grid-cols-1 story-sm:grid-rows-[auto_1fr] story-sm:gap-4">
          <ol className="flex list-none flex-col gap-(--gap) [--dot:44px] [--gap:22px] story-sm:[--dot:34px] story-sm:[--gap:10px]">
            {STEPS.map((label, i) => {
              const active = i === 0;
              return (
                <li
                  key={label[0]}
                  className="step relative flex items-center gap-3.5"
                  data-step={i + 1}
                >
                  <span className="relative grid size-(--dot) flex-none place-items-center">
                    <span
                      className={cn(
                        "ring-dashed absolute inset-0 rounded-full border-[1.5px] border-dashed border-dot-muted",
                        active ? "opacity-0" : "opacity-60",
                      )}
                    />
                    <span
                      className={cn(
                        "ring-solid absolute inset-0 rounded-full border-[1.5px] border-dot-bright shadow-[0_0_18px_-4px_rgba(168,220,209,0.5)]",
                        !active && "opacity-0",
                      )}
                    />
                    <span
                      className={cn(
                        "step-num relative text-[15px] font-semibold story-sm:text-[13px]",
                        active ? "text-dot-text" : "text-dot-muted",
                      )}
                    >
                      {i + 1}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "step-label flex min-h-(--dot) flex-1 items-center rounded-xl border px-4 py-2 text-[clamp(13px,1.05vw,15px)] story-sm:px-3 story-sm:py-1.5",
                      active
                        ? "border-dot-bright text-dot-text"
                        : "border-dot-line text-dot-muted",
                    )}
                  >
                    {label}
                  </span>
                  {i === 0 && (
                    <span
                      className="absolute top-full left-[calc(var(--dot)/2-0.75px)] h-(--gap) w-[1.5px] bg-dot-line"
                      aria-hidden
                    >
                      {/* transform (not Tailwind's `scale`) so GSAP's scaleY tween reads it */}
                      <span className="step-fill absolute inset-0 origin-top bg-dot-bright [transform:scaleY(0)]" />
                    </span>
                  )}
                </li>
              );
            })}
          </ol>

          <div className="flex min-h-0 min-w-0 overflow-hidden rounded-[clamp(16px,2vw,26px)] border-[1.5px] border-dot-line bg-[rgba(10,30,40,0.45)]">
            <SceneSvg scene={scenes.wide} />
            <SceneSvg scene={scenes.tall} />
          </div>
        </div>
      </div>
    </section>
  );
}

// Text sizes per layout. "tall" only shows on phones, so it gets its own scale.
const TEXT = {
  wide: {
    cardCaption: "text-[18px]",
    cardValue: "text-[54px]",
    statValue: "text-[34px]",
    statCaption: "text-[20px]",
  },
  tall: {
    cardCaption: "text-[24px]",
    cardValue: "text-[50px]",
    statValue: "text-[30px]",
    statCaption: "text-[26px]",
  },
} as const;

function SceneSvg({ scene }: { scene: Scene }) {
  const { view, card, label, frames, labelPos, dots } = scene;
  const text = TEXT[scene.layout];
  return (
    <svg
      className={cn(
        `svg-${scene.layout} h-full w-full`,
        scene.layout === "wide"
          ? "block story-sm:hidden"
          : "hidden story-sm:block",
      )}
      viewBox={`0 0 ${view.w} ${view.h}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Dotted map of India"
    >
      <defs>
        <pattern
          id={`bg-dots-${scene.layout}`}
          width="17"
          height="17"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="8.5" cy="8.5" r="1.3" fill={COLORS.gridDot} />
        </pattern>
      </defs>
      <rect
        width={view.w}
        height={view.h}
        fill={`url(#bg-dots-${scene.layout})`}
      />

      {/* Scene 2 frames + labels (hidden until the morph lands) */}
      {frames.map((f, i) => (
        <rect
          key={i}
          className="grid-frame invisible opacity-0"
          x={f.x}
          y={f.y}
          width={f.w}
          height={f.h}
          rx={24}
          fill="none"
          stroke={COLORS.muted}
          strokeOpacity={0.8}
          strokeWidth={1.5}
          strokeDasharray="3 7"
          strokeLinecap="round"
        />
      ))}
      {labelPos.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y})`}>
          <g className="stat-label invisible opacity-0">
            <rect
              width={label.w}
              height={label.h}
              rx={16}
              fill={COLORS.panel}
              stroke={COLORS.line}
              strokeWidth={1.5}
            />
            <text
              className={cn(
                "stat-value font-semibold tabular-nums",
                text.statValue,
              )}
              x={label.w / 2}
              y={label.h / 2}
              dy="0.36em"
              textAnchor="middle"
              fill={STATS[i].color}
            >
              {fmtPct(0)}
            </text>
            <text
              className={cn("tracking-[0.02em]", text.statCaption)}
              x={label.w + 16}
              y={label.h / 2}
              dy="0.36em"
              fill={COLORS.muted}
            >
              {STATS[i].label}
            </text>
          </g>
        </g>
      ))}

      {/* The dots: DOM order === dot id */}
      {dots.map((d) => (
        <circle
          key={d.id}
          className="dot"
          cx={d.x}
          cy={d.y}
          r={d.r}
          style={{
            fill: d.kind === "spawn" ? d.target!.fill : COLORS.dim,
            opacity: d.kind === "spawn" ? 0 : 1,
          }}
        />
      ))}

      {/* Scene 1 stat card */}
      <g transform={`translate(${card.x} ${card.y})`}>
        <g className="stat-card">
          <rect
            width={card.w}
            height={card.h}
            rx={22}
            fill={COLORS.panel}
            stroke={COLORS.line}
            strokeWidth={1.5}
          />
          <text
            className={cn("tracking-[0.02em]", text.cardCaption)}
            x={24}
            y={card.h * 0.32}
            fill={COLORS.muted}
          >
            {CARD_CAPTION}
          </text>
          <text
            className={cn(
              "card-value font-semibold tracking-[-0.02em] tabular-nums",
              text.cardValue,
            )}
            x={22}
            y={card.h * 0.76}
            fill={COLORS.text}
          >
            {fmtCard(0)}
          </text>
        </g>
      </g>
    </svg>
  );
}

// One pinned, scrubbed timeline for the whole story.
function buildTimeline(rootEl: HTMLElement, scene: Scene) {
  const q = gsap.utils.selector(rootEl);
  const svg = `.svg-${scene.layout}`;
  const dotEls = q(`${svg} .dot`);

  ScrollTrigger.config({ ignoreMobileResize: true });
  gsap.set(q(".scene-2"), { yPercent: 40 });
  gsap.set(q(`${svg} .stat-label`), { y: 14 });

  const tl = gsap.timeline({
    defaults: { ease: "power2.inOut" },
    scrollTrigger: {
      trigger: rootEl,
      start: "top top",
      end: SCROLL_LENGTH,
      pin: true,
      scrub: 1,
      anticipatePin: 1,
    },
  });

  // ---- Scene 1: random scatter lights up, card counts up ---------------------
  scene.dots.forEach((d) => {
    if (d.lit)
      tl.to(
        dotEls[d.id],
        { fill: COLORS.bright, duration: T.litDur, ease: "power1.out" },
        T.litStart + d.litDelay * T.litSpread,
      );
  });

  const card = { v: 0 };
  const cardValue = q(`${svg} .card-value`)[0];
  tl.to(
    card,
    {
      v: CARD_VALUE,
      duration: T.litSpread + T.litDur,
      ease: "none",
      // biome-ignore lint/suspicious/noAssignInExpressions: suppress
      onUpdate: () => void (cardValue.textContent = fmtCard(card.v)),
    },
    T.litStart,
  );

  // ---- Transition: text, steps, card -----------------------------------------
  const stepIn = T.swap + T.swapDur * 0.7;
  tl.to(
    q(".scene-1"),
    {
      yPercent: -40,
      autoAlpha: 0,
      duration: T.swapDur * 0.8,
      stagger: 0.05,
      ease: "power2.in",
    },
    T.swap,
  )
    .to(
      q(".scene-2"),
      {
        yPercent: 0,
        autoAlpha: 1,
        duration: T.swapDur,
        stagger: 0.05,
        ease: "power2.out",
      },
      T.swap + T.swapDur * 0.75,
    )
    .to(
      q(".step-fill"),
      { scaleY: 1, duration: T.swapDur, ease: "none" },
      T.swap,
    )
    .to(
      q(".step[data-step='1'] .step-label"),
      { color: COLORS.muted, borderColor: COLORS.line, duration: 0.3 },
      T.swap,
    )
    .to(
      q(".step[data-step='1'] .step-num"),
      { color: COLORS.muted, duration: 0.3 },
      T.swap,
    )
    .to(
      q(".step[data-step='1'] .ring-solid"),
      { opacity: 0.45, duration: 0.3 },
      T.swap,
    )
    .to(
      q(".step[data-step='2'] .ring-solid"),
      { opacity: 1, duration: 0.3 },
      stepIn,
    )
    .to(
      q(".step[data-step='2'] .ring-dashed"),
      { opacity: 0, duration: 0.3 },
      stepIn,
    )
    .to(
      q(".step[data-step='2'] .step-label"),
      { color: COLORS.text, borderColor: COLORS.bright, duration: 0.3 },
      stepIn,
    )
    .to(
      q(".step[data-step='2'] .step-num"),
      { color: COLORS.text, duration: 0.3 },
      stepIn,
    )
    .to(
      q(`${svg} .stat-card`),
      { autoAlpha: 0, y: -12, duration: 0.4 },
      T.swap,
    );

  // ---- Scene 2: morph into grids ---------------------------------------------
  scene.dots.forEach((d) => {
    const el = dotEls[d.id];
    const at = T.morphStart + d.delay * T.morphSpread;
    if (d.kind === "move" && d.target) {
      tl.to(
        el,
        {
          attr: { cx: d.target.x, cy: d.target.y, r: scene.gridR },
          fill: d.target.fill,
          duration: T.moveDur,
          ease: "power3.inOut",
        },
        at,
      );
    } else if (d.kind === "remove") {
      tl.to(
        el,
        { opacity: 0, attr: { r: 1 }, duration: 0.6, ease: "power2.in" },
        at,
      );
    } else if (d.kind === "spawn") {
      tl.to(
        el,
        {
          opacity: 1,
          attr: { r: scene.gridR },
          duration: 0.6,
          ease: "power2.out",
        },
        at + 0.6,
      );
    }
  });

  tl.to(
    q(`${svg} .grid-frame`),
    { autoAlpha: 1, duration: 0.5, stagger: 0.1 },
    T.frames,
  );
  tl.to(
    q(`${svg} .stat-label`),
    { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.12 },
    T.labels,
  );
  q(`${svg} .stat-value`).forEach((el, i) => {
    const o = { v: 0 };
    tl.to(
      o,
      {
        v: STATS[i].value,
        duration: T.labelDur,
        ease: "power1.out",
        // biome-ignore lint/suspicious/noAssignInExpressions: supress
        onUpdate: () => void (el.textContent = fmtPct(o.v)),
      },
      T.labels + i * 0.12,
    );
  });

  tl.to({}, { duration: 0.01 }, T.end);
  return tl;
}
