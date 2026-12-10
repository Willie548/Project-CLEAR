"use client";

import React, { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  COMPARATIVE_RISK_SCENARIOS,
  FLAVOUR_PREFERENCES,
  HEADLINE_METRICS,
  NATIONAL_TRENDS,
  ONCOLOGY_PROFILES,
  TOXICOLOGY_ANALYTES,
  type ProvincialDatum,
} from "@/data/clear-verified-data";

/* -------------------------------------------------------------------------- */
/* Shared Nature-Style Figure Legend + Expandable Methods Disclosure          */
/* -------------------------------------------------------------------------- */

interface FigureLegendDisclosureProps {
  figLabel: string;
  caption: string;
  methods: string;
}

export function FigureLegendDisclosure({
  figLabel,
  caption,
  methods,
}: FigureLegendDisclosureProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-5 border-t border-[#15181E]/12 pt-4">
      <p className="text-[14px] leading-relaxed text-[#2A303B] sm:text-[14.5px]">
        <span className="font-bold text-[#111318]">{figLabel}</span> {caption}
      </p>
      <div className="mt-2.5">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="btn-tactile morpho-glass-pill inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[12px] font-semibold text-[#242933] hover:border-[#15181E]/25 hover:text-[#111318]"
        >
          <span>Methods, 95% CI &amp; PMIDs</span>
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform duration-200 ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>
        {open && (
          <div className="mt-2.5 rounded-xl border border-[#15181E]/10 bg-white/85 px-4 py-3 font-mono text-[12px] leading-relaxed text-[#242933]">
            {methods}
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. 1,000-Student Cohort Waffle Matrix (40 x 25)                           */
/* -------------------------------------------------------------------------- */

type CohortLens = "youth_15_19" | "young_adult_20_24" | "province";

interface CohortWaffleMatrixProps {
  selectedProvince?: ProvincialDatum | null;
}

export function CohortWaffleMatrix({ selectedProvince }: CohortWaffleMatrixProps) {
  const [lens, setLens] = useState<CohortLens>("youth_15_19");
  const [showRadonOverlap, setShowRadonOverlap] = useState<boolean>(true);

  const stats = useMemo(() => {
    if (lens === "young_adult_20_24") {
      const vapers = Math.round(HEADLINE_METRICS.ctns_2022_young_adult_vaping_pct * 10); // 197
      const daily = Math.round(HEADLINE_METRICS.ctns_2022_young_adult_daily_pct * 10); // 101
      const occasional = vapers - daily; // 96
      const dual = Math.round(vapers * 0.243); // 24.3% CTNS 2022 Table 12
      const radon = Math.round(HEADLINE_METRICS.canada_radon_homes_above_200_bq_pct * 10); // 69
      return {
        title: "1,000 Canadian young adults (ages 20–24, CTNS 2022)",
        isNotSampled: false,
        vapers,
        daily,
        occasional,
        dual,
        radon,
        fruitPct: 59.6,
        oddsNote: `OR = ${HEADLINE_METRICS.ctns_2022_odds_ratio_20_24_vs_25plus}× vs adults 25+ (3.9%)`,
      };
    }

    if (lens === "province" && selectedProvince) {
      const isTerr =
        selectedProvince.code === "YT" ||
        selectedProvince.code === "NT" ||
        selectedProvince.code === "NU" ||
        selectedProvince.vaping_15_19_pct === null;
      const vapers = isTerr
        ? 0
        : Math.round((selectedProvince.vaping_15_19_pct ?? 0) * 10);
      const daily = Math.round(vapers * 0.478); // National 15-19 daily/total ratio (6.5/13.6)
      const occasional = Math.max(0, vapers - daily);
      const dual = Math.round(vapers * 0.24);
      const radon = Math.round(selectedProvince.radon_homes_above_200_bq_pct * 10);
      return {
        title: `1,000 students in ${selectedProvince.name} (${selectedProvince.code})`,
        isNotSampled: isTerr,
        vapers,
        daily,
        occasional,
        dual,
        radon,
        fruitPct: HEADLINE_METRICS.ctns_2022_fruit_flavour_15_19_pct,
        oddsNote: isTerr
          ? "Not sampled (CTNS 10-province scope)"
          : `Radon >200 Bq/m³: ${selectedProvince.radon_homes_above_200_bq_pct.toFixed(1)}% (${radon}/1,000 homes)`,
      };
    }

    // Default: Youth 15-19 National CTNS 2022
    const vapers = Math.round(HEADLINE_METRICS.ctns_2022_youth_15_19_vaping_pct * 10); // 136
    const daily = Math.round(HEADLINE_METRICS.ctns_2022_youth_daily_pct * 10); // 65
    const occasional = vapers - daily; // 71
    const dual = Math.round(vapers * 0.24); // 24.0% in 15-19
    const radon = Math.round(HEADLINE_METRICS.canada_radon_homes_above_200_bq_pct * 10); // 69
    return {
      title: "1,000 Canadian youth (ages 15–19, CTNS 2022)",
      isNotSampled: false,
      vapers,
      daily,
      occasional,
      dual,
      radon,
      fruitPct: HEADLINE_METRICS.ctns_2022_fruit_flavour_15_19_pct,
      oddsNote: "Smoking initiation aOR = 3.62 (30.4% vs 7.9%, PMID: 28654986)",
    };
  }, [lens, selectedProvince]);

  const cells = useMemo(() => {
    const cols = 40;
    const rows = 25;
    const items: { idx: number; x: number; y: number; color: string; stroke?: string }[] = [];
    const radonStart = 1000 - stats.radon;

    for (let i = 0; i < cols * rows; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = 16 + col * 15.2;
      const y = 16 + row * 12.2;

      let color = "#E8E3D8";
      let stroke: string | undefined;

      if (!stats.isNotSampled) {
        if (i < stats.dual) {
          color = "#E6AEC0"; // Blush Rose: Dual use (vape + cigarette)
        } else if (i < stats.daily) {
          color = "#EAB68C"; // Pale Apricot: Daily vaping
        } else if (i < stats.vapers) {
          color = "#A9B8EE"; // Dusty Periwinkle: Non-daily past-30-day vaping
        }
      }

      if (showRadonOverlap && i >= radonStart) {
        if (color === "#E8E3D8") {
          color = "#9FD5BE"; // Misty Sage: Residential radon >200 Bq/m3
        } else {
          stroke = "#4D8E73";
        }
      }

      items.push({ idx: i, x, y, color, stroke });
    }
    return items;
  }, [stats, showRadonOverlap]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2.5">
        <p className="font-mono text-[12px] font-medium text-[#4E5563]">{stats.title}</p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLens("youth_15_19")}
            className={`btn-tactile cursor-pointer rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold sm:text-[14px] ${
              lens === "youth_15_19"
                ? "border-[#15181E]/25 bg-[#D5DDF8] text-[#111318]"
                : "morpho-glass-pill text-[#242933] hover:text-[#111318]"
            }`}
          >
            Ages 15–19 (13.6%)
          </button>
          <button
            type="button"
            onClick={() => setLens("young_adult_20_24")}
            className={`btn-tactile cursor-pointer rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold sm:text-[14px] ${
              lens === "young_adult_20_24"
                ? "border-[#15181E]/25 bg-[#F3D5BC] text-[#111318]"
                : "morpho-glass-pill text-[#242933] hover:text-[#111318]"
            }`}
          >
            Ages 20–24 (19.7%)
          </button>
          {selectedProvince && (
            <button
              type="button"
              onClick={() => setLens("province")}
              className={`btn-tactile cursor-pointer rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold sm:text-[14px] ${
                lens === "province"
                  ? "border-[#15181E]/25 bg-[#E0D8F5] text-[#111318]"
                  : "morpho-glass-pill text-[#242933] hover:text-[#111318]"
              }`}
            >
              Province: {selectedProvince.code}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowRadonOverlap((v) => !v)}
            aria-pressed={showRadonOverlap}
            className={`btn-tactile cursor-pointer rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold sm:text-[14px] ${
              showRadonOverlap
                ? "border-[#15181E]/25 bg-[#CDEADF] text-[#111318]"
                : "morpho-glass-pill text-[#242933] hover:text-[#111318]"
            }`}
          >
            Radon &gt;200 Bq/m³
          </button>
        </div>
      </div>

      {/* 40x25 Pastel Waffle Matrix on Crisp Morphoglass Paper */}
      <div className="pv-zoom-card morpho-glass relative overflow-hidden rounded-xl p-3">
        <svg
          viewBox="0 0 632 330"
          className="block h-auto w-full"
          role="img"
          aria-label={`40 by 25 student cohort waffle matrix showing ${stats.vapers} of 1000 students vaping`}
        >
          {cells.map((c) => (
            <circle
              key={c.idx}
              cx={c.x}
              cy={c.y}
              r={4.2}
              fill={c.color}
              stroke={c.stroke ?? "none"}
              strokeWidth={c.stroke ? 1.4 : 0}
            />
          ))}
        </svg>

        {stats.isNotSampled && (
          <div className="mt-2 rounded-lg border border-[#15181E]/10 bg-[#F8F6F1]/90 px-3 py-2 font-mono text-xs font-medium text-[#242933]">
            Youth vaping is Not sampled (CTNS) in {selectedProvince?.name}. Showing verified
            Health Canada residential radon exceedance ({stats.radon}/1,000 homes &gt;200 Bq/m³).
          </div>
        )}
      </div>

      {/* Single-Line Ratio Tiles */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="min-w-0 rounded-xl border border-[#15181E]/10 bg-white/85 p-2.5">
          <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold text-[#4E5563]">
            <span className="h-2 w-2 shrink-0 rounded-full bg-[#E6AEC0]" />
            <span className="truncate">Dual-Use</span>
          </div>
          <div className="mt-1 whitespace-nowrap font-sans text-[13.5px] font-bold tabular-nums text-[#111318]">
            {stats.isNotSampled ? "N/S" : `${stats.dual} / 1,000`}
          </div>
        </div>
        <div className="min-w-0 rounded-xl border border-[#15181E]/10 bg-white/85 p-2.5">
          <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold text-[#4E5563]">
            <span className="h-2 w-2 shrink-0 rounded-full bg-[#EAB68C]" />
            <span className="truncate">Daily Vapers</span>
          </div>
          <div className="mt-1 whitespace-nowrap font-sans text-[13.5px] font-bold tabular-nums text-[#111318]">
            {stats.isNotSampled ? "N/S" : `${stats.daily} / 1,000`}
          </div>
        </div>
        <div className="min-w-0 rounded-xl border border-[#15181E]/10 bg-white/85 p-2.5">
          <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold text-[#4E5563]">
            <span className="h-2 w-2 shrink-0 rounded-full bg-[#A9B8EE]" />
            <span className="truncate">Total 30-Day</span>
          </div>
          <div className="mt-1 whitespace-nowrap font-sans text-[13.5px] font-bold tabular-nums text-[#111318]">
            {stats.isNotSampled ? "Not sampled" : `${stats.vapers} / 1,000`}
          </div>
        </div>
        <div className="min-w-0 rounded-xl border border-[#15181E]/10 bg-white/85 p-2.5">
          <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold text-[#4E5563]">
            <span className="h-2 w-2 shrink-0 rounded-full bg-[#9FD5BE]" />
            <span className="truncate">Radon &gt;200</span>
          </div>
          <div className="mt-1 whitespace-nowrap font-sans text-[13.5px] font-bold tabular-nums text-[#111318]">
            {stats.radon} / 1,000
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11.5px] font-medium text-[#4E5563]">
        <span>Fruit flavour share: {stats.fruitPct}%</span>
        <span>{stats.oddsNote}</span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. 3-Stage LCINS Cascade + Epigenetic Bridge + Two-Hit Simulator           */
/* -------------------------------------------------------------------------- */

type VapeHitLevel = "none" | "pod" | "subohm_pm25";

export function LcinsCascadeSimulator() {
  const [latencyYears, setLatencyYears] = useState<number>(12);
  const [radonBq, setRadonBq] = useState<number>(200);
  const [vapeHit, setVapeHit] = useState<VapeHitLevel>("pod");
  const [activeProfileId, setActiveProfileId] = useState<string>("never_smoker_lcins");

  const simulation = useMemo(() => {
    // Darby et al. BMJ 2005 (PMID: 15613366): +8.4% excess relative risk per 100 Bq/m3 (16% dilution-adjusted)
    const radonExcessPct = (radonBq / 100) * 8.4;
    const radonDilutionAdjPct = (radonBq / 100) * 16.0;

    // Hit 2 promoter factor (macrophage influx & IL-1beta release)
    const il1bDrive = vapeHit === "none" ? 1.0 : vapeHit === "pod" ? 1.65 : 2.35;
    // Latency epigenetic bridge accumulation (Tommasi 2025: 831 DMRs; Herzog 2024: 535 CpGs up to 22 yrs)
    const timeFrac = Math.min(1, latencyYears / 20);
    const activeCpGs = Math.round(535 * (vapeHit === "none" ? 0.12 : timeFrac * (vapeHit === "pod" ? 0.78 : 1.0)));
    const activeDmrs = Math.round(831 * (vapeHit === "none" ? 0.08 : (0.25 + 0.75 * timeFrac) * (vapeHit === "pod" ? 0.85 : 1.0)));

    const combinedPromoScore = Math.min(
      100,
      Math.round(((radonBq / 400) * 42 + (il1bDrive - 1) * 32 + timeFrac * 24))
    );

    const activeStageIndex =
      latencyYears < 5 ? 1 : latencyYears < 13 ? 2 : 3;

    return {
      radonExcessPct,
      radonDilutionAdjPct,
      il1bDrive,
      activeCpGs,
      activeDmrs,
      combinedPromoScore,
      activeStageIndex,
    };
  }, [latencyYears, radonBq, vapeHit]);

  const trajectoryChart = useMemo(() => {
    const W = 720;
    const H = 175;
    const pad = { top: 18, right: 108, bottom: 28, left: 46 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;
    const xOf = (yr: number) => pad.left + (yr / 20) * plotW;
    const yOf = (pct: number) => pad.top + plotH - (Math.max(0, Math.min(100, pct)) / 100) * plotH;

    const yearsSample = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20];
    const calcDmrPct = (yr: number) =>
      (vapeHit === "none" ? 0.08 : (0.25 + 0.75 * (yr / 20)) * (vapeHit === "pod" ? 0.85 : 1.0)) *
      100;
    const calcCpgPct = (yr: number) =>
      (vapeHit === "none" ? 0.12 : (yr / 20) * (vapeHit === "pod" ? 0.78 : 1.0)) * 100;
    const calcPromoPct = (yr: number) =>
      Math.min(100, (radonBq / 400) * 42 + (simulation.il1bDrive - 1) * 32 + (yr / 20) * 24);

    const buildPath = (fn: (yr: number) => number) =>
      yearsSample
        .map((yr, i) => `${i === 0 ? "M" : "L"} ${xOf(yr).toFixed(1)},${yOf(fn(yr)).toFixed(1)}`)
        .join(" ");

    const promoPath = buildPath(calcPromoPct);
    const promoArea = `${promoPath} L ${xOf(20).toFixed(1)},${yOf(0).toFixed(1)} L ${xOf(0).toFixed(1)},${yOf(0).toFixed(1)} Z`;

    const rawLabels = [
      { key: "dmr", text: "831 DMRs", color: "#5870C9", y: yOf(calcDmrPct(20)) },
      { key: "cpg", text: "535 CpGs", color: "#B85C7B", y: yOf(calcCpgPct(20)) },
      { key: "il1b", text: "IL-1β Promo", color: "#3A8F95", y: yOf(calcPromoPct(20)) },
    ].sort((a, b) => a.y - b.y);

    for (let i = 1; i < rawLabels.length; i += 1) {
      if (rawLabels[i].y - rawLabels[i - 1].y < 16) {
        rawLabels[i].y = rawLabels[i - 1].y + 16;
      }
    }

    return {
      W,
      H,
      pad,
      xOf,
      yOf,
      dmrPath: buildPath(calcDmrPct),
      cpgPath: buildPath(calcCpgPct),
      promoPath,
      promoArea,
      curDmrPct: calcDmrPct(latencyYears),
      curCpgPct: calcCpgPct(latencyYears),
      curPromoPct: calcPromoPct(latencyYears),
      endLabels: rawLabels,
    };
  }, [latencyYears, radonBq, vapeHit, simulation.il1bDrive]);

  const activeProfile =
    ONCOLOGY_PROFILES.find((p) => p.id === activeProfileId) ?? ONCOLOGY_PROFILES[0];

  return (
    <div className="flex flex-col gap-6">
      {/* Top Grid: Two-Hit Simulator Controls + 3-Stage SVG Cascade & Trajectory */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Two-Hit Radon + Vape Co-Exposure Simulator Controls */}
        <div className="morpho-glass flex flex-col gap-4 rounded-2xl p-5 lg:col-span-5">
          <div>
            <div className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#4E5563]">
              Two-Hit Radon &amp; Aerosol Simulator
            </div>
            <h4 className="mt-1 font-serif text-[1.35rem] font-bold text-[#111318]">
              Initiation (Radon α) × Promotion (IL-1β)
            </h4>
          </div>

          {/* 0–20 Yr Latency Slider */}
          <div className="rounded-xl border border-[#15181E]/10 bg-white/85 p-3.5">
            <div className="flex items-center justify-between text-[13px]">
              <label htmlFor="lcins-latency-slider" className="font-semibold text-[#111318]">
                Epigenetic Latency Window
              </label>
              <span className="font-mono font-bold tabular-nums text-[#111318]">
                {latencyYears} yrs
              </span>
            </div>
            <input
              id="lcins-latency-slider"
              type="range"
              min={0}
              max={20}
              step={1}
              value={latencyYears}
              onChange={(e) => setLatencyYears(Number(e.target.value))}
              className="mt-2 h-2 w-full cursor-pointer accent-[#111318]"
            />
            <div className="mt-1.5 flex justify-between font-mono text-[10.5px] font-medium text-[#4E5563]">
              <span>0 yr (831 DMRs)</span>
              <span>10 yr (IL-1β / EGFR)</span>
              <span>20 yr (535 CpGs)</span>
            </div>
          </div>

          {/* Hit 1: Residential Radon Selector */}
          <div>
            <div className="mb-1.5 font-mono text-[11.5px] font-semibold text-[#242933]">
              Hit 1 · Residential Radon (Darby 2005: +8.4% / 100 Bq/m³)
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[0, 100, 200, 400].map((val) => {
                const active = radonBq === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setRadonBq(val)}
                    className={`btn-tactile cursor-pointer rounded-lg border px-2 py-2 font-mono text-[12px] font-semibold sm:text-[12.5px] ${
                      active
                        ? "border-[#15181E]/30 bg-[#CBE9EC] text-[#111318]"
                        : "border-[#15181E]/12 bg-white/85 text-[#242933] hover:text-[#111318]"
                    }`}
                  >
                    {val} Bq
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hit 2: Aerosol / PM2.5 Promoter */}
          <div>
            <div className="mb-1.5 font-mono text-[11.5px] font-semibold text-[#242933]">
              Hit 2 · Airway Inflammasome Promoter (Hill &amp; Swanton 2023)
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "none", label: "Clean Air" },
                  { id: "pod", label: "Pod 10W" },
                  { id: "subohm_pm25", label: "Sub-Ohm / PM2.5" },
                ] as const
              ).map((opt) => {
                const active = vapeHit === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setVapeHit(opt.id)}
                    className={`btn-tactile cursor-pointer rounded-lg border px-2 py-2 font-mono text-[12px] font-semibold sm:text-[12.5px] ${
                      active
                        ? "border-[#15181E]/30 bg-[#F3D4DF] text-[#111318]"
                        : "border-[#15181E]/12 bg-white/85 text-[#242933] hover:text-[#111318]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Computed Co-Exposure Readouts */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-[#15181E]/10 bg-white/85 p-3">
              <div className="font-mono text-[10.5px] font-semibold text-[#4E5563]">Radon ERR</div>
              <div className="mt-0.5 font-sans text-[15px] font-bold tabular-nums text-[#111318]">
                +{simulation.radonExcessPct.toFixed(1)}%
              </div>
              <div className="font-mono text-[10.5px] text-[#4E5563]">
                ({simulation.radonDilutionAdjPct.toFixed(0)}% adj)
              </div>
            </div>
            <div className="rounded-xl border border-[#15181E]/10 bg-white/85 p-3">
              <div className="font-mono text-[10.5px] font-semibold text-[#4E5563]">CpG / DMR</div>
              <div className="mt-0.5 font-sans text-[15px] font-bold tabular-nums text-[#111318]">
                {simulation.activeCpGs} / {simulation.activeDmrs}
              </div>
              <div className="font-mono text-[10.5px] text-[#4E5563]">active loci</div>
            </div>
            <div className="rounded-xl border border-[#15181E]/10 bg-white/85 p-3">
              <div className="font-mono text-[10.5px] font-semibold text-[#4E5563]">
                Two-Hit Index
              </div>
              <div className="mt-0.5 font-sans text-[15px] font-bold tabular-nums text-[#111318]">
                {simulation.combinedPromoScore} / 100
              </div>
              <div className="font-mono text-[10.5px] text-[#4E5563]">
                IL-1β {simulation.il1bDrive.toFixed(2)}×
              </div>
            </div>
          </div>
        </div>

        {/* Right: 3-Stage LCINS Cascade + 0–20 Year Trajectory Chart */}
        <div className="pv-zoom-card morpho-glass flex flex-col gap-4 rounded-2xl p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[12px] font-bold uppercase tracking-wider text-[#242933]">
              Three-Stage LCINS Cascade &amp; Epigenetic Bridge
            </span>
            <span className="font-mono text-[12px] font-medium text-[#4E5563]">
              18% normal lung EGFR baseline (n=295)
            </span>
          </div>

          <svg
            viewBox="0 0 720 270"
            className="block h-auto w-full"
            role="img"
            aria-label="Three-stage LCINS cascade from IL-1beta macrophage promotion to EGFR L858R or Exon 19 mutant expansion and 831 DMRs plus 535 CpG epigenetic bridge"
          >
            <defs>
              <marker
                id="lcins-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#242933" />
              </marker>
            </defs>

            {/* Connecting Arrows */}
            <line
              x1="214"
              y1="112"
              x2="250"
              y2="112"
              stroke="#242933"
              strokeWidth="1.7"
              markerEnd="url(#lcins-arrow)"
            />
            <line
              x1="466"
              y1="112"
              x2="502"
              y2="112"
              stroke="#242933"
              strokeWidth="1.7"
              markerEnd="url(#lcins-arrow)"
            />

            {/* Stage 1 Card */}
            <g>
              <rect
                x="14"
                y="24"
                width="200"
                height="176"
                rx="14"
                fill="#F8F6F1"
                stroke={simulation.activeStageIndex >= 1 ? "#94D2D6" : "rgba(21,24,30,0.14)"}
                strokeWidth={simulation.activeStageIndex === 1 ? "2.6" : "1.2"}
              />
              <rect x="14" y="24" width="200" height="6" rx="3" fill="#94D2D6" />
              <text x="30" y="52" fill="#242933" fontSize="10.5" fontWeight="700" fontFamily="var(--font-mono)">
                PHASE 1 · PROMOTION
              </text>
              <text x="30" y="75" fill="#111318" fontSize="16" fontWeight="700" fontFamily="var(--font-serif)">
                Macrophage IL-1β
              </text>
              <text x="30" y="97" fill="#242933" fontSize="11.5" fontFamily="var(--font-sans)">
                Radon α + PM2.5 / aerosol
              </text>
              <text x="30" y="114" fill="#242933" fontSize="11.5" fontFamily="var(--font-sans)">
                recruit alveolar macrophages
              </text>
              <text x="30" y="131" fill="#242933" fontSize="11.5" fontFamily="var(--font-sans)">
                releasing IL-1β cytokine signal.
              </text>
              <rect x="30" y="152" width="168" height="32" rx="8" fill="#CBE9EC" />
              <text
                x="114"
                y="172"
                textAnchor="middle"
                fill="#111318"
                fontSize="10"
                fontWeight="700"
                fontFamily="var(--font-mono)"
              >
                {simulation.il1bDrive.toFixed(2)}× · PMID:37020004
              </text>
            </g>

            {/* Stage 2 Card */}
            <g>
              <rect
                x="258"
                y="24"
                width="208"
                height="176"
                rx="14"
                fill="#F8F6F1"
                stroke={simulation.activeStageIndex >= 2 ? "#EAB68C" : "rgba(21,24,30,0.14)"}
                strokeWidth={simulation.activeStageIndex === 2 ? "2.6" : "1.2"}
              />
              <rect x="258" y="24" width="208" height="6" rx="3" fill="#EAB68C" />
              <text x="274" y="52" fill="#242933" fontSize="10.5" fontWeight="700" fontFamily="var(--font-mono)">
                PHASE 2 · EXPANSION
              </text>
              <text x="274" y="75" fill="#111318" fontSize="16" fontWeight="700" fontFamily="var(--font-serif)">
                EGFR L858R / Exon 19
              </text>
              <text x="274" y="97" fill="#242933" fontSize="11.5" fontFamily="var(--font-sans)">
                Dormant EGFR-mutant AT2
              </text>
              <text x="274" y="114" fill="#242933" fontSize="11.5" fontFamily="var(--font-sans)">
                clones enter progenitor-like
              </text>
              <text x="274" y="131" fill="#242933" fontSize="11.5" fontFamily="var(--font-sans)">
                proliferation (48% LCINS).
              </text>
              <rect x="274" y="152" width="176" height="32" rx="8" fill="#F3D5BC" />
              <text
                x="362"
                y="172"
                textAnchor="middle"
                fill="#111318"
                fontSize="10"
                fontWeight="700"
                fontFamily="var(--font-mono)"
              >
                18% normal EGFR clones
              </text>
            </g>

            {/* Stage 3 Card */}
            <g>
              <rect
                x="510"
                y="24"
                width="196"
                height="176"
                rx="14"
                fill="#F8F6F1"
                stroke={simulation.activeStageIndex >= 3 ? "#E6AEC0" : "rgba(21,24,30,0.14)"}
                strokeWidth={simulation.activeStageIndex === 3 ? "2.6" : "1.2"}
              />
              <rect x="510" y="24" width="196" height="6" rx="3" fill="#E6AEC0" />
              <text x="526" y="52" fill="#242933" fontSize="10.5" fontWeight="700" fontFamily="var(--font-mono)">
                PHASE 3 · EPIGENETIC
              </text>
              <text x="526" y="75" fill="#111318" fontSize="16" fontWeight="700" fontFamily="var(--font-serif)">
                831 DMRs / 535 CpG
              </text>
              <text x="526" y="97" fill="#242933" fontSize="11.5" fontFamily="var(--font-sans)">
                HIC1 silencing + NOTCH1/
              </text>
              <text x="526" y="114" fill="#242933" fontSize="11.5" fontFamily="var(--font-sans)">
                RUNX3 hypermethylation up
              </text>
              <text x="526" y="131" fill="#242933" fontSize="11.5" fontFamily="var(--font-sans)">
                to 22 yr pre-diagnosis.
              </text>
              <rect x="526" y="152" width="164" height="32" rx="8" fill="#F3D4DF" />
              <text
                x="608"
                y="172"
                textAnchor="middle"
                fill="#111318"
                fontSize="10"
                fontWeight="700"
                fontFamily="var(--font-mono)"
              >
                {simulation.activeCpGs} CpG · {simulation.activeDmrs} DMRs
              </text>
            </g>

            {/* Latency Progress Bar along bottom */}
            <rect x="14" y="222" width="692" height="10" rx="5" fill="#F1EDE4" />
            <rect
              x="14"
              y="222"
              width={Math.max(18, (latencyYears / 20) * 692)}
              height="10"
              rx="5"
              fill="#A9B8EE"
            />
            <text x="14" y="252" fill="#4E5563" fontSize="11" fontWeight="500" fontFamily="var(--font-mono)">
              0 yr (Acute Youth Exposure · PMID:39133188)
            </text>
            <text x="706" y="252" textAnchor="end" fill="#111318" fontSize="11" fontWeight="700" fontFamily="var(--font-mono)">
              t = {latencyYears} yr / 22-yr CpG Horizon (PMID:38503267)
            </text>
          </svg>

          {/* 0–20 Year Epigenetic Methylation & Clonal Promotion Trajectory Chart */}
          <div className="border-t border-[#15181E]/10 pt-3.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono text-[11.5px] font-bold uppercase tracking-wider text-[#242933]">
                  0–20 Yr Epigenetic &amp; Clonal Promotion Trajectory
                </span>
                <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11px] font-semibold text-[#4E5563]">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#A9B8EE]" />
                    831 DMRs
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#E6AEC0]" />
                    535 CpGs
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#94D2D6]" />
                    IL-1β
                  </span>
                </div>
              </div>
              <span className="morpho-glass-pill rounded-full px-3 py-1 font-mono text-[11.5px] font-bold tabular-nums text-[#111318]">
                t = {latencyYears} yr · {simulation.activeDmrs} DMRs · {simulation.activeCpGs} CpGs · IL-1β{" "}
                {simulation.il1bDrive.toFixed(2)}×
              </span>
            </div>

            <svg
              viewBox={`0 0 ${trajectoryChart.W} ${trajectoryChart.H}`}
              className="block h-auto w-full"
              role="img"
              aria-label={`0 to 20 year epigenetic methylation and IL-1beta clonal promotion trajectory at ${latencyYears} years`}
            >
              <defs>
                <linearGradient id="lcins-promo-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#94D2D6" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#94D2D6" stopOpacity="0.03" />
                </linearGradient>
              </defs>

              {/* Left + Bottom Dark Charcoal Spines Only */}
              <line
                x1={trajectoryChart.pad.left}
                y1={trajectoryChart.pad.top}
                x2={trajectoryChart.pad.left}
                y2={trajectoryChart.H - trajectoryChart.pad.bottom}
                stroke="#111318"
                strokeWidth="1.25"
              />
              <line
                x1={trajectoryChart.pad.left}
                y1={trajectoryChart.H - trajectoryChart.pad.bottom}
                x2={trajectoryChart.W - trajectoryChart.pad.right}
                y2={trajectoryChart.H - trajectoryChart.pad.bottom}
                stroke="#111318"
                strokeWidth="1.25"
              />

              {/* Y-axis ticks */}
              {[0, 50, 100].map((val) => {
                const y = trajectoryChart.yOf(val);
                return (
                  <g key={val}>
                    <line
                      x1={trajectoryChart.pad.left - 4}
                      y1={y}
                      x2={trajectoryChart.pad.left}
                      y2={y}
                      stroke="#111318"
                      strokeWidth="1.1"
                    />
                    <text
                      x={trajectoryChart.pad.left - 8}
                      y={y + 4}
                      textAnchor="end"
                      fill="#4E5563"
                      fontSize="10.5"
                      fontFamily="var(--font-mono)"
                    >
                      {val}%
                    </text>
                  </g>
                );
              })}

              {/* X-axis ticks (0-20 yrs) */}
              {[0, 5, 10, 15, 20].map((yr) => {
                const x = trajectoryChart.xOf(yr);
                return (
                  <g key={yr}>
                    <line
                      x1={x}
                      y1={trajectoryChart.H - trajectoryChart.pad.bottom}
                      x2={x}
                      y2={trajectoryChart.H - trajectoryChart.pad.bottom + 4}
                      stroke="#111318"
                      strokeWidth="1.1"
                    />
                    <text
                      x={x}
                      y={trajectoryChart.H - trajectoryChart.pad.bottom + 17}
                      textAnchor="middle"
                      fill="#4E5563"
                      fontSize="10.5"
                      fontFamily="var(--font-mono)"
                    >
                      {yr} yr
                    </text>
                  </g>
                );
              })}

              {/* Area + Pastel Trajectory Curves */}
              <path d={trajectoryChart.promoArea} fill="url(#lcins-promo-grad)" />
              <path
                d={trajectoryChart.dmrPath}
                fill="none"
                stroke="#A9B8EE"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <path
                d={trajectoryChart.cpgPath}
                fill="none"
                stroke="#E6AEC0"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <path
                d={trajectoryChart.promoPath}
                fill="none"
                stroke="#94D2D6"
                strokeWidth="2.8"
                strokeLinecap="round"
              />

              {/* End-of-line Labels (collision-avoided) */}
              {trajectoryChart.endLabels.map((lbl) => (
                <text
                  key={lbl.key}
                  x={trajectoryChart.xOf(20) + 8}
                  y={lbl.y + 4}
                  fill="#111318"
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="var(--font-mono)"
                >
                  {lbl.text}
                </text>
              ))}

              {/* Live Vertical Hairline Cursor synced to latencyYears */}
              <line
                x1={trajectoryChart.xOf(latencyYears)}
                y1={trajectoryChart.pad.top}
                x2={trajectoryChart.xOf(latencyYears)}
                y2={trajectoryChart.H - trajectoryChart.pad.bottom}
                stroke="#111318"
                strokeWidth="1.4"
                strokeDasharray="4 3"
                strokeOpacity="0.72"
              />

              <circle
                cx={trajectoryChart.xOf(latencyYears)}
                cy={trajectoryChart.yOf(trajectoryChart.curDmrPct)}
                r="4.6"
                fill="#A9B8EE"
                stroke="#111318"
                strokeWidth="1.4"
              />
              <circle
                cx={trajectoryChart.xOf(latencyYears)}
                cy={trajectoryChart.yOf(trajectoryChart.curCpgPct)}
                r="4.6"
                fill="#E6AEC0"
                stroke="#111318"
                strokeWidth="1.4"
              />
              <circle
                cx={trajectoryChart.xOf(latencyYears)}
                cy={trajectoryChart.yOf(trajectoryChart.curPromoPct)}
                r="4.6"
                fill="#94D2D6"
                stroke="#111318"
                strokeWidth="1.4"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Bottom: Oncology Profile Driver Comparison */}
      <div className="morpho-glass rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#4E5563]">
              Molecular Driver Signature Comparison
            </div>
            <h4 className="mt-0.5 font-serif text-lg font-bold text-[#111318] sm:text-xl">
              {activeProfile.label} · {activeProfile.subtitle}
            </h4>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {ONCOLOGY_PROFILES.map((prof) => {
              const active = prof.id === activeProfile.id;
              return (
                <button
                  key={prof.id}
                  type="button"
                  onClick={() => setActiveProfileId(prof.id)}
                  className={`btn-tactile cursor-pointer rounded-full border px-3.5 py-1.5 font-mono text-[12.5px] font-semibold sm:text-[13px] ${
                    active
                      ? "border-[#15181E]/25 bg-[#D5DDF8] text-[#111318]"
                      : "morpho-glass-pill text-[#242933] hover:text-[#111318]"
                  }`}
                >
                  {prof.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {activeProfile.driver_mutations.map((m) => (
            <div key={m.gene} className="rounded-xl border border-[#15181E]/10 bg-white/85 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[13px] font-bold text-[#111318]">{m.gene}</span>
                <span className="font-sans text-[13.5px] font-bold tabular-nums text-[#111318]">
                  {m.pct_share}%
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#F1EDE4]">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.min(100, m.pct_share)}%`,
                    background: "linear-gradient(90deg, #94D2D6, #A9B8EE)",
                  }}
                />
              </div>
              <p className="mt-2 text-[12px] leading-snug text-[#252A34]">{m.note}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. CTNS 2019–2022 Surge Scrubber (Nature Left + Bottom Axes Only)          */
/* -------------------------------------------------------------------------- */

export function CtnsSurgeScrubber() {
  const [selectedYearIdx, setSelectedYearIdx] = useState<number>(3); // 2022 default
  const [metric, setMetric] = useState<"vaping_prevalence" | "combustible_smoking">(
    "vaping_prevalence"
  );

  const years = NATIONAL_TRENDS.years; // [2019, 2020, 2021, 2022]
  const activeYear = years[selectedYearIdx] ?? 2022;

  const chart = useMemo(() => {
    const W = 580;
    const H = 265;
    const pad = { top: 28, right: 24, bottom: 38, left: 48 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const xOf = (idx: number) => pad.left + (idx / (years.length - 1)) * plotW;
    const yOf = (val: number) => pad.top + plotH - (val / 24) * plotH;

    const cohortMeta = [
      { key: "20-24", label: "Ages 20–24", color: "#EAB68C" },
      { key: "15-19", label: "Ages 15–19", color: "#A9B8EE" },
      { key: "25+", label: "Adults 25+", color: "#9FD5BE" },
    ] as const;

    return { W, H, pad, plotW, plotH, xOf, yOf, cohortMeta };
  }, [years.length]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-4">
          {chart.cohortMeta.map((c) => (
            <div
              key={c.key}
              className="flex items-center gap-1.5 font-mono text-[11.5px] font-semibold text-[#242933]"
            >
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: c.color }}
              />
              <span>{c.label}</span>
            </div>
          ))}
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setMetric("vaping_prevalence")}
            className={`btn-tactile cursor-pointer rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold sm:text-[14px] ${
              metric === "vaping_prevalence"
                ? "border-[#15181E]/25 bg-[#F3D5BC] text-[#111318]"
                : "morpho-glass-pill text-[#242933] hover:text-[#111318]"
            }`}
          >
            30-Day Vaping
          </button>
          <button
            type="button"
            onClick={() => setMetric("combustible_smoking")}
            className={`btn-tactile cursor-pointer rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold sm:text-[14px] ${
              metric === "combustible_smoking"
                ? "border-[#15181E]/25 bg-[#F3D4DF] text-[#111318]"
                : "morpho-glass-pill text-[#242933] hover:text-[#111318]"
            }`}
          >
            Smoking
          </button>
        </div>
      </div>

      {/* Minimalist Nature SVG Line Chart (Left + Bottom Dark Charcoal Spines Only) */}
      <div className="pv-zoom-card morpho-glass overflow-hidden rounded-xl p-3">
        <svg
          viewBox={`0 0 ${chart.W} ${chart.H}`}
          className="block h-auto w-full"
          role="img"
          aria-label="Statistics Canada CTNS 2019 to 2022 prevalence trajectories for ages 15-19, 20-24, and 25+"
        >
          {/* Left & Bottom Charcoal Spines Only */}
          <line
            x1={chart.pad.left}
            y1={chart.pad.top}
            x2={chart.pad.left}
            y2={chart.H - chart.pad.bottom}
            stroke="#15181E"
            strokeWidth="1.25"
          />
          <line
            x1={chart.pad.left}
            y1={chart.H - chart.pad.bottom}
            x2={chart.W - chart.pad.right}
            y2={chart.H - chart.pad.bottom}
            stroke="#15181E"
            strokeWidth="1.25"
          />

          {[0, 5, 10, 15, 20].map((v) => {
            const y = chart.yOf(v);
            return (
              <g key={v}>
                <line
                  x1={chart.pad.left - 4}
                  y1={y}
                  x2={chart.pad.left}
                  y2={y}
                  stroke="#15181E"
                  strokeWidth="1.1"
                />
                <text
                  x={chart.pad.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="#484E5A"
                  fontSize="10.5"
                  fontFamily="var(--font-mono)"
                >
                  {v}%
                </text>
              </g>
            );
          })}

          {years.map((yr, idx) => {
            const x = chart.xOf(idx);
            const active = idx === selectedYearIdx;
            return (
              <g key={yr}>
                <line
                  x1={x}
                  y1={chart.H - chart.pad.bottom}
                  x2={x}
                  y2={chart.H - chart.pad.bottom + 4}
                  stroke="#15181E"
                  strokeWidth="1.1"
                />
                {active && (
                  <line
                    x1={x}
                    y1={chart.pad.top}
                    x2={x}
                    y2={chart.H - chart.pad.bottom}
                    stroke="#15181E"
                    strokeOpacity="0.28"
                    strokeDasharray="3 3"
                  />
                )}
                <text
                  x={x}
                  y={chart.H - chart.pad.bottom + 18}
                  textAnchor="middle"
                  fill={active ? "#15181E" : "#747A86"}
                  fontSize="11.5"
                  fontWeight={active ? "700" : "500"}
                  fontFamily="var(--font-mono)"
                >
                  {yr}
                </text>
              </g>
            );
          })}

          {chart.cohortMeta.map((cohort) => {
            const series = NATIONAL_TRENDS.series[cohort.key];
            const vals = series[metric];
            const pathD = vals
              .map((v, i) =>
                v === null ? "" : `${i === 0 ? "M" : "L"} ${chart.xOf(i).toFixed(1)},${chart.yOf(v).toFixed(1)}`
              )
              .join(" ");

            return (
              <g key={cohort.key}>
                <path
                  d={pathD}
                  fill="none"
                  stroke={cohort.color}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {vals.map((v, i) => {
                  if (v === null) return null;
                  const cx = chart.xOf(i);
                  const cy = chart.yOf(v);
                  const isFocus = i === selectedYearIdx;
                  const ciLow = metric === "vaping_prevalence" ? series.ci_lower[i] : null;
                  const ciHigh = metric === "vaping_prevalence" ? series.ci_upper[i] : null;

                  return (
                    <g key={`${cohort.key}-${i}`}>
                      {ciLow !== null && ciHigh !== null && (
                        <line
                          x1={cx}
                          y1={chart.yOf(ciHigh)}
                          x2={cx}
                          y2={chart.yOf(ciLow)}
                          stroke="#484E5A"
                          strokeOpacity="0.45"
                          strokeWidth="1.2"
                        />
                      )}
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isFocus ? 5.5 : 3.8}
                        fill={cohort.color}
                        stroke="#15181E"
                        strokeWidth={isFocus ? "1.6" : "1.1"}
                      />
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Year Scrubber Slider */}
      <div className="rounded-xl border border-[#15181E]/10 bg-white/80 p-3.5">
        <div className="flex items-center justify-between text-[13px]">
          <label htmlFor="ctns-year-scrubber" className="font-semibold text-[#111318]">
            Scrub CTNS Cycle
          </label>
          <span className="font-mono font-bold tabular-nums text-[#111318]">
            {activeYear}
          </span>
        </div>
        <input
          id="ctns-year-scrubber"
          type="range"
          min={0}
          max={years.length - 1}
          step={1}
          value={selectedYearIdx}
          onChange={(e) => setSelectedYearIdx(Number(e.target.value))}
          className="mt-2 h-2 w-full cursor-pointer accent-[#111318]"
        />
        <div className="mt-3 grid grid-cols-3 gap-2">
          {(["20-24", "15-19", "25+"] as const).map((k) => {
            const val = NATIONAL_TRENDS.series[k][metric][selectedYearIdx];
            const dot = k === "20-24" ? "#EAB68C" : k === "15-19" ? "#A9B8EE" : "#9FD5BE";
            return (
              <div key={k} className="rounded-lg border border-[#15181E]/10 bg-white/90 p-2.5">
                <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold text-[#4E5563]">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: dot }} />
                  <span>Ages {k}</span>
                </div>
                <div className="mt-0.5 font-sans text-[15px] font-bold tabular-nums text-[#111318]">
                  {val !== null ? `${val.toFixed(1)}%` : "N/A"}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Coil Power Heat Translator (10W Pod -> 45W-80W Sub-Ohm)                 */
/* -------------------------------------------------------------------------- */

export function CoilDosimetryTranslator() {
  const [wattage, setWattage] = useState<number>(25);
  const [puffsPerDay, setPuffsPerDay] = useState<number>(400);

  const computed = useMemo(() => {
    // Verified benchmarks from COMPARATIVE_RISK_SCENARIOS & TOXICOLOGY_ANALYTES:
    // - pod_moderate: 10W, 150 puffs/day -> Acrolein HQ = 30.0 (1.0x pod baseline), Formaldehyde = 22.5 ug/d, LECR = 3.7/100k
    // - sub_ohm_heavy: 25W, 400 puffs/day -> Acrolein HQ = 1450.0, Formaldehyde = 1400 ug/d, LECR = 109.2/100k
    // - Above 25W (45W-80W dry-puff pyrolysis regime): Sleiman 2016 (3.3V->4.8V triples aldehydes 53->165 ug/puff & 10x acrolein)
    const powerFactor =
      wattage <= 10
        ? 1.0
        : wattage <= 25
        ? 1.0 + ((wattage - 10) / 15) * 17.125 // 0.08 -> 1.45 ug/puff acrolein (18.125x)
        : 18.125 + ((wattage - 25) / 55) * 16.0; // climbs steeply into 45W-80W carbonyl surge

    const formFactor =
      wattage <= 10
        ? 1.0
        : wattage <= 25
        ? 1.0 + ((wattage - 10) / 15) * 22.333 // 0.15 -> 3.50 ug/puff formaldehyde (23.33x)
        : 23.333 + ((wattage - 25) / 55) * 32.0;

    const acroleinUgPerPuff = 0.08 * powerFactor;
    const formaldehydeUgPerPuff = 0.15 * formFactor;

    const dailyAcroleinUg = acroleinUgPerPuff * puffsPerDay;
    const dailyFormaldehydeUg = formaldehydeUgPerPuff * puffsPerDay;

    // 20 m3/day tidal volume; EPA IRIS Acrolein non-cancer RfC = 0.02 ug/m3 (NO cancer IUR!)
    const acroleinAirConc = dailyAcroleinUg / 20.0;
    const acroleinHq = acroleinAirConc / 0.02;

    // Formaldehyde EPA IRIS 2024 RfC = 7.0 ug/m3, IUR = 1.1e-5 per ug/m3
    const formIur =
      TOXICOLOGY_ANALYTES.find((a) => a.analyte === "Formaldehyde")?.cancer_iur_per_ug_m3 ?? 1.1e-5;
    const formAirConc = dailyFormaldehydeUg / 20.0;
    const formHq = formAirConc / 7.0;
    const formLecrPer100k = formAirConc * formIur * 100000;

    return {
      acroleinUgPerPuff,
      formaldehydeUgPerPuff,
      acroleinHq,
      formHq,
      formLecrPer100k,
      carbonylFoldVs10W: formFactor,
    };
  }, [wattage, puffsPerDay]);

  const acroleinSpec = TOXICOLOGY_ANALYTES.find((a) => a.analyte === "Acrolein");
  const podScenario = COMPARATIVE_RISK_SCENARIOS.pod_moderate;
  const subOhmScenario = COMPARATIVE_RISK_SCENARIOS.sub_ohm_heavy;
  const dualScenario = COMPARATIVE_RISK_SCENARIOS.dual_user;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[12.5px] font-semibold text-[#242933]">
          Acrolein evaluated strictly via EPA IRIS non-cancer RfC = 0.02 μg/m³ (no cancer IUR)
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setWattage(10);
              setPuffsPerDay(150);
            }}
            className={`btn-tactile cursor-pointer rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold sm:text-[14px] ${
              wattage === 10 && puffsPerDay === 150
                ? "border-[#15181E]/25 bg-[#CBE9EC] text-[#111318]"
                : "morpho-glass-pill text-[#242933] hover:text-[#111318]"
            }`}
          >
            10W Pod (30.0× HQ)
          </button>
          <button
            type="button"
            onClick={() => {
              setWattage(25);
              setPuffsPerDay(400);
            }}
            className={`btn-tactile cursor-pointer rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold sm:text-[14px] ${
              wattage === 25 && puffsPerDay === 400
                ? "border-[#15181E]/25 bg-[#F3D5BC] text-[#111318]"
                : "morpho-glass-pill text-[#242933] hover:text-[#111318]"
            }`}
          >
            25W Sub-Ohm (1,450× HQ)
          </button>
          <button
            type="button"
            onClick={() => {
              setWattage(65);
              setPuffsPerDay(400);
            }}
            className={`btn-tactile cursor-pointer rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold sm:text-[14px] ${
              wattage >= 45
                ? "border-[#15181E]/25 bg-[#F3D4DF] text-[#111318]"
                : "morpho-glass-pill text-[#242933] hover:text-[#111318]"
            }`}
          >
            45W–80W Dry-Puff
          </button>
        </div>
      </div>

      {/* Interactive Power & Puffs Sliders */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-[#15181E]/10 bg-white/80 p-3.5">
          <div className="flex justify-between text-[13px]">
            <label htmlFor="coil-wattage-slider" className="font-semibold text-[#111318]">
              Coil Power
            </label>
            <span className="font-mono font-bold tabular-nums text-[#111318]">
              {wattage} W
            </span>
          </div>
          <input
            id="coil-wattage-slider"
            type="range"
            min={10}
            max={80}
            step={5}
            value={wattage}
            onChange={(e) => setWattage(Number(e.target.value))}
            className="mt-2 h-2 w-full cursor-pointer accent-[#111318]"
          />
          <div className="mt-1.5 flex justify-between font-mono text-[10.5px] font-medium text-[#4E5563]">
            <span>10W Pod (1.0×)</span>
            <span>25W Sub-Ohm</span>
            <span>45–80W High</span>
          </div>
        </div>

        <div className="rounded-xl border border-[#15181E]/10 bg-white/80 p-3.5">
          <div className="flex justify-between text-[13px]">
            <label htmlFor="coil-puffs-slider" className="font-semibold text-[#111318]">
              Daily Puffs
            </label>
            <span className="font-mono font-bold tabular-nums text-[#111318]">
              {puffsPerDay} puffs/d
            </span>
          </div>
          <input
            id="coil-puffs-slider"
            type="range"
            min={50}
            max={400}
            step={25}
            value={puffsPerDay}
            onChange={(e) => setPuffsPerDay(Number(e.target.value))}
            className="mt-2 h-2 w-full cursor-pointer accent-[#111318]"
          />
          <div className="mt-1.5 flex justify-between font-mono text-[10.5px] font-medium text-[#4E5563]">
            <span>50/d</span>
            <span>150/d (Pod ref)</span>
            <span>400/d (Heavy)</span>
          </div>
        </div>
      </div>

      {/* Dosimetry Output Cards (Strictly separating Non-Cancer HQ vs Cancer LECR) */}
      <div className="pv-zoom-card grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="case-wash-rose morpho-glass-pastel rounded-xl p-4">
          <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#242933]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#E6AEC0]" />
            <span>Acrolein Non-Cancer HQ</span>
          </div>
          <div className="mt-1.5 font-sans text-2xl font-bold tabular-nums text-[#111318]">
            {Math.round(computed.acroleinHq).toLocaleString()}×
          </div>
          <div className="mt-1 font-mono text-[11px] font-medium text-[#4E5563]">
            {acroleinSpec?.rfc_agency ?? "U.S. EPA IRIS RfC = 0.02 μg/m³"} · No cancer IUR
          </div>
        </div>

        <div className="case-wash-apricot morpho-glass-pastel rounded-xl p-4">
          <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#242933]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#EAB68C]" />
            <span>Formaldehyde Amplification</span>
          </div>
          <div className="mt-1.5 font-sans text-2xl font-bold tabular-nums text-[#111318]">
            {computed.carbonylFoldVs10W.toFixed(1)}×
          </div>
          <div className="mt-1 font-mono text-[11px] font-medium text-[#4E5563]">
            {computed.formaldehydeUgPerPuff.toFixed(2)} μg/puff · IARC Group 1
          </div>
        </div>

        <div className="case-wash-lavender morpho-glass-pastel rounded-xl p-4">
          <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#242933]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#C7B7EA]" />
            <span>Formaldehyde LECR</span>
          </div>
          <div className="mt-1.5 font-sans text-2xl font-bold tabular-nums text-[#111318]">
            {computed.formLecrPer100k.toFixed(1)}{" "}
            <span className="text-xs font-semibold text-[#4E5563]">/ 100k</span>
          </div>
          <div className="mt-1 font-mono text-[11px] font-medium text-[#4E5563]">
            EPA IRIS 2024 IUR = 1.1e-5 per μg/m³
          </div>
        </div>
      </div>

      {/* Verified Comparative Benchmark Strip */}
      <div className="rounded-xl border border-[#15181E]/10 bg-white/80 p-3.5">
        <div className="mb-2 font-mono text-[11.5px] font-bold uppercase tracking-wider text-[#242933]">
          Verified CLEAR Comparative Benchmarks (20 m³/day tidal volume)
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="rounded-lg border border-[#15181E]/10 bg-white/90 p-2.5">
            <div className="flex items-center gap-1.5 font-mono text-[11.5px] font-bold text-[#111318]">
              <span className="h-2 w-2 rounded-full bg-[#94D2D6]" />
              <span>10W Pod (150 puffs/d)</span>
            </div>
            <div className="mt-0.5 font-mono text-xs font-medium tabular-nums text-[#242933]">
              Acrolein HQ: {podScenario.acrolein_hazard_quotient.toFixed(1)}× · LECR:{" "}
              {podScenario.cancer_risk_per_100k_population.toFixed(1)}/100k
            </div>
          </div>
          <div className="rounded-lg border border-[#15181E]/10 bg-white/90 p-2.5">
            <div className="flex items-center gap-1.5 font-mono text-[11.5px] font-bold text-[#111318]">
              <span className="h-2 w-2 rounded-full bg-[#EAB68C]" />
              <span>25W Sub-Ohm (400 puffs/d)</span>
            </div>
            <div className="mt-0.5 font-mono text-xs font-medium tabular-nums text-[#242933]">
              Acrolein HQ: {subOhmScenario.acrolein_hazard_quotient.toLocaleString()}× · LECR:{" "}
              {subOhmScenario.cancer_risk_per_100k_population.toFixed(1)}/100k
            </div>
          </div>
          <div className="rounded-lg border border-[#15181E]/10 bg-white/90 p-2.5">
            <div className="flex items-center gap-1.5 font-mono text-[11.5px] font-bold text-[#111318]">
              <span className="h-2 w-2 rounded-full bg-[#E6AEC0]" />
              <span>Dual-User (250p + 10 cig)</span>
            </div>
            <div className="mt-0.5 font-mono text-xs font-medium tabular-nums text-[#242933]">
              Acrolein HQ: {dualScenario.acrolein_hazard_quotient.toLocaleString()}× · LECR:{" "}
              {dualScenario.cancer_risk_per_100k_population.toFixed(1)}/100k
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Flavour Preference Bars (CTNS 2022, Nature Clean Spines)                */
/* -------------------------------------------------------------------------- */

type FlavourCohort = "age_15_19_pct" | "age_20_24_pct" | "overall_15plus_pct" | "age_25_plus_pct";

export function FlavourPreferenceBars() {
  const [cohort, setCohort] = useState<FlavourCohort>("age_15_19_pct");

  const cohortTabs: { key: FlavourCohort; label: string }[] = [
    { key: "age_15_19_pct", label: "Ages 15–19" },
    { key: "age_20_24_pct", label: "Ages 20–24" },
    { key: "overall_15plus_pct", label: "Overall 15+" },
    { key: "age_25_plus_pct", label: "Adults 25+" },
  ];

  const sortedFlavours = useMemo(() => {
    return [...FLAVOUR_PREFERENCES].sort((a, b) => {
      const va = a[cohort] ?? -1;
      const vb = b[cohort] ?? -1;
      return vb - va;
    });
  }, [cohort]);

  const svgGeom = useMemo(() => {
    const W = 560;
    const rowH = 34;
    const pad = { top: 14, right: 56, bottom: 32, left: 132 };
    const H = pad.top + sortedFlavours.length * rowH + pad.bottom;
    const plotW = W - pad.left - pad.right;
    const xOf = (pct: number) => pad.left + (Math.min(70, pct) / 70) * plotW;
    return { W, H, rowH, pad, plotW, xOf };
  }, [sortedFlavours.length]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[12px] font-medium text-[#242933]">
          63.1% of 15–19 vapers choose fruit; tobacco is suppressed (&lt;publishable threshold)
        </p>
        <div className="flex flex-wrap gap-1.5">
          {cohortTabs.map((tab) => {
            const active = cohort === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setCohort(tab.key)}
                className={`btn-tactile cursor-pointer rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold sm:text-[14px] ${
                  active
                    ? "border-[#15181E]/25 bg-[#F3D4DF] text-[#111318]"
                    : "morpho-glass-pill text-[#242933] hover:text-[#111318]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="pv-zoom-card morpho-glass rounded-xl p-3">
        <svg
          viewBox={`0 0 ${svgGeom.W} ${svgGeom.H}`}
          className="block h-auto w-full"
          role="img"
          aria-label="CTNS 2022 most-used e-liquid flavour percentages by age cohort"
        >
          {/* Left + Bottom Charcoal Spines Only */}
          <line
            x1={svgGeom.pad.left}
            y1={svgGeom.pad.top}
            x2={svgGeom.pad.left}
            y2={svgGeom.H - svgGeom.pad.bottom}
            stroke="#15181E"
            strokeWidth="1.25"
          />
          <line
            x1={svgGeom.pad.left}
            y1={svgGeom.H - svgGeom.pad.bottom}
            x2={svgGeom.W - svgGeom.pad.right}
            y2={svgGeom.H - svgGeom.pad.bottom}
            stroke="#15181E"
            strokeWidth="1.25"
          />

          {[0, 20, 40, 60].map((tick) => {
            const x = svgGeom.xOf(tick);
            return (
              <g key={tick}>
                <line
                  x1={x}
                  y1={svgGeom.H - svgGeom.pad.bottom}
                  x2={x}
                  y2={svgGeom.H - svgGeom.pad.bottom + 4}
                  stroke="#15181E"
                  strokeWidth="1.1"
                />
                <text
                  x={x}
                  y={svgGeom.H - svgGeom.pad.bottom + 17}
                  textAnchor="middle"
                  fill="#484E5A"
                  fontSize="10.5"
                  fontFamily="var(--font-mono)"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {sortedFlavours.map((item, idx) => {
            const val = item[cohort];
            const y = svgGeom.pad.top + idx * svgGeom.rowH;
            const barY = y + 7;
            const barH = 16;
            const isFruit = item.flavour_category === "Fruit";
            const isMint = item.flavour_category === "Mint or Menthol";
            const barColor = isFruit ? "#E6AEC0" : isMint ? "#9FD5BE" : "#A9B8EE";
            const barW = val !== null ? Math.max(4, svgGeom.xOf(val) - svgGeom.pad.left) : 0;

            return (
              <g key={item.flavour_category}>
                <text
                  x={svgGeom.pad.left - 10}
                  y={barY + 12}
                  textAnchor="end"
                  fill="#15181E"
                  fontSize="11.5"
                  fontWeight="500"
                  fontFamily="var(--font-sans)"
                >
                  {item.flavour_category}
                </text>

                {val !== null ? (
                  <>
                    <rect
                      x={svgGeom.pad.left + 1}
                      y={barY}
                      width={barW}
                      height={barH}
                      rx="4"
                      fill={barColor}
                    />
                    <text
                      x={svgGeom.pad.left + barW + 8}
                      y={barY + 12}
                      fill="#15181E"
                      fontSize="11"
                      fontWeight="600"
                      fontFamily="var(--font-mono)"
                    >
                      {val.toFixed(1)}%
                    </text>
                  </>
                ) : (
                  <text
                    x={svgGeom.pad.left + 10}
                    y={barY + 12}
                    fill="#747A86"
                    fontSize="10.5"
                    fontFamily="var(--font-mono)"
                  >
                    Suppressed (&lt;threshold)
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
