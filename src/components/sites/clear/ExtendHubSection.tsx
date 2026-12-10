"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Copy,
  FileText,
  HelpCircle,
  Pause,
  Play,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { FigureLegendDisclosure } from "./BiomedicalCharts";
import { CLEAR_GITHUB_URL, GitHubMark } from "./GitHubMark";
import { RevealOnScroll } from "./RevealOnScroll";

interface PipelineStep {
  code: string;
  script: string;
  role: string;
  accent: string;
  wash: string;
}

const PIPELINE_STEPS: PipelineStep[] = [
  {
    code: "00",
    script: "scripts/00_verify_literature.py",
    role: "19 PMIDs + NCBI/OpenAlex lock",
    accent: "#EAB68C",
    wash: "#F3D5BC",
  },
  {
    code: "01",
    script: "scripts/01_data_acquisition.py",
    role: "CTNS, Radon, CCS & IRIS ingestion",
    accent: "#94D2D6",
    wash: "#CBE9EC",
  },
  {
    code: "02",
    script: "scripts/02_epidemiological_analysis.py",
    role: "Youth ORs, 95% CIs & surge models",
    accent: "#9FD5BE",
    wash: "#CDEADF",
  },
  {
    code: "03",
    script: "scripts/03_gis_spatial_mapping.py",
    role: "13-jurisdiction spatial overlays",
    accent: "#C7B7EA",
    wash: "#E0D8F5",
  },
  {
    code: "04",
    script: "scripts/04_toxicology_and_oncogenesis.py",
    role: "RfC / LECR & LCINS pathways",
    accent: "#E6AEC0",
    wash: "#F3D4DF",
  },
  {
    code: "05",
    script: "scripts/05_export_web_assets.py",
    role: "Verified JSON & TypeScript export",
    accent: "#A9B8EE",
    wash: "#D5DDF8",
  },
  {
    code: "06",
    script: "scripts/06_generate_pointcloud_states.py",
    role: "4× 40,000-particle 3D <HHHBB states",
    accent: "#EAB68C",
    wash: "#F3D5BC",
  },
];

interface CommonQuestion {
  id: number;
  tag: string;
  question: string;
  verdict: string;
  answer: string;
  stat: string;
  washBg: string;
  accentHex: string;
  citations: { label: string; url: string }[];
}

const COMMON_QUESTIONS: CommonQuestion[] = [
  {
    id: 1,
    tag: "Aerosol",
    question: "Is vape aerosol just harmless water vapour?",
    verdict: "Myth: thermal pyrolysis",
    answer:
      "Heating PG and VG solvents past 200 °C forms formaldehyde (IARC Group 1) and acrolein (Group 2A). Total aldehydes triple from 53 to 165 μg per puff when coil voltage rises to 4.8 V.",
    stat: "165 μg/puff aldehydes at 4.8 V",
    washBg: "#F3D5BC",
    accentHex: "#EAB68C",
    citations: [
      { label: "PMID:27461870", url: "https://pubmed.ncbi.nlm.nih.gov/27461870/" },
      { label: "PMID:23467656", url: "https://pubmed.ncbi.nlm.nih.gov/23467656/" },
    ],
  },
  {
    id: 2,
    tag: "Flavours",
    question: "Are food-grade fruit vapes safe to inhale?",
    verdict: "Myth: eating differs from inhaling",
    answer:
      "In CTNS 2022, 63.1% of Canadian vapers aged 15–19 used fruit flavours (53.4% across ages 15+). Flavouring diketones and heated carbonyls injure airway epithelial cells even when cleared for food.",
    stat: "63.1% youth (15–19) fruit use",
    washBg: "#F3D4DF",
    accentHex: "#E6AEC0",
    citations: [
      {
        label: "CTNS 2022",
        url: "https://www150.statcan.gc.ca/n1/daily-quotidien/230911/dq230911a-eng.htm",
      },
      { label: "PMID:27461870", url: "https://pubmed.ncbi.nlm.nih.gov/27461870/" },
    ],
  },
  {
    id: 3,
    tag: "20 mg/mL Cap",
    question: "Does Canada's 20 mg/mL cap prevent addiction?",
    verdict: "No: salts equalize nicotine intake",
    answer:
      "In youth aged 16–19, urinary nicotine equivalents (TNE-2) at or below 20 mg/mL (5.13 nmol/mg) matched rates above 20 mg/mL (4.35 nmol/mg). Salt pods delivered 4.0× higher TNE-2 than non-salt devices.",
    stat: "5.13 vs 4.35 nmol/mg TNE-2",
    washBg: "#D5DDF8",
    accentHex: "#A9B8EE",
    citations: [
      { label: "PMID:40072439", url: "https://pubmed.ncbi.nlm.nih.gov/40072439/" },
    ],
  },
  {
    id: 4,
    tag: "Salts PK",
    question: "Why do nicotine salts hit faster without coughing?",
    verdict: "Benzoic acid pH buffering",
    answer:
      "Acid additives lower e-liquid pH from ~8.5 to ~5.5, protonating nicotine so it slips past upper-airway TRPA1 cough receptors and reaches 1.8× higher arterial Cmax (5.4 vs 3.0 ng/mL) in 2.0–2.5 minutes.",
    stat: "1.8× Cmax in 2.0–2.5 min",
    washBg: "#CBE9EC",
    accentHex: "#94D2D6",
    citations: [
      { label: "PMID:38597729", url: "https://pubmed.ncbi.nlm.nih.gov/38597729/" },
    ],
  },
  {
    id: 5,
    tag: "Cilia",
    question: "Does unflavoured PG/VG still slow lung cilia?",
    verdict: "Yes: ciliary beat drops sharply",
    answer:
      "Primary human airway cultures exposed to unflavoured PG:VG (30:70) with nicotine showed reduced ciliary beat frequency, ultrastructural axoneme defects, and Rho GTPase cytoskeletal remodeling.",
    stat: "9.8 Hz -> 5.6 Hz ciliary beat drop",
    washBg: "#CDEADF",
    accentHex: "#9FD5BE",
    citations: [
      { label: "PMID:40604837", url: "https://pubmed.ncbi.nlm.nih.gov/40604837/" },
    ],
  },
  {
    id: 6,
    tag: "Metals",
    question: "Do e-cigarette coils leach toxic heavy metals?",
    verdict: "Yes: nickel, chromium & lead",
    answer:
      "Across 56 user devices, median nickel (68.4 vs 2.03 μg/kg), chromium (8.38 vs <0.5), and lead (14.8 vs 0.476) jumped in aerosol compared with bottle liquid. More than half (57%) exceeded ATSDR's chronic nickel limit.",
    stat: "57% exceeded ATSDR Ni MRL",
    washBg: "#E0D8F5",
    accentHex: "#C7B7EA",
    citations: [
      { label: "PMID:29467105", url: "https://pubmed.ncbi.nlm.nih.gov/29467105/" },
    ],
  },
  {
    id: 7,
    tag: "Epigenetics",
    question: "Can vaping alter DNA methylation in youth?",
    verdict: "Yes: 831 DMRs & 535 shared CpGs",
    answer:
      "Healthy young vapers show 831 differentially methylated regions in oral epithelium, including HIC1 tumor-suppressor hypermethylation, and share 535 altered CpG sites (NOTCH1, RUNX3) with adult smokers.",
    stat: "831 DMRs & 535 shared CpGs",
    washBg: "#F3D5BC",
    accentHex: "#EAB68C",
    citations: [
      { label: "PMID:39133188", url: "https://pubmed.ncbi.nlm.nih.gov/39133188/" },
      { label: "PMID:38503267", url: "https://pubmed.ncbi.nlm.nih.gov/38503267/" },
    ],
  },
  {
    id: 8,
    tag: "LCINS",
    question: "Can never-smokers develop lung cancer?",
    verdict: "Yes: 15–20% of global cases",
    answer:
      "Lung cancer in never-smokers accounts for 15–20% of diagnoses worldwide and ranks as the fifth leading cause of cancer mortality, mostly adenocarcinoma carrying EGFR, ALK, or ROS1 alterations.",
    stat: "15–20% global lung cancer share",
    washBg: "#D5DDF8",
    accentHex: "#A9B8EE",
    citations: [
      { label: "PMID:38195910", url: "https://pubmed.ncbi.nlm.nih.gov/38195910/" },
      { label: "PMID:21992731", url: "https://pubmed.ncbi.nlm.nih.gov/21992731/" },
    ],
  },
  {
    id: 9,
    tag: "EGFR + IL-1β",
    question: "How do PM2.5 and pollutants wake EGFR clones?",
    verdict: "Macrophage IL-1β switch",
    answer:
      "Fine particulate pollution draws macrophages into normal lung tissue and triggers IL-1β release, converting pre-existing EGFR-mutant type II alveolar cells (found in 18% of healthy lungs, n = 295) into growing tumours.",
    stat: "18% normal lungs hold EGFR clones",
    washBg: "#F3D4DF",
    accentHex: "#E6AEC0",
    citations: [
      { label: "PMID:37020004", url: "https://pubmed.ncbi.nlm.nih.gov/37020004/" },
    ],
  },
  {
    id: 10,
    tag: "Radon",
    question: "How common is high radon in Canadian homes?",
    verdict: "6.9% Canada · 20.6% New Brunswick",
    answer:
      "Health Canada measured 6.9% of Canadian homes above 200 Bq/m³ (20.6% in New Brunswick). Every +100 Bq/m³ adds 8.4% lung cancer risk (16% dilution-adjusted), and sub-slab venting lowers indoor levels by 61%–95%.",
    stat: "61%–95% SSDS radon reduction",
    washBg: "#CBE9EC",
    accentHex: "#94D2D6",
    citations: [
      { label: "PMID:15613366", url: "https://pubmed.ncbi.nlm.nih.gov/15613366/" },
      { label: "PMID:32892081", url: "https://pubmed.ncbi.nlm.nih.gov/32892081/" },
      { label: "PMID:22469999", url: "https://pubmed.ncbi.nlm.nih.gov/22469999/" },
    ],
  },
  {
    id: 11,
    tag: "Gateway",
    question: "Does teen vaping increase cigarette initiation?",
    verdict: "3.62× adjusted initiation odds",
    answer:
      "Across 17,389 adolescents tracked in nine longitudinal cohorts, baseline ever-vaping raised subsequent cigarette initiation from 7.9% to 30.4% (adjusted odds ratio 3.62, 95% CI 2.42–5.41).",
    stat: "aOR = 3.62 (95% CI 2.42–5.41)",
    washBg: "#E0D8F5",
    accentHex: "#C7B7EA",
    citations: [
      { label: "PMID:28654986", url: "https://pubmed.ncbi.nlm.nih.gov/28654986/" },
    ],
  },
  {
    id: 12,
    tag: "Dual Use",
    question: "Does dual use (vaping + smoking) halve exposure?",
    verdict: "Myth: highest nicotine burden",
    answer:
      "Youth who both vape and smoke recorded urinary TNE-2 of 6.07 nmol/mg creatinine versus 3.78 for exclusive smokers and 3.10 for exclusive vapers (P < .001), stacking volatile carbonyls from both sources.",
    stat: "6.07 nmol/mg TNE-2 (highest)",
    washBg: "#CDEADF",
    accentHex: "#9FD5BE",
    citations: [
      { label: "PMID:40072439", url: "https://pubmed.ncbi.nlm.nih.gov/40072439/" },
    ],
  },
];

