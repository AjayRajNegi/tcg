/** biome-ignore-all lint/suspicious/noArrayIndexKey: <explanation> */
"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { type CSSProperties, useMemo, useRef } from "react";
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
const fmtShare = (v: number) => `${v.toFixed(1)}%`;
const fmtBn = (v: number) => `$${v.toFixed(2)} B`;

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
      className="flex h-svh p-[clamp(10px,2vw,28px)] story-sm:pt-16"
      aria-label="India market story"
    >
      <div className="flex min-h-0 flex-1 flex-col gap-5 p-[clamp(18px,3vw,44px)] text-secondary">
        <header>
          <div className="grid w-2/3">
            {SCENES.map((s, i) => (
              <div
                key={s.primary}
                className={cn(
                  `scene-${i + 1}`,
                  "col-start-1 row-start-1 text-6xl font-normal tracking-tighter text-balance story-sm:text-4xl",
                  i > 0 && "invisible opacity-0",
                )}
                aria-hidden={i > 0 || undefined}
              >
                {s.primary}
              </div>
            ))}
          </div>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-[minmax(220px,0.38fr)_1fr] gap-[clamp(20px,3vw,48px)] story-sm:grid-cols-1 story-sm:grid-rows-[auto_1fr] story-sm:gap-4">
          <ol className="flex list-none flex-col gap-(--gap) [--dot:44px] [--gap:22px] story-sm:[--dot:34px] story-sm:[--gap:10px] bg-foreground p-4 h-fit rounded-lg shadow-[0_30px_80px_-40px_rgb(0_0_0/0.35)]">
            {STEPS.map((label, i) => {
              const active = i === 0;
              return (
                <li
                  key={label}
                  className="step relative flex items-start gap-3.5"
                  data-step={i + 1}
                >
                  {/* Active: opacity 100. Inactive: dimmed. The timeline swaps them. */}
                  <span
                    className={cn(
                      "step-dot grid size-(--dot) flex-none place-items-center rounded-full bg-primary text-[15px] font-semibold text-secondary story-sm:text-[13px]",
                      !active && "opacity-40",
                    )}
                  >
                    {i + 1}
                  </span>
                  <div
                    className={cn(
                      "step-label flex min-h-(--dot) flex-1 flex-col justify-center rounded-lg bg-secondary px-4 py-2.5 text-foreground story-sm:px-3 story-sm:py-2",
                      !active && "opacity-40",
                    )}
                  >
                    <span className="text-base story-sm:text-sm">{label}</span>
                    {/* Only the active step's description is open. */}
                    <div
                      className={cn(
                        "step-body overflow-hidden",
                        !active && "h-0 opacity-0",
                      )}
                    >
                      <p className="pt-1 text-sm leading-snug text-foreground/60 story-sm:text-xs">
                        {SCENES[i]?.secondary}
                      </p>
                    </div>
                  </div>
                  {i === 0 && (
                    <span
                      className="absolute top-(--dot) left-[calc(var(--dot)/2-0.75px)] h-[calc(100%-var(--dot)+var(--gap))] w-[1.5px] bg-dot-line"
                      aria-hidden
                    >
                      <span className="step-fill absolute inset-0 origin-top bg-dot-bright [transform:scaleY(0)]" />
                    </span>
                  )}
                </li>
              );
            })}
          </ol>

          {/* Size container: each scene box fits inside it at its viewBox ratio. */}
          <div className="grid min-h-0 min-w-0 place-items-center overflow-hidden rounded-lg bg-foreground [container-type:size]">
            <SceneView scene={scenes.wide} />
            <SceneView scene={scenes.tall} />
          </div>
        </div>
      </div>
    </section>
  );
}

// Text sizes in viewBox units. "tall" only shows on phones, so it reads larger.
const TEXT = {
  wide: { cardCaption: 18, cardValue: 54, statValue: 34, statCaption: 20 },
  tall: { cardCaption: 24, cardValue: 50, statValue: 30, statCaption: 26 },
} as const;

/**
 * The map (SVG) plus its HTML overlays. The box keeps the viewBox's aspect ratio
 * and `--u` is one viewBox unit, so overlays positioned in viewBox numbers stay
 * locked to the dots at any size.
 */
