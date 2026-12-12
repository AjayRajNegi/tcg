"use client";

import { useGSAP } from "@gsap/react";
import createGlobe from "cobe";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef } from "react";
import { INDIA_DOTS, INDIA_DOTS_SAMPLES } from "./india-dots";

gsap.registerPlugin(useGSAP, ScrollTrigger);

type RGB = [number, number, number];

/** Must match the value india-dots.ts was generated with (scripts/gen-india-dots.mjs). */
const MAP_SAMPLES = INDIA_DOTS_SAMPLES;

/** Where the camera settles over India. */
const INDIA_CENTER: [number, number] = [22.5, 80.5];

/** Scene 1: globe radius as a fraction of the viewport (whichever is smaller). */
const RADIUS_OVERVIEW = { ofHeight: 0.34, ofWidth: 0.42 };
/** Scene 2+: zoomed-in globe radius as a fraction of the viewport (whichever is smaller). */
const RADIUS_ZOOMED = { ofHeight: 1.2, ofWidth: 1.9 };

/** Land dots: black at rest, faded grey once India is highlighted. */
const MAP_BRIGHTNESS_REST = 6;
const MAP_BRIGHTNESS_FADED = 0.4;

/** India highlight colour (a deeper take on the brand lime) and dot size. */
const INDIA_COLOR: RGB = [0.335, 0.67, 0];
const DOT_COLOR: RGB = [0.08, 0.08, 0.08];
const INDIA_DOT_SIZE = 0.013;

/** Share of India's dots each later card recolours, and the seed that picks them. */
const DOTS_PER_CARD = 0.2;
const DOT_SEED = 1947;

type Card = {
  /** Dot colour for this card (cobe RGB, 0–1). Card 1 keeps India's green. */
  color: RGB;
  eyebrow: string;
  title: string;
  body: string;
  stats: [string, string][];
};

const CARDS: Card[] = [
  {
    color: INDIA_COLOR,
    eyebrow: "Focus region / India",
    title: "One of the most climate-exposed economies on Earth.",
    body: "Heatwaves, erratic monsoons and a long, low-lying coastline put more than a billion people on the front line. We help cities and companies see their risk clearly and act on it.",
    stats: [
      ["1.4B", "people"],
      ["7,500 km", "of coastline"],
      ["3rd", "largest emitter"],
    ],
  },
  {
    color: [0.93, 0.42, 0.08],
    eyebrow: "Risk layer 01 / Extreme heat",
    title: "Summers are getting longer, hotter and deadlier.",
    body: "Heatwave days are rising across the northern plains and central India. We map where heat stress meets dense populations, outdoor work and fragile power grids.",
    stats: [
      ["50°C", "recorded peaks"],
      ["Apr–Jun", "heat season"],
      ["~75%", "of workers exposed"],
    ],
  },
  {
    color: [0.15, 0.45, 0.9],
    eyebrow: "Risk layer 02 / Water & monsoon",
    title: "Too much rain, then not enough.",
    body: "A shifting monsoon brings floods and droughts to the same districts within a single year. We track rainfall, groundwater and reservoirs to show where supply is slipping.",
    stats: [
      ["~75%", "of rain in 4 months"],
      ["18%", "of world population"],
      ["4%", "of its fresh water"],
    ],
  },
  {
    color: [0, 0.62, 0.6],
    eyebrow: "Risk layer 03 / Coast & sea level",
    title: "A long coastline facing a rising sea.",
    body: "Cyclones are intensifying and the sea is creeping up along both coasts. We model flood exposure for ports, cities and farmland so planning can start now.",
    stats: [
      ["13", "coastal states & UTs"],
      ["2", "cyclone seasons a year"],
      ["3", "megacities on the coast"],
    ],
  },
];

const toCss = ([r, g, b]: RGB) =>
  `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)})`;

