"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  Building2,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Landmark,
  MessageSquare,
  Scale,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  CLEAR_AUTHOR,
  HEADLINE_METRICS,
  PROVINCIAL_DATA,
  type ProvincialDatum,
} from "@/data/clear-verified-data";
import { FigureLegendDisclosure } from "./BiomedicalCharts";
import { CLEAR_GITHUB_URL, GitHubMark } from "./GitHubMark";
import { RevealOnScroll } from "./RevealOnScroll";

/* -------------------------------------------------------------------------- */
/* Types & Constants                                                          */
/* -------------------------------------------------------------------------- */

type GovOrderId = "federal" | "provincial" | "municipal";
type PolicyTierFilter = "all" | "comprehensive" | "specialty_only" | "none";
type DialogueTopicId = "flavours" | "nicotine_cap" | "radon_equity" | "lcins_screening";
type BriefFormat = "workshop" | "representative";

interface GovOrderItem {
  id: GovOrderId;
  orderLabel: string;
  title: string;
  statuteBadge: string;
  accent: string;
  washBg: string;
  summary: string;
  levers: { label: string; detail: string }[];
  caveat: string;
}

const GOV_ORDERS: GovOrderItem[] = [
  {
    id: "federal",
    orderLabel: "Federal Government",
    title: "Health Canada · TVPA & SOR/2021-123",
    statuteBadge: "20 mg/mL Cap · 200 Bq/m³",
    accent: "#A9B8EE",
    washBg: "#D5DDF8",
    summary:
      "Ottawa regulates product chemistry, maximum nicotine concentration, excise taxation, youth-directed advertising under the Tobacco and Vaping Products Act (TVPA), and national indoor radon guidance.",
    levers: [
      {
        label: "20 mg/mL Nicotine Cap (SOR/2021-123)",
        detail:
          "Enforced July 2021 across Canada, replacing 50–66 mg/mL pods. However, youth aged 16–19 using ≤20 mg/mL still showed urinary TNE-2 (5.13 nmol/mg) matching >20 mg/mL (4.35 nmol/mg) via nicotine-salt formulations (PMID:40072439).",
      },
      {
        label: "Excise Stamp & Youth Promotion Limits",
        detail:
          "Federal vaping excise duties and TVPA Schedule 2 restrictions prohibit lifestyle marketing and sponsorships aimed at minors.",
      },
      {
        label: "Health Canada 200 Bq/m³ Radon Guideline",
        detail:
          "Sets Canada's residential action threshold at 200 Bq/m³ (6.9% of homes nationally exceed this mark; peak 20.6% in New Brunswick).",
      },
    ],
    caveat:
      "A proposed federal flavour restriction (Canada Gazette Part I) remains pending, leaving retail flavour rules to provinces and territories.",
  },
  {
    id: "provincial",
    orderLabel: "Provincial & Territorial",
    title: "13 Flavour, Retail & Age Statutes",
    statuteBadge: "6 Comprehensive · 3 Specialty · 4 Cap-Only",
    accent: "#C7B7EA",
    washBg: "#E0D8F5",
    summary:
      "Provinces and territories control retail licensing, point-of-sale flavour restrictions, and minimum legal purchase age—producing a patchwork ranging from full convenience-store flavour bans to federal-cap-only markets.",
    levers: [
      {
        label: "6 Comprehensive Non-Tobacco Flavour Bans",
        detail:
          "NS (2020), PE (2021), NB (2021), NU (2021), NT (2022), and QC (Oct 2023) ban non-tobacco flavours across retail channels (QC also bars online sales).",
      },
      {
        label: "3 Specialty-Shop Restricted Provinces",
        detail:
          "BC (2020), ON (2020), and SK (2021) restrict fruit and sweet flavours to age-verified adult vape shops while keeping tobacco, mint, or menthol in convenience stores.",
      },
      {
        label: "4 Federal-Cap-Only & Divergent Legal Ages",
        detail:
          "AB, MB, NL, and YT have no provincial/territorial flavour ban. Minimum purchase age spans 18 (AB, MB, QC), 19 (BC, SK, ON, NB, NS, NL, YT, NT, NU), and 21 (PE).",
      },
    ],
    caveat:
      "CTNS 2022 sampled all 10 provinces (YT, NT, NU not sampled; PE 20–24 suppressed), showing wide regional spread even within the same statutory tier.",
  },
  {
    id: "municipal",
    orderLabel: "Municipal, School & Building Code",
    title: "Community Levers & Indoor Air Action",
    statuteBadge: "NBC Rough-Ins · Library Kits · Bylaws",
    accent: "#9FD5BE",
    washBg: "#CDEADF",
    summary:
      "Local governments, school boards, and building inspectors govern where aerosols are inhaled and whether rental housing and classrooms are screened for soil-gas radon.",
    levers: [
      {
        label: "National Building Code Radon Rough-Ins",
        detail:
          "Requires sealed soil-gas barriers and rough-in mitigation pipes in new low-rise homes; active sub-slab depressurization (SSDS) cuts indoor radon by 61%–95% (PMID:32892081, PMID:22469999).",
      },
      {
        label: "Public-Library Digital Radon Detector Lending",
        detail:
          "Municipal libraries in partnership with Take Action on Radon lend free digital monitors and 91-day winter alpha-track kits to tenants and families.",
      },
      {
        label: "Smoke/Vape-Free Bylaws & Peer Workshops",
        detail:
          "Civic buffer zones around schools, transit shelters, and parks paired with youth-led data literacy workshops using open CTNS and EPA IRIS benchmarks.",
      },
    ],
    caveat:
      "Older rental apartments and basement student suites built before code updates remain uncovered unless municipalities or provinces fund testing.",
  },
];

interface DialogueTopic {
  id: DialogueTopicId;
  tabLabel: string;
  accent: string;
  washBg: string;
  empiricalTitle: string;
  empiricalFinding: string;
  metricA: { label: string; value: string; pctBar: number };
  metricB: { label: string; value: string; pctBar: number };
  considerationLeft: { title: string; body: string };
  considerationRight: { title: string; body: string };
  discussionPrompt: string;
  citations: { label: string; url: string }[];
}

