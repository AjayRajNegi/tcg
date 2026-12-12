"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Plus } from "lucide-react";
import { useRef } from "react";

gsap.registerPlugin(useGSAP);

/** Minimum time (s) the counter takes to reach 100%, even on an instant load. */
const MIN_DURATION = 2.4;
/** Safety net (s): treat the page as loaded after this, whatever is still pending. */
const MAX_WAIT = 8;
/** Box size (px) while counting, and after it turns into a "+". */
const BOX_LOADING = 56;
const BOX_FINAL = 28;
/** How quickly the crosshair catches up with the cursor (s). */
const FOLLOW_DURATION = 0.55;

/**
 * Reports the fraction (0–1) of real page work that has finished:
 * the window `load` event, web fonts, and any eager images still loading.
 */
function trackLoad(onChange: (fraction: number) => void) {
  const pendingImages = Array.from(document.images).filter(
    (img) => !img.complete && img.loading !== "lazy",
  );
  const total = 2 + pendingImages.length;
  let done = 0;
  let cancelled = false;

  const step = () => {
    if (cancelled) return;
    done += 1;
    onChange(Math.min(done / total, 1));
  };

  if (document.readyState === "complete") step();
  else window.addEventListener("load", step, { once: true });

  document.fonts.ready.then(step, step);

  for (const img of pendingImages) {
    img.addEventListener("load", step, { once: true });
    img.addEventListener("error", step, { once: true });
  }

  return () => {
    cancelled = true;
    window.removeEventListener("load", step);
    for (const img of pendingImages) {
      img.removeEventListener("load", step);
      img.removeEventListener("error", step);
    }
  };
}

