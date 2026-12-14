// Pure, deterministic layout math for the India → grids story.
/** biome-ignore-all lint/suspicious/useIterableCallbackReturn: supress */
// Same output on server and client, so there is no hydration mismatch.

import { INDIA_MASK } from "./indiaMask";

export const COLORS = {
  bg: "#0f2733",
  // panel: "#11303d",
  panel: "#101412",
  line: "#2a4a57",
  // gridDot: "#1a3744",
  gridDot: "#DDDFD8",
  dim: "#2f4c58",
  bright: "#D2F34C",
  // bright: "#a8dcd1",
  brightAlt: "#5e8c86",
  empty: "#2a4450",
  text: "#e6f4f0",
  muted: "#7f9ea6",
};

// Scene 2: how the capital splits. Shares drive the dot counts.
export const STATS = [
  {
    label: "Public markets",
    amountBn: 5.63,
    share: 49.7,
    color: COLORS.bright,
  },
  {
    label: "Private capital",
    amountBn: 5.67,
    share: 50.3,
    color: COLORS.brightAlt,
  },
];
export const BRIGHT_FRACTION = 0.4; // share of map dots that light up on scroll
export const CARD_VALUE = 11.5;

// Two canvas layouts: "wide" for desktop/tablet, "tall" for phones.
// Each one is its own SVG coordinate space.
export type LayoutName = "wide" | "tall";
type LayoutConfig = {
  view: { w: number; h: number };
  map: { height: number; cx: number; cy: number };
  card: { x: number; y: number; w: number; h: number };
  grid: {
    spacing: number;
    r: number;
    pad: number;
    /** cols × rows dots in all; filled column by column, public first. */
    cols: number;
    rows: number;
    labelGap: number;
    /** Labels sit at the frame's edges, or this far in from the view's edges. */
    labelInset?: number;
  };
  label: { w: number; h: number };
};
export const LAYOUTS: Record<LayoutName, LayoutConfig> = {
  wide: {
    view: { w: 1000, h: 680 },
    map: { height: 620, cx: 390, cy: 340 },
    card: { x: 690, y: 40, w: 270, h: 132 },
    grid: {
      spacing: 38,
      r: 14,
      pad: 28,
      cols: 20,
      rows: 10,
      labelGap: 16,
    },
    label: { w: 150, h: 110 }, // room reserved above the field for the labels
  },
  tall: {
    view: { w: 600, h: 900 },
    map: { height: 640, cx: 300, cy: 510 },
    card: { x: 330, y: 36, w: 240, h: 120 },
    grid: {
      spacing: 30,
      r: 11,
      pad: 20,
      cols: 10,
      rows: 20,
      labelGap: 12,
      labelInset: 40,
    },
    label: { w: 130, h: 150 },
  },
};

// --- helpers -----------------------------------------------------------------
type Pt = { x: number; y: number };
type Slot = Pt & { fill: string };
type Src = Pt & { lit: boolean; litDelay: number };

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const byPosition = (a: Pt, b: Pt) => a.x - b.x || a.y - b.y;

// Choose `n` items spread evenly through `items` (with a little jitter).
function pickSpread<T>(items: T[], n: number, rand: () => number) {
  if (n >= items.length) return { picked: [...items], rest: [] as T[] };
  const chosen = new Set<number>();
  const step = items.length / n;
  for (let i = 0; i < n; i++) {
    let idx = Math.floor(i * step + rand() * step);
    while (chosen.has(idx)) idx = (idx + 1) % items.length;
    chosen.add(idx);
  }
  return {
    picked: items.filter((_, i) => chosen.has(i)),
    rest: items.filter((_, i) => !chosen.has(i)),
  };
}

// Pair dots with slots so paths don't cross: slots are grouped into columns,
// dots sorted by x are cut into chunks of the same sizes, then each chunk is
// paired top-to-bottom with its column.
function matchByColumns<D extends Pt, S extends Pt>(
  dots: D[],
  slots: S[],
): [D, S][] {
  const columns = new Map<number, S[]>();
  slots.forEach((s) => columns.set(s.x, [...(columns.get(s.x) ?? []), s]));
  const cols = [...columns.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([, c]) => c);
  const sorted = [...dots].sort(byPosition);
  const pairs: [D, S][] = [];
  let i = 0;
  for (const col of cols) {
    const chunk = sorted.slice(i, i + col.length).sort((a, b) => a.y - b.y);
    i += col.length;
    const colSorted = [...col].sort((a, b) => a.y - b.y);
    chunk.forEach((d, k) => pairs.push([d, colSorted[k]]));
  }
  return pairs;
}

export type Frame = { x: number; y: number; w: number; h: number };
export type Target = { x: number; y: number; fill: string };
export type PlannedDot = {
  id: number;
  x: number;
  y: number;
  r: number;
  lit: boolean; // lights up in scene 1
  litDelay: number; // 0..1, random order for the scatter
  kind: "move" | "remove" | "spawn";
  target: Target | null;
  delay: number; // 0..1, wave order for the morph
};
export type Scene = {
  layout: LayoutName;
  view: { w: number; h: number };
  card: LayoutConfig["card"];
  label: LayoutConfig["label"];
  frames: Frame[];
  /** Bottom edge of each label; `align` says which side `x` is. */
  labelPos: { x: number; y: number; align: "start" | "end" }[];
  gridR: number;
  dots: PlannedDot[];
};

