"use client";

import { Trophy } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import {
  type Statement,
  TOP_ROUND_STATEMENTS,
  TOP_ROUNDS,
  type TopRound,
} from "@/lib/topRounds";
import { cn } from "@/lib/utils";

export default function TopRounds() {
  // Index of the tile opened by a tap. Mouse users get hover; keyboard users get focus.
  const [open, setOpen] = useState<number | null>(null);
  const [top10, top20] = TOP_ROUND_STATEMENTS;

  return (
    <section
      id="top-rounds"
      data-toc="Top Rounds"
      className="mx-auto my-20 w-full px-4 text-secondary md:px-0 "
    >
      <div className="max-w-[1300px] mx-auto p-6 md:p-10 bg-foreground  rounded-3xl lg:rounded-[2rem]">
        <span className="inline-flex items-center gap-2 rounded-md border border-black/15 px-3 py-1.5 font-mono text-xs tracking-widest uppercase">
          <Trophy className="size-3.5" strokeWidth={2.5} />
          Largest rounds
        </span>

        <StatementRow statement={top10} className="mt-8" />

        <ol
          aria-label="Ten largest climate tech rounds"
          className="mx-auto my-12 grid max-w-[860px] grid-cols-2 gap-px overflow-hidden rounded-2xl border border-black/10 bg-black/10 md:my-16 md:grid-cols-5"
        >
          {TOP_ROUNDS.map((r, i) => (
            <CompanyTile
              key={`${r.name}-${r.date}`}
              round={r}
              rank={i + 1}
              open={open === i}
              onTap={() => setOpen((o) => (o === i ? null : i))}
            />
          ))}
        </ol>

        <StatementRow statement={top20} />
      </div>
    </section>
  );
}

/**
 * "Top | 10 | rounds" on the left, with the numbers in their own column so
 * they line up and stand out, and the matching percentage on the right.
 */
function StatementRow({
  statement,
  className,
}: {
  statement: Statement;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-6 md:flex-row md:items-start md:justify-between",
        className,
      )}
    >
      <p className="grid grid-cols-[auto_auto_auto] justify-start gap-x-[clamp(12px,3vw,48px)] text-3xl leading-[1.05] font-light tracking-tighter whitespace-nowrap">
        {statement.lines.map((line) =>
          line.map((word, col) => (
            <span
              key={`${line[1]}-${col}`}
              className={
                col === 1
                  ? "font-normal text-secondary tabular-nums"
                  : "text-muted-foreground"
              }
            >
              {word}
            </span>
          )),
        )}
      </p>

      <div className="md:max-w-1/3 md:text-right">
        <p className="text-4xl leading-none font-light tracking-tighter tabular-nums">
          {statement.stat}
        </p>
        <p className="mt-2 text-sm leading-snug font-light text-muted-foreground">
          {statement.statLabel}
        </p>
      </div>
    </div>
  );
}

function CompanyTile({
  round,
  rank,
  open,
  onTap,
}: {
  round: TopRound;
  rank: number;
  open: boolean;
  onTap: () => void;
}) {
  const [pointer, setPointer] = useState("mouse");

  return (
    <li className="bg-foreground">
      <button
        type="button"
        data-open={open}
        aria-label={`${rank}. ${round.name}: ${round.round}, ${round.date}, ${round.amount}`}
        onPointerDown={(e) => setPointer(e.pointerType)}
        // Taps toggle the details; mouse clicks and keys leave it to hover / focus.
        onClick={() => pointer !== "mouse" && onTap()}
        className="group relative block h-36 w-full cursor-default text-left transition-colors duration-200 outline-none hover:bg-primary focus-visible:bg-black/[0.035] focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-inset data-[open=true]:bg-black/[0.035] md:h-40"
      >
        {/* Resting: logo and name */}
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-4 transition-opacity duration-200 group-hover:opacity-0 group-focus-visible:opacity-0 group-data-[open=true]:opacity-0">
          <Logo round={round} />
        </span>

        {/* Hovered: the round's details */}
        <span
          aria-hidden="true"
          className="absolute inset-0 flex flex-col justify-between p-4 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 group-data-[open=true]:opacity-100"
        >
          <span className="font-mono text-xs text-muted-foreground">
            {String(rank).padStart(2, "0")}
          </span>
          <span className="flex flex-col gap-1">
            <span className="text-sm leading-tight font-medium">
              {round.name}
            </span>
            <span className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
              {round.round} · {round.date}
            </span>
            <span className="mt-1 text-2xl leading-none font-light tracking-tight tabular-nums">
              {round.amount}
            </span>
          </span>
        </span>
      </button>
    </li>
  );
}

function Logo({ round }: { round: TopRound }) {
  const [status, setStatus] = useState<"loading" | "loaded" | "failed">(
    "loading",
  );

  if (status === "failed")
    return (
      <span className="flex h-10 items-center text-center text-base leading-tight font-medium tracking-tight">
        {round.name}
      </span>
    );

  return (
    <>
      <span className="relative h-10 w-[72%]">
        <Image
          src={`/companies/${round.logo}`}
          alt=""
          fill
          sizes="160px"
          className={cn(
            "object-contain transition-opacity duration-200",
            status === "loaded" ? "opacity-100" : "opacity-0",
          )}
          onLoad={() => setStatus("loaded")}
          onError={() => setStatus("failed")}
          // The image can settle before hydration, when the handlers aren't attached yet.
          ref={(img) => {
            if (!img?.complete) return;
            setStatus(img.naturalWidth > 0 ? "loaded" : "failed");
          }}
        />
      </span>
      <span className="text-center text-xs text-muted-foreground">
        {round.name}
      </span>
    </>
  );
}
