"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ArrowRight, XIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

gsap.registerPlugin(useGSAP);

const getPanelWidth = () =>
  window.innerWidth < 768
    ? window.innerWidth - 16
    : Math.min(window.innerWidth * 0.5, 700);

const MENU_ITEMS = ["Home", "About", "Service", "Report"];

export default function Header() {
  const [isScrollingDown, setIsScrollingDown] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  // Header scoll animation
  useEffect(() => {
    let lastScrollY = window.scrollY;
    let rafId = 0;
    let ticking = false;

    const update = () => {
      const currentScrollY = window.scrollY;

      if (currentScrollY <= 8) {
        setIsScrollingDown(false);
        lastScrollY = currentScrollY;
      } else if (Math.abs(currentScrollY - lastScrollY) > 5) {
        setIsScrollingDown(currentScrollY > lastScrollY);
        lastScrollY = currentScrollY;
      }

      ticking = false;
    };

    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      rafId = requestAnimationFrame(update);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      cancelAnimationFrame(rafId);
    };
  }, []);

  // Menu timeline
  useGSAP(
    () => {
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const d = (seconds: number) => (reduceMotion ? 0.01 : seconds);

      gsap.set("[data-overlay]", { autoAlpha: 0 });
      gsap.set("[data-content]", { autoAlpha: 0 });
      gsap.set("[data-close]", { autoAlpha: 0, scale: 0.8 });
      gsap.set("[data-menu-item]", { autoAlpha: 0, y: 18 });
      gsap.set("[data-menu-image]", { autoAlpha: 0, y: 25 });

      const tl = gsap.timeline({
        paused: true,
        onComplete: () => closeRef.current?.focus(),
        onReverseComplete: () => triggerRef.current?.focus(),
      });

      tl.to(
        "[data-overlay]",
        { autoAlpha: 1, duration: d(0.4), ease: "power2.out" },
        0,
      )
        .to(
          "[data-menu]",
          {
            top: 8,
            right: 8,
            width: getPanelWidth,
            height: () => window.innerHeight - 16,
            borderRadius: 16,
            duration: d(0.75),
            ease: "power3.inOut",
          },
          0,
        )
        .to(
          "[data-trigger]",
          { autoAlpha: 0, scale: 0.7, duration: d(0.2), ease: "power2.in" },
          0,
        )
        .to("[data-content]", { autoAlpha: 1, duration: 0.01 }, 0.4)
        .to(
          "[data-close]",
          {
            autoAlpha: 1,
            scale: 1,
            duration: d(0.2),
            ease: "back.out(1.7)",
          },
          0.5,
        )
        .to(
          "[data-menu-item]",
          {
            autoAlpha: 1,
            y: 0,
            duration: d(0.4),
            stagger: reduceMotion ? 0 : 0.09,
            ease: "power3.out",
          },
          0.48,
        )
        .to(
          "[data-menu-image]",
          { autoAlpha: 1, y: 0, duration: d(0.45), ease: "power3.out" },
          0.85,
        );

      tlRef.current = tl;
    },
    { scope: rootRef },
  );

  // Open Close
  const openMenu = useCallback(() => {
    const tl = tlRef.current;
    if (!tl) return;

    setIsMenuOpen(true);
    if (tl.progress() === 0) tl.invalidate();
    tl.play();
  }, []);

  const closeMenu = useCallback(() => {
    setIsMenuOpen(false);
    tlRef.current?.reverse();
  }, []);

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

  // Scroll lock
  useEffect(() => {
    if (!isMenuOpen) return;

    const html = document.documentElement;
    const previousOverflow = document.body.style.overflow;
    const previousGutter = html.style.scrollbarGutter;

    html.style.scrollbarGutter = "stable";
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMenu();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      html.style.scrollbarGutter = previousGutter;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen, closeMenu]);

  const dotClass = isScrollingDown ? "bg-black" : "bg-secondary";

  return (
    <div ref={rootRef}>
      {/* Header */}
      <nav
        className={`fixed top-2 left-2 right-2 z-30 flex items-center justify-between
          rounded-lg px-2.5 py-4 transition-colors duration-300
          ${isScrollingDown ? "bg-transparent" : "bg-foreground"}`}
      >
        <h4 className="text-xl font-[400] text-secondary bg-primary px-1 rounded-[5px]">
          theclimateguys
        </h4>
        <p className="text-base text-secondary mr-14">menu</p>
      </nav>

      {/* Background blur overlay */}
      <div
        data-overlay
        onClick={closeMenu}
        aria-hidden="true"
        className="fixed inset-0 z-40 bg-black/10 backdrop-blur-sm"
      />

      <div
        data-menu
        className={`fixed top-[18px] right-[18px] z-50 h-10 w-10
          overflow-hidden rounded-[20px] border box-border
          transition-colors duration-300
          ${
            isMenuOpen
              ? "bg-foreground border-foreground/80"
              : isScrollingDown
                ? "bg-foreground border-transparent"
                : "bg-background border-transparent"
          }`}
      >
        <button
          type="button"
          data-trigger
          ref={triggerRef}
          onClick={openMenu}
          aria-label="Open menu"
          aria-expanded={isMenuOpen}
          className="absolute inset-0 flex items-center justify-center gap-1 cursor-pointer hover:scale-90 transition-transform duration-300"
        >
          <span className={`h-2 w-2 rounded-full ${dotClass}`} />
          <span className={`h-2 w-2 rounded-full ${dotClass}`} />
        </button>

        <div
          data-content
          aria-hidden={!isMenuOpen}
          className={`absolute top-0 right-0 box-border flex flex-col justify-between
            h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] md:w-[min(50vw,700px)]
            ${isMenuOpen ? "pointer-events-auto" : "pointer-events-none"}`}
        >
          <div
            className="absolute top-4 right-20 flex h-12 w-12 items-center justify-center
              text-sm text-secondary"
          >
            Close
          </div>

          {/* Close button */}
          <button
            type="button"
            data-close
            ref={closeRef}
            onClick={closeMenu}
            aria-label="Close menu"
            className="absolute top-4 right-4 flex h-12 w-12 items-center
              justify-center rounded-full bg-primary
              text-4xl text-secondary cursor-pointer"
          >
            <XIcon className="font-thin" />
          </button>

          {/* Menu links */}
          <nav className="flex flex-col items-start gap-0 pt-7 pr-16 p-5">
            {MENU_ITEMS.map((item, index) => (
              <a
                key={item}
                href={`#section-${index + 1}`}
                data-menu-item
                onClick={closeMenu}
                className="text-[28px] text-secondary hover:text-muted-foreground transition-colors duration-300"
              >
                {item}
              </a>
            ))}
          </nav>

          <div>
            {/* Links */}
            <div className="grid grid-cols-3 m-4 text-secondary tracking-tighter text-sm">
              <div className="flex-col col-span-1">
                <div>Education</div>
                <div>Resources</div>
              </div>
              <div className="col-span-1">
                <a href="/">Locations</a>
              </div>

              <div className="flex gap-2 col-span-1 items-end justify-end">
                <a
                  href="#instagram"
                  aria-label="Instagram"
                  className="flex h-12 w-12
                  items-center justify-center rounded-full
                  bg-background text-secondary
                  transition-transform duration-300 hover:scale-95"
                >
                  {/* <Instagram className="h-7 w-7" /> */}L
                </a>
                <a
                  href="#instagram"
                  aria-label="Instagram"
                  className="flex h-12 w-12
                  items-center justify-center rounded-full
                  bg-background text-secondary
                  transition-transform duration-300 hover:scale-95"
                >
                  {/* <Instagram className="h-7 w-7" /> */}I
                </a>
              </div>
            </div>

            {/* Image section */}
            <div
              data-menu-image
              className="relative mt-0 mx-2 mb-2 flex
            h-[30%] min-h-40 md:h-[32%] md:min-h-64
            items-start justify-between overflow-hidden
            rounded-[22px] md:rounded-[24px]
            border border-foreground/80
            bg-lime-300 p-5 md:p-6
            text-secondary"
            >
              {/* Contact heading */}
              <span
                className="relative z-10 text-3xl md:text-4xl
            font-normal tracking-tight"
              >
                Contact
              </span>

              {/* Arrow button */}
              <button
                type="button"
                aria-label="Go to contact"
                onClick={() => {
                  closeMenu();
                  window.location.href = "#contact";
                }}
                className="absolute bottom-5 right-5 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-background text-secondary transition-transform duration-300 hover:scale-95"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
