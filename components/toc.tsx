"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useCallback, useEffect, useRef, useState } from "react";

gsap.registerPlugin(useGSAP);

type Section = { id: string; label: string };

const COLLAPSED_W = 262;
const ROW_H = 52;
const ITEM_H = 48;
const LIST_PAD = 8;
const MAX_W = 420;

const countRef = { current: 0 };

const getPanelWidth = () => Math.min(window.innerWidth - 16, MAX_W);
const getPanelHeight = () =>
  Math.min(
    window.innerHeight - 16,
    countRef.current ? countRef.current * ITEM_H + LIST_PAD + ROW_H : ROW_H,
  );

export default function TOC() {
  const [sections, setSections] = useState<Section[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLButtonElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  const activeIndex = sections.findIndex((s) => s.id === activeId);
  const hasPrev = activeIndex > 0;
  const hasNext = activeIndex !== -1 && activeIndex < sections.length - 1;

  useEffect(() => {
    const found = Array.from(
      document.querySelectorAll<HTMLElement>("[data-toc][id]"),
    ).map((el) => ({ id: el.id, label: el.dataset.toc || el.id }));

    countRef.current = found.length;
    setSections(found);
    setActiveId((current) => current ?? found[0]?.id ?? null);
  }, []);

  useEffect(() => {
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveId(entry.target.id);
        }
      },
      // A thin band across the middle of the viewport
      { rootMargin: "-45% 0px -54% 0px" },
    );

    sections.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [sections]);

  useGSAP(
    () => {
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const d = (seconds: number) => (reduceMotion ? 0.01 : seconds);

      gsap.set("[data-toc-list]", { autoAlpha: 0 });
      gsap.set("[data-toc-item]", { autoAlpha: 0, y: 14 });

      const tl = gsap.timeline({
        paused: true,
        onComplete: () => {
          rootRef.current
            ?.querySelector<HTMLElement>('[data-toc-item][aria-current="true"]')
            ?.focus();
        },
        onReverseComplete: () => labelRef.current?.focus(),
      });

      tl.to(
        "[data-toc-panel]",
        {
          width: getPanelWidth,
          height: getPanelHeight,
          borderRadius: 28,
          duration: d(0.6),
          ease: "power3.inOut",
        },
        0,
      )
        .to("[data-toc-list]", { autoAlpha: 1, duration: 0.01 }, 0.2)
        .to(
          "[data-toc-item]",
          {
            autoAlpha: 1,
            y: 0,
            duration: d(0.4),
            // Items rise from the bottom row upward
            stagger: reduceMotion ? 0 : { each: 0.06, from: "end" },
            ease: "power3.out",
          },
          0.25,
        );

      tlRef.current = tl;
    },
    { scope: rootRef, dependencies: [sections], revertOnUpdate: true },
  );

  const openToc = useCallback(() => {
    const tl = tlRef.current;
    if (!tl) return;

    setIsOpen(true);
    if (tl.progress() === 0) tl.invalidate();
    tl.play();
  }, []);

  const closeToc = useCallback(() => {
    setIsOpen(false);
    tlRef.current?.reverse();
  }, []);

  // Navigation
  const goTo = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (!el) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    setActiveId(id);
    el.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
  }, []);

  const goPrev = () => hasPrev && goTo(sections[activeIndex - 1].id);
  const goNext = () => hasNext && goTo(sections[activeIndex + 1].id);

  const handleSelect = (id: string) => {
    goTo(id);
    closeToc();
  };

  // Resize
  useEffect(() => {
    const handleResize = () => {
      const tl = tlRef.current;
      if (!tl) return;

      const progress = tl.progress();
      tl.progress(0).invalidate().progress(progress);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Closing
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeToc();
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) closeToc();
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("pointerdown", handlePointerDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [isOpen, closeToc]);

  const arrowClass = `flex h-11 w-11 shrink-0 items-center justify-center
    rounded-full bg-background text-secondary transition
    duration-300 enabled:hover:scale-95 disabled:opacity-40`;

  return (
    <div
      ref={rootRef}
      className="pointer-events-none fixed inset-x-0 bottom-2 z-30 flex justify-center"
    >
      <div
        data-toc-panel
        style={{ width: COLLAPSED_W, height: ROW_H }}
        className="pointer-events-auto relative box-border overflow-hidden
          rounded-[26px] bg-foreground text-secondary"
      >
        <div
          data-toc-list
          aria-hidden={!isOpen}
          style={{
            width: `min(calc(100vw - 16px), ${MAX_W}px)`,
            maxHeight: `calc(100dvh - 16px - ${ROW_H}px)`,
          }}
          className={`absolute left-1/2 -translate-x-1/2 overflow-y-auto
            box-border flex flex-col p-1
            ${isOpen ? "pointer-events-auto" : "pointer-events-none"}`}
          ref={(node) => {
            if (node) node.style.bottom = `${ROW_H}px`;
          }}
        >
          {sections.map(({ id, label }) => {
            const isActive = id === activeId;

            return (
              <button
                key={id}
                type="button"
                data-toc-item
                tabIndex={isOpen ? 0 : -1}
                aria-current={isActive ? "true" : undefined}
                onClick={() => handleSelect(id)}
                style={{ height: ITEM_H }}
                className={`w-full shrink-0 rounded-full px-4 text-center text-lg
                  transition-colors duration-300
                  ${isActive ? "bg-background" : "hover:bg-background/50"}`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div
          style={{ height: ROW_H }}
          className="absolute inset-x-0 bottom-0 flex items-center gap-2 p-1"
        >
          <button
            type="button"
            onClick={goPrev}
            disabled={!hasPrev}
            aria-label="Previous section"
            className={arrowClass}
          >
            ←
          </button>

          <button
            type="button"
            ref={labelRef}
            onClick={isOpen ? closeToc : openToc}
            aria-expanded={isOpen}
            aria-label={isOpen ? "Close sections" : "Open sections"}
            className="h-11 min-w-0 flex-1 truncate px-2 text-center"
          >
            {isOpen ? "Close" : (sections[activeIndex]?.label ?? "Sections")}
          </button>

          <button
            type="button"
            onClick={goNext}
            disabled={!hasNext}
            aria-label="Next section"
            className={arrowClass}
          >
            →
          </button>
        </div>
      </div>
    </div>
  );
}
