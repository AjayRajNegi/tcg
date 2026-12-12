import type { CSSProperties, SVGProps } from "react";

// Line drawings for the five funding stages, in a 616 x 486 canvas.
// Each shape has a kind and a group `g`; groups draw in order, so `g` sets the
// sequence. Swap any entry of STAGE_ART for your own drawing (or an <img>).
//
//   l  outline that draws itself in
//   d  dashed line, fades in
//   h  dot-hatched fill, fades in
//   f  solid fill, fades in

type Kind = "l" | "d" | "h" | "f";
type Shape = { k: Kind; g: number; d: string };
type Label = {
  text: string;
  x: number;
  y: number;
  anchor?: "start" | "middle" | "end";
};
export type Art = { shapes: Shape[]; labels: Label[] };

const W = 616;
const H = 486;
const GROUND = 400;
const STEP_MS = 90; // delay between groups
const r1 = (n: number) => Math.round(n * 10) / 10;

// ---- Shape helpers -----------------------------------------------------------

const ground = (from = 60, to = 556): Shape => ({
  k: "l",
  g: 0,
  d: `M${from} ${GROUND}H${to}`,
});

const circle = (x: number, y: number, r: number) =>
  `M${r1(x - r)} ${r1(y)}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;

/** A leaf from base (x, y), `len` long, pointing at `deg` (0 = right, -90 = up). */
function leaf(
  x: number,
  y: number,
  len: number,
  deg: number,
  g: number,
): Shape[] {
  const a = (deg * Math.PI) / 180;
  const [ux, uy] = [Math.cos(a), Math.sin(a)];
  const [px, py] = [-uy, ux];
  const pt = (t: number, s: number) =>
    `${r1(x + len * (t * ux + s * px))} ${r1(y + len * (t * uy + s * py))}`;
  const outline = `M${x} ${y}C${pt(0.3, 0.32)} ${pt(0.72, 0.3)} ${pt(1, 0)}C${pt(0.72, -0.3)} ${pt(0.3, -0.32)} ${x} ${y}Z`;
  return [
    { k: "h", g: g + 1, d: outline },
    { k: "l", g, d: `${outline}M${x} ${y}L${pt(0.85, 0)}` },
  ];
}

/** A sprout of height `h` growing from the ground at x, with a seed below it. */
function sprout(x: number, h: number, g: number): Shape[] {
  const top = GROUND - h;
  const s = Math.max(0.55, h / 100);
  return [
    {
      k: "l",
      g,
      d: `M${x} ${GROUND}C${x} ${r1(GROUND - h * 0.45)} ${r1(x + 3 * s)} ${r1(GROUND - h * 0.75)} ${x} ${top}`,
    },
    ...leaf(x, top, 26 * s, -140, g + 1),
    ...leaf(x, top, 26 * s, -40, g + 1),
    { k: "f", g: g + 1, d: circle(x, GROUND + 12, 3.5) },
  ];
}

const rect = (x: number, y: number, w: number, h: number) =>
  `M${x} ${y + h}V${y}H${x + w}V${y + h}`;

// ---- The drawings ----------------------------------------------------------------

/** Seed: a wide field of small sprouts. */
function seedArt(): Art {
  const heights = [46, 70, 52, 96, 74, 110, 60, 84, 48];
  return {
    shapes: [
      ground(),
      { k: "d", g: 1, d: `M90 ${GROUND + 26}H526` },
      ...heights.flatMap((h, i) => sprout(r1(110 + i * 49.5), h, 1 + i)),
      { k: "d", g: 9, d: "M110 250V240H506V250" },
    ],
    labels: [
      { text: "203 rounds", x: 308, y: 206 },
      { text: "~$2.2M average ticket", x: 308, y: 226 },
    ],
  };
}

/** Series A: one sapling rises out of the field. */
function seriesAArt(): Art {
  return {
    shapes: [
      ground(),
      ...sprout(140, 38, 1),
      ...sprout(190, 52, 1),
      ...sprout(428, 48, 1),
      ...sprout(476, 36, 1),
      { k: "l", g: 2, d: "M308 400C305 340 312 280 308 180" },
      { k: "l", g: 3, d: "M308 332C290 320 272 312 250 308" },
      { k: "l", g: 3, d: "M309 282C330 268 350 260 374 256" },
      { k: "l", g: 4, d: "M308 228C294 214 282 208 266 204" },
      ...leaf(250, 308, 36, -160, 4),
      ...leaf(284, 316, 24, 130, 4),
      ...leaf(374, 256, 36, -15, 4),
      ...leaf(348, 262, 24, -80, 5),
      ...leaf(266, 204, 32, -165, 5),
      ...leaf(308, 180, 38, -115, 6),
      ...leaf(308, 180, 38, -65, 6),
    ],
    labels: [
      { text: "127 rounds", x: 404, y: 170, anchor: "start" },
      { text: "~$8.3M average ticket", x: 404, y: 190, anchor: "start" },
    ],
  };
}

/** Series B: a ladder with its middle rung missing. */
function seriesBArt(): Art {
  const rungs = [
    { y: 360, label: "Seed · 203" },
    { y: 296, label: "Series A · 127" },
    { y: 232, gap: true },
    { y: 168, label: "Series C+ · 60" },
    { y: 104, label: "Listings · 82" },
  ];
  return {
    shapes: [
      ground(),
      { k: "l", g: 1, d: "M250 400V76" },
      { k: "l", g: 1, d: "M366 400V76" },
      ...rungs.map(
        (r, i): Shape => ({
          k: r.gap ? "d" : "l",
          g: 2 + i,
          d: `M250 ${r.y}H366`,
        }),
      ),
      { k: "d", g: 7, d: "M376 232H410" },
      { k: "f", g: 7, d: circle(308, 232, 3) },
    ],
    labels: [
      ...rungs
        .filter((r) => r.label)
        .map((r) => ({
          text: r.label as string,
          x: 236,
          y: r.y + 4,
          anchor: "end" as const,
        })),
      { text: "Series B · 60 rounds", x: 418, y: 228, anchor: "start" },
      { text: "the thinnest rung", x: 418, y: 248, anchor: "start" },
    ],
  };
}

/** Series C+: one large tree, with capital concentrated in a few big fruits. */
function seriesCArt(): Art {
  const canopy =
    "M200 268A46 46 0 0 1 214 186A58 58 0 0 1 300 132A58 58 0 0 1 398 170A46 46 0 0 1 416 262A40 40 0 0 1 368 296H248A40 40 0 0 1 200 268Z";
  return {
    shapes: [
      ground(),
      { k: "l", g: 1, d: "M292 400C296 360 294 320 298 290" },
      { k: "l", g: 1, d: "M324 400C320 360 322 320 318 290" },
      {
        k: "l",
        g: 2,
        d: "M292 400C284 404 276 404 266 402M324 400C332 404 340 404 350 402",
      },
      {
        k: "l",
        g: 2,
        d: "M300 300C286 286 270 276 252 272M316 296C332 282 348 276 366 272",
      },
      { k: "h", g: 5, d: canopy },
      { k: "l", g: 3, d: canopy },
      { k: "f", g: 6, d: circle(262, 222, 7) },
      { k: "f", g: 6, d: circle(334, 186, 9) },
      { k: "f", g: 6, d: circle(374, 238, 6) },
    ],
    labels: [
      { text: "60 rounds", x: 458, y: 200, anchor: "start" },
      { text: "~$61.3M average ticket", x: 458, y: 220, anchor: "start" },
      { text: "11% of deals carry 30% of all capital", x: 308, y: 444 },
    ],
  };
}

/** Listings: a skyline with a rising market line above it. */
function listingsArt(): Art {
  const buildings: [number, number, number][] = [
    [120, 50, 120],
    [176, 40, 170],
    [222, 60, 230],
    [288, 44, 150],
    [338, 56, 260],
    [400, 46, 190],
    [452, 52, 130],
  ];
  return {
    shapes: [
      ground(),
      ...buildings.map(
        ([x, w, h], i): Shape => ({
          k: "l",
          g: 1 + i * 0.5,
          d: rect(x, GROUND - h, w, h),
        }),
      ),
      ...buildings.map(([x, w, h], i): Shape => {
        let d = "";
        for (let y = GROUND - h + 16; y < GROUND - 8; y += 18)
          d += `M${x + 9} ${y}H${x + w - 9}`;
        return { k: "d", g: 2 + i * 0.5, d };
      }),
      {
        k: "l",
        g: 6,
        d: "M90 196L160 182L220 156L280 166L340 118L410 104L496 70",
      },
      { k: "l", g: 7, d: "M496 70l-9 10.7M496 70l-13.9-1.5" },
    ],
    labels: [
      { text: "Public markets", x: 90, y: 92, anchor: "start" },
      { text: "$5.63 Bn · 49.7% of capital", x: 90, y: 112, anchor: "start" },
    ],
  };
}

export const STAGE_ART: Art[] = [
  seedArt(),
  seriesAArt(),
  seriesBArt(),
  seriesCArt(),
  listingsArt(),
];

// ---- Renderer --------------------------------------------------------------------

const delay = (ms: number): CSSProperties => ({
  animationDelay: `${Math.round(ms)}ms`,
});

// Animations run only while the drawing is active (`data-on`), so they replay
// every time a step becomes active. Off, everything sits in its drawn state.
const DRAW = "motion-safe:group-data-[on=true]/art:animate-stroke-draw";
const FADE = "motion-safe:group-data-[on=true]/art:animate-art-fade";

// How each kind of shape is drawn; `offset` delays fades behind the outlines.
const KIND_PROPS: Record<Kind, SVGProps<SVGPathElement> & { offset: number }> =
  {
    l: {
      pathLength: 1,
      strokeDasharray: "1 1",
      strokeWidth: 1.25,
      className: DRAW,
      offset: 0,
    },
    d: {
      strokeDasharray: "2 6",
      strokeWidth: 0.9,
      className: FADE,
      offset: 200,
    },
    h: { stroke: "none", fillRule: "evenodd", className: FADE, offset: 300 },
    f: { fill: "currentColor", stroke: "none", className: FADE, offset: 300 },
  };

export function StageArt({
  art,
  on,
  id,
}: {
  art: Art;
  on: boolean;
  id: string;
}) {
  const hatch = `${id}-hatch`;
  const lastGroup = Math.max(...art.shapes.map((s) => s.g));
  return (
    <svg
      className="group/art absolute inset-0 size-full"
      data-on={on}
      viewBox={`0 0 ${W} ${H}`}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id={hatch}
          width="3.4"
          height="3.4"
          patternUnits="userSpaceOnUse"
        >
          <circle
            cx="1.7"
            cy="1.7"
            r="0.62"
            fill="currentColor"
            stroke="none"
          />
        </pattern>
      </defs>
      {art.shapes.map((s) => {
        const { offset, ...props } = KIND_PROPS[s.k];
        return (
          <path
            key={`${s.k}${s.d}`}
            d={s.d}
            {...props}
            fill={s.k === "h" ? `url(#${hatch})` : props.fill}
            style={delay(s.g * STEP_MS + offset)}
          />
        );
      })}
      {art.labels.map((t, i) => (
        <text
          key={t.text}
          x={t.x}
          y={t.y}
          textAnchor={t.anchor ?? "middle"}
          stroke="none"
          className={`fill-muted-foreground font-mono text-[12px] tracking-[0.02em] ${FADE}`}
          style={delay(lastGroup * STEP_MS + 400 + i * 90)}
        >
          {t.text}
        </text>
      ))}
    </svg>
  );
}
