import { ArrowRight, ArrowUp, Mail } from "lucide-react";
import Image from "next/image";

const REPORTS_HREF = "#";

const COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Research",
    links: [
      { label: "The India picture", href: "#overview-section" },
      { label: "Sectors", href: "#sectors" },
      { label: "Search", href: "#" },
    ],
  },
  {
    title: "The report",
    links: [
      { label: "Get access to published reports", href: REPORTS_HREF },
      { label: "Contribute to ongoing report", href: "#" },
      { label: "What it contains", href: "#" },
    ],
  },
  {
    title: "About",
    links: [
      { label: "About the research", href: "#" },
      { label: "The opening sequence", href: "#" },
      { label: "Privacy", href: "#" },
    ],
  },
];

const EMAIL = "info@theclimateguys.com";

const LINK =
  "rounded-sm text-foreground/70 transition-colors duration-200 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export default function Footer() {
  return (
    <footer id="footer" data-toc="Footer" className="">
      <div className="overflow-hidden bg-secondary text-foreground [container-type:inline-size]">
        {/* ---- Call to action over the image ---- */}
        <div className="relative isolate flex min-h-[clamp(420px,70svh,640px)] flex-col items-center justify-center px-6 py-20 text-center">
          <Image
            src="/sectors/climate.webp"
            alt=""
            fill
            sizes="100vw"
            className="-z-20 object-cover object-center"
          />
          {/* Darkens the photo and fades it into the footer below */}
          <div className="-z-10 absolute inset-0 bg-linear-to-b from-secondary/70 via-secondary/45 to-secondary" />

          <span className="rounded-md border border-white/20 bg-secondary/30 px-2.5 py-1 font-mono text-[11px] tracking-widest uppercase backdrop-blur-sm">
            The full report
          </span>
          <h2 className="mt-6 max-w-[14ch] text-5xl leading-[0.95] font-light tracking-tighter text-balance md:text-7xl">
            India&apos;s climate future{" "}
            <em className="italic">is being built today.</em>
          </h2>
          <a
            href={REPORTS_HREF}
            className="group mt-10 inline-flex items-center gap-3 rounded-md bg-primary py-2.5 pr-2.5 pl-4 font-mono text-[11px] tracking-wider text-secondary uppercase md:pl-5 md:text-xs md:tracking-widest transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            Get access to published reports
            <span className="grid size-7 place-items-center rounded-[5px] bg-secondary text-primary">
              <ArrowRight
                className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                strokeWidth={2.5}
              />
            </span>
          </a>
        </div>

        {/* ---- Brand + link columns ---- */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 px-6 pt-6 md:grid-cols-[1.5fr_repeat(4,1fr)] md:gap-8 md:px-12">
          <div className="col-span-2 md:col-span-1">
            <p className="inline-block rounded-[5px] bg-primary px-1 text-xl text-secondary">
              theclimateguys
            </p>
            <p className="mt-4 max-w-xs text-sm leading-relaxed font-light text-foreground/60">
              Where climate capital is flowing in India, where the gaps are, and
              what is becoming investable.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h3 className="font-mono text-[11px] tracking-widest text-primary uppercase">
                {col.title}
              </h3>
              <ul className="mt-4 flex flex-col gap-2.5 text-sm">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a href={l.href} className={LINK}>
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="col-span-2 md:col-span-1">
            <h3 className="font-mono text-[11px] tracking-widest text-primary uppercase">
              Contact
            </h3>
            <a
              href={`mailto:${EMAIL}`}
              className={`${LINK} mt-4 inline-flex items-center gap-2 text-sm break-all`}
            >
              <Mail
                className="size-4 shrink-0 text-primary"
                strokeWidth={1.75}
              />
              {EMAIL}
            </a>
          </div>
        </div>

        {/* ---- Outlined wordmark, sized to the footer's width ---- */}
        <p
          aria-hidden="true"
          className="mt-14 px-6 text-[calc((100cqw-3rem)*0.155)] leading-[0.8] md:text-[calc((100cqw-6rem)*0.155)] font-light tracking-tighter whitespace-nowrap text-transparent select-none [-webkit-text-stroke:1px_rgb(255_255_255/0.16)] md:mt-20 md:px-12"
        >
          theclimateguys
        </p>

        {/* ---- Bottom bar ---- */}
        <div className="mx-6 mt-6 flex items-center justify-between gap-4 border-t border-white/10 pt-5 pb-24 font-mono md:pb-5 text-[11px] tracking-widest text-foreground/50 uppercase md:mx-12">
          <span>© 2026 The Climate Guys</span>
          <a href="#top" className={`${LINK} inline-flex items-center gap-1.5`}>
            Back to top
            <ArrowUp className="size-3.5" strokeWidth={2} />
          </a>
        </div>
      </div>
    </footer>
  );
}