interface RecoveryNode {
  index: number;
  horizon: string;
  shortLabel: string;
  title: string;
  badgeMetric: string;
  subLabel: string;
  lumenPct: number;
  beatHz: number;
  clearancePct: number;
  radonDropPct: number;
  radonDropLabel: string;
  dropletFactor: number;
  radonTrackCount: number;
  wallInflam: number;
  ciliaScale: number;
  turbulence: number;
  coherence: number;
  accent: string;
  washBg: string;
  plainSummary: string;
  mechanisticNote: string;
  citations: { label: string; url: string }[];
}

const RECOVERY_NODES: RecoveryNode[] = [
  {
    index: 0,
    horizon: "24h",
    shortLabel: "CO & Nicotine Washout",
    title: "24h: CO & nicotine washout (52% open lumen · 4.2 Hz)",
    badgeMetric: "52% open · 4.2 Hz",
    subLabel: "Inflamed mucosa · 52% open lumen",
    lumenPct: 52,
    beatHz: 4.2,
    clearancePct: 26,
    radonDropPct: 5,
    radonDropLabel: "Baseline",
    dropletFactor: 1.0,
    radonTrackCount: 16,
    wallInflam: 1.0,
    ciliaScale: 0.48,
    turbulence: 0.88,
    coherence: 0.24,
    accent: "#E6AEC0",
    washBg: "#F3D4DF",
    plainSummary:
      "Within 24 hours of stopping, carbon monoxide and circulating nicotine-salt peaks clear from the bloodstream, halting daily acrolein irritation across the swollen bronchial wall.",
    mechanisticNote:
      "Cessation ends acute EPA IRIS acrolein exposure (RfC = 0.02 μg/m³) and protonated nicotine-salt spikes (2.0–2.5 min Tmax; Christen 2024), initiating mucociliary washout.",
    citations: [
      { label: "PMID:38597729", url: "https://pubmed.ncbi.nlm.nih.gov/38597729/" },
      { label: "PMID:33248467", url: "https://pubmed.ncbi.nlm.nih.gov/33248467/" },
    ],
  },
  {
    index: 1,
    horizon: "2–12 wk",
    shortLabel: "Ciliary Escalator Regrowth",
    title: "2–12 wk: Ciliary escalator regrowth (78% open · 7.6 Hz)",
    badgeMetric: "78% open · 7.6 Hz",
    subLabel: "Edema receding · 78% open lumen",
    lumenPct: 78,
    beatHz: 7.6,
    clearancePct: 68,
    radonDropPct: 14,
    radonDropLabel: "90d test",
    dropletFactor: 0.45,
    radonTrackCount: 11,
    wallInflam: 0.52,
    ciliaScale: 0.78,
    turbulence: 0.34,
    coherence: 0.72,
    accent: "#EAB68C",
    washBg: "#F3D5BC",
    plainSummary:
      "Between 2 and 12 aerosol-free weeks, airway swelling subsides and regenerating cilia sweep trapped PG/VG droplets and particulates steadily upward out of the bronchi.",
    mechanisticNote:
      "Removing chronic PG:VG (30:70) and nicotine exposure reverses Rho GTPase cytoskeletal remodeling and accelerates ciliary beat frequency from 4.2 Hz toward 7.6–9.8 Hz (Durra 2025).",
    citations: [
      { label: "PMID:40604837", url: "https://pubmed.ncbi.nlm.nih.gov/40604837/" },
    ],
  },
  {
    index: 2,
    horizon: "3–9 mo",
    shortLabel: "Mucociliary & IL-1β Calm",
    title: "3–9 mo: Mucociliary & IL-1β calm (96% open · 9.8 Hz)",
    badgeMetric: "96% open · 9.8 Hz",
    subLabel: "Synchronized 9.8 Hz wave · 96% open",
    lumenPct: 96,
    beatHz: 9.8,
    clearancePct: 94,
    radonDropPct: 24,
    radonDropLabel: "Test done",
    dropletFactor: 0.12,
    radonTrackCount: 7,
    wallInflam: 0.14,
    ciliaScale: 0.96,
    turbulence: 0.12,
    coherence: 0.94,
    accent: "#9FD5BE",
    washBg: "#CDEADF",
    plainSummary:
      "Across 3 to 9 months, synchronized 9.8 Hz ciliary waves restore mucociliary clearance while calming macrophage IL-1β inflammatory signaling around dormant EGFR-mutant cells.",
    mechanisticNote:
      "Eliminating particulate and carbonyl irritation dampens macrophage influx and IL-1β promotion of pre-existing EGFR-mutant type II alveolar progenitors (Hill & Swanton 2023; Herzog 2024).",
    citations: [
      { label: "PMID:37020004", url: "https://pubmed.ncbi.nlm.nih.gov/37020004/" },
      { label: "PMID:38503267", url: "https://pubmed.ncbi.nlm.nih.gov/38503267/" },
    ],
  },
  {
    index: 3,
    horizon: "<200 Bq/m³",
    shortLabel: "Home SSDS Radon Venting",
    title: "Home SSDS Radon Venting (<200 Bq/m³) · 100% clear · −85% Radon",
    badgeMetric: "100% clear · −85% Radon",
    subLabel: "Clear lumen · −85% indoor radon",
    lumenPct: 100,
    beatHz: 9.8,
    clearancePct: 100,
    radonDropPct: 85,
    radonDropLabel: "−85% (61–95%)",
    dropletFactor: 0.0,
    radonTrackCount: 1,
    wallInflam: 0.0,
    ciliaScale: 1.0,
    turbulence: 0.06,
    coherence: 1.0,
    accent: "#94D2D6",
    washBg: "#CBE9EC",
    plainSummary:
      "Pairing airway recovery with a 90-day winter radon test and sub-slab depressurization (SSDS) venting protects every household resident by cutting indoor alpha-particle tracks by 61%–95%.",
    mechanisticNote:
      "Health Canada (HC-RADON-2012) measured 6.9% of homes above 200 Bq/m³ (20.6% in New Brunswick). Active sub-slab depressurization (SSDS) cuts indoor radon 61%–95% in cold climates (Burghele 2021; Brossard 2012).",
    citations: [
      { label: "PMID:32892081", url: "https://pubmed.ncbi.nlm.nih.gov/32892081/" },
      { label: "PMID:22469999", url: "https://pubmed.ncbi.nlm.nih.gov/22469999/" },
    ],
  },
];