const DIALOGUE_TOPICS: DialogueTopic[] = [
  {
    id: "flavours",
    tabLabel: "Flavour Bans vs. Illicit Supply",
    accent: "#9FD5BE",
    washBg: "#CDEADF",
    empiricalTitle: "Fruit flavours dominate youth use (63.1%), yet provincial rates diverge",
    empiricalFinding:
      "In CTNS 2022, 63.1% of vapers aged 15–19 used fruit flavours (53.4% overall 15+). Yet provincial 15–19 prevalence varied widely across statutory tiers: Nova Scotia (comprehensive ban, 2020) recorded 21.7% versus Ontario (10.7%, specialty-shop restricted) and Newfoundland & Labrador (23.4%, federal cap only).",
    metricA: { label: "NS 15–19 (Comprehensive 2020)", value: "21.7%", pctBar: 88 },
    metricB: { label: "ON 15–19 (Specialty-Only 2020)", value: "10.7%", pctBar: 43 },
    considerationLeft: {
      title: "Precautionary Youth Protection",
      body: "Comprehensive flavour bans remove dessert and fruit disposables from corner stores near secondary schools, lowering impulse exposure among non-smoking teens.",
    },
    considerationRight: {
      title: "Illicit Channels & Adult Cessation",
      body: "Strict bans without online/interprovincial enforcement can shift youth toward untaxed illicit disposables while limiting non-tobacco options for adults switching from cigarettes.",
    },
    discussionPrompt:
      "How can provincial rules curb youth access to flavoured disposables while investing in retail compliance audits and clinically supported smoking cessation?",
    citations: [
      {
        label: "CTNS 2022",
        url: "https://www150.statcan.gc.ca/n1/daily-quotidien/230911/dq230911a-eng.htm",
      },
      { label: "PMID:28654986", url: "https://pubmed.ncbi.nlm.nih.gov/28654986/" },
    ],
  },
  {
    id: "nicotine_cap",
    tabLabel: "20 mg/mL Cap & Coil Wattage",
    accent: "#A9B8EE",
    washBg: "#D5DDF8",
    empiricalTitle: "Youth TNE-2 matches >20 mg/mL levels while coil heat multiplies acrolein",
    empiricalFinding:
      "Under SOR/2021-123 (20 mg/mL cap), youth aged 16–19 using ≤20 mg/mL showed urinary TNE-2 of 5.13 nmol/mg vs. 4.35 nmol/mg for >20 mg/mL, with nicotine salts delivering 4.0× higher TNE-2 (PMID:40072439). Meanwhile, raising voltage (3.3 V to 4.8 V) triples aldehydes (53 to 165 μg/puff; PMID:27461870, PMID:25607446), driving sub-ohm acrolein past EPA IRIS RfC = 0.02 μg/m³ (HQ = 1,450×; PMID:33248467).",
    metricA: { label: "≤20 mg/mL Youth TNE-2 (nmol/mg)", value: "5.13", pctBar: 84 },
    metricB: { label: ">20 mg/mL Youth TNE-2 (nmol/mg)", value: "4.35", pctBar: 71 },
    considerationLeft: {
      title: "Concentration & Acid-Salt Limits",
      body: "Capping nicotine concentration aims to prevent ultra-high-dose dependence, especially when benzoic acid buffers aerosol pH past upper-airway cough receptors (PMID:38597729).",
    },
    considerationRight: {
      title: "Compensatory Puffing & Power Hardware",
      body: "Users may take longer puffs or switch to higher-wattage sub-ohm coils to match nicotine delivery, sharply elevating thermal carbonyls (formaldehyde, acrolein) and coil-metal leaching (PMID:29467105).",
    },
    discussionPrompt:
      "Should Canadian product regulations address coil wattage ceilings and nicotine-salt pH buffering alongside milligram-per-millilitre liquid caps?",
    citations: [
      { label: "PMID:40072439", url: "https://pubmed.ncbi.nlm.nih.gov/40072439/" },
      { label: "PMID:27461870", url: "https://pubmed.ncbi.nlm.nih.gov/27461870/" },
      { label: "PMID:25607446", url: "https://pubmed.ncbi.nlm.nih.gov/25607446/" },
      { label: "PMID:33248467", url: "https://pubmed.ncbi.nlm.nih.gov/33248467/" },
    ],
  },
  {
    id: "radon_equity",
    tabLabel: "Tenant & Campus Radon Equity",
    accent: "#94D2D6",
    washBg: "#CBE9EC",
    empiricalTitle: "High radon clusters in NB (20.6%), YT (19.6%), MB (19.4%), and SK (15.7%)",
    empiricalFinding:
      "Health Canada's Cross-Canada Survey found 6.9% of homes exceed 200 Bq/m³, led by New Brunswick (20.6%), Yukon (19.6%), Manitoba (19.4%), and Saskatchewan (15.7%). Every +100 Bq/m³ adds 8.4% lung cancer risk (16% dilution-adjusted; PMID:15613366), while active sub-slab depressurization (SSDS) cuts indoor radon by 61%–95% (PMID:32892081, PMID:22469999).",
    metricA: { label: "New Brunswick Homes >200 Bq/m³", value: "20.6%", pctBar: 92 },
    metricB: { label: "Canada National Baseline", value: "6.9%", pctBar: 31 },
    considerationLeft: {
      title: "Renter & Student Health Equity",
      body: "Basement tenants and campus-area renters face the highest soil-gas exposure yet rarely control building ventilation or have budgets for 91-day winter alpha-track testing and fan retrofits.",
    },
    considerationRight: {
      title: "Housing Affordability & Enforcement",
      body: "Mandatory disclosure or mitigation requirements on landlords require clear provincial building-code pathways and grants so remediation does not trigger rent hikes or evictions.",
    },
    discussionPrompt:
      "How can municipalities pair free public-library detector lending with targeted landlord remediation incentives to protect student and rental housing?",
    citations: [
      { label: "PMID:15613366", url: "https://pubmed.ncbi.nlm.nih.gov/15613366/" },
      { label: "PMID:32892081", url: "https://pubmed.ncbi.nlm.nih.gov/32892081/" },
      { label: "PMID:22469999", url: "https://pubmed.ncbi.nlm.nih.gov/22469999/" },
    ],
  },
  {
    id: "lcins_screening",
    tabLabel: "Never-Smoker LCINS Screening",
    accent: "#E6AEC0",
    washBg: "#F3D4DF",
    empiricalTitle: "15–20% of lung cancers occur in never-smokers via EGFR + air-pollutant promotion",
    empiricalFinding:
      "Lung cancer in never-smokers (LCINS) accounts for 15–20% of global cases (PMID:38195910, PMID:21992731), inside a Canadian burden of 32,100 projected diagnoses and 20,700 deaths in 2024 (PMID:38740416). Hill & Swanton (PMID:37020004) showed PM2.5 induces macrophage IL-1β release to awaken EGFR-mutant alveolar clones found in 18% of normal lungs (n = 295).",
    metricA: { label: "Global LCINS Share", value: "15–20%", pctBar: 62 },
    metricB: { label: "Normal Lungs w/ EGFR Clones", value: "18.0%", pctBar: 56 },
    considerationLeft: {
      title: "Beyond Pack-Year Eligibility",
      body: "Current low-dose CT screening programs require heavy smoking histories, excluding never-smokers who accumulate decades of residential radon or seasonal wildfire PM2.5 exposure.",
    },
    considerationRight: {
      title: "Screening Precision & Capacity",
      body: "Broadening CT eligibility without validated environmental, occupational, and genetic risk scores could raise false-positive biopsies and strain provincial diagnostic imaging waitlists.",
    },
    discussionPrompt:
      "What environmental exposure records—such as cumulative home radon or wildfire smoke seasons—should be studied to refine Canadian lung cancer screening criteria?",
    citations: [
      { label: "PMID:37020004", url: "https://pubmed.ncbi.nlm.nih.gov/37020004/" },
      { label: "PMID:38195910", url: "https://pubmed.ncbi.nlm.nih.gov/38195910/" },
      { label: "PMID:38740416", url: "https://pubmed.ncbi.nlm.nih.gov/38740416/" },
    ],
  },
];

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function getTierMeta(banType: string): {
  label: string;
  shortLabel: string;
  accent: string;
  washBg: string;
} {
  if (banType === "comprehensive") {
    return {
      label: "Comprehensive Flavour Ban",
      shortLabel: "Comprehensive",
      accent: "#9FD5BE",
      washBg: "#CDEADF",
    };
  }
  if (banType === "specialty_only") {
    return {
      label: "Specialty-Shop Restricted",
      shortLabel: "Specialty-Only",
      accent: "#A9B8EE",
      washBg: "#D5DDF8",
    };
  }
  return {
    label: "Federal Cap Only",
    shortLabel: "Federal Cap",
    accent: "#EAB68C",
    washBg: "#F3D5BC",
  };
}

function formatVapingPct(val: number | null, code: string): string {
  if (val === null) {
    if (code === "PE") return "Suppressed";
    return "Not sampled";
  }
  return `${val.toFixed(1)}%`;
}

function formatAsir(prov: ProvincialDatum): string {
  if (prov.lung_cancer_asir_per_100k === null) return "Excluded";
  if (
    prov.lung_cancer_asir_male_per_100k != null &&
    prov.lung_cancer_asir_female_per_100k != null
  ) {
    return `${prov.lung_cancer_asir_per_100k.toFixed(1)} / 100k (${prov.lung_cancer_asir_male_per_100k.toFixed(1)} M / ${prov.lung_cancer_asir_female_per_100k.toFixed(1)} F)`;
  }
  return `${prov.lung_cancer_asir_per_100k.toFixed(1)} / 100k`;
}

/* -------------------------------------------------------------------------- */
/* Fig. 5a: Nature-Style 10-Province Flavour-Tier Comparator SVG              */
/* -------------------------------------------------------------------------- */

interface PolicyComparatorSvgProps {
  provinces: ProvincialDatum[];
  selectedCode: string;
  onSelectProvince: (code: string) => void;
}

const ORDERED_TIER_CODES: string[] = [
  // Comprehensive Ban (CTNS-sampled)
  "NS",
  "PE",
  "NB",
  "QC",
  // Specialty-Shop Only
  "BC",
  "ON",
  "SK",
  // Federal Cap Only (CTNS-sampled)
  "AB",
  "MB",
  "NL",
];