function SceneView({ scene }: { scene: Scene }) {
  const { view, card, label, labelPos } = scene;
  const text = TEXT[scene.layout];
  const u = (n: number) => `calc(var(--u) * ${n})`;
  const at = (x: number, y: number) => ({
    left: `${(x / view.w) * 100}%`,
    top: `${(y / view.h) * 100}%`,
  });

  return (
    <div
      className={cn(
        `layout-${scene.layout} relative [container-type:inline-size]`,
        scene.layout === "wide"
          ? "block story-sm:hidden"
          : "hidden story-sm:block",
      )}
      style={
        {
          width: `min(100cqw, 100cqh * ${view.w / view.h})`,
          aspectRatio: `${view.w} / ${view.h}`,
          "--u": `calc(100cqw / ${view.w})`,
        } as CSSProperties
      }
    >
      <SceneSvg scene={scene} />

      {/* Scene 1: market size card. Counts up, then fades out on the swap. */}
      <div
        className="stat-card absolute flex flex-col justify-center"
        style={{
          ...at(card.x + 40, card.y),
          width: u(card.w),
          height: u(card.h),
          padding: `0 ${u(24)}`,
          gap: u(4),
        }}
      >
        <p
          className="card-value whitespace-nowrap leading-none font-[300] tracking-tighter text-6xl story-sm:text-[9cqw]"
          // style={{ fontSize: u(text.cardValue) }}
        >
          {fmtCard(0)}
        </p>
        <p
          className="leading-none tracking-tight text-muted-foreground font-[400] text-sm story-sm:text-[3.6cqw] story-sm:leading-tight"
          // style={{ fontSize: u(text.cardCaption) }}
        >
          {CARD_CAPTION}
        </p>
      </div>

      {/* Scene 2: one label over each half of the field. Fade up and count up. */}
      {labelPos.map((p, i) => (
        <div
          key={STATS[i].label}
          className={cn(
            "stat-label invisible absolute flex flex-col gap-1.5 opacity-0 story-sm:gap-[1.2cqw]",
            p.align === "end" ? "items-end text-right" : "items-start",
          )}
          style={{
            bottom: `${(1 - p.y / view.h) * 100}%`,
            ...(p.align === "end"
              ? { right: `${(1 - p.x / view.w) * 100}%` }
              : { left: `${(p.x / view.w) * 100}%` }),
          }}
        >
          <span className="flex items-center gap-2 whitespace-nowrap text-muted-foreground text-sm tracking-tight story-sm:gap-[1.2cqw] story-sm:text-[3.8cqw]">
            <span
              className="size-2.5 rounded-full story-sm:size-[2.2cqw]"
              style={{ backgroundColor: STATS[i].color }}
            />
            {STATS[i].label}
          </span>
          <span className="stat-value font-[300] text-[50px] text-secondary leading-none tracking-tighter tabular-nums story-sm:text-[9cqw]">
            {fmtShare(0)}
          </span>
          <span className="stat-amount text-base text-secondary tabular-nums tracking-tight story-sm:text-[4.2cqw]">
            {fmtBn(0)}
          </span>
        </div>
      ))}
    </div>
  );
}

function SceneSvg({ scene }: { scene: Scene }) {
  const { view, frames, dots } = scene;
  return (
    <svg
      className="absolute inset-0 size-full"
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

      {/* Scene 2 frames (hidden until the morph lands) */}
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

      {/* The dots: DOM order === dot id */}
      {dots.map((d) => (
        <circle
          key={d.id}
          className="dot"
          cx={d.x}
          cy={d.y}
          r={d.r}
          style={{
            fill: d.kind === "spawn" ? d.target?.fill : COLORS.dim,
            opacity: d.kind === "spawn" ? 0 : 1,
          }}
        />
      ))}
    </svg>
  );
}

// One pinned, scrubbed timeline for the whole story.
function buildTimeline(rootEl: HTMLElement, scene: Scene) {
  const q = gsap.utils.selector(rootEl);
  const svg = `.layout-${scene.layout}`;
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
      invalidateOnRefresh: true,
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
      onUpdate: () => {
        cardValue.textContent = fmtCard(card.v);
      },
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
      q(".step[data-step='1'] :is(.step-dot, .step-label)"),
      { opacity: 0.4, duration: 0.3 },
      T.swap,
    )
    .to(
      q(".step[data-step='2'] :is(.step-dot, .step-label)"),
      { opacity: 1, duration: 0.3 },
      stepIn,
    )
    .to(
      q(".step[data-step='1'] .step-body"),
      { height: 0, opacity: 0, duration: T.swapDur },
      T.swap,
    )
    .to(
      q(".step[data-step='2'] .step-body"),
      { height: "auto", opacity: 1, duration: T.swapDur },
      T.swap + T.swapDur * 0.5,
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
  const amounts = q(`${svg} .stat-amount`);
  q(`${svg} .stat-value`).forEach((el, i) => {
    const o = { v: 0 };
    tl.to(
      o,
      {
        v: 1,
        duration: T.labelDur,
        ease: "power1.out",
        onUpdate: () => {
          el.textContent = fmtShare(o.v * STATS[i].share);
          amounts[i].textContent = fmtBn(o.v * STATS[i].amountBn);
        },
      },
      T.labels + i * 0.12,
    );
  });

  tl.to({}, { duration: 0.01 }, T.end);
  return tl;
}