export default function IntroLoader() {
  const panelsRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);
  const plusRef = useRef<HTMLSpanElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const q1Ref = useRef<HTMLDivElement>(null);
  const q2Ref = useRef<HTMLDivElement>(null);
  const q3Ref = useRef<HTMLDivElement>(null);
  const q4Ref = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const box = boxRef.current;
    const percent = percentRef.current;
    const plus = plusRef.current;
    const top = topRef.current;
    const bottom = bottomRef.current;
    const left = leftRef.current;
    const right = rightRef.current;
    const panels = panelsRef.current;
    if (
      !box ||
      !percent ||
      !plus ||
      !top ||
      !bottom ||
      !left ||
      !right ||
      !panels
    )
      return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // Single source of truth that every frame is drawn from.
    const state = {
      progress: 0, // 0–100 shown in the box; also drives line length
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
      box: BOX_LOADING,
      following: false, // true once the cursor has taken over the center
    };

    const draw = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (!state.following) {
        state.x = w / 2;
        state.y = h / 2;
      }
      const { x, y } = state;
      const half = state.box / 2;
      const k = state.progress / 100;

      box.style.width = `${state.box}px`;
      box.style.height = `${state.box}px`;
      box.style.transform = `translate3d(${x - half}px, ${y - half}px, 0)`;

      // Each line starts at a screen edge and grows towards the box border.
      const topLen = Math.max(0, k * (y - half));
      const bottomLen = Math.max(0, k * (h - y - half));
      const leftLen = Math.max(0, k * (x - half));
      const rightLen = Math.max(0, k * (w - x - half));

      top.style.height = `${topLen}px`;
      top.style.transform = `translate3d(${x - 0.5}px, 0, 0)`;
      bottom.style.height = `${bottomLen}px`;
      bottom.style.transform = `translate3d(${x - 0.5}px, ${h - bottomLen}px, 0)`;
      left.style.width = `${leftLen}px`;
      left.style.transform = `translate3d(0, ${y - 0.5}px, 0)`;
      right.style.width = `${rightLen}px`;
      right.style.transform = `translate3d(${w - rightLen}px, ${y - 0.5}px, 0)`;
    };

    // Keep the page still underneath the loader.
    const root = document.documentElement;
    const prevOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    window.scrollTo(0, 0);
    let scrollUnlocked = false;
    const unlockScroll = () => {
      if (scrollUnlocked) return;
      scrollUnlocked = true;
      root.style.overflow = prevOverflow;
    };

    // ---- Loading phase -----------------------------------------------------
    let realProgress = 0;
    const stopTracking = trackLoad((f) => {
      realProgress = f;
    });

    const start = performance.now();
    const timeEase = gsap.parseEase("power1.inOut");
    const minDuration = reduceMotion ? 0.6 : MIN_DURATION;
    let loading = true;

    const tick = () => {
      if (loading) {
        const elapsed = (performance.now() - start) / 1000;
        // Never ahead of the real load, never faster than the minimum time.
        const timeCap = timeEase(Math.min(elapsed / minDuration, 1));
        const real = elapsed >= MAX_WAIT ? 1 : realProgress;
        const target = Math.min(real, timeCap) * 100;

        // Smoothly chase the target (frame-rate independent).
        const ease = 1 - (1 - 0.12) ** gsap.ticker.deltaRatio();
        state.progress += (target - state.progress) * ease;

        if (target >= 100 && state.progress > 99.6) {
          state.progress = 100;
          loading = false;
          percent.textContent = "100%";
          reveal();
        } else {
          percent.textContent = `${Math.floor(state.progress)}%`;
        }
      }
      draw();
    };

    gsap.ticker.add(tick);

    // ---- Crosshair follows the cursor after the reveal ---------------------
    let xTo: ((v: number) => void) | null = null;
    let yTo: ((v: number) => void) | null = null;

    const onPointerMove = (e: PointerEvent) => {
      if (!xTo || !yTo) return;
      if (!state.following) {
        state.following = true;
      }
      xTo(e.clientX);
      yTo(e.clientY);
    };

    const enableFollow = () => {
      const duration = reduceMotion ? 0 : FOLLOW_DURATION;
      xTo = gsap.quickTo(state, "x", { duration, ease: "power3.out" });
      yTo = gsap.quickTo(state, "y", { duration, ease: "power3.out" });
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });

    // ---- Reveal ------------------------------------------------------------
    const quadrants = [
      // 1st (top-left): height shrinks from bottom to top
      { el: q1Ref.current, vars: { scaleY: 0, transformOrigin: "50% 0%" } },
      // 2nd (top-right): width shrinks from left to right
      { el: q2Ref.current, vars: { scaleX: 0, transformOrigin: "100% 50%" } },
      // 3rd (bottom-left): width shrinks from right to left
      { el: q3Ref.current, vars: { scaleX: 0, transformOrigin: "0% 50%" } },
      // 4th (bottom-right): height shrinks from top to bottom
      { el: q4Ref.current, vars: { scaleY: 0, transformOrigin: "50% 100%" } },
    ];

    const reveal = () => {
      stopTracking();
      const tl = gsap.timeline({
        defaults: { ease: "power3.inOut" },
        onComplete: () => {
          gsap.set(panels, { display: "none" });
          enableFollow();
        },
      });

      // Percentage gives way to a "+", and the box shrinks.
      tl.to(
        percent,
        { autoAlpha: 0, scale: 0.6, duration: 0.25, ease: "power2.in" },
        0.15,
      )
        .to(state, { box: BOX_FINAL, duration: 0.7 }, 0.2)
        .fromTo(
          plus,
          { autoAlpha: 0, scale: 0.4, rotate: -90 },
          {
            autoAlpha: 1,
            scale: 1,
            rotate: 0,
            duration: 0.55,
            ease: "power3.out",
          },
          0.35,
        );

      // Each quadrant uncovers the page in its own direction.
      const revealAt = 0.8;
      tl.add(() => {
        // Drop the seam-hiding backdrop and let the page scroll again.
        panels.style.backgroundColor = "transparent";
        unlockScroll();
      }, revealAt);

      quadrants.forEach(({ el, vars }, i) => {
        if (!el) return;
        const tween = reduceMotion
          ? { autoAlpha: 0, duration: 0.4, ease: "none" }
          : { ...vars, duration: 1.1, ease: "power4.inOut" };
        tl.to(el, tween, revealAt + i * 0.15);
      });
    };

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("pointermove", onPointerMove);
      stopTracking();
      unlockScroll();
    };
  });

  const panelClass = "absolute h-1/2 w-1/2 bg-secondary will-change-transform";

  return (
    <>
      {/* Foreground panels, which split into quadrants to reveal the page */}
      <div
        ref={panelsRef}
        aria-hidden="true"
        className="fixed inset-0 z-90 bg-secondary"
      >
        <div ref={q1Ref} className={`${panelClass} top-0 left-0`} />
        <div ref={q2Ref} className={`${panelClass} top-0 right-0`} />
        <div ref={q3Ref} className={`${panelClass} bottom-0 left-0`} />
        <div ref={q4Ref} className={`${panelClass} right-0 bottom-0`} />
      </div>

      {/* Crosshair: box + four lines. Difference blending keeps it visible on any background. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-100 overflow-hidden text-white mix-blend-difference"
      >
        <div
          ref={topRef}
          className="absolute top-0 left-0 h-0 w-px bg-current"
        />
        <div
          ref={bottomRef}
          className="absolute top-0 left-0 h-0 w-px bg-current"
        />
        <div
          ref={leftRef}
          className="absolute top-0 left-0 h-px w-0 bg-current"
        />
        <div
          ref={rightRef}
          className="absolute top-0 left-0 h-px w-0 bg-current"
        />

        <div
          ref={boxRef}
          className="absolute top-0 left-0 rounded-md border border-current"
          style={{
            width: BOX_LOADING,
            height: BOX_LOADING,
            transform: `translate3d(calc(50vw - ${BOX_LOADING / 2}px), calc(50vh - ${BOX_LOADING / 2}px), 0)`,
          }}
        >
          <span
            ref={percentRef}
            className="absolute inset-0 grid place-items-center font-mono text-[11px] tabular-nums"
          >
            0%
          </span>
          <span
            ref={plusRef}
            className="invisible absolute inset-0 grid place-items-center opacity-0"
          >
            <Plus size={14} strokeWidth={1.25} />
          </span>
        </div>
      </div>
    </>
  );
}
