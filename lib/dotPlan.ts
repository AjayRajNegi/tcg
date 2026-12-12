// Pure, deterministic layout math for the India → grids story.
/** biome-ignore-all lint/suspicious/useIterableCallbackReturn: supress */
// Same output on server and client, so there is no hydration mismatch.

import { INDIA_MASK } from "./indiaMask";

export const COLORS = {
  bg: "#0f2733",
  panel: "#11303d",
  line: "#2a4a57",
  gridDot: "#1a3744",
  dim: "#2f4c58",
  bright: "#a8dcd1",
  brightAlt: "#5e8c86",
  empty: "#2a4450",
  text: "#e6f4f0",
  muted: "#7f9ea6",
};

export const STATS = [
  { label: "Metro", value: 37, filled: 37, color: COLORS.bright },
  { label: "Rural", value: 13, filled: 13, color: COLORS.brightAlt },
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
    gap: number;
    direction: "row" | "column";
    labelGap: number;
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
      gap: 40,
      direction: "row",
      labelGap: 16,
    },
    label: { w: 150, h: 64 },
  },
  tall: {
    view: { w: 600, h: 900 },
    map: { height: 640, cx: 300, cy: 510 },
    card: { x: 330, y: 36, w: 240, h: 120 },
    grid: {
      spacing: 30,
      r: 11,
      pad: 20,
      gap: 36,
      direction: "column",
      labelGap: 12,
    },
    label: { w: 130, h: 56 },
  },
};
const GRID_SIZE = 10;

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
  labelPos: { x: number; y: number }[];
  gridR: number;
  dots: PlannedDot[];
};

function gridSlots(
  frame: Frame,
  g: LayoutConfig["grid"],
  filled: number,
  fillColor: string,
) {
  const x0 = frame.x + g.pad + g.r;
  const y0 = frame.y + g.pad + g.r;
  const filledSlots: Slot[] = [];
  const emptySlots: Slot[] = [];
  for (let i = 0; i < GRID_SIZE * GRID_SIZE; i++) {
    const s = {
      x: x0 + (i % GRID_SIZE) * g.spacing,
      y: y0 + Math.floor(i / GRID_SIZE) * g.spacing,
    };
    if (i < filled) filledSlots.push({ ...s, fill: fillColor });
    else emptySlots.push({ ...s, fill: COLORS.empty });
  }
  return { filledSlots, emptySlots };
}

// --- the plan --------------------------------------------------------------------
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

  // 3. Grid frames + slots. Side by side ("row") or stacked ("column").
  const g = L.grid;
  const frameSize = (GRID_SIZE - 1) * g.spacing + 2 * g.r + 2 * g.pad;
  const block =
    g.direction === "row" ? frameSize : L.label.h + g.labelGap + frameSize; // one grid incl. label
  const frames: Frame[] =
    g.direction === "row"
      ? [0, 1].map((i) => ({
          x: (L.view.w - (2 * frameSize + g.gap)) / 2 + i * (frameSize + g.gap),
          y:
            (L.view.h - (L.label.h + g.labelGap + frameSize)) / 2 +
            L.label.h +
            g.labelGap,
          w: frameSize,
          h: frameSize,
        }))
      : [0, 1].map((i) => ({
          x: (L.view.w - frameSize) / 2,
          y:
            (L.view.h - (2 * block + g.gap)) / 2 +
            i * (block + g.gap) +
            L.label.h +
            g.labelGap,
          w: frameSize,
          h: frameSize,
        }));
  const labelPos = frames.map((f) => ({
    x: f.x,
    y: f.y - g.labelGap - L.label.h,
  }));
  const first = gridSlots(frames[0], g, STATS[0].filled, STATS[0].color);
  const second = gridSlots(frames[1], g, STATS[1].filled, STATS[1].color);

  // 4. Who goes where. The map splits along the grids' axis:
  //    first grid  (left / top)     <- lit dots (filled) + dim dots (empty) from the west / north
  //    second grid (right / bottom) <- dim dots (filled turn muted teal) from the east / south
  //    everything else fades out.
  const axis = g.direction === "row" ? "x" : "y";
  const byAxis = (a: Pt, b: Pt) => a[axis] - b[axis];
  const lit = source.filter((d) => d.lit).sort(byAxis);
  const dim = source.filter((d) => !d.lit).sort(byAxis);
  const dimForFirst = first.emptySlots.length;
  const dimForSecond = second.filledSlots.length + second.emptySlots.length;
  const dimSplit = Math.round(
    (dim.length * dimForFirst) / (dimForFirst + dimForSecond),
  );

  const litPick = pickSpread(
    lit.slice(0, Math.ceil(lit.length / 2)),
    first.filledSlots.length,
    rand,
  );
  const firstDimPick = pickSpread(dim.slice(0, dimSplit), dimForFirst, rand);
  const secondDimPick = pickSpread(dim.slice(dimSplit), dimForSecond, rand);
  const secondFilledPick = pickSpread(
    secondDimPick.picked,
    second.filledSlots.length,
    rand,
  );
  const secondEmptyDots = secondDimPick.picked.filter(
    (d) => !secondFilledPick.picked.includes(d),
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

  place(litPick.picked, first.filledSlots);
  place(firstDimPick.picked, first.emptySlots);
  place(secondFilledPick.picked, second.filledSlots);
  place(secondEmptyDots, second.emptySlots);

  const used = new Set<Src>([
    ...litPick.picked,
    ...firstDimPick.picked,
    ...secondDimPick.picked,
  ]);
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