/** Small seeded PRNG, so the "random" dots are the same on every visit. */
const mulberry32 = (seed: number) => () => {
  seed += 0x6d2b79f5;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/**
 * For each India dot: which card (1–3, or 0 for none) recolours it, and a
 * random delay so the dots of one card flip in a scattered order.
 */
const DOT_GROUPS = (() => {
  const rand = mulberry32(DOT_SEED);
  const order = INDIA_DOTS.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const perCard = Math.round(INDIA_DOTS.length * DOTS_PER_CARD);
  const groups = INDIA_DOTS.map(() => ({ card: 0, delay: rand() * 0.5 }));
  order.forEach((dot, rank) => {
    const card = Math.floor(rank / perCard) + 1;
    if (card < CARDS.length) groups[dot].card = card;
  });
  return groups;
})();

/** Scroll length per timeline second, as a share of the viewport height. */
const SCROLL_PER_SECOND = 1.15;

const AUTO_ROTATE_SPEED = 0.0025; // radians per 60fps frame
const THETA_OVERVIEW = 0.28;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Maps t from [start, end] to an eased 0–1. */
const segment = (t: number, start: number, end: number) => {
  const x = clamp01((t - start) / (end - start));
  return x * x * (3 - 2 * x);
};
const mixRGB = (a: RGB, b: RGB, t: number): RGB => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

/** The [phi, theta] that turns a location to face the camera. */
const locationToAngles = (lat: number, lng: number): [number, number] => [
  Math.PI - ((lng * Math.PI) / 180 - Math.PI / 2),
  (lat * Math.PI) / 180,
];

export default function GlobeSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const primaryRef = useRef<HTMLDivElement>(null);
  const secondaryRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const canvas = canvasRef.current;
      if (!section || !canvas) return;

      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const [indiaPhi, indiaTheta] = locationToAngles(...INDIA_CENTER);

      let width = canvas.offsetWidth;
      let height = canvas.offsetHeight;

      // Scroll-driven values (scrubbed by the timeline below).
      //   focus: 0 = spinning overview, 1 = zoomed on India (scene 2)
      //   shift: 0 = India centred,     1 = India moved aside for the card (scene 3)
      //   cards: how far each card's dot recolouring has played (index 0 unused)
      const scroll = { focus: 0, shift: 0, cards: CARDS.map(() => 0) };

      let autoPhi = 0;
      // Which full turn of India to aim for. Frozen while focusing so the
      // globe never jumps a whole revolution mid-scroll.
      let turnTarget: number | null = null;
      let lastMarkerKey = "";

      let globe: ReturnType<typeof createGlobe>;
      try {
        globe = createGlobe(canvas, {
          devicePixelRatio: dpr,
          width,
          height,
          phi: 0,
          theta: THETA_OVERVIEW,
          dark: 0,
          diffuse: 1.2,
          scale: 1,
          mapSamples: MAP_SAMPLES,
          mapBrightness: MAP_BRIGHTNESS_REST,
          baseColor: [1, 1, 1],
          markerColor: DOT_COLOR,
          glowColor: [1, 1, 1],
          markers: [],
          markerElevation: 0,
          markerSurface: 0,
          offset: [0, 0],
        });
      } catch {
        // No WebGL: leave the text-only layout.
        return;
      }

      const render = () => {
        const { focus, shift } = scroll;

        // Auto-rotation eases to a stop as the camera focuses on India.
        if (!reduceMotion) {
          autoPhi += AUTO_ROTATE_SPEED * gsap.ticker.deltaRatio() * (1 - focus);
        }
        if (focus <= 0) {
          turnTarget = null;
        } else if (turnTarget === null) {
          turnTarget =
            indiaPhi +
            Math.PI * 2 * Math.round((autoPhi - indiaPhi) / (Math.PI * 2));
        }

        const zoom = segment(focus, 0, 1);
        const phi = lerp(autoPhi, turnTarget ?? indiaPhi, zoom);
        const theta = lerp(THETA_OVERVIEW, indiaTheta, zoom);

        // Globe size in px is 0.4 * height * scale.
        const rOverview = Math.min(
          height * RADIUS_OVERVIEW.ofHeight,
          width * RADIUS_OVERVIEW.ofWidth,
        );
        const rZoomed = Math.min(
          height * RADIUS_ZOOMED.ofHeight,
          width * RADIUS_ZOOMED.ofWidth,
        );
        // Scene 3: India slides left (or up on narrow screens) to make room.
        const wide = width >= 768;
        const move = segment(shift, 0, 1);

        // On narrow screens India also shrinks a little to fit above the card.
        const radius =
          lerp(rOverview, rZoomed, zoom) * (wide ? 1 : lerp(1, 0.72, move));
        const scale = radius / (0.4 * height);

        const dx = wide ? move * (width * 0.27 - width / 2) : 0;
        const dy = wide ? 0 : move * -height * 0.27;
        // cobe moves the globe by scale * offset / 2 px.
        const offset: [number, number] = [(2 * dx) / scale, (2 * dy) / scale];

        // India's dots appear first, then everything else fades as they turn green.
        const highlight = segment(focus, 0.3, 1);
        const markerSize = INDIA_DOT_SIZE * segment(focus, 0.05, 0.3);

        const next: Parameters<typeof globe.update>[0] = {
          width,
          height,
          phi,
          theta,
          scale,
          offset,
          mapBrightness: lerp(
            MAP_BRIGHTNESS_REST,
            MAP_BRIGHTNESS_FADED,
            highlight,
          ),
          markerColor: mixRGB(DOT_COLOR, INDIA_COLOR, highlight),
        };
        // Rebuild the marker buffer only when sizes or card colours change.
        const markerKey = `${markerSize}|${scroll.cards.join(",")}`;
        if (markerKey !== lastMarkerKey) {
          lastMarkerKey = markerKey;
          const base = next.markerColor as RGB;
          next.markers =
            markerSize > 0
              ? INDIA_DOTS.map((location, i) => {
                  const { card, delay } = DOT_GROUPS[i];
                  const t = card
                    ? segment(scroll.cards[card], delay, delay + 0.5)
                    : 0;
                  return t > 0
                    ? {
                        location,
                        size: markerSize,
                        color: mixRGB(base, CARDS[card].color, t),
                      }
                    : { location, size: markerSize };
                })
              : [];
        }
        globe.update(next);
      };

      // Only draw while the section is on screen.
      let visible = true;
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
      });
      observer.observe(section);

      const tick = () => {
        if (visible) render();
      };
      gsap.ticker.add(tick);

      const onResize = () => {
        width = canvas.offsetWidth;
        height = canvas.offsetHeight;
      };
      window.addEventListener("resize", onResize);

      gsap.fromTo(canvas, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.2 });

      // ---- Scroll story ----------------------------------------------------
      const tl = gsap.timeline({ defaults: { ease: "none" }, paused: true });
      const cards = cardRefs.current;

      // Scene 1 → 2: zoom on India, stop rotating, highlight it.
      tl.to(scroll, { focus: 1, duration: 1 }, 0);

      // Scene 2 → 3: text leaves, India slides aside, the first card rises in.
      tl.to(
        [primaryRef.current, secondaryRef.current],
        { autoAlpha: 0, y: -24, duration: 0.35, ease: "power1.in" },
        1.2,
      ).to(scroll, { shift: 1, duration: 0.7 }, 1.3);

      const riseIn = (card: HTMLDivElement | null, at: number) =>
        tl.fromTo(
          card,
          { y: () => window.innerHeight, autoAlpha: 1 },
          { y: 0, duration: 0.7, ease: "power2.out" },
          at,
        );

      riseIn(cards[0], 1.65);

      // Each later card covers the previous one and recolours its share of India.
      for (let i = 1; i < CARDS.length; i++) {
        const at = 2.65 + (i - 1);
        riseIn(cards[i], at);
        tl.to(
          scroll.cards,
          { [i]: 1, duration: 0.6, ease: "power1.inOut" },
          at + 0.3,
        );
      }

      // Short hold on the last card before the page scrolls on.
      tl.to({}, { duration: 0.35 });

      ScrollTrigger.create({
        animation: tl,
        trigger: section,
        start: "top top",
        end: () => `+=${Math.round(tl.duration() * SCROLL_PER_SECOND * 100)}%`,
        pin: true,
        // <body> is a flex column, where ScrollTrigger turns spacing off by default.
        pinSpacing: true,
        scrub: 0.8,
        invalidateOnRefresh: true,
      });

      return () => {
        gsap.ticker.remove(tick);
        window.removeEventListener("resize", onResize);
        observer.disconnect();
        globe.destroy();
      };
    },
    { scope: sectionRef },
  );

  return (
    <section
      ref={sectionRef}
      className="relative h-svh w-full overflow-hidden bg-background text-secondary"
    >
      {/* cobe wraps the canvas in its own div, so keep it in an absolute layer. */}
      <div className="absolute inset-0">
        <canvas ref={canvasRef} className="invisible block size-full" />
      </div>

      <div className="pointer-events-none relative z-10 flex h-full flex-col justify-between px-6 pt-28 pb-24 md:px-12 md:pb-14">
        <div ref={primaryRef} className="max-w-xl">
          <p className="mb-4 font-mono text-muted-foreground text-xs uppercase tracking-[0.2em]">
            The Climate Guys
          </p>
          <h1 className="font-medium text-5xl leading-[0.95] tracking-tight md:text-7xl">
            Climate action, measured from the ground up.
          </h1>
        </div>

        <div ref={secondaryRef} className="max-w-2xl">
          <p className="text-lg text-muted-foreground leading-snug md:text-2xl">
            We turn emissions, land and water data into decisions for the places
            feeling the change first, starting with India.
          </p>
        </div>
      </div>

      {/* Scene 3 cards: each one rises and covers the last */}
      <section
        id="overview-section"
        data-toc="India Climate Overview"
        className="pointer-events-none absolute inset-0 z-20 flex items-end p-4 pb-20 md:items-center md:justify-end md:p-12"
      >
        <div className="relative h-[min(58%,34rem)] w-full md:h-[78%] md:w-[38%] md:max-w-xl">
          {CARDS.map((card, i) => (
            <div
              key={card.eyebrow}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              className="pointer-events-auto invisible absolute inset-0 flex flex-col gap-6 overflow-hidden rounded-3xl border border-border bg-foreground p-6 shadow-[0_30px_80px_-40px_rgb(0_0_0/0.35)] md:gap-8 md:p-10"
            >
              <div className="flex items-center gap-2 font-mono text-muted-foreground text-xs uppercase tracking-[0.2em]">
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: toCss(card.color) }}
                />
                {card.eyebrow}
              </div>

              <div>
                <h2 className="font-medium text-2xl leading-tight tracking-tight md:text-4xl">
                  {card.title}
                </h2>
                <p className="mt-4 text-muted-foreground text-sm leading-relaxed md:text-base">
                  {card.body}
                </p>
              </div>

              <dl className="mt-auto grid grid-cols-3 gap-4 border-border border-t pt-6">
                {card.stats.map(([value, label]) => (
                  <div key={label}>
                    <dt className="sr-only">{label}</dt>
                    <dd className="font-medium text-xl md:text-2xl">{value}</dd>
                    <dd className="text-muted-foreground text-xs md:text-sm">
                      {label}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </section>
    </section>
  );
}
