"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ArrowRight, XIcon } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

gsap.registerPlugin(useGSAP);

const getPanelWidth = () =>
  window.innerWidth < 768
    ? window.innerWidth - 16
    : Math.min(window.innerWidth * 0.5, 700);

const MENU_ITEMS = ["Home", "About", "Service", "Report"];

// TODO: point these at the real pages / profiles.
const CONTACT_HREF = "#contact";
const SECONDARY_LINKS = [
  { label: "Education", href: "#education" },
  { label: "Resources", href: "#resources" },
  { label: "Locations", href: "#locations" },
];
const SOCIALS = [
  { label: "LinkedIn", href: "#linkedin", icon: "/linkedin.svg" },
  { label: "Instagram", href: "#instagram", icon: "/instagram.svg" },
];

/** Hover: the word rolls up and a copy rolls in from below. */
function RollText({
  children,
  hoverClassName = "text-muted-foreground",
}: {
  children: string;
  hoverClassName?: string;
}) {
  return (
    <span className="relative block overflow-hidden">
      <span className="block transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:-translate-y-full motion-safe:group-focus-visible:-translate-y-full">
        {children}
      </span>
      <span
        aria-hidden="true"
        className={`absolute inset-0 block translate-y-full ${hoverClassName} transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:translate-y-0 motion-safe:group-focus-visible:translate-y-0`}
      >
        {children}
      </span>
    </span>
  );
}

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
          rounded-lg px-2.5 py-3 transition-colors duration-300
          ${isScrollingDown ? "bg-transparent" : "bg-foreground"}`}
      >
        <h4 className="text-xl font-[400] text-secondary bg-primary px-2 py-1 rounded-[5px]">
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
                className="group flex items-center gap-3 text-[28px] text-secondary outline-none"
              >
                <span className="font-mono text-xs text-muted-foreground transition-colors duration-300 group-hover:text-secondary">
                  0{index + 1}
                </span>
                <RollText>{item}</RollText>
                <ArrowRight
                  aria-hidden="true"
                  className="size-5 -translate-x-2 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
                />
              </a>
            ))}
          </nav>

          <div>
            {/* Links */}
            <div className="m-4 flex items-end justify-between gap-4 text-sm tracking-tighter text-secondary">
              <ul className="grid grid-cols-2 gap-x-10 gap-y-1">
                {SECONDARY_LINKS.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      onClick={closeMenu}
                      className="relative inline-block py-0.5 after:absolute after:bottom-0 after:left-0 after:h-px after:w-full after:origin-right after:scale-x-0 after:bg-current after:transition-transform after:duration-300 hover:after:origin-left hover:after:scale-x-100 focus-visible:after:origin-left focus-visible:after:scale-x-100 outline-none"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>

              <div className="flex gap-2">
                {SOCIALS.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    aria-label={social.label}
                    className="group flex size-12 items-center justify-center rounded-full bg-background text-secondary transition-[background-color,translate] duration-300 hover:bg-secondary hover:text-primary focus-visible:bg-secondary focus-visible:text-primary motion-safe:hover:-translate-y-0.5 outline-none"
                  >
                    {/* The SVG is used as a mask so the icon takes the text colour. */}
                    <span
                      aria-hidden="true"
                      className="size-5 bg-current transition-transform duration-300 [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain] motion-safe:group-hover:scale-110"
                      style={{ maskImage: `url(${social.icon})` }}
                    />
                  </a>
                ))}
              </div>
            </div>

            {/* Contact card: lime card with the field photo along the bottom */}
            <a
              data-menu-image
              href={CONTACT_HREF}
              onClick={closeMenu}
              className="group relative mx-2 mb-2 flex h-[30%] min-h-40 items-start overflow-hidden rounded-[22px] border border-foreground/80 bg-primary p-5 text-secondary outline-none focus-visible:ring-2 focus-visible:ring-secondary md:h-[32%] md:min-h-64 md:rounded-[24px] md:p-6"
            >
              <Image
                src="/sectors/climate.webp"
                alt=""
                fill
                sizes="(min-width: 768px) 700px, 100vw"
                className="object-cover object-[50%_42%] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:scale-105 [mask-image:linear-gradient(to_bottom,transparent_0%,black_38%)]"
              />

              <span className="relative z-10 text-3xl font-normal tracking-tight md:text-4xl">
                <RollText hoverClassName="text-secondary">Contact</RollText>
              </span>

              <span className="absolute right-5 bottom-5 z-10 flex size-12 items-center justify-center rounded-full bg-background text-secondary transition-colors duration-300 group-hover:bg-secondary group-hover:text-primary">
                <ArrowRight className="size-4 transition-transform duration-300 motion-safe:group-hover:-rotate-45" />
              </span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