// Column by column, so the first group fills the left side of the field.
function gridSlots(frame: Frame, g: LayoutConfig["grid"], counts: number[]) {
  const x0 = frame.x + g.pad + g.r;
  const y0 = frame.y + g.pad + g.r;
  const groups: Slot[][] = counts.map(() => []);
  let group = 0;
  let left = counts[0];
  for (let i = 0; i < g.cols * g.rows; i++) {
    while (left === 0 && group < counts.length - 1) left = counts[++group];
    left--;
    groups[group].push({
      x: x0 + Math.floor(i / g.rows) * g.spacing,
      y: y0 + (i % g.rows) * g.spacing,
      fill: STATS[group].color,
    });
  }
  return groups;
}

export function buildScene(layout: LayoutName): Scene {
  const L = LAYOUTS[layout];
  const rand = mulberry32(11);

  // 1. India dots, scaled to the layout's map height.
  const rows = INDIA_MASK.length;
  const cols = INDIA_MASK[0].length;
  const spacing = L.map.height / (rows - 1);
  const mapDotR = spacing * 0.34;
  const x0 = L.map.cx - ((cols - 1) * spacing) / 2;
  const y0 = L.map.cy - L.map.height / 2;
  const source: Src[] = [];
  INDIA_MASK.forEach((line, r) =>
    [...line].forEach((ch, c) => {
      if (ch === "#")
        source.push({
          x: x0 + c * spacing,
          y: y0 + r * spacing,
          lit: false,
          litDelay: 0,
        });
    }),
  );

  // 2. Random scatter of lit dots (seeded, so identical on server and client).
  source.forEach((d) => {
    d.lit = rand() < BRIGHT_FRACTION;
    d.litDelay = rand();
  });

  // 3. One frame holding the whole field, with the labels above it.
  const g = L.grid;
  const span = (n: number) => (n - 1) * g.spacing + 2 * g.r + 2 * g.pad;
  const fw = span(g.cols);
  const fh = span(g.rows);
  const frame: Frame = {
    x: (L.view.w - fw) / 2,
    y: (L.view.h - (L.label.h + g.labelGap + fh)) / 2 + L.label.h + g.labelGap,
    w: fw,
    h: fh,
  };
  const frames = [frame];
  const labelY = frame.y - g.labelGap;
  const labelPos = [
    { x: g.labelInset ?? frame.x, y: labelY, align: "start" as const },
    {
      x: g.labelInset ? L.view.w - g.labelInset : frame.x + frame.w,
      y: labelY,
      align: "end" as const,
    },
  ];
  const total = g.cols * g.rows;
  const publicCount = Math.round((total * STATS[0].share) / 100);
  const [publicSlots, privateSlots] = gridSlots(frame, g, [
    publicCount,
    total - publicCount,
  ]);

  // 4. Who goes where: lit dots from the west become public markets (left),
  //    dim dots from the east become private capital (right). The rest fade.
  const axis = "x";
  const byAxis = (a: Pt, b: Pt) => a[axis] - b[axis];
  const lit = source.filter((d) => d.lit).sort(byAxis);
  const dim = source.filter((d) => !d.lit).sort(byAxis);
  const litPick = pickSpread(
    lit.slice(0, Math.ceil(lit.length * 0.6)),
    publicSlots.length,
    rand,
  );
  const dimPick = pickSpread(
    dim.slice(Math.floor(dim.length * 0.4)),
    privateSlots.length,
    rand,
  );

  const lo = Math.min(...source.map((d) => d[axis]));
  const hi = Math.max(...source.map((d) => d[axis]));
  const delayOf = (p: Pt) => (p[axis] - lo) / (hi - lo || 1);

  const dots: PlannedDot[] = [];
  let id = 0;
  const place = (picked: Src[], slots: Slot[]) => {
    const pairs = matchByColumns(picked, slots);
    pairs.forEach(([d, s]) =>
      dots.push({
        id: id++,
        x: d.x,
        y: d.y,
        r: mapDotR,
        lit: d.lit,
        litDelay: d.litDelay,
        kind: "move",
        target: s,
        delay: delayOf(d),
      }),
    );
    slots.slice(pairs.length).forEach((s) =>
      dots.push({
        id: id++,
        x: s.x,
        y: s.y,
        r: 0,
        lit: false,
        litDelay: 0,
        kind: "spawn",
        target: s,
        delay: 1,
      }),
    );
  };

  place(litPick.picked, publicSlots);
  place(dimPick.picked, privateSlots);

  const used = new Set<Src>([...litPick.picked, ...dimPick.picked]);
  source
    .filter((d) => !used.has(d))
    .forEach((d) =>
      dots.push({
        id: id++,
        x: d.x,
        y: d.y,
        r: mapDotR,
        lit: d.lit,
        litDelay: d.litDelay,
        kind: "remove",
        target: null,
        delay: delayOf(d),
      }),
    );

  return {
    layout,
    view: L.view,
    card: L.card,
    label: L.label,
    frames,
    labelPos,
    gridR: g.r,
    dots,
  };
}
