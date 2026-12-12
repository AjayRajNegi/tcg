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
  const cardRef = useRef<HTMLDivElement>(null);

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
      const scroll = { focus: 0, shift: 0 };

      let autoPhi = 0;
      // Which full turn of India to aim for. Frozen while focusing so the
      // globe never jumps a whole revolution mid-scroll.
      let turnTarget: number | null = null;
      let lastMarkerSize = -1;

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
        if (markerSize !== lastMarkerSize) {
          lastMarkerSize = markerSize;
          next.markers =
            markerSize > 0
              ? INDIA_DOTS.map((location) => ({ location, size: markerSize }))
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
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "+=300%",
          pin: true,
          // <body> is a flex column, where ScrollTrigger turns spacing off by default.
          pinSpacing: true,
          scrub: 0.8,
          invalidateOnRefresh: true,
        },
      });

      // Scene 1 → 2: zoom on India, stop rotating, highlight it.
      tl.to(scroll, { focus: 1, duration: 1 }, 0);

      // Scene 2 → 3: text leaves, India slides aside, the card rises in.
      tl.to(
        [primaryRef.current, secondaryRef.current],
        { autoAlpha: 0, y: -24, duration: 0.35, ease: "power1.in" },
        1.2,
      )
        .to(scroll, { shift: 1, duration: 0.7 }, 1.3)
        .fromTo(
          cardRef.current,
          { yPercent: 0, y: () => window.innerHeight, autoAlpha: 1 },
          { y: 0, duration: 0.7, ease: "power2.out" },
          1.65,
        )
        // Short hold so scene 3 rests before the page moves on.
        .to({}, { duration: 0.3 });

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

      {/* Scene 3 card */}
      <div className="pointer-events-none absolute inset-0 z-20 flex items-end p-4 pb-20 md:items-center md:justify-end md:p-12">
        <div
          ref={cardRef}
          className="pointer-events-auto invisible flex w-full flex-col gap-8 rounded-3xl border border-border bg-foreground p-6 shadow-[0_30px_80px_-40px_rgb(0_0_0/0.35)] md:h-[78%] md:w-[38%] md:max-w-xl md:p-10"
        >
          <div className="flex items-center gap-2 font-mono text-muted-foreground text-xs uppercase tracking-[0.2em]">
            <span className="size-2 rounded-full bg-[rgb(86_171_0)]" />
            Focus region / India
          </div>

          <div>
            <h2 className="font-medium text-3xl leading-tight tracking-tight md:text-4xl">
              One of the most climate-exposed economies on Earth.
            </h2>
            <p className="mt-4 text-muted-foreground leading-relaxed">
              Heatwaves, erratic monsoons and a long, low-lying coastline put
              more than a billion people on the front line. We help cities and
              companies see their risk clearly and act on it.
            </p>
          </div>

          <dl className="mt-auto grid grid-cols-3 gap-4 border-border border-t pt-6">
            {[
              ["1.4B", "people"],
              ["7,500 km", "of coastline"],
              ["3rd", "largest emitter"],
            ].map(([value, label]) => (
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
      </div>
    </section>
  );
}
