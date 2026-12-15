"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ArrowLeft, ArrowRight, ChartNoAxesColumn } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";

gsap.registerPlugin(useGSAP);

const SECTORS = [
  {
    title: "E-mobility",
    tag: "Most funded",
    caption: "Sector with most investment.",
    description:
      "EVs, batteries and charging infrastructure take the largest share of capital deployed this year.",
    image: "/sectors/e-mobility.webp",
  },
  {
    title: "Fintech",
    tag: "Most deals",
    caption: "Payments, lending and wealth, at scale.",
    description:
      "The most active sector by deal count, led by payments infrastructure and digital lending.",
    image: "/sectors/fintech.webp",
  },
  {
    title: "Climate",
    tag: "Fastest growing",
    caption: "Energy, carbon and agri-tech.",
    description:
      "Renewables, carbon markets and agri-tech are growing faster than any other category.",
    image: "/sectors/climate.webp",
  },
  {
    title: "Emerging",
    tag: "First cohort",
    caption: "Segments still assembling their first companies.",
    description:
      "Space-tech, deep-tech and other new segments that are still building their first cohort.",
    image: "/sectors/emerging.webp",
  },
];

const PEEK_RATIO = 0.45; // how much of the previous card stays visible
const MD = "(min-width: 768px)"; // below this, one full-width card at a time

