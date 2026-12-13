// "Where is the white space?" section. Figures: TCG funding data, Jan 2024 to Jun 2026.

export type Metric = "capital" | "rounds";

export type PoolStage = {
  name: string;
  tagline: string;
  avgTicket: string;
  /** Capital in $ Mn, used for bar heights. */
  capitalMn: number;
  capital: string;
  rounds: number;
  /** Series B: drawn with a dashed outline as the growth-stage gap. */
  gap?: boolean;
};

export const POOL_STAGES: PoolStage[] = [
  {
    name: "Seed",
    tagline: "Where the pipeline forms",
    avgTicket: "~$2.2M",
    capitalMn: 397.6,
    capital: "$397.6 Mn",
    rounds: 203,
  },
  {
    name: "Series A",
    tagline: "Revenue proof, not just product proof",
    avgTicket: "~$8.3M",
    capitalMn: 954.0,
    capital: "$954.0 Mn",
    rounds: 127,
  },
  {
    name: "Series B",
    tagline: "The gap that defines the opportunity",
    avgTicket: "~$16.2M",
    capitalMn: 874.7,
    capital: "$874.7 Mn",
    rounds: 60,
    gap: true,
  },
  {
    name: "Series C+",
    tagline: "Where conviction concentrates",
    avgTicket: "~$61.3M",
    capitalMn: 3460,
    capital: "$3.46 Bn",
    rounds: 60,
  },
  {
    name: "Listings",
    tagline: "The exit layer",
    avgTicket: "~$66.9M",
    capitalMn: 5630,
    capital: "$5.63 Bn",
    rounds: 82,
  },
];

/** The highlighted (last) stage's headline for each metric. */
export const POOL_HEADLINE: Record<
  Metric,
  { value: string; unit?: string; chip: string; note: string }
> = {
  capital: {
    value: "$5.63",
    unit: "Bn",
    chip: "49.7% of capital",
    note: "raised through listings · avg ticket ~$66.9M",
  },
  rounds: {
    value: "82",
    unit: "rounds",
    chip: "15.4% of rounds",
    note: "through listings · together they carry 49.7% of all capital",
  },
};

/** The three big numbers. `parts` mixes plain text and bold phrases. */
export const POOL_STATS: {
  value: string;
  parts: (string | { b: string })[];
}[] = [
  {
    value: "61.8",
    parts: [
      "of rounds are ",
      { b: "seed or Series A" },
      ": 335 companies across 10 sectors building product, proving revenue and looking for their next cheque. The pipeline is deep.",
    ],
  },
  {
    value: "7.7",
    parts: [
      "of capital sits at ",
      { b: "Series B" },
      ", the thinnest rung of the ladder. Five sectors have fewer than 5 Series B rounds. This is the growth-stage gap that defines the opportunity for incoming capital.",
    ],
  },
  {
    value: "49.7",
    parts: [
      "of capital arrives through ",
      { b: "public markets" },
      ", proving the exit. NTPC Green, Ola Electric, Waaree and Ather have already listed. The path from venture to public exit is not theoretical in Indian climate tech.",
    ],
  },
];
