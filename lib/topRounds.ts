export type TopRound = {
  name: string;
  logo: string;
  round: string;
  date: string;
  amount: string;
};

export const TOP_ROUNDS: TopRound[] = [
  {
    name: "NTPC Green",
    logo: "ntpc-green.webp",
    round: "IPO",
    date: "Nov 2024",
    amount: "$1.18 Bn",
  },
  {
    name: "Ola Electric",
    logo: "ola-electric.webp",
    round: "IPO",
    date: "Aug 2024",
    amount: "$655.7 Mn",
  },
  {
    name: "Waaree Energies",
    logo: "waaree-energies.webp",
    round: "IPO",
    date: "Oct 2024",
    amount: "$428.0 Mn",
  },
  {
    name: "TI Clean Mobility",
    logo: "ti-clean-mobility.webp",
    round: "Series C+",
    date: "Jun 2024",
    amount: "$359.0 Mn",
  },
  {
    name: "Inox Clean Energy",
    logo: "inox-clean-energy.webp",
    round: "Series C+",
    date: "Jan 2026",
    amount: "$343.8 Mn",
  },
  {
    name: "Ather Energy",
    logo: "ather-energy.webp",
    round: "IPO",
    date: "May 2025",
    amount: "$306.1 Mn",
  },
  {
    name: "ACME Solar",
    logo: "acme-solar.webp",
    round: "Post IPO",
    date: "Jun 2026",
    amount: "$292.0 Mn",
  },
  {
    name: "ACME Solar",
    logo: "acme-solar.webp",
    round: "IPO",
    date: "Nov 2024",
    amount: "$282.0 Mn",
  },
  {
    name: "Fourth Partner Energy",
    logo: "fourth-partner-energy.webp",
    round: "Series C+",
    date: "Aug 2024",
    amount: "$275.0 Mn",
  },
  {
    name: "Emmvee PV",
    logo: "emmvee-pv.webp",
    round: "IPO",
    date: "Nov 2025",
    amount: "$241.9 Mn",
  },
];

export type Statement = {
  lines: [string, string, string][];
  stat: string;
  statLabel: string;
};

export const TOP_ROUND_STATEMENTS: [Statement, Statement] = [
  {
    lines: [
      ["Top", "10", "rounds"],
      ["amount to", "1/3", "of funding."],
    ],
    stat: "38.5%",
    statLabel:
      "Share of all funding raised in the ten largest rounds, January 2024 to June 2026.",
  },
  {
    lines: [
      ["Top", "20", "account"],
      ["for", "1/2", "of it."],
    ],
    stat: "51%",
    statLabel:
      "Share of all funding raised in the twenty largest rounds, January 2024 to June 2026.",
  },
];