export default function Sectors() {
  const [active, setActive] = useState(0);
  const total = SECTORS.length;

  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const firstRun = useRef(true);

  const prev = () => setActive((i) => Math.max(0, i - 1));
  const next = () => setActive((i) => Math.min(total - 1, i + 1));

  // Where the track should sit for a given index
  const getX = (index: number) => {
    const cards = gsap.utils.toArray<HTMLElement>(
      ".sector-card",
      track.current,
    );
    const card = cards[index];
    if (!card) return 0;
    const prevCard = cards[index - 1];
    const peek =
      prevCard && window.matchMedia(MD).matches
        ? prevCard.offsetWidth * PEEK_RATIO
        : 0;
    return -card.offsetLeft + peek;
  };

  useGSAP(
    () => {
      const instant = firstRun.current;
      firstRun.current = false;
      const d = instant ? 0 : 1;

      // 1. Slide the track
      gsap.to(track.current, {
        x: getX(active),
        duration: 0.9 * d,
        ease: "expo.out",
      });

      // 2. Fill / empty the progress segments in order
      const fills = gsap.utils.toArray<HTMLElement>(".progress-fill");
      fills.forEach((fill, i) => {
        gsap.to(fill, {
          scaleX: i <= active ? 1 : 0,
          duration: 0.6 * d,
          ease: "power3.out",
          delay: i <= active ? Math.max(0, i - active + 1) * 0.08 * d : 0,
        });
      });

      // 3. Bring in the counter + description
      if (!instant) {
        gsap.fromTo(
          ".swap-text",
          { yPercent: 40, autoAlpha: 0 },
          {
            yPercent: 0,
            autoAlpha: 1,
            duration: 0.6,
            ease: "power3.out",
            stagger: 0.06,
          },
        );
      }

      // 4. Zoom the active card's image and show its text; dim the others
      gsap.utils.toArray<HTMLElement>(".sector-card").forEach((card, i) => {
        const isActive = i === active;
        gsap.to(card.querySelector(".card-img"), {
          scale: isActive ? 1 : 1.12,
          duration: 1.2 * d,
          ease: "expo.out",
        });
        gsap.to(card.querySelector(".card-copy"), {
          autoAlpha: isActive ? 1 : 0.55,
          y: isActive ? 0 : 8,
          duration: 0.6 * d,
          ease: "power2.out",
        });
      });
    },
    { scope: root, dependencies: [active] },
  );

  // Keep the track aligned when the window resizes
  useGSAP(
    () => {
      const onResize = () => gsap.set(track.current, { x: getX(active) });
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    },
    { scope: root, dependencies: [active] },
  );

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: suppress
    <section
      ref={root}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") prev();
        if (e.key === "ArrowRight") next();
      }}
      className="relative mx-auto mb-20 w-full max-w-[1200px] overflow-hidden rounded-[2rem] p-6 text-secondary outline-none md:p-14"
      id="sectors"
      data-toc="Sectors"
    >
      {/* Background photo */}
      <Image
        // src="/sectors/background.jpg"
        src="/sectors/climate.webp"
        alt=""
        fill
        priority
        className=" z-0 object-cover"
      />

      <div className="relative rounded-3xl bg-foreground p-6 md:p-10">
        {/* Header */}
        <header className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between ">
          <div>
            <span className="inline-flex items-center gap-2 rounded-md border border-black/15 px-3 py-1.5 font-mono text-xs uppercase tracking-widest">
              <ChartNoAxesColumn className="size-3.5" strokeWidth={2.5} />
              Sectors
            </span>
            <h2 className="mt-5 text-5xl font-light leading-[0.95] tracking-tighter md:text-6xl">
              India&apos;s
              <br />
              <span>sectors.</span>
              {/* <span className="font-serif italic tracking-normal">
                sectors.
              </span> */}
            </h2>
          </div>
          <p className="max-w-md text-base font-light leading-tight text-muted-foreground md:mt-1 text-justify">
            The sectors that take most of the capital, and, behind one card, the
            emerging segments still assembling their first cohort of companies.
          </p>
        </header>

        {/* Body */}
        <div className="mt-12 flex flex-col gap-10 md:flex-row md:gap-12">
          {/* Left column */}
          <div className="flex flex-col md:w-[34%] md:shrink-0">
            <div className="flex items-baseline gap-2 overflow-hidden">
              <span className="swap-text inline-block text-7xl font-light tracking-tighter ">
                {String(active + 1).padStart(2, "0")}
              </span>
              <span className="text-2xl font-light tabular-nums text-muted-foreground">
                /{String(total).padStart(2, "0")}
              </span>
            </div>

            <div className="mt-6 min-h-[5.5rem] overflow-hidden">
              <p
                aria-live="polite"
                className="swap-text max-w-[34ch] text-base font-light leading-relaxed text-muted-foreground"
              >
                {SECTORS[active].description}
              </p>
            </div>

            {/* Progress segments */}
            <div className="mt-6 grid grid-cols-4 gap-1">
              {SECTORS.map((s, i) => (
                <button
                  type="button"
                  key={s.title}
                  onClick={() => setActive(i)}
                  aria-label={`Go to ${s.title}`}
                  className="relative h-5 overflow-hidden rounded border border-black/15"
                >
                  <span className="progress-fill absolute inset-0 origin-left scale-x-0 bg-primary" />
                </button>
              ))}
            </div>

            {/* Arrows */}
            <div className="mt-10 flex gap-3 md:mt-auto">
              <button
                type="button"
                onClick={prev}
                disabled={active === 0}
                aria-label="Previous"
                className="grid size-14 place-items-center rounded-xl border border-black/15 transition hover:bg-black/5 disabled:opacity-40"
              >
                <ArrowLeft className="size-5" />
              </button>
              <button
                type="button"
                onClick={next}
                disabled={active === total - 1}
                aria-label="Next"
                className="grid size-14 place-items-center rounded-xl bg-secondary text-foreground transition hover:opacity-90 disabled:opacity-40"
              >
                <ArrowRight className="size-5" />
              </button>
            </div>
          </div>

          {/* Carousel */}
          <div className="min-w-0 flex-1 overflow-hidden rounded-3xl">
            <div ref={track} className="flex gap-5 will-change-transform">
              {SECTORS.map((s, i) => (
                // biome-ignore lint/a11y/useKeyWithClickEvents: supress
                <article
                  key={s.title}
                  onClick={() => setActive(i)}
                  className="sector-card relative h-[25rem] w-full shrink-0 md:w-[52%] cursor-pointer overflow-hidden rounded-3xl"
                >
                  <Image
                    src={s.image}
                    alt={s.title}
                    fill
                    sizes="(min-width: 768px) 40vw, 90vw"
                    className="card-img object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />

                  <span className="absolute left-5 top-5 rounded-md bg-white/85 px-3 py-1.5 font-mono text-xs uppercase tracking-widest text-black backdrop-blur">
                    {s.tag}
                  </span>

                  <div className="card-copy absolute inset-x-0 bottom-0 p-6 text-white">
                    <p className="text-4xl font-light tracking-tight">
                      {s.title}
                    </p>
                    <p className="mt-2 max-w-[32ch] text-base font-light text-white/80">
                      {s.caption}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
