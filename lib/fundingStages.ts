// Funding stages for the process stepper. Copy is from data.md.

export type StageStat = { value: string; label: string };

export type FundingStage = {
  /** Short name, shown in the track pill. */
  name: string;
  /** "Where the pipeline forms" */
  tagline: string;
  /** Headline sentence of the card. */
  lead: string;
  body: string;
  /** The two big numbers. */
  stats: [StageStat, StageStat];
  /** Capital and rounds at the stage, shown as chips unless already a big stat. */
  capital: string;
  rounds: string;
};

export const STAGE_SOURCE =
  "Jan 2024 to Jun 2026 · TCG funding data, 2026 edition";

export const FUNDING_STAGES: FundingStage[] = [
  {
    name: "Seed",
    tagline: "Where the pipeline forms",
    lead: "Capital moves through stages.",
    body: "Strong starts, a thin middle, a long climb. Seed and Series A rounds are the majority of transactions and a small minority of the capital.",
    stats: [
      {
        value: "61.8%",
        label: "Seed and Series A share of Indian climate tech rounds",
      },
      {
        value: "11.94%",
        label: "Seed and Series A share of Indian climate tech capital",
      },
    ],
    capital: "$397.6 Mn",
    rounds: "203",
  },
  {
    name: "Series A",
    tagline: "Revenue proof, not just product proof",
    lead: "Series A: from product to market.",
    body: "Average ticket ~$8.3M, 4x the seed average. Round count drops 36% from seed but capital per deal quadruples. Mobility (40 deals) and agritech (19) are the most active; climate intelligence and water tech are starting to fill in.",
    stats: [
      { value: "$954.0 Mn", label: "Series A capital in Indian climate tech" },
      { value: "127", label: "Series A rounds in Indian climate tech" },
    ],
    capital: "$954.0 Mn",
    rounds: "127",
  },
  {
    name: "Series B",
    tagline: "The gap that defines the opportunity",
    lead: "The thinnest rung is Series B.",
    body: "Rounds fall sharply from seed to Series A and again to Series B, and Series B as a whole raises less than Series A does.",
    stats: [
      { value: "11.3%", label: "Series B share of Indian climate tech rounds" },
      { value: "7.7%", label: "Series B share of Indian climate tech capital" },
    ],
    capital: "$874.7 Mn",
    rounds: "60",
  },
  {
    name: "Series C+",
    tagline: "Where conviction concentrates",
    lead: "Series C and beyond: late-stage acceleration.",
    body: "Average ticket ~$61.3M. Energy dominates (TI Clean Mobility $359M, Inox Clean Energy $344M, Fourth Partner Energy $275M). At this stage, conviction concentrates: 11% of deals carry 30% of all climate capital.",
    stats: [
      { value: "$3.46 Bn", label: "Series C+ capital in Indian climate tech" },
      { value: "60", label: "Series C+ rounds in Indian climate tech" },
    ],
    capital: "$3.46 Bn",
    rounds: "60",
  },
  {
    name: "Listings",
    tagline: "The exit layers",
    lead: "Listings carry the scale capital.",
    body: "Public offerings and the rounds after them are a small share of transactions and close to half of all the capital.",
    stats: [
      {
        value: "15.4%",
        label: "Public-market share of Indian climate tech rounds",
      },
      {
        value: "49.7%",
        label: "Public-market share of Indian climate tech capital",
      },
    ],
    capital: "$5.63 Bn",
    rounds: "82",
  },
];