function PolicyComparatorSvg({
  provinces,
  selectedCode,
  onSelectProvince,
}: PolicyComparatorSvgProps) {
  const orderedSampled = useMemo(() => {
    const map = new Map(provinces.map((p) => [p.code, p]));
    return ORDERED_TIER_CODES.map((c) => map.get(c)).filter(
      (p): p is ProvincialDatum => Boolean(p)
    );
  }, [provinces]);

  const width = 940;
  const height = 310;
  const padLeft = 52;
  const padRight = 104;
  const plotTop = 50;
  const plotBottom = 252;
  const plotHeight = plotBottom - plotTop; // 202px
  const maxPct = 26;
  const colWidth = (width - padLeft - padRight) / orderedSampled.length;

  const toY = (pct: number) => plotBottom - (pct / maxPct) * plotHeight;
  const yTicks = [0, 5, 10, 15, 20, 25];

  const tierGroups = [
    {
      label: "Comprehensive Flavour Ban",
      startIdx: 0,
      count: 4,
      accent: "#9FD5BE",
      wash: "#E5F5EE",
    },
    {
      label: "Specialty-Shop Only",
      startIdx: 4,
      count: 3,
      accent: "#A9B8EE",
      wash: "#E9EEFB",
    },
    {
      label: "Federal Cap Only",
      startIdx: 7,
      count: 3,
      accent: "#EAB68C",
      wash: "#FAECDF",
    },
  ];

  const benchmarks = [
    {
      label: `CA 20–24: ${HEADLINE_METRICS.ctns_2022_young_adult_vaping_pct.toFixed(1)}%`,
      val: HEADLINE_METRICS.ctns_2022_young_adult_vaping_pct,
      stroke: "#4A567D",
    },
    {
      label: `CA 15–19: ${HEADLINE_METRICS.ctns_2022_youth_15_19_vaping_pct.toFixed(1)}%`,
      val: HEADLINE_METRICS.ctns_2022_youth_15_19_vaping_pct,
      stroke: "#2C6B54",
    },
    {
      label: `CA Radon: ${HEADLINE_METRICS.canada_radon_homes_above_200_bq_pct.toFixed(1)}%`,
      val: HEADLINE_METRICS.canada_radon_homes_above_200_bq_pct,
      stroke: "#6D5B9E",
    },
  ];

  return (
    <div className="morpho-glass-pastel min-w-0 rounded-xl p-3.5 sm:p-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#242933]">
          Fig. 5a · 10 CTNS Provinces Grouped by Flavour Policy Tier (Click Column to Sync Brief)
        </span>
        <div className="flex flex-wrap items-center gap-3 font-mono text-[10.5px] font-semibold text-[#242933]">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-xs border border-[#111318]/40 bg-[#9FD5BE]" />
            15–19 Vape % (Tier Color)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs border border-[#111318]/40"
              style={{
                background:
                  "repeating-linear-gradient(45deg, #9FD5BE, #9FD5BE 2px, #FFFFFF 2px, #FFFFFF 4px)",
              }}
            />
            20–24 Vape %
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-xs border border-[#111318]/40 bg-[#C7B7EA]" />
            Homes &gt;200 Bq/m³
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto"
        role="img"
        aria-label="Grouped bar chart comparing 15-19 vaping, 20-24 vaping, and homes above 200 Bq/m3 radon across the 10 CTNS-sampled Canadian provinces grouped by flavour policy tier"
      >
        <defs>
          <pattern
            id="hatch-comprehensive"
            width="5"
            height="5"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="5" height="5" fill="#9FD5BE" fillOpacity="0.35" />
            <line x1="0" y1="0" x2="0" y2="5" stroke="#2D7A5B" strokeWidth="1.5" />
          </pattern>
          <pattern
            id="hatch-specialty_only"
            width="5"
            height="5"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="5" height="5" fill="#A9B8EE" fillOpacity="0.35" />
            <line x1="0" y1="0" x2="0" y2="5" stroke="#4258A6" strokeWidth="1.5" />
          </pattern>
          <pattern
            id="hatch-none"
            width="5"
            height="5"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="5" height="5" fill="#EAB68C" fillOpacity="0.38" />
            <line x1="0" y1="0" x2="0" y2="5" stroke="#9C5E2B" strokeWidth="1.5" />
          </pattern>
        </defs>

        {/* Tier Background Zones & Group Header Bars */}
        {tierGroups.map((tg) => {
          const x0 = padLeft + tg.startIdx * colWidth + 2;
          const w = tg.count * colWidth - 4;
          return (
            <g key={tg.label}>
              <rect
                x={x0}
                y={plotTop - 22}
                width={w}
                height={plotHeight + 22}
                rx={6}
                fill={tg.wash}
                fillOpacity={0.55}
              />
              <line
                x1={x0 + 6}
                y1={plotTop - 22}
                x2={x0 + w - 6}
                y2={plotTop - 22}
                stroke={tg.accent}
                strokeWidth={3}
                strokeLinecap="round"
              />
              <text
                x={x0 + w / 2}
                y={plotTop - 29}
                textAnchor="middle"
                fill="#111318"
                fontSize="10.5"
                fontWeight="700"
                fontFamily="var(--font-sans), sans-serif"
              >
                {tg.label}
              </text>
            </g>
          );
        })}

        {/* Y-Axis Gridlines & Ticks */}
        {yTicks.map((tick) => {
          const y = toY(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#15181E"
                strokeOpacity={tick === 0 ? 0.45 : 0.1}
                strokeWidth={tick === 0 ? 1.2 : 0.8}
              />
              <text
                x={padLeft - 8}
                y={y + 3.5}
                textAnchor="end"
                fill="#4E5563"
                fontSize="10"
                fontWeight="600"
                fontFamily="var(--font-mono), monospace"
              >
                {tick}%
              </text>
            </g>
          );
        })}

        {/* Y-Axis Spine */}
        <line
          x1={padLeft}
          y1={plotTop}
          x2={padLeft}
          y2={plotBottom}
          stroke="#15181E"
          strokeOpacity={0.45}
          strokeWidth={1.2}
        />

        {/* National Dashed Benchmarks */}
        {benchmarks.map((bm) => {
          const y = toY(bm.val);
          return (
            <g key={bm.label}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight + 4}
                y2={y}
                stroke={bm.stroke}
                strokeWidth={1.2}
                strokeDasharray="4 3"
              />
              <text
                x={width - padRight + 8}
                y={y + 3.5}
                textAnchor="start"
                fill={bm.stroke}
                fontSize="9.8"
                fontWeight="700"
                fontFamily="var(--font-mono), monospace"
              >
                {bm.label}
              </text>
            </g>
          );
        })}

        {/* 10 Province Grouped Columns */}
        {orderedSampled.map((prov, idx) => {
          const cx = padLeft + idx * colWidth + colWidth / 2;
          const isSelected = prov.code === selectedCode;
          const tier = getTierMeta(prov.flavour_ban_type);
          const barW = 14;
          const gap = 3;
          const startX = cx - (barW * 3 + gap * 2) / 2;

          const v15 = prov.vaping_15_19_pct;
          const v20 = prov.vaping_20_24_pct;
          const radon = prov.radon_homes_above_200_bq_pct;

          const y15 = v15 !== null ? toY(v15) : plotBottom;
          const h15 = v15 !== null ? plotBottom - y15 : 0;

          const y20 = v20 !== null ? toY(v20) : plotBottom;
          const h20 = v20 !== null ? plotBottom - y20 : 0;

          const yRad = toY(radon);
          const hRad = plotBottom - yRad;

          const hatchId =
            prov.flavour_ban_type === "comprehensive"
              ? "url(#hatch-comprehensive)"
              : prov.flavour_ban_type === "specialty_only"
              ? "url(#hatch-specialty_only)"
              : "url(#hatch-none)";

          return (
            <g
              key={prov.code}
              role="button"
              tabIndex={0}
              aria-label={`Select ${prov.name} (${prov.code})`}
              onClick={() => onSelectProvince(prov.code)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectProvince(prov.code);
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              {/* Active Column Highlight */}
              <rect
                x={padLeft + idx * colWidth + 4}
                y={plotTop - 4}
                width={colWidth - 8}
                height={plotHeight + 46}
                rx={6}
                fill={isSelected ? "#FFFFFF" : "transparent"}
                fillOpacity={isSelected ? 0.72 : 0}
                stroke={isSelected ? "#111318" : "transparent"}
                strokeWidth={isSelected ? 1.4 : 0}
              />

              {/* Bar 1: 15-19 Vaping */}
              {v15 !== null && (
                <>
                  <rect
                    x={startX}
                    y={y15}
                    width={barW}
                    height={h15}
                    rx={2}
                    fill={tier.accent}
                    stroke="#111318"
                    strokeOpacity={0.65}
                    strokeWidth={0.8}
                  />
                  <text
                    x={startX + barW / 2}
                    y={y15 - 4}
                    textAnchor="middle"
                    fill="#111318"
                    fontSize="8.8"
                    fontWeight="700"
                    fontFamily="var(--font-mono), monospace"
                  >
                    {v15.toFixed(1)}
                  </text>
                </>
              )}

              {/* Bar 2: 20-24 Vaping (or Suppressed marker for PE) */}
              {v20 !== null ? (
                <>
                  <rect
                    x={startX + barW + gap}
                    y={y20}
                    width={barW}
                    height={h20}
                    rx={2}
                    fill={hatchId}
                    stroke="#111318"
                    strokeOpacity={0.65}
                    strokeWidth={0.8}
                  />
                  <text
                    x={startX + barW + gap + barW / 2}
                    y={y20 - 4}
                    textAnchor="middle"
                    fill="#1E232C"
                    fontSize="8.8"
                    fontWeight="700"
                    fontFamily="var(--font-mono), monospace"
                  >
                    {v20.toFixed(1)}
                  </text>
                </>
              ) : (
                <g>
                  <rect
                    x={startX + barW + gap}
                    y={plotBottom - 18}
                    width={barW}
                    height={18}
                    rx={2}
                    fill="#E5E0D5"
                    stroke="#4E5563"
                    strokeDasharray="2 2"
                    strokeWidth={0.8}
                  />
                  <text
                    x={startX + barW + gap + barW / 2}
                    y={plotBottom - 22}
                    textAnchor="middle"
                    fill="#4E5563"
                    fontSize="7.6"
                    fontWeight="700"
                    fontFamily="var(--font-mono), monospace"
                  >
                    Supp.
                  </text>
                </g>
              )}

              {/* Bar 3: Homes >200 Bq/m3 Radon */}
              <rect
                x={startX + (barW + gap) * 2}
                y={yRad}
                width={barW}
                height={Math.max(2, hRad)}
                rx={2}
                fill="#C7B7EA"
                stroke="#111318"
                strokeOpacity={0.65}
                strokeWidth={0.8}
              />
              <text
                x={startX + (barW + gap) * 2 + barW / 2}
                y={yRad - 4}
                textAnchor="middle"
                fill="#4D3E78"
                fontSize="8.8"
                fontWeight="700"
                fontFamily="var(--font-mono), monospace"
              >
                {radon.toFixed(1)}
              </text>

              {/* X-Axis Province Code + Age Pill */}
              <text
                x={cx}
                y={plotBottom + 16}
                textAnchor="middle"
                fill="#111318"
                fontSize="11.5"
                fontWeight="800"
                fontFamily="var(--font-sans), sans-serif"
              >
                {prov.code}
              </text>
              <text
                x={cx}
                y={plotBottom + 30}
                textAnchor="middle"
                fill="#4E5563"
                fontSize="8.8"
                fontWeight="600"
                fontFamily="var(--font-mono), monospace"
              >
                {prov.flavour_ban_year ? `${prov.flavour_ban_year}` : "No ban"} · {prov.min_legal_age}+
              </text>
            </g>
          );
        })}

        {/* Footnote on Territory Non-Sampling */}
        <text
          x={padLeft}
          y={height - 6}
          fill="#4E5563"
          fontSize="9.5"
          fontWeight="600"
          fontFamily="var(--font-mono), monospace"
        >
          Territories (YT 19.6% radon, NT 5.4%, NU 0.0%) not sampled in CTNS 2022; selectable in statutory matrix below.
        </text>
      </svg>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Brief Builder                                                              */
/* -------------------------------------------------------------------------- */

function buildProvincialBrief(prov: ProvincialDatum, format: BriefFormat): string {
  const tier = getTierMeta(prov.flavour_ban_type);
  const v15Plus =
    prov.vaping_15plus_pct !== null
      ? `${prov.vaping_15plus_pct.toFixed(1)}% (95% CI: ${prov.vaping_15plus_ci_low?.toFixed(1)}–${prov.vaping_15plus_ci_high?.toFixed(1)}%)`
      : "Not sampled in CTNS 2022 (10-province scope)";
  const v1519 =
    prov.vaping_15_19_pct !== null
      ? `${prov.vaping_15_19_pct.toFixed(1)}% (Canada benchmark: ${HEADLINE_METRICS.ctns_2022_youth_15_19_vaping_pct.toFixed(1)}%)`
      : "Not sampled in CTNS 2022";
  const v2024 =
    prov.vaping_20_24_pct !== null
      ? `${prov.vaping_20_24_pct.toFixed(1)}% (Canada benchmark: ${HEADLINE_METRICS.ctns_2022_young_adult_vaping_pct.toFixed(1)}%)`
      : prov.code === "PE"
      ? "Suppressed in CTNS 2022 Table 6 for statistical quality"
      : "Not sampled in CTNS 2022";
  const caExclQcAsir = HEADLINE_METRICS.ccs_2023_canada_excl_qc_lung_asir;
  const asirSexBreakdown =
    prov.lung_cancer_asir_male_per_100k != null &&
    prov.lung_cancer_asir_female_per_100k != null
      ? `; Males ${prov.lung_cancer_asir_male_per_100k.toFixed(1)} / Females ${prov.lung_cancer_asir_female_per_100k.toFixed(1)} per 100,000`
      : "";
  const asirDelta =
    prov.lung_cancer_asir_per_100k !== null
      ? prov.lung_cancer_asir_per_100k - caExclQcAsir
      : null;
  const asirText =
    prov.lung_cancer_asir_per_100k !== null && asirDelta !== null
      ? `${prov.lung_cancer_asir_per_100k.toFixed(1)} per 100,000 sex-weighted${asirSexBreakdown} (CCS 2023 Table 1.4; ${asirDelta >= 0 ? "+" : ""}${asirDelta.toFixed(1)} vs. ${caExclQcAsir.toFixed(1)} Canada excl. QC [${HEADLINE_METRICS.ccs_2023_canada_excl_qc_lung_asir_male.toFixed(1)} M / ${HEADLINE_METRICS.ccs_2023_canada_excl_qc_lung_asir_female.toFixed(1)} F])`
      : `Excluded (${prov.lung_cancer_asir_note})`;

  const radonText = `${prov.radon_homes_above_200_bq_pct.toFixed(1)}% of homes >200 Bq/m³ (Canada average: ${HEADLINE_METRICS.canada_radon_homes_above_200_bq_pct.toFixed(1)}%)`;

  if (format === "workshop") {
    return [
      `PROJECT CLEAR — PEER & CLASSROOM WORKSHOP BRIEF: ${prov.name.toUpperCase()} (${prov.code})`,
      `Compiled by ${CLEAR_AUTHOR} · Verified Open-Data Summary`,
      "",
      `1. LOCAL SURVEILLANCE SNAPSHOT`,
      `- Youth vaping (15–19, CTNS 2022): ${v1519}`,
      `- Young adult vaping (20–24, CTNS 2022): ${v2024}`,
      `- Overall 15+ vaping: ${v15Plus}`,
      `- Residential radon (>200 Bq/m³): ${radonText}`,
      `- Lung & bronchus cancer ASIR: ${asirText}`,
      "",
      `2. STATUTORY RULES IN ${prov.code}`,
      `- Flavour policy tier: ${tier.label}${prov.flavour_ban_year ? ` (${prov.flavour_ban_year})` : ""} — ${prov.flavour_ban_scope}`,
      `- Minimum legal purchase age: ${prov.min_legal_age}`,
      `- Federal floor: 20 mg/mL nicotine cap (SOR/2021-123) + 200 Bq/m³ Health Canada radon action guideline`,
      "",
      `3. FOUR SCIENTIFIC FACTS FOR PEER DISCUSSION`,
      `- Fruit flavours account for ${HEADLINE_METRICS.ctns_2022_fruit_flavour_15_19_pct.toFixed(1)}% of 15–19 vaping (CTNS 2022), while ≤20 mg/mL salt pods produce youth urinary TNE-2 matching >20 mg/mL (5.13 vs 4.35 nmol/mg; PMID:40072439).`,
      `- Raising coil voltage (3.3 V to 4.8 V) triples aldehydes (53 to 165 μg/puff; PMID:27461870) and drives sub-ohm acrolein past EPA IRIS RfC = 0.02 μg/m³ (HQ = ${HEADLINE_METRICS.sub_ohm_acrolein_hq.toFixed(0)}×; PMID:33248467).`,
      `- 15–20% of lung cancers occur in never-smokers (LCINS; PMID:38195910); PM2.5 triggers macrophage IL-1β around EGFR-mutant alveolar cells (PMID:37020004).`,
      `- Every +100 Bq/m³ indoor radon adds 8.4% lung cancer risk (16% dilution-adjusted; PMID:15613366), and active sub-slab venting cuts radon by 61%–95% (PMID:32892081).`,
      "",
      `4. CAMPUS & COMMUNITY ACTION`,
      `- Borrow a digital radon detector or 91-day winter kit via Take Action on Radon / public libraries (https://takeactiononradon.ca/).`,
      `- Reproduce local numbers via Project CLEAR's open Python pipeline (scripts/run_pipeline.py).`,
    ].join("\n");
  }

  return [
    `CIVIC CONSULTATION & REPRESENTATIVE BRIEF — ${prov.name.toUpperCase()} (${prov.code})`,
    `Prepared with Project CLEAR (${CLEAR_AUTHOR}, UBC & BC Cancer Research Institute)`,
    "",
    `RE: Youth E-Cigarette Exposure, Coil-Chemistry Standards & Indoor Radon Equity in ${prov.name}`,
    "",
    `VERIFIED JURISDICTIONAL BASELINE`,
    `- Flavour & age framework: ${tier.label}${prov.flavour_ban_year ? ` (${prov.flavour_ban_year})` : ""}; minimum legal purchase age ${prov.min_legal_age}. ${prov.flavour_ban_scope}.`,
    `- Youth vaping (15–19): ${v1519}.`,
    `- Young adult vaping (20–24): ${v2024}.`,
    `- Residential radon exceedance (>200 Bq/m³): ${radonText}.`,
    `- Projected lung cancer ASIR: ${asirText}.`,
    "",
    `THREE EVIDENCE-BASED QUESTIONS FOR POLICY DIALOGUE`,
    `1. Nicotine Caps & Device Chemistry: Youth biomarker data show ≤20 mg/mL nicotine-salt liquids deliver equivalent urinary TNE-2 to >20 mg/mL (5.13 vs 4.35 nmol/mg; PMID:40072439), while high-wattage coils amplify aldehyde pyrolysis 3–10× (PMID:27461870, PMID:25607446). How can provincial and federal rules address salt pH buffering and coil wattage alongside concentration caps?`,
    `2. Retail Compliance & Prevention: With ${HEADLINE_METRICS.ctns_2022_fruit_flavour_15_19_pct.toFixed(1)}% of Canadian 15–19 vapers choosing fruit flavours (CTNS 2022), how is ${prov.name} pairing flavour enforcement with illicit-supply monitoring and youth cessation resources?`,
    `3. Radon Testing Access for Tenants & Students: In ${prov.name}, ${prov.radon_homes_above_200_bq_pct.toFixed(1)}% of homes exceed 200 Bq/m³. Given sub-slab depressurization cuts indoor radon 61%–95% (PMID:32892081, PMID:22469999), what library kit-lending, building-code, or tenant-support programs are funded locally?`,
    "",
    `NEXT STEPS`,
    `- Locate elected representatives: https://www.youcount.ca/`,
    `- Federal consultations: https://www.ourcommons.ca/Committees/en/HESA`,
  ].join("\n");
}

/* -------------------------------------------------------------------------- */
/* Main Component                                                             */
/* -------------------------------------------------------------------------- */

export function CivicPolicySection() {
  const [activeOrderId, setActiveOrderId] = useState<GovOrderId>("provincial");
  const [tierFilter, setTierFilter] = useState<PolicyTierFilter>("all");
  const [selectedProvCode, setSelectedProvCode] = useState<string>("NB");
  const [activeDialogueId, setActiveDialogueId] = useState<DialogueTopicId>("flavours");
  const [briefFormat, setBriefFormat] = useState<BriefFormat>("workshop");
  const [copiedBrief, setCopiedBrief] = useState<boolean>(false);

  const activeOrder =
    GOV_ORDERS.find((g) => g.id === activeOrderId) ?? GOV_ORDERS[1];
  const activeDialogue =
    DIALOGUE_TOPICS.find((d) => d.id === activeDialogueId) ?? DIALOGUE_TOPICS[0];
  const selectedProvince =
    PROVINCIAL_DATA.find((p) => p.code === selectedProvCode) ?? PROVINCIAL_DATA[0];

  const filteredJurisdictions = useMemo(() => {
    if (tierFilter === "all") return PROVINCIAL_DATA;
    return PROVINCIAL_DATA.filter((p) => p.flavour_ban_type === tierFilter);
  }, [tierFilter]);

  const generatedBrief = useMemo(
    () => buildProvincialBrief(selectedProvince, briefFormat),
    [selectedProvince, briefFormat]
  );

  const handleCopyBrief = async () => {
    try {
      await navigator.clipboard.writeText(generatedBrief);
      setCopiedBrief(true);
      setTimeout(() => setCopiedBrief(false), 2200);
    } catch {
      setCopiedBrief(false);
    }
  };

  const filterOptions: {
    id: PolicyTierFilter;
    label: string;
    dotColor: string;
    washBg: string;
  }[] = [
    { id: "all", label: "All 13", dotColor: "#111318", washBg: "#EAE5DA" },
    {
      id: "comprehensive",
      label: "Comprehensive Flavour Ban (6)",
      dotColor: "#9FD5BE",
      washBg: "#CDEADF",
    },
    {
      id: "specialty_only",
      label: "Specialty-Shop Restricted (3)",
      dotColor: "#A9B8EE",
      washBg: "#D5DDF8",
    },
    {
      id: "none",
      label: "Federal Cap Only (4)",
      dotColor: "#EAB68C",
      washBg: "#F3D5BC",
    },
  ];

  const selectedTierMeta = getTierMeta(selectedProvince.flavour_ban_type);

  return (
    <section
      id="policy"
      aria-labelledby="policy-heading"
      className="relative border-t border-[#15181E]/10 bg-[#F4F0E8] py-16 sm:py-24 px-4 sm:px-8"
    >
      <div className="mx-auto max-w-[1440px] lg:pr-20 space-y-8">
        {/* Single-Line Enlarged Editorial Header */}
        <RevealOnScroll>
        <div className="flex flex-col items-start gap-3 w-full">
          <h2
            id="policy-heading"
            className="w-full font-serif font-bold text-[1.95rem] sm:max-lg:text-[2.35rem] lg:max-xl:text-[2.05rem] xl:max-[1439px]:text-[2.45rem] min-[1440px]:text-[2.75rem] leading-[1.1] tracking-[-0.024em] text-[#111318] lg:whitespace-nowrap"
          >
            Public policy, youth mobilization &amp; civic dialogue
          </h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="morpho-glass-pill inline-flex items-baseline rounded-full px-4 py-1.5 font-sans text-sm sm:text-base font-bold tabular-nums text-[#111318]">
              3 Orders of Government · 13 Jurisdictions
            </span>
            <span className="morpho-glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 font-mono text-[12px] font-semibold text-[#111318]">
              <span
                className="h-2 w-2 rounded-full bg-[#C7B7EA] ring-1 ring-[#111318]/15"
                aria-hidden="true"
              />
              Youth Civic &amp; Open-Data Toolkit
            </span>
          </div>
          <p className="max-w-4xl text-[18.5px] sm:text-[20px] leading-[1.55] text-[#242933]">
            Examine how <strong>federal nicotine caps</strong>,{" "}
            <strong>provincial and territorial flavour statutes</strong>, and{" "}
            <strong>municipal radon programs</strong> intersect across Canada, weigh open policy
            trade-offs, and export a citation-backed brief for classrooms or public representatives.
          </p>
        </div>
        </RevealOnScroll>

        {/* Module 1: Multi-Level Policy Architecture + Fig. 5a + 13-Jurisdiction Matrix */}
        <RevealOnScroll delayMs={70}>
        <article className="morpho-glass min-w-0 rounded-2xl p-5 sm:p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#15181E]/10 bg-[#E0D8F5] text-[#111318]">
                <Landmark className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-serif font-bold text-[1.4rem] sm:text-[1.6rem] leading-tight text-[#111318]">
                  Multi-Level Canadian Policy Architecture &amp; 13-Jurisdiction Comparator
                </h3>
                <p className="text-[13.5px] font-medium text-[#4E5563]">
                  Federal TVPA &amp; SOR/2021-123, 13 statutory regimes, and municipal indoor-air
                  levers
                </p>
              </div>
            </div>
            <span className="morpho-glass-pill inline-flex w-fit items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[11.5px] font-semibold text-[#111318]">
              Active Brief: {selectedProvince.name} ({selectedProvince.code})
            </span>
          </div>

          {/* 3 Orders of Government Interactive Morphoglass Tabs */}
          <div className="space-y-3">
            <div
              className="grid grid-cols-1 md:grid-cols-3 gap-3"
              role="tablist"
              aria-label="Three orders of Canadian government"
            >
              {GOV_ORDERS.map((order) => {
                const active = order.id === activeOrderId;
                return (
                  <button
                    key={order.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveOrderId(order.id)}
                    className={`btn-tactile cursor-pointer text-left rounded-xl p-4 transition-all ${
                      active
                        ? "bg-white ring-2 ring-[#111318]/80"
                        : "morpho-glass-pastel hover:bg-white/90"
                    }`}
                    style={{
                      backgroundColor: active ? "#FFFFFF" : undefined,
                      borderColor: active ? order.accent : undefined,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-[#111318]"
                        style={{ backgroundColor: order.washBg }}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: order.accent }}
                          aria-hidden="true"
                        />
                        {order.orderLabel}
                      </span>
                      <Building2 className="h-3.5 w-3.5 text-[#4E5563]" aria-hidden="true" />
                    </div>
                    <div className="font-serif font-bold text-[1.08rem] leading-snug text-[#111318]">
                      {order.title}
                    </div>
                    <div className="mt-1 font-mono text-[11px] font-semibold text-[#4E5563]">
                      {order.statuteBadge}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Order Detail Strip */}
            <div
              className="rounded-xl border border-[#15181E]/10 p-4 sm:p-5 space-y-3"
              style={{ backgroundColor: `${activeOrder.washBg}55` }}
              role="tabpanel"
              aria-label={activeOrder.title}
            >
              <p className="text-[14.5px] sm:text-[15.5px] leading-relaxed text-[#242933]">
                {activeOrder.summary}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {activeOrder.levers.map((lever) => (
                  <div
                    key={lever.label}
                    className="rounded-xl border border-[#15181E]/10 bg-white/85 p-3.5 space-y-1"
                  >
                    <div className="font-sans text-[13px] font-bold text-[#111318]">
                      {lever.label}
                    </div>
                    <p className="text-[12.8px] leading-relaxed text-[#2A303B]">
                      {lever.detail}
                    </p>
                  </div>
                ))}
              </div>
              <p className="font-mono text-[11.5px] font-medium text-[#4E5563]">
                Statutory Note: {activeOrder.caveat}
              </p>
            </div>
          </div>

          {/* Fig. 5a: Nature-Style 10-Province Flavour-Tier Comparator SVG */}
          <PolicyComparatorSvg
            provinces={PROVINCIAL_DATA}
            selectedCode={selectedProvCode}
            onSelectProvince={setSelectedProvCode}
          />

          {/* Interactive Filter Pills & Clickable 13-Jurisdiction Statutory Matrix */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div
                className="flex flex-wrap items-center gap-2"
                role="group"
                aria-label="Filter 13 jurisdictions by flavour policy tier"
              >
                {filterOptions.map((opt) => {
                  const active = tierFilter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTierFilter(opt.id)}
                      aria-pressed={active}
                      className={`btn-tactile cursor-pointer inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-all ${
                        active
                          ? "bg-[#111318] text-[#F8F6F1]"
                          : "morpho-glass-pill text-[#1E232C] hover:bg-white"
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor: active ? opt.dotColor : opt.dotColor,
                        }}
                        aria-hidden="true"
                      />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <span className="font-mono text-[11.5px] font-semibold text-[#4E5563]">
                Click any row to sync the Youth Brief Generator
              </span>
            </div>

            <div className="min-w-0 max-w-full overflow-x-auto rounded-xl border border-[#15181E]/10 bg-white/80">
              <table className="w-full min-w-[780px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#15181E]/10 bg-[#F8F6F1]/90 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#4E5563]">
                    <th className="px-3.5 py-2.5">Jurisdiction</th>
                    <th className="px-3.5 py-2.5">Flavour Statute</th>
                    <th className="px-3.5 py-2.5">Legal Age</th>
                    <th className="px-3.5 py-2.5">15–19 Vape</th>
                    <th className="px-3.5 py-2.5">20–24 Vape</th>
                    <th className="px-3.5 py-2.5">&gt;200 Bq/m³ Radon</th>
                    <th className="px-3.5 py-2.5">Lung ASIR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#15181E]/8 text-[13px]">
                  {filteredJurisdictions.map((prov) => {
                    const isSelected = prov.code === selectedProvCode;
                    const tier = getTierMeta(prov.flavour_ban_type);
                    return (
                      <tr
                        key={prov.code}
                        onClick={() => setSelectedProvCode(prov.code)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedProvCode(prov.code);
                          }
                        }}
                        tabIndex={0}
                        role="button"
                        aria-pressed={isSelected}
                        className={`cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#111318] ${
                          isSelected
                            ? "bg-[#E0D8F5]/45 ring-2 ring-inset ring-[#111318]"
                            : "hover:bg-[#F8F6F1]/90"
                        }`}
                      >
                        <td className="px-3.5 py-2.5 font-sans font-bold text-[#111318]">
                          <span className="inline-flex items-center gap-2">
                            <span className="inline-flex h-6 w-8 items-center justify-center rounded-md border border-[#15181E]/15 bg-white font-mono text-[11px] font-bold">
                              {prov.code}
                            </span>
                            <span>{prov.name}</span>
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5">
                          <span
                            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#111318]"
                            style={{ backgroundColor: tier.washBg }}
                          >
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: tier.accent }}
                              aria-hidden="true"
                            />
                            {tier.shortLabel}
                            {prov.flavour_ban_year ? ` (${prov.flavour_ban_year})` : ""}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 font-mono font-semibold tabular-nums text-[#111318]">
                          {prov.min_legal_age}+
                        </td>
                        <td className="px-3.5 py-2.5 font-mono font-semibold tabular-nums text-[#111318]">
                          {formatVapingPct(prov.vaping_15_19_pct, prov.code)}
                        </td>
                        <td className="px-3.5 py-2.5 font-mono font-semibold tabular-nums text-[#242933]">
                          {formatVapingPct(prov.vaping_20_24_pct, prov.code)}
                        </td>
                        <td className="px-3.5 py-2.5 font-mono font-semibold tabular-nums text-[#111318]">
                          {prov.radon_homes_above_200_bq_pct.toFixed(1)}%
                        </td>
                        <td className="px-3.5 py-2.5 font-mono text-[12px] font-medium tabular-nums text-[#4E5563]">
                          {formatAsir(prov)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <FigureLegendDisclosure
            figLabel="Fig. 5a · Multi-level Canadian statutory comparator & provincial exposure rates."
            caption="Provincial 15–19 and 20–24 vaping prevalence (CTNS 2022 Table 6) paired with residential radon >200 Bq/m³ (Health Canada Table 3) and projected lung cancer ASIR (CCS 2023 Table 1.4). Dashed lines show national benchmarks (19.7%, 13.6%, 6.9%)."
            methods="Scope boundaries respected strictly from clear-verified-data.ts: YT, NT, and NU were not sampled in CTNS 2022 (10-province scope); PE 20–24 vaping is suppressed for statistical quality; QC, YT, NT, and NU are excluded from CCS 2023 Table 1.4 provincial ASIR projections. Flavour ban effective years reflect enacted provincial/territorial statutes through Oct 2023."
          />
        </article>
        </RevealOnScroll>

        {/* Bottom 2-Column Grid: Decoupled Heights */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN (Fig. 5b): Non-Partisan Civic Dialogue & Policy Trade-Off Cards */}
          <RevealOnScroll className="xl:col-span-6 min-w-0 h-full" delayMs={70}>
          <article className="morpho-glass flex h-full min-w-0 flex-col rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#15181E]/10 bg-[#CBE9EC] text-[#111318]">
                <Scale className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-serif font-bold text-[1.35rem] sm:text-[1.55rem] leading-tight text-[#111318]">
                  Non-Partisan Civic Dialogue &amp; Policy Trade-Offs
                </h3>
                <p className="text-[13.5px] font-medium text-[#4E5563]">
                  Four evidence-grounded policy debates pairing empirical findings with open questions
                </p>
              </div>
            </div>

            {/* 4 Interactive Tabs */}
            <div
              className="grid grid-cols-1 sm:grid-cols-2 gap-2"
              role="tablist"
              aria-label="Civic dialogue policy trade-off topics"
            >
              {DIALOGUE_TOPICS.map((topic) => {
                const active = topic.id === activeDialogueId;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveDialogueId(topic.id)}
                    className={`btn-tactile cursor-pointer flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-left text-[13px] font-semibold transition-all ${
                      active
                        ? "bg-[#111318] text-[#F8F6F1]"
                        : "morpho-glass-pastel text-[#1E232C] hover:bg-white"
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: topic.accent }}
                      aria-hidden="true"
                    />
                    <span className="leading-snug">{topic.tabLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Fig. 5b: Crisp Nature-Style Comparative Strip + Trade-Off Cards */}
            <div
              className="space-y-4"
              role="tabpanel"
              aria-label={activeDialogue.tabLabel}
            >
              {/* Verified Empirical Finding */}
              <div
                className="rounded-xl border border-[#15181E]/10 p-4 space-y-3"
                style={{ backgroundColor: `${activeDialogue.washBg}66` }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#242933]">
                    Fig. 5b · Verified Empirical Finding
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {activeDialogue.citations.map((c) => (
                      <a
                        key={c.label}
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-[#15181E]/15 bg-white/85 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#111318] hover:bg-white"
                      >
                        {c.label}
                        <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                </div>

                <h4 className="font-serif font-bold text-[1.12rem] leading-snug text-[#111318]">
                  {activeDialogue.empiricalTitle}
                </h4>
                <p className="text-[14px] leading-relaxed text-[#242933]">
                  {activeDialogue.empiricalFinding}
                </p>

                {/* Crisp Vector Comparative Bars */}
                <svg
                  viewBox="0 0 520 68"
                  className="w-full h-auto"
                  role="img"
                  aria-label={`Comparison between ${activeDialogue.metricA.label} (${activeDialogue.metricA.value}) and ${activeDialogue.metricB.label} (${activeDialogue.metricB.value})`}
                >
                  <text
                    x="2"
                    y="16"
                    fill="#111318"
                    fontSize="10.5"
                    fontWeight="700"
                    fontFamily="var(--font-sans), sans-serif"
                  >
                    {activeDialogue.metricA.label}
                  </text>
                  <rect
                    x="220"
                    y="6"
                    width="240"
                    height="14"
                    rx="4"
                    fill="#FFFFFF"
                    fillOpacity="0.7"
                    stroke="#15181E"
                    strokeOpacity="0.15"
                  />
                  <rect
                    x="220"
                    y="6"
                    width={(activeDialogue.metricA.pctBar / 100) * 240}
                    height="14"
                    rx="4"
                    fill={activeDialogue.accent}
                    stroke="#111318"
                    strokeOpacity="0.5"
                    strokeWidth="0.8"
                  />
                  <text
                    x="468"
                    y="17"
                    fill="#111318"
                    fontSize="11"
                    fontWeight="800"
                    fontFamily="var(--font-mono), monospace"
                  >
                    {activeDialogue.metricA.value}
                  </text>

                  <text
                    x="2"
                    y="48"
                    fill="#242933"
                    fontSize="10.5"
                    fontWeight="600"
                    fontFamily="var(--font-sans), sans-serif"
                  >
                    {activeDialogue.metricB.label}
                  </text>
                  <rect
                    x="220"
                    y="38"
                    width="240"
                    height="14"
                    rx="4"
                    fill="#FFFFFF"
                    fillOpacity="0.7"
                    stroke="#15181E"
                    strokeOpacity="0.15"
                  />
                  <rect
                    x="220"
                    y="38"
                    width={(activeDialogue.metricB.pctBar / 100) * 240}
                    height="14"
                    rx="4"
                    fill="#D8D2C5"
                    stroke="#111318"
                    strokeOpacity="0.45"
                    strokeWidth="0.8"
                  />
                  <text
                    x="468"
                    y="49"
                    fill="#242933"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="var(--font-mono), monospace"
                  >
                    {activeDialogue.metricB.value}
                  </text>
                </svg>
              </div>

              {/* Competing Policy Considerations (2 Balanced Subcards) */}
              <div className="space-y-2">
                <div className="font-mono text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#4E5563]">
                  Competing Policy Considerations
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="morpho-glass-pastel rounded-xl p-4 space-y-1.5">
                    <div className="font-sans text-[13.5px] font-bold text-[#111318]">
                      {activeDialogue.considerationLeft.title}
                    </div>
                    <p className="text-[13px] leading-relaxed text-[#2A303B]">
                      {activeDialogue.considerationLeft.body}
                    </p>
                  </div>
                  <div className="morpho-glass-pastel rounded-xl p-4 space-y-1.5">
                    <div className="font-sans text-[13.5px] font-bold text-[#111318]">
                      {activeDialogue.considerationRight.title}
                    </div>
                    <p className="text-[13px] leading-relaxed text-[#2A303B]">
                      {activeDialogue.considerationRight.body}
                    </p>
                  </div>
                </div>
              </div>

              {/* Open Civic Discussion Prompt */}
              <div className="rounded-xl border border-[#15181E]/12 bg-white/90 p-4 flex items-start gap-3">
                <span
                  className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#15181E]/10"
                  style={{ backgroundColor: activeDialogue.washBg }}
                >
                  <MessageSquare className="h-4 w-4 text-[#111318]" aria-hidden="true" />
                </span>
                <div className="space-y-1">
                  <div className="font-mono text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#4E5563]">
                    Open Civic Discussion Prompt
                  </div>
                  <p className="font-serif text-[15.5px] font-semibold leading-snug text-[#111318]">
                    {activeDialogue.discussionPrompt}
                  </p>
                </div>
              </div>
            </div>

            <FigureLegendDisclosure
              figLabel="Fig. 5b · Non-partisan civic dialogue trade-off framework."
              caption="Balanced policy trade-off cards pairing verified CTNS 2022, urinary TNE-2, EPA IRIS acrolein, residential radon, and EGFR LCINS findings with competing implementation considerations."
              methods="All figures trace directly to clear-verified-data.ts (VERIFIED_PAPERS and HEADLINE_METRICS): CTNS 2022 Table 6 & 12, Hammond 2025 (PMID:40072439), Sleiman 2016 (PMID:27461870), Jensen 2015 (PMID:25607446), IARC 2021 (PMID:33248467), Darby 2005 (PMID:15613366), Burghele 2021 (PMID:32892081), Hill & Swanton 2023 (PMID:37020004), LoPiccolo 2024 (PMID:38195910), and Brenner 2024 (PMID:38740416)."
            />
          </article>
          </RevealOnScroll>

          {/* RIGHT COLUMN: Youth Researcher & Knowledge-Mobilization Toolkit */}
          <RevealOnScroll className="xl:col-span-6 min-w-0 h-full" delayMs={140}>
          <article className="morpho-glass flex h-full min-w-0 flex-col rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#15181E]/10 bg-[#CDEADF] text-[#111318]">
                <FileText className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-serif font-bold text-[1.35rem] sm:text-[1.55rem] leading-tight text-[#111318]">
                  Youth Researcher &amp; Knowledge-Mobilization Toolkit
                </h3>
                <p className="text-[13.5px] font-medium text-[#4E5563]">
                  Provincial brief generator synced with Fig. 5a plus four open civic pathways
                </p>
              </div>
            </div>

            {/* Interactive Provincial Policy & Health Fact Brief Generator */}
            <div className="morpho-glass-pastel min-w-0 rounded-xl p-4 sm:p-5 space-y-4">
              <div className="flex flex-col gap-3 min-w-0">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <label
                    htmlFor="policy-jurisdiction-select"
                    className="shrink-0 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-[#4E5563]"
                  >
                    Jurisdiction
                  </label>
                  <select
                    id="policy-jurisdiction-select"
                    value={selectedProvCode}
                    onChange={(e) => setSelectedProvCode(e.target.value)}
                    className="w-full sm:w-auto min-w-0 max-w-full flex-1 truncate rounded-lg border border-[#15181E]/18 bg-white px-3 py-1.5 font-sans text-[13.5px] font-bold text-[#111318] focus:outline-none focus:ring-2 focus:ring-[#111318]/30"
                  >
                    {PROVINCIAL_DATA.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.code} — {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Format Toggle */}
                <div
                  className="flex flex-wrap items-center gap-1 rounded-2xl sm:rounded-full border border-[#15181E]/12 bg-[#F8F6F1] p-1 w-full sm:w-fit max-w-full"
                  role="group"
                  aria-label="Brief format"
                >
                  <button
                    type="button"
                    onClick={() => setBriefFormat("workshop")}
                    aria-pressed={briefFormat === "workshop"}
                    className={`cursor-pointer rounded-full px-3 py-1.5 text-[12px] font-semibold whitespace-nowrap transition-colors ${
                      briefFormat === "workshop"
                        ? "bg-[#111318] text-[#F8F6F1]"
                        : "text-[#242933] hover:text-[#111318]"
                    }`}
                  >
                    Peer &amp; Classroom Workshop
                  </button>
                  <button
                    type="button"
                    onClick={() => setBriefFormat("representative")}
                    aria-pressed={briefFormat === "representative"}
                    className={`cursor-pointer rounded-full px-3 py-1.5 text-[12px] font-semibold whitespace-nowrap transition-colors ${
                      briefFormat === "representative"
                        ? "bg-[#111318] text-[#F8F6F1]"
                        : "text-[#242933] hover:text-[#111318]"
                    }`}
                  >
                    Civic Consultation &amp; Rep
                  </button>
                </div>
              </div>

              {/* Live Jurisdiction Verified Pills */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="rounded-lg border border-[#15181E]/10 bg-white/90 px-3 py-2">
                  <div className="font-mono text-[10px] font-semibold uppercase text-[#4E5563]">
                    15–19 Vape
                  </div>
                  <div className="font-sans text-[15px] font-bold tabular-nums text-[#111318]">
                    {formatVapingPct(selectedProvince.vaping_15_19_pct, selectedProvince.code)}
                  </div>
                </div>
                <div className="rounded-lg border border-[#15181E]/10 bg-white/90 px-3 py-2">
                  <div className="font-mono text-[10px] font-semibold uppercase text-[#4E5563]">
                    20–24 Vape
                  </div>
                  <div className="font-sans text-[15px] font-bold tabular-nums text-[#111318]">
                    {formatVapingPct(selectedProvince.vaping_20_24_pct, selectedProvince.code)}
                  </div>
                </div>
                <div className="rounded-lg border border-[#15181E]/10 bg-white/90 px-3 py-2">
                  <div className="font-mono text-[10px] font-semibold uppercase text-[#4E5563]">
                    Radon &gt;200 Bq
                  </div>
                  <div className="font-sans text-[15px] font-bold tabular-nums text-[#111318]">
                    {selectedProvince.radon_homes_above_200_bq_pct.toFixed(1)}%
                  </div>
                </div>
                <div className="rounded-lg border border-[#15181E]/10 bg-white/90 px-3 py-2">
                  <div className="font-mono text-[10px] font-semibold uppercase text-[#4E5563]">
                    Policy · Age
                  </div>
                  <div className="font-sans text-[13.5px] font-bold text-[#111318]">
                    {selectedTierMeta.shortLabel} · {selectedProvince.min_legal_age}+
                  </div>
                </div>
              </div>

              {/* Brief Preview Box */}
              <div className="min-w-0 rounded-xl border border-[#15181E]/12 bg-[#0E1320] p-4 text-[#F8F6F1]">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                  <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#9FD5BE]">
                    {briefFormat === "workshop"
                      ? "Peer & Classroom Workshop Brief"
                      : "Civic Consultation & Representative Brief"}{" "}
                    · {selectedProvince.code}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyBrief}
                    className="btn-tactile cursor-pointer inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 font-mono text-[11.5px] font-bold text-[#111318]"
                  >
                    {copiedBrief ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#2E7D5B]" aria-hidden="true" />
                        Copied to Clipboard ✓
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy Provincial Brief
                      </>
                    )}
                  </button>
                </div>
                <pre className="max-h-[260px] overflow-y-auto overflow-x-auto whitespace-pre-wrap break-words font-mono text-[11.5px] leading-relaxed text-[#E4DFD5]">
                  {generatedBrief}
                </pre>
              </div>
            </div>

            {/* 4 Civic & Open-Science Pathway Cards (2x2 Grid) */}
            <div className="space-y-2.5">
              <div className="font-mono text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#4E5563]">
                Civic Engagement &amp; Open-Science Pathways
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <a
                  href="https://www.youcount.ca/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="morpho-glass-pastel btn-tactile group rounded-xl p-4 flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E0D8F5] text-[#111318]">
                      <Users className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <ExternalLink
                      className="h-4 w-4 text-[#4E5563] group-hover:text-[#111318]"
                      aria-hidden="true"
                    />
                  </div>
                  <div>
                    <div className="font-sans text-[14px] font-bold text-[#111318]">
                      GLOCAL YouCount.ca
                    </div>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#2A303B]">
                      Look up your federal MP, provincial MLA/MPP, and municipal representatives to
                      share local health briefs.
                    </p>
                  </div>
                </a>

                <a
                  href="https://www.ourcommons.ca/Committees/en/HESA"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="morpho-glass-pastel btn-tactile group rounded-xl p-4 flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#D5DDF8] text-[#111318]">
                      <BookOpen className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <ExternalLink
                      className="h-4 w-4 text-[#4E5563] group-hover:text-[#111318]"
                      aria-hidden="true"
                    />
                  </div>
                  <div>
                    <div className="font-sans text-[14px] font-bold text-[#111318]">
                      Parliament HESA Health Committee
                    </div>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#2A303B]">
                      Submit youth and community health briefs to the House of Commons Standing
                      Committee on Health (HESA).
                    </p>
                  </div>
                </a>

                <a
                  href="https://takeactiononradon.ca/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="morpho-glass-pastel btn-tactile group rounded-xl p-4 flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#CBE9EC] text-[#111318]">
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <ExternalLink
                      className="h-4 w-4 text-[#4E5563] group-hover:text-[#111318]"
                      aria-hidden="true"
                    />
                  </div>
                  <div>
                    <div className="font-sans text-[14px] font-bold text-[#111318]">
                      Take Action on Radon &amp; Library Kits
                    </div>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#2A303B]">
                      Locate 100-Test-Kit community challenges, public-library detector loans, and
                      C-NRPP mitigation pros.
                    </p>
                  </div>
                </a>

                <a
                  href={CLEAR_GITHUB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="morpho-glass-pastel btn-tactile group rounded-xl p-4 flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3D5BC] text-[#111318]">
                      <GitHubMark className="h-4 w-4" />
                    </span>
                    <ExternalLink
                      className="h-4 w-4 text-[#4E5563] group-hover:text-[#111318]"
                      aria-hidden="true"
                    />
                  </div>
                  <div>
                    <div className="font-sans text-[14px] font-bold text-[#111318]">
                      Fork on GitHub (Project-CLEAR)
                    </div>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#2A303B]">
                      Clone{" "}
                      <code className="font-mono text-[11px] font-semibold">
                        Willie548/Project-CLEAR
                      </code>{" "}
                      to run{" "}
                      <code className="font-mono text-[11px] font-semibold">
                        scripts/run_pipeline.py
                      </code>{" "}
                      and audit every table.
                    </p>
                  </div>
                </a>
              </div>
            </div>
          </article>
          </RevealOnScroll>
        </div>
      </div>
    </section>
  );
}