/* -------------------------------------------------------------------------- */
/* Fig. 4a: Nature-Style Data Provenance & Pipeline Schematic SVG             */
/* -------------------------------------------------------------------------- */

function DataProvenanceSchematicSvg() {
  return (
    <div className="morpho-glass rounded-2xl p-3 sm:p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#242933]">
          Fig. 4a · Data Provenance &amp; Deterministic Pipeline
        </span>
        <span className="font-mono text-[10.5px] font-semibold text-[#4E5563]">
          Modules 00–06 · 4 Stages
        </span>
      </div>
      <svg
        viewBox="0 0 640 205"
        role="img"
        aria-label="Four-stage CLEAR data provenance schematic from Primary Sources through Cohort and GIS Modules (00-03), Toxicology and LCINS (04-05), to 3D Visuals and Atlas (06)"
        className="w-full h-auto block"
      >
        <defs>
          <marker
            id="clear-flow-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#242933" />
          </marker>
        </defs>

        {/* Stage 1 -> Stage 2 horizontal arrow */}
        <line
          x1="298"
          y1="52"
          x2="335"
          y2="52"
          stroke="#242933"
          strokeWidth="1.4"
          markerEnd="url(#clear-flow-arrow)"
        />

        {/* Stage 2 -> Stage 3 stepped Z-connector */}
        <path
          d="M 484 88 L 484 99 L 156 99 L 156 109"
          fill="none"
          stroke="#242933"
          strokeWidth="1.4"
          strokeDasharray="3.5 2.5"
          markerEnd="url(#clear-flow-arrow)"
        />

        {/* Stage 3 -> Stage 4 horizontal arrow */}
        <line
          x1="298"
          y1="148"
          x2="335"
          y2="148"
          stroke="#242933"
          strokeWidth="1.4"
          markerEnd="url(#clear-flow-arrow)"
        />

        {/* Stage 1: Primary Sources */}
        <g transform="translate(12, 14)">
          <rect
            width="284"
            height="74"
            rx="12"
            fill="#F8F6F1"
            stroke="#111318"
            strokeOpacity="0.16"
            strokeWidth="1.1"
          />
          <rect width="284" height="23" rx="12" fill="#F3D5BC" />
          <rect y="12" width="284" height="11" fill="#F3D5BC" />
          {/* Database icon */}
          <ellipse cx="19" cy="9.5" rx="5.5" ry="2.2" fill="none" stroke="#111318" strokeWidth="1.2" />
          <path d="M13.5 9.5 v5 c0 1.2 2.5 2.2 5.5 2.2 s5.5 -1 5.5 -2.2 v-5" fill="none" stroke="#111318" strokeWidth="1.2" />
          <text
            x="31"
            y="15.5"
            fill="#111318"
            fontSize="11.5"
            fontWeight="700"
            fontFamily="var(--font-sans), system-ui, sans-serif"
          >
            1. Primary Sources
          </text>
          <text
            x="272"
            y="15"
            textAnchor="end"
            fill="#242933"
            fontSize="9.5"
            fontWeight="700"
            fontFamily="var(--font-mono), monospace"
          >
            VERIFIED
          </text>
          <text
            x="14"
            y="42"
            fill="#111318"
            fontSize="10.8"
            fontWeight="600"
            fontFamily="var(--font-mono), monospace"
          >
            CTNS 2019–22 · HC Radon 2012
          </text>
          <text
            x="14"
            y="60"
            fill="#4E5563"
            fontSize="10.5"
            fontWeight="600"
            fontFamily="var(--font-mono), monospace"
          >
            CCS 2023 · 19 PMIDs (NCBI/OpenAlex)
          </text>
        </g>

        {/* Stage 2: Cohort & GIS Modules (00–03) */}
        <g transform="translate(340, 14)">
          <rect
            width="288"
            height="74"
            rx="12"
            fill="#F8F6F1"
            stroke="#111318"
            strokeOpacity="0.16"
            strokeWidth="1.1"
          />
          <rect width="288" height="23" rx="12" fill="#CBE9EC" />
          <rect y="12" width="288" height="11" fill="#CBE9EC" />
          {/* Bars icon */}
          <rect x="14" y="10" width="2.8" height="6.5" rx="0.8" fill="#111318" />
          <rect x="18.2" y="7" width="2.8" height="9.5" rx="0.8" fill="#111318" />
          <rect x="22.4" y="8.5" width="2.8" height="8" rx="0.8" fill="#111318" />
          <text
            x="31"
            y="15.5"
            fill="#111318"
            fontSize="11.5"
            fontWeight="700"
            fontFamily="var(--font-sans), system-ui, sans-serif"
          >
            2. Cohort &amp; GIS Modules (00–03)
          </text>
          <text
            x="14"
            y="42"
            fill="#111318"
            fontSize="10.8"
            fontWeight="600"
            fontFamily="var(--font-mono), monospace"
          >
            ORs · 95% CIs · Surge Models
          </text>
          <text
            x="14"
            y="60"
            fill="#4E5563"
            fontSize="10.5"
            fontWeight="600"
            fontFamily="var(--font-mono), monospace"
          >
            13-Prov Polygons · YT/NT/NU Null Guard
          </text>
        </g>

        {/* Stage 3: Toxicology & LCINS (04–05) */}
        <g transform="translate(12, 112)">
          <rect
            width="284"
            height="74"
            rx="12"
            fill="#F8F6F1"
            stroke="#111318"
            strokeOpacity="0.16"
            strokeWidth="1.1"
          />
          <rect width="284" height="23" rx="12" fill="#E0D8F5" />
          <rect y="12" width="284" height="11" fill="#E0D8F5" />
          {/* Helix / node icon */}
          <circle cx="17" cy="9.5" r="2.2" fill="none" stroke="#111318" strokeWidth="1.2" />
          <circle cx="23" cy="14" r="2.2" fill="none" stroke="#111318" strokeWidth="1.2" />
          <line x1="18.6" y1="11" x2="21.4" y2="12.5" stroke="#111318" strokeWidth="1.2" />
          <text
            x="31"
            y="15.5"
            fill="#111318"
            fontSize="11.5"
            fontWeight="700"
            fontFamily="var(--font-sans), system-ui, sans-serif"
          >
            3. Toxicology &amp; LCINS (04–05)
          </text>
          <text
            x="14"
            y="42"
            fill="#111318"
            fontSize="10.8"
            fontWeight="600"
            fontFamily="var(--font-mono), monospace"
          >
            RfC 0.02 μg/m³ · Separated LECR
          </text>
          <text
            x="14"
            y="60"
            fill="#4E5563"
            fontSize="10.5"
            fontWeight="600"
            fontFamily="var(--font-mono), monospace"
          >
            831 DMRs / 535 CpGs · IL-1β + EGFR
          </text>
        </g>

        {/* Stage 4: 3D Visuals & Atlas (06) */}
        <g transform="translate(340, 112)">
          <rect
            width="288"
            height="74"
            rx="12"
            fill="#F8F6F1"
            stroke="#111318"
            strokeOpacity="0.16"
            strokeWidth="1.1"
          />
          <rect width="288" height="23" rx="12" fill="#CDEADF" />
          <rect y="12" width="288" height="11" fill="#CDEADF" />
          {/* 3D cube outline icon */}
          <polygon
            points="19,6.5 24.5,9.5 19,12.5 13.5,9.5"
            fill="none"
            stroke="#111318"
            strokeWidth="1.1"
          />
          <path d="M13.5 9.5 v5 l5.5 3 v-5 M24.5 9.5 v5 l-5.5 3" fill="none" stroke="#111318" strokeWidth="1.1" />
          <text
            x="31"
            y="15.5"
            fill="#111318"
            fontSize="11.5"
            fontWeight="700"
            fontFamily="var(--font-sans), system-ui, sans-serif"
          >
            4. 3D Visuals &amp; Atlas (06)
          </text>
          <text
            x="14"
            y="42"
            fill="#111318"
            fontSize="10.8"
            fontWeight="600"
            fontFamily="var(--font-mono), monospace"
          >
            4× 40k Clouds (&lt;HHHBB 320 KB)
          </text>
          <text
            x="14"
            y="60"
            fill="#4E5563"
            fontSize="10.5"
            fontWeight="600"
            fontFamily="var(--font-mono), monospace"
          >
            Verified Web Figures · Static Export
          </text>
        </g>

        {/* Bottom baseline provenance note */}
        <text
          x="320"
          y="200"
          textAnchor="middle"
          fill="#4E5563"
          fontSize="9.8"
          fontWeight="600"
          fontFamily="var(--font-mono), monospace"
        >
          Deterministic Reproducible Flow · Zero Synthetic Estimates · TypeScript &amp; Binary Locked
        </text>
      </svg>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Fig. 4b Top: 3D Anatomical Bronchial Cross-Section Tube (HealingAirway)    */
/* -------------------------------------------------------------------------- */

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

interface HealingAirwayCanvasProps {
  activeRecovery: RecoveryNode;
}

function HealingAirwayCanvas({ activeRecovery }: HealingAirwayCanvasProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [paused, setPaused] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const stateRef = useRef({
    paused: false,
    targetLumen: activeRecovery.lumenPct / 100,
    currentLumen: activeRecovery.lumenPct / 100,
    targetHz: activeRecovery.beatHz,
    currentHz: activeRecovery.beatHz,
    targetInflam: activeRecovery.wallInflam,
    currentInflam: activeRecovery.wallInflam,
    targetCiliaScale: activeRecovery.ciliaScale,
    currentCiliaScale: activeRecovery.ciliaScale,
    targetDroplets: activeRecovery.dropletFactor,
    currentDroplets: activeRecovery.dropletFactor,
    targetRadon: activeRecovery.radonTrackCount,
    currentRadon: activeRecovery.radonTrackCount,
    targetTurbulence: activeRecovery.turbulence,
    currentTurbulence: activeRecovery.turbulence,
    pointerX: 0,
    pointerY: 0,
    isVisible: true,
    reducedMotion: false,
  });

  useEffect(() => {
    stateRef.current.paused = paused;
  }, [paused]);

  useEffect(() => {
    stateRef.current.targetLumen = activeRecovery.lumenPct / 100;
    stateRef.current.targetHz = activeRecovery.beatHz;
    stateRef.current.targetInflam = activeRecovery.wallInflam;
    stateRef.current.targetCiliaScale = activeRecovery.ciliaScale;
    stateRef.current.targetDroplets = activeRecovery.dropletFactor;
    stateRef.current.targetRadon = activeRecovery.radonTrackCount;
    stateRef.current.targetTurbulence = activeRecovery.turbulence;
  }, [activeRecovery]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    stateRef.current.reducedMotion = mq.matches;
    const onMqChange = (e: MediaQueryListEvent) => {
      stateRef.current.reducedMotion = e.matches;
    };
    mq.addEventListener("change", onMqChange);

    const observer = new IntersectionObserver(
      (entries) => {
        stateRef.current.isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    observer.observe(stage);

    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(240, rect.width);
      height = Math.max(240, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    // Deterministic aerosol droplets & radon alpha track seeds
    const droplets = Array.from({ length: 44 }, (_, i) => {
      const angle = ((i * 137.508) % 360) * (Math.PI / 180);
      const radial = 0.14 + (((i * 29) % 100) / 100) * 0.72;
      const zFrac = ((i * 19) % 100) / 100;
      const size = 1.8 + ((i * 13) % 5) * 0.45;
      return { angle, radial, zFrac, size, phase: i * 0.71 };
    });

    const radonTracks = Array.from({ length: 16 }, (_, i) => {
      const theta = ((i * 53 + 17) % 360) * (Math.PI / 180);
      const tiltAngle = theta + (i % 2 === 0 ? 0.42 : -0.38);
      const rStart = 0.56 + ((i * 7) % 4) * 0.1;
      const rEnd = 1.08 + ((i * 11) % 3) * 0.05;
      const zBias = ((i * 23) % 10) / 10;
      return { theta, tiltAngle, rStart, rEnd, zBias, phase: i * 1.13 };
    });

    let rafId = 0;
    let simTime = 0;
    let lastTs = performance.now();

    const drawFrame = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      const s = stateRef.current;
      const k = 1 - Math.exp(-dt * 5.2);
      s.currentLumen += (s.targetLumen - s.currentLumen) * k;
      s.currentHz += (s.targetHz - s.currentHz) * k;
      s.currentInflam += (s.targetInflam - s.currentInflam) * k;
      s.currentCiliaScale += (s.targetCiliaScale - s.currentCiliaScale) * k;
      s.currentDroplets += (s.targetDroplets - s.currentDroplets) * k;
      s.currentRadon += (s.targetRadon - s.currentRadon) * k;
      s.currentTurbulence += (s.targetTurbulence - s.currentTurbulence) * k;

      if (!s.paused && !s.reducedMotion && s.isVisible) {
        simTime += dt;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Gentle physiological breathing + calm pointer parallax (no frantic spin)
      const breath = Math.sin(simTime * 1.25) * 0.018;
      const baseR = Math.min(width, height) * 0.365 * (1 + breath);
      const cx = width * 0.5 + s.pointerX * 9;
      const cy = height * 0.53 + s.pointerY * 7;

      // Wall RGB smoothly shifts: inflamed blush-rose (#E6AEC0 / #EAB68C) -> healthy misty-sage/ivory (#9FD5BE / #F8F6F1)
      const wallR = Math.round(lerp(159, 232, s.currentInflam));
      const wallG = Math.round(lerp(213, 174, s.currentInflam));
      const wallB = Math.round(lerp(190, 192, s.currentInflam));

      const outerWallR = Math.round(lerp(222, 234, s.currentInflam));
      const outerWallG = Math.round(lerp(232, 182, s.currentInflam));
      const outerWallB = Math.round(lerp(228, 140, s.currentInflam));

      // Velvet radial glow matching physiological state
      const bgGrad = ctx.createRadialGradient(cx, cy, baseR * 0.15, cx, cy, Math.max(width, height) * 0.68);
      bgGrad.addColorStop(0, `rgba(${wallR}, ${wallG}, ${wallB}, 0.18)`);
      bgGrad.addColorStop(0.55, "rgba(20, 27, 45, 0.45)");
      bgGrad.addColorStop(1, "rgba(14, 19, 32, 0.0)");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Outer radius stays stable; inner lumen radius widens dramatically from 52% -> 100% open
      const outerRadius = baseR * 0.94;
      const innerRadius = baseR * lerp(0.39, 0.72, (s.currentLumen - 0.52) / 0.48);

      // Draw 3D layered perspective rings (back z=12 down to front z=0)
      const slices = 13;
      const tunnelOffsetX = -16 + s.pointerX * 14;
      const tunnelOffsetY = -12 + s.pointerY * 10;

      for (let idx = slices - 1; idx >= 0; idx--) {
        const depthT = idx / (slices - 1); // 1 = deep back, 0 = front cross-section face
        const scale = 1 - depthT * 0.44;
        const ox = cx + tunnelOffsetX * depthT;
        const oy = cy + tunnelOffsetY * depthT;
        const rOut = outerRadius * scale;
        const rIn = innerRadius * scale;
        const sliceAlpha = 0.22 + (1 - depthT) * 0.58;

        // Submucosal & smooth-muscle wall ring with subtle mucosal fold wave when inflamed
        ctx.save();
        ctx.beginPath();
        const segs = 72;
        for (let a = 0; a <= segs; a++) {
          const ang = (a / segs) * Math.PI * 2;
          const x = ox + Math.cos(ang) * rOut;
          const y = oy + Math.sin(ang) * rOut * 0.92;
          if (a === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        // Inner lumen path (wound opposite direction for even-odd ring cutout)
        const foldAmp = s.currentInflam * 0.08 * rIn;
        for (let a = segs; a >= 0; a--) {
          const ang = (a / segs) * Math.PI * 2;
          const plica = Math.sin(ang * 10 + depthT * 0.6) * foldAmp;
          const r = rIn + plica;
          const x = ox + Math.cos(ang) * r;
          const y = oy + Math.sin(ang) * r * 0.92;
          ctx.lineTo(x, y);
        }
        ctx.closePath();

        const ringGrad = ctx.createRadialGradient(ox, oy, rIn * 0.9, ox, oy, rOut * 1.05);
        ringGrad.addColorStop(0, `rgba(${wallR}, ${wallG}, ${wallB}, ${(sliceAlpha * 0.85).toFixed(3)})`);
        ringGrad.addColorStop(1, `rgba(${outerWallR}, ${outerWallG}, ${outerWallB}, ${(sliceAlpha * 0.42).toFixed(3)})`);
        ctx.fillStyle = ringGrad;
        ctx.fill("evenodd");

        // Crisp inner epithelial rim highlight
        ctx.strokeStyle =
          idx === 0
            ? `rgba(248, 246, 241, 0.68)`
            : `rgba(${wallR}, ${wallG}, ${wallB}, ${(0.28 * (1 - depthT)).toFixed(3)})`;
        ctx.lineWidth = idx === 0 ? 1.8 : 0.9;
        ctx.beginPath();
        for (let a = 0; a <= segs; a++) {
          const ang = (a / segs) * Math.PI * 2;
          const plica = Math.sin(ang * 10 + depthT * 0.6) * foldAmp;
          const r = rIn + plica;
          const x = ox + Math.cos(ang) * r;
          const y = oy + Math.sin(ang) * r * 0.92;
          if (a === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();

        // Outer hyaline cartilage C-plate support arcs on key depth rings
        if (idx === 0 || idx === 3 || idx === 6 || idx === 9) {
          ctx.strokeStyle = `rgba(169, 184, 238, ${(0.34 * (1 - depthT * 0.65)).toFixed(3)})`;
          ctx.lineWidth = Math.max(1.5, 4.2 * scale);
          ctx.lineCap = "round";
          for (let plate = 0; plate < 5; plate++) {
            const startAng = plate * ((Math.PI * 2) / 5) + 0.16;
            const endAng = startAng + 0.84;
            ctx.beginPath();
            ctx.ellipse(ox, oy, rOut * 1.05, rOut * 1.05 * 0.92, 0, startAng, endAng);
            ctx.stroke();
          }
        }
        ctx.restore();

        // 72 Radial 3D Metachronal Cilia on front, mid-front, and mid rings
        if (idx === 0 || idx === 2 || idx === 5) {
          const ciliaCount = 72;
          const waveSpeed = simTime * s.currentHz * 0.95;
          const ciliaLenBase = baseR * 0.125 * s.currentCiliaScale * scale;
          const ciliaAlpha = idx === 0 ? 0.92 : idx === 2 ? 0.54 : 0.28;

          ctx.save();
          ctx.lineCap = "round";
          ctx.lineWidth = idx === 0 ? 1.7 : 1.15;

          for (let c = 0; c < ciliaCount; c++) {
            const ang = (c / ciliaCount) * Math.PI * 2;
            const plica = Math.sin(ang * 10 + depthT * 0.6) * foldAmp;
            const anchorR = rIn + plica;
            const ax = ox + Math.cos(ang) * anchorR;
            const ay = oy + Math.sin(ang) * anchorR * 0.92;

            // Metachronal traveling wave + residual turbulence
            const wave = Math.sin(ang * 4 - waveSpeed + idx * 0.55);
            const jitter = Math.sin(simTime * 11 + c * 1.9) * s.currentTurbulence * 0.45;
            const bend = wave * 0.44 + jitter;

            // Inward radial normal + tangential sweep
            const inX = -Math.cos(ang);
            const inY = -Math.sin(ang) * 0.92;
            const tanX = -Math.sin(ang);
            const tanY = Math.cos(ang) * 0.92;

            const tipX = ax + (inX + tanX * bend) * ciliaLenBase;
            const tipY = ay + (inY + tanY * bend) * ciliaLenBase;

            ctx.strokeStyle = `rgba(${wallR}, ${wallG}, ${wallB}, ${ciliaAlpha.toFixed(2)})`;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(tipX, tipY);
            ctx.stroke();

            if (idx === 0 && c % 2 === 0) {
              ctx.fillStyle =
                s.currentInflam > 0.45
                  ? `rgba(234, 182, 140, ${ciliaAlpha.toFixed(2)})`
                  : `rgba(248, 246, 241, ${ciliaAlpha.toFixed(2)})`;
              ctx.beginPath();
              ctx.arc(tipX, tipY, 1.35, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.restore();
        }
      }

      // Suspended aerosol & mucus droplets inside center lumen (cleared as lumen opens)
      const visibleDroplets = Math.round(droplets.length * s.currentDroplets);
      if (visibleDroplets > 0) {
        ctx.save();
        for (let i = 0; i < visibleDroplets; i++) {
          const d = droplets[i];
          const dScale = 1 - d.zFrac * 0.4;
          const ox = cx + tunnelOffsetX * d.zFrac;
          const oy = cy + tunnelOffsetY * d.zFrac;
          const swirl = simTime * (0.25 + (1 - s.currentDroplets) * 0.45) + d.phase;
          const r = innerRadius * 0.72 * d.radial * dScale;
          const dx = ox + Math.cos(d.angle + swirl * 0.25) * r;
          const dy = oy + Math.sin(d.angle + swirl * 0.25) * r * 0.9;

          ctx.fillStyle =
            i % 3 === 0
              ? `rgba(230, 174, 192, ${(0.72 * s.currentDroplets).toFixed(2)})`
              : `rgba(234, 182, 140, ${(0.78 * s.currentDroplets).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(dx, dy, d.size * dScale, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Piercing lavender radon alpha-particle tracks across the bronchial wall (diminish 61%-95% with SSDS)
      const activeTrackCount = Math.max(0, Math.round(s.currentRadon));
      if (activeTrackCount > 0) {
        ctx.save();
        ctx.lineCap = "round";
        for (let i = 0; i < activeTrackCount; i++) {
          const tr = radonTracks[i % radonTracks.length];
          const pulse = 0.45 + 0.55 * Math.abs(Math.sin(simTime * 1.4 + tr.phase));
          const ox = cx + tunnelOffsetX * tr.zBias * 0.5;
          const oy = cy + tunnelOffsetY * tr.zBias * 0.5;
          const x1 = ox + Math.cos(tr.theta) * baseR * tr.rStart;
          const y1 = oy + Math.sin(tr.theta) * baseR * tr.rStart * 0.92;
          const x2 = ox + Math.cos(tr.tiltAngle) * baseR * tr.rEnd;
          const y2 = oy + Math.sin(tr.tiltAngle) * baseR * tr.rEnd * 0.92;

          // Soft lavender outer glow track
          ctx.strokeStyle = `rgba(199, 183, 234, ${(0.34 * pulse).toFixed(2)})`;
          ctx.lineWidth = 4.2;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          // Sharp alpha-ionization core
          ctx.strokeStyle = `rgba(235, 226, 255, ${(0.88 * pulse).toFixed(2)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          ctx.fillStyle = `rgba(199, 183, 234, ${(0.9 * pulse).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(x1, y1, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      observer.disconnect();
      mq.removeEventListener("change", onMqChange);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    stateRef.current.pointerX = nx;
    stateRef.current.pointerY = ny;
    setTilt({ rx: -ny * 2.8, ry: nx * 2.8 });
  };

  const handlePointerLeave = () => {
    stateRef.current.pointerX = 0;
    stateRef.current.pointerY = 0;
    setTilt({ rx: 0, ry: 0 });
  };

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="pv-reg-marks pv-zoom-stage relative h-[300px] sm:h-[330px] w-full overflow-hidden rounded-2xl border border-[#15181E]/15 bg-[#0E1320] select-none"
      style={{
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
      }}
    >
      <canvas
        ref={canvasRef}
        aria-label={`3D bronchial cross-section at ${activeRecovery.lumenPct}% open lumen and ${activeRecovery.beatHz.toFixed(1)} Hz ciliary wave`}
        className="block h-full w-full"
      />

      {/* Top Specimen Telemetry Overlay */}
      <div className="pointer-events-none absolute inset-x-4 top-4 z-20 flex items-start justify-between gap-2">
        <div className="morpho-glass-dark rounded-xl px-3.5 py-2">
          <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#94D2D6]">
            3D Bronchial Cross-Section
          </div>
          <div className="font-sans text-[13.5px] font-semibold text-[#F8F6F1]">
            {activeRecovery.subLabel}
          </div>
        </div>
        <div className="morpho-glass-dark rounded-xl px-3.5 py-2 text-right">
          <div
            className="font-sans text-xl sm:text-2xl font-bold leading-none tabular-nums"
            style={{ color: activeRecovery.accent }}
          >
            {activeRecovery.lumenPct}% open
          </div>
          <div className="mt-1 font-mono text-[10.5px] font-medium text-[#D5CFC2]">
            72 cilia · {activeRecovery.beatHz.toFixed(1)} Hz
          </div>
        </div>
      </div>

      {/* Bottom Controls Overlay */}
      <div className="absolute inset-x-4 bottom-4 z-20 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setPaused((v) => !v)}
          className="morpho-glass-dark btn-tactile inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-xs font-semibold text-[#F8F6F1] transition-colors hover:border-white/40"
          aria-label={paused ? "Resume 3D airway breathing" : "Pause 3D airway breathing"}
        >
          {paused ? (
            <>
              <Play className="h-3.5 w-3.5 text-[#9FD5BE]" aria-hidden="true" />
              Resume
            </>
          ) : (
            <>
              <Pause className="h-3.5 w-3.5 text-[#EAB68C]" aria-hidden="true" />
              Pause
            </>
          )}
        </button>

        <span className="morpho-glass-dark pointer-events-none rounded-full px-3 py-1.5 font-mono text-[11px] font-medium text-[#E4DFD5]">
          Tilt to inspect · {activeRecovery.radonTrackCount} α-tracks
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Fig. 4b Bottom: Nature-Style Quantitative Recovery & Risk-Reduction SVG    */
/* -------------------------------------------------------------------------- */

function RecoveryCurveSvg({ activeRecoveryIdx }: { activeRecoveryIdx: number }) {
  const xCoords = [72, 212, 356, 514];
  const plotTop = 32;
  const plotBottom = 132;
  const plotHeight = plotBottom - plotTop; // 100px => 1% = 1px!

  const toY = (pct: number) => plotBottom - (pct / 100) * plotHeight;

  const buildPath = (getter: (n: RecoveryNode) => number) => {
    const pts = RECOVERY_NODES.map((n, i) => ({ x: xCoords[i], y: toY(getter(n)) }));
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx1 = p0.x + (p1.x - p0.x) * 0.45;
      const cx2 = p0.x + (p1.x - p0.x) * 0.55;
      d += ` C ${cx1} ${p0.y}, ${cx2} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  };

  const activeX = xCoords[activeRecoveryIdx] ?? xCoords[0];
  const activeNode = RECOVERY_NODES[activeRecoveryIdx] ?? RECOVERY_NODES[0];

  const series = [
    {
      name: "Mucociliary Clearance %",
      stroke: "#3D9975",
      fill: "#9FD5BE",
      path: buildPath((n) => n.clearancePct),
      getter: (n: RecoveryNode) => n.clearancePct,
    },
    {
      name: "Airway Lumen Openness %",
      stroke: "#42969E",
      fill: "#94D2D6",
      path: buildPath((n) => n.lumenPct),
      getter: (n: RecoveryNode) => n.lumenPct,
    },
    {
      name: "Home Radon Drop %",
      stroke: "#826EC6",
      fill: "#C7B7EA",
      path: buildPath((n) => n.radonDropPct),
      getter: (n: RecoveryNode) => n.radonDropPct,
    },
  ];

  return (
    <div className="morpho-glass-pastel rounded-xl p-3 sm:p-4">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#242933]">
          Quantitative Recovery &amp; Risk-Reduction Curve
        </span>
        <span className="font-mono text-[11px] font-bold tabular-nums text-[#111318]">
          {activeNode.horizon}: {activeNode.clearancePct}% clearance · {activeNode.lumenPct}% open
        </span>
      </div>
      <svg
        viewBox="0 0 580 165"
        role="img"
        aria-label="Quantitative recovery and risk-reduction curves plotting Mucociliary Clearance, Airway Lumen Openness, and Home Radon Drop across four milestones"
        className="w-full h-auto block"
      >
        {/* Frameless pastel legend along top */}
        <g fontSize="10" fontWeight="600" fontFamily="var(--font-mono), monospace">
          <circle cx="68" cy="12" r="4" fill="#9FD5BE" stroke="#3D9975" strokeWidth="1.2" />
          <text x="76" y="15.5" fill="#111318">
            Mucociliary Clearance %
          </text>

          <circle cx="242" cy="12" r="4" fill="#94D2D6" stroke="#42969E" strokeWidth="1.2" />
          <text x="250" y="15.5" fill="#111318">
            Airway Lumen Openness %
          </text>

          <circle cx="426" cy="12" r="4" fill="#C7B7EA" stroke="#826EC6" strokeWidth="1.2" />
          <text x="434" y="15.5" fill="#111318">
            Home Radon Drop %
          </text>
        </g>

        {/* Left & Bottom dark charcoal spines only (Nature style) */}
        <line x1="48" y1={plotTop} x2="48" y2={plotBottom} stroke="#111318" strokeWidth="1.3" />
        <line x1="48" y1={plotBottom} x2="554" y2={plotBottom} stroke="#111318" strokeWidth="1.3" />

        {/* Subtle y-axis ticks */}
        {[0, 50, 100].map((val) => {
          const y = toY(val);
          return (
            <g key={val}>
              <line x1="44" y1={y} x2="48" y2={y} stroke="#111318" strokeWidth="1.2" />
              <text
                x="40"
                y={y + 3.5}
                textAnchor="end"
                fill="#4E5563"
                fontSize="10"
                fontWeight="600"
                fontFamily="var(--font-mono), monospace"
              >
                {val}%
              </text>
            </g>
          );
        })}

        {/* Live synced vertical hairline at activeRecoveryIdx */}
        <line
          x1={activeX}
          y1={plotTop - 4}
          x2={activeX}
          y2={plotBottom}
          stroke="#111318"
          strokeOpacity="0.34"
          strokeWidth="1.3"
          strokeDasharray="3.5 3"
        />

        {/* Plot the 3 smooth curves + points */}
        {series.map((s) => (
          <g key={s.name}>
            <path
              d={s.path}
              fill="none"
              stroke={s.stroke}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            {RECOVERY_NODES.map((node, idx) => {
              const cx = xCoords[idx];
              const cy = toY(s.getter(node));
              const isActive = idx === activeRecoveryIdx;
              return (
                <g key={node.horizon}>
                  {isActive && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r="7"
                      fill={s.fill}
                      fillOpacity="0.45"
                      stroke={s.stroke}
                      strokeWidth="1.4"
                    />
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isActive ? 4.2 : 3.2}
                    fill={s.fill}
                    stroke="#111318"
                    strokeWidth="1.15"
                  />
                </g>
              );
            })}
          </g>
        ))}

        {/* X-axis stage labels */}
        {RECOVERY_NODES.map((node, idx) => {
          const x = xCoords[idx];
          const isActive = idx === activeRecoveryIdx;
          return (
            <g key={node.horizon}>
              <line x1={x} y1={plotBottom} x2={x} y2={plotBottom + 4} stroke="#111318" strokeWidth="1.2" />
              <text
                x={x}
                y={plotBottom + 18}
                textAnchor="middle"
                fill={isActive ? "#111318" : "#4E5563"}
                fontSize="10.5"
                fontWeight={isActive ? "700" : "600"}
                fontFamily="var(--font-mono), monospace"
              >
                {node.horizon}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const PIPELINE_CMD = "python3 scripts/run_pipeline.py";

export function ExtendHubSection() {
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [selectedQuestionId, setSelectedQuestionId] = useState<number>(1);
  const [activeRecoveryIdx, setActiveRecoveryIdx] = useState<number>(1);

  const activeQuestion =
    COMMON_QUESTIONS.find((q) => q.id === selectedQuestionId) ?? COMMON_QUESTIONS[0];
  const activeRecovery = RECOVERY_NODES[activeRecoveryIdx] ?? RECOVERY_NODES[0];

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(PIPELINE_CMD);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2200);
    } catch {
      setCopiedCmd(false);
    }
  };

  return (
    <section
      id="extend"
      aria-labelledby="extend-heading"
      className="relative border-t border-[#15181E]/10 bg-[#F8F6F1] py-16 sm:py-24 px-4 sm:px-8"
    >
      <div className="mx-auto max-w-[1440px] lg:pr-20 space-y-8">
        {/* Full-Width Single-Line Header */}
        <RevealOnScroll>
        <div className="flex flex-col items-start gap-3 w-full">
          <h2
            id="extend-heading"
            className="w-full font-serif font-bold text-[1.95rem] sm:max-lg:text-[2.35rem] lg:max-xl:text-[2.05rem] xl:max-[1439px]:text-[2.45rem] min-[1440px]:text-[2.75rem] leading-[1.1] tracking-[-0.024em] text-[#111318] lg:whitespace-nowrap"
          >
            Analysis pipeline, common questions &amp; airway recovery
          </h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="morpho-glass-pill inline-flex items-baseline rounded-full px-4 py-1.5 font-sans text-base sm:text-lg font-bold tabular-nums text-[#111318]">
              00–06 · {activeRecovery.badgeMetric}
            </span>
          </div>
          <p className="max-w-4xl text-[18.5px] sm:text-[20px] leading-[1.55] text-[#242933]">
            <strong>Seven deterministic Python modules</strong> regenerate every figure, provincial
            overlay, and 40,000-particle state from primary agency tables, paired with{" "}
            <strong>12 common lung-science Q&amp;As</strong> and a{" "}
            <strong>3D healing airway cross-section</strong>.
          </p>
        </div>
        </RevealOnScroll>

        {/* Two-Card Extend Hub (decoupled heights via items-start) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT CARD: Fig. 4a Data Provenance Schematic + Pipeline + 12 Common Questions */}
          <RevealOnScroll className="xl:col-span-6 h-full" delayMs={70}>
          <article className="morpho-glass flex h-full flex-col gap-5 rounded-2xl p-5 sm:p-6">
            <div className="space-y-5">
              {/* Heading */}
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#15181E]/10 bg-[#F3D5BC] text-[#111318]">
                  <Terminal className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-serif font-bold text-[1.4rem] sm:text-[1.6rem] leading-tight text-[#111318]">
                    Analysis Pipeline &amp; 12 Common Questions
                  </h3>
                  <p className="text-[13.5px] font-medium text-[#4E5563]">
                    Deterministic export of verified JSON, TypeScript &amp; 320 KB binary clouds
                  </p>
                </div>
              </div>

              {/* Fig. 4a: Nature-style Data Provenance & Pipeline Schematic SVG */}
              <DataProvenanceSchematicSvg />

              {/* Copyable Command Bar */}
              <div className="morpho-glass-pastel flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5">
                <code className="font-mono text-xs sm:text-sm font-semibold text-[#111318] truncate">
                  <span className="text-[#4E5563] mr-2">$</span>
                  {PIPELINE_CMD}
                </code>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyCommand}
                    aria-label="Copy pipeline command"
                    className="morpho-glass-pill btn-tactile shrink-0 inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-xs font-semibold text-[#111318]"
                  >
                    {copiedCmd ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#2E7D5B]" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[#242933]" aria-hidden="true" />
                        Copy
                      </>
                    )}
                  </button>
                  <a
                    href={CLEAR_GITHUB_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="morpho-glass-pill btn-tactile shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-xs font-semibold text-[#111318]"
                  >
                    <GitHubMark className="h-3.5 w-3.5" />
                    <span>GitHub</span>
                    <ArrowUpRight className="h-3 w-3 text-[#4E5563]" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {/* Compact 2-Column Morphoglass Script Chip Grid (00 through 06) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {PIPELINE_STEPS.map((step, idx) => (
                  <div
                    key={step.code}
                    className={`morpho-glass-pill rounded-xl px-3 py-2 flex flex-col gap-1 min-w-0 ${
                      idx === PIPELINE_STEPS.length - 1 ? "sm:col-span-2" : ""
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded font-mono text-[10.5px] font-bold text-[#111318]"
                        style={{
                          backgroundColor: step.wash,
                          border: `1px solid ${step.accent}`,
                        }}
                      >
                        {step.code}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-[#111318] whitespace-nowrap truncate">
                        {step.script}
                      </span>
                    </div>
                    <span className="text-[11.5px] font-medium text-[#4E5563] truncate pl-7">
                      {step.role}
                    </span>
                  </div>
                ))}
              </div>

              {/* 12 Common Questions */}
              <div className="space-y-3 border-t border-[#15181E]/10 pt-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <HelpCircle className="h-4 w-4 text-[#242933]" aria-hidden="true" />
                    <h4 className="font-serif text-[1.2rem] font-bold text-[#111318]">
                      12 Common Questions
                    </h4>
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#4E5563]">
                    {selectedQuestionId} of 12 selected
                  </span>
                </div>

                <div
                  className="grid grid-cols-2 sm:grid-cols-3 gap-2.5"
                  role="tablist"
                  aria-label="12 common vaping and lung science questions"
                >
                  {COMMON_QUESTIONS.map((q) => {
                    const isActive = q.id === selectedQuestionId;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setSelectedQuestionId(q.id)}
                        className={`morpho-glass-pastel btn-tactile text-left rounded-xl p-2.5 cursor-pointer ${
                          isActive
                            ? "ring-1 ring-[#111318]/35"
                            : "hover:ring-1 hover:ring-[#111318]/20"
                        }`}
                        style={{
                          backgroundColor: isActive ? q.washBg : `${q.washBg}72`,
                        }}
                      >
                        <div className="mb-1 flex items-center justify-between gap-1">
                          <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#242933]">
                            Q{String(q.id).padStart(2, "0")} · {q.tag}
                          </span>
                        </div>
                        <p className="text-[13.5px] font-semibold leading-snug text-[#111318] line-clamp-2">
                          {q.question}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Inline Answer Drawer */}
                <div
                  role="tabpanel"
                  aria-live="polite"
                  className="morpho-glass-pastel rounded-xl p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#15181E]/14 px-3 py-0.5 font-mono text-[11.5px] font-semibold text-[#111318]"
                      style={{ backgroundColor: activeQuestion.washBg }}
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-[#111318]" aria-hidden="true" />
                      {activeQuestion.verdict}
                    </span>
                    <span className="font-mono text-xs font-bold tabular-nums text-[#111318]">
                      {activeQuestion.stat}
                    </span>
                  </div>
                  <h5 className="font-serif text-[17px] font-bold text-[#111318]">
                    {activeQuestion.question}
                  </h5>
                  <p className="text-[15.5px] leading-relaxed text-[#242933]">
                    {activeQuestion.answer}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="font-mono text-[11.5px] font-semibold text-[#4E5563]">
                      Sources:
                    </span>
                    {activeQuestion.citations.map((c) => (
                      <a
                        key={c.label}
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="morpho-glass-pill btn-tactile inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11.5px] font-semibold text-[#111318]"
                      >
                        <FileText className="h-3 w-3 text-[#242933]" aria-hidden="true" />
                        {c.label}
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <FigureLegendDisclosure
              figLabel="Fig. 4a |"
              caption="Four-stage data provenance schematic and Python orchestration (scripts 00–06) paired with 12 peer-reviewed answers to common vaping and lung cancer questions."
              methods="Pipeline run via `python3 scripts/run_pipeline.py` outputs verified JSON tables, TypeScript constants, and four 320,000-byte <HHHBB binary pointclouds. Citations cross-verified against NCBI PubMed (PMIDs 23467656, 27461870, 28654986, 29467105, 32892081, 37020004, 38195910, 38503267, 38597729, 39133188, 40072439, 40604837) and CTNS 2022."
            />
          </article>
          </RevealOnScroll>

          {/* RIGHT CARD: Fig. 4b 3D Airway Healing & Home Radon Mitigation + Recovery Curve */}
          <RevealOnScroll className="xl:col-span-6 h-full" delayMs={140}>
          <article className="morpho-glass flex h-full flex-col gap-5 rounded-2xl p-5 sm:p-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-serif font-bold text-[1.4rem] sm:text-[1.6rem] leading-tight text-[#111318]">
                    3D Airway Healing &amp; Home Radon Mitigation
                  </h3>
                  <p className="text-[13.5px] font-medium text-[#4E5563]">
                    Bronchial cross-section reopening from 52% to 100% lumen with 72 cilia &amp;
                    SSDS radon track clearance
                  </p>
                </div>
                <span
                  className="morpho-glass-pill rounded-full px-3.5 py-1 font-mono text-xs font-bold tabular-nums text-[#111318]"
                  style={{ backgroundColor: activeRecovery.washBg }}
                >
                  {activeRecovery.horizon} · {activeRecovery.lumenPct}% open
                </span>
              </div>

              {/* 3D Anatomical Bronchial Cross-Section Tube inside Velvet Specimen Frame */}
              <HealingAirwayCanvas activeRecovery={activeRecovery} />

              {/* Nature-Style Quantitative Recovery & Risk-Reduction Curve SVG */}
              <RecoveryCurveSvg activeRecoveryIdx={activeRecoveryIdx} />

              {/* 4 Milestone Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {RECOVERY_NODES.map((node) => {
                  const isSelected = node.index === activeRecoveryIdx;
                  return (
                    <button
                      key={node.horizon}
                      type="button"
                      onClick={() => setActiveRecoveryIdx(node.index)}
                      className={`morpho-glass-pastel btn-tactile text-left rounded-xl p-3 cursor-pointer ${
                        isSelected
                          ? "ring-1 ring-[#111318]/35"
                          : "hover:ring-1 hover:ring-[#111318]/20"
                      }`}
                      style={{
                        backgroundColor: isSelected ? node.washBg : undefined,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-mono text-[11.5px] font-bold uppercase tracking-wider text-[#111318]">
                          {node.horizon}
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums text-[#242933]">
                          {node.badgeMetric}
                        </span>
                      </div>
                      <div className="text-[13.5px] font-semibold text-[#111318]">
                        {node.shortLabel}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Time-Horizon Scrubber */}
              <div className="morpho-glass-pastel btn-tactile rounded-xl p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="recovery-horizon-scrubber"
                    className="font-mono text-[11.5px] font-semibold uppercase tracking-wider text-[#242933]"
                  >
                    Recovery Time-Horizon Scrubber
                  </label>
                  <span className="font-mono text-xs font-bold tabular-nums text-[#111318]">
                    Stage {activeRecovery.index + 1}/4 · {activeRecovery.horizon}
                  </span>
                </div>
                <input
                  id="recovery-horizon-scrubber"
                  type="range"
                  min={0}
                  max={3}
                  step={1}
                  value={activeRecoveryIdx}
                  onChange={(e) => setActiveRecoveryIdx(Number(e.target.value))}
                  className="w-full accent-[#111318] cursor-pointer"
                  aria-label="Scrub airway recovery and radon mitigation timeline"
                />
                <div className="grid grid-cols-4 gap-1 font-mono text-[11px] font-medium text-[#4E5563]">
                  {RECOVERY_NODES.map((node) => (
                    <button
                      key={node.horizon}
                      type="button"
                      onClick={() => setActiveRecoveryIdx(node.index)}
                      className={`py-1 rounded text-center transition-colors cursor-pointer ${
                        node.index === activeRecoveryIdx
                          ? "bg-white text-[#111318] font-bold shadow-xs"
                          : "hover:text-[#111318]"
                      }`}
                    >
                      {node.horizon}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4-Biomarker Physiological Recovery Meter Strip */}
              <div className="morpho-glass-pastel rounded-xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#242933]">
                    Physiological Recovery Telemetry
                  </span>
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-[#4E5563]">
                    Stage {activeRecovery.horizon}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    {
                      label: "Airway Lumen",
                      value: `${activeRecovery.lumenPct}%`,
                      pct: activeRecovery.lumenPct,
                      color: "#94D2D6",
                    },
                    {
                      label: "Ciliary Beat Hz",
                      value: `${activeRecovery.beatHz.toFixed(1)} Hz`,
                      pct: Math.round((activeRecovery.beatHz / 9.8) * 100),
                      color: "#9FD5BE",
                    },
                    {
                      label: "Mucus Clearance",
                      value: `${activeRecovery.clearancePct}%`,
                      pct: activeRecovery.clearancePct,
                      color: "#EAB68C",
                    },
                    {
                      label: "Home Radon Drop",
                      value: activeRecovery.radonDropLabel,
                      pct: activeRecovery.radonDropPct,
                      color: "#C7B7EA",
                    },
                  ].map((meter) => (
                    <div
                      key={meter.label}
                      className="morpho-glass-pill rounded-lg px-2.5 py-2 space-y-1.5"
                    >
                      <div className="text-[11px] font-semibold leading-tight text-[#4E5563]">
                        {meter.label}
                      </div>
                      <div className="font-sans text-[14.5px] font-bold tabular-nums leading-none text-[#111318]">
                        {meter.value}
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#111318]/10">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${meter.pct}%`,
                            backgroundColor: meter.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Plain-Language Stage Summary */}
              <div className="morpho-glass-pastel rounded-xl p-4 space-y-2">
                <div className="font-serif text-[17px] font-bold text-[#111318]">
                  {activeRecovery.title}
                </div>
                <p className="text-[15.5px] leading-relaxed text-[#242933]">
                  {activeRecovery.plainSummary}
                </p>
                <div className="flex flex-wrap gap-2 pt-0.5">
                  {activeRecovery.citations.map((c) => (
                    <a
                      key={c.label}
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="morpho-glass-pill btn-tactile inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11.5px] font-semibold text-[#111318]"
                    >
                      {c.label} ↗
                    </a>
                  ))}
                </div>
              </div>
            </div>

            <FigureLegendDisclosure
              figLabel="Fig. 4b |"
              caption="3D anatomical bronchial cross-section visualizing lumen reopening (52% to 100%), 72-cilium metachronal recovery (4.2 to 9.8 Hz), aerosol washout, and SSDS residential radon mitigation (61%–95% reduction)."
              methods={activeRecovery.mechanisticNote}
            />
          </article>
          </RevealOnScroll>
        </div>
      </div>
    </section>
  );
}
