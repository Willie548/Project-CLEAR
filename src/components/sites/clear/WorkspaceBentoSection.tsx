"use client";

import React, { useEffect, useState } from "react";
import { Globe2, Dna, Flame } from "lucide-react";
import {
  COMPARATIVE_RISK_SCENARIOS,
  PROVINCIAL_DATA,
  type ProvincialDatum,
} from "@/data/clear-verified-data";
import { CanadaChoroplethSvg } from "./CanadaChoroplethSvg";
import {
  CohortWaffleMatrix,
  CoilDosimetryTranslator,
  CtnsSurgeScrubber,
  FigureLegendDisclosure,
  FlavourPreferenceBars,
  LcinsCascadeSimulator,
} from "./BiomedicalCharts";
import { RevealOnScroll } from "./RevealOnScroll";

export type WorkspaceTabKey = "epidemiology" | "lcins" | "dosimetry";

const TABS: {
  key: WorkspaceTabKey;
  label: string;
  subtitle: string;
  dotColor: string;
  washBg: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    key: "epidemiology",
    label: "Epidemiology & Relief",
    subtitle: "13-Jurisdiction Map & 1,000-Student Cohort",
    dotColor: "#94D2D6",
    washBg: "#CBE9EC",
    icon: Globe2,
  },
  {
    key: "lcins",
    label: "LCINS & 20-Yr Latency",
    subtitle: "IL-1β / EGFR / 831 DMRs & Two-Hit Radon",
    dotColor: "#A9B8EE",
    washBg: "#D5DDF8",
    icon: Dna,
  },
  {
    key: "dosimetry",
    label: "Youth Surge & Coil Heat",
    subtitle: "CTNS 2019–2022, 10W–80W & Flavours",
    dotColor: "#E6AEC0",
    washBg: "#F3D4DF",
    icon: Flame,
  },
];

export function WorkspaceBentoSection() {
  const [activeTab, setActiveTab] = useState<WorkspaceTabKey>("epidemiology");
  const [selectedProvince, setSelectedProvince] = useState<ProvincialDatum>(
    () => PROVINCIAL_DATA.find((p) => p.code === "NB") ?? PROVINCIAL_DATA[0]
  );

  // Listen for custom events so Hero 12-tile jump links can select a specific workspace tab
  useEffect(() => {
    const TAB_ALIAS_MAP: Record<string, WorkspaceTabKey> = {
      epidemiology: "epidemiology",
      radar: "epidemiology",
      lcins: "lcins",
      oncology: "lcins",
      dosimetry: "dosimetry",
      surveillance: "dosimetry",
    };

    const onSwitchTab = (e: Event) => {
      const custom = e as CustomEvent<string | { tab?: string }>;
      const rawTab =
        typeof custom.detail === "string"
          ? custom.detail
          : custom.detail && typeof custom.detail.tab === "string"
          ? custom.detail.tab
          : "";
      const mapped = TAB_ALIAS_MAP[rawTab];
      if (mapped) {
        setActiveTab(mapped);
      }
    };
    window.addEventListener("clear:workspace-tab", onSwitchTab);
    return () => window.removeEventListener("clear:workspace-tab", onSwitchTab);
  }, []);

  return (
    <section
      id="workspace"
      className="relative mx-auto w-full max-w-[1440px] px-4 py-16 sm:px-8 lg:py-24 lg:pr-20"
    >
      {/* Tier 1 + Tier 2: Full-Width Single-Line Headline, Lede & Controls Row Below */}
      <RevealOnScroll>
        <div className="mb-8 flex w-full flex-col items-start gap-3.5">
        <h2 className="w-full font-serif font-bold text-[1.95rem] sm:max-lg:text-[2.35rem] lg:max-xl:text-[2.05rem] xl:max-[1439px]:text-[2.45rem] min-[1440px]:text-[2.75rem] leading-[1.1] tracking-[-0.024em] text-[#111318] lg:whitespace-nowrap">
          Canadian exposure radar, never-smoker cancer &amp; coil heat
        </h2>
        <p className="max-w-4xl text-[18.5px] leading-[1.55] text-[#222730] sm:text-[20px]">
          Compare <strong className="font-semibold text-[#111318]">Statistics Canada vaping cycles</strong>, Health Canada{" "}
          <strong className="font-semibold text-[#111318]">residential radon surveys</strong>, never-smoker{" "}
          <strong className="font-semibold text-[#111318]">EGFR tumour promotion</strong>, and wattage-driven aldehyde dosimetry.
        </p>

        {/* Controls Row Below Title/Subtitle: Segmented 3-Tab Switcher + Key Metric Pill */}
        <div className="flex w-full flex-wrap items-center justify-between gap-3 pt-1">
          <div
            role="tablist"
            aria-label="CLEAR Analytical Workspace Tabs"
            className="morpho-glass inline-flex flex-wrap gap-1.5 rounded-2xl p-1.5"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.key)}
                  className={`btn-tactile flex cursor-pointer items-center gap-2.5 rounded-xl px-4 py-2 text-left ${
                    active
                      ? "border border-[#15181E]/15 bg-white text-[#111318]"
                      : "text-[#242933] hover:bg-white/70 hover:text-[#111318]"
                  }`}
                >
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                    style={{ backgroundColor: active ? tab.washBg : "rgba(241, 237, 228, 0.7)" }}
                  >
                    <Icon className="h-4 w-4 text-[#111318]" />
                  </span>
                  <div>
                    <div className="text-[13.5px] font-semibold sm:text-[14px]">{tab.label}</div>
                    <div className="hidden font-mono text-[11px] text-[#4E5563] xl:block">
                      {tab.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <span className="morpho-glass-pill inline-flex items-baseline rounded-full px-4 py-1.5 font-sans text-lg font-bold tabular-nums text-[#111318] sm:text-xl">
            19.7% · 20.6%
          </span>
        </div>
      </div>
      </RevealOnScroll>

      {/* Tab 1: Epidemiology & Relief */}
      {activeTab === "epidemiology" && (
        <div
          role="tabpanel"
          aria-label="Epidemiology and Relief"
          className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12"
        >
          {/* Bento Card 1: 3D-Extruded 13-Jurisdiction Canada Relief Map (Fig. 3a) */}
          <RevealOnScroll className="xl:col-span-7 h-full" delayMs={70}>
          <article className="case-wash-teal morpho-glass-pastel flex h-full flex-col rounded-2xl p-5 sm:p-6">
            <div>
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <h3 className="font-serif text-[1.4rem] font-bold text-[#111318] sm:text-[1.6rem]">
                      Canadian radon &amp; youth vaping relief
                    </h3>
                    <span className="font-sans text-lg font-bold tabular-nums text-[#111318] sm:text-xl">
                      20.6%
                    </span>
                  </div>
                  <p className="mt-1.5 text-[15.5px] leading-relaxed text-[#252A34] sm:text-[16.5px]">
                    Elevated residential radon peaks in{" "}
                    <strong className="font-semibold text-[#111318]">New Brunswick at 20.6%</strong>,
                    while youth vaping exceeds{" "}
                    <strong className="font-semibold text-[#111318]">
                      21% in Nova Scotia and Newfoundland and Labrador
                    </strong>
                    .
                  </p>
                </div>
                <span className="morpho-glass-pill shrink-0 rounded-full px-3 py-1 font-mono text-[11.5px] font-semibold text-[#4E5563]">
                  13 jurisdictions
                </span>
              </div>

              <CanadaChoroplethSvg
                selectedCode={selectedProvince.code}
                onSelectProvince={(prov) => setSelectedProvince(prov)}
              />
            </div>

            <FigureLegendDisclosure
              figLabel="Fig. 3a |"
              caption="Interactive 3D-extruded provincial and territorial relief map showing Health Canada home radon exceedance (>200 Bq/m³) and CTNS 2022 youth past-30-day vaping (ages 15–19). Yukon, NWT, and Nunavut are marked Not sampled (CTNS) rather than plotted as zero."
              methods="Boundary geometry and centroids derived from Statistics Canada / Health Canada 13-jurisdiction polygons. Radon exceedance: HC-RADON-2012 Table 3 (Canada 6.9%, NB 20.6%, YT 19.6%, MB 19.4%). Youth 15–19 prevalence: STATCAN-CTNS-2019-2022 (10-province scope; YT/NT/NU explicitly null). Lung cancer ASIR: CCS-2023-TABLE-1-4 (2011 Canadian std pop; QC explicitly omitted due to separate projection method)."
            />
          </article>
          </RevealOnScroll>

          {/* Bento Card 2: 1,000-Student Cohort Waffle Matrix (Fig. 3b) */}
          <RevealOnScroll className="xl:col-span-5 h-full" delayMs={140}>
          <article className="case-wash-periwinkle morpho-glass-pastel flex h-full flex-col rounded-2xl p-5 sm:p-6">
            <div>
              <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <h3 className="font-serif text-[1.4rem] font-bold text-[#111318] sm:text-[1.6rem]">
                      1,000-student cohort waffle matrix
                    </h3>
                    <span className="font-sans text-lg font-bold tabular-nums text-[#111318] sm:text-xl">
                      136 / 1,000
                    </span>
                  </div>
                  <p className="mt-1.5 text-[15.5px] leading-relaxed text-[#252A34] sm:text-[16.5px]">
                    Out of 1,000 high-schoolers aged 15–19,{" "}
                    <strong className="font-semibold text-[#111318]">
                      136 vaped in the past 30 days
                    </strong>{" "}
                    and <strong className="font-semibold text-[#111318]">65 vape daily</strong>,
                    rising to{" "}
                    <strong className="font-semibold text-[#111318]">197 per 1,000</strong> among
                    young adults aged 20–24.
                  </p>
                </div>
              </div>

              <CohortWaffleMatrix selectedProvince={selectedProvince} />
            </div>

            <FigureLegendDisclosure
              figLabel="Fig. 3b |"
              caption="40 × 25 dot matrix scaling national and provincial CTNS 2022 vaping prevalence alongside Health Canada home radon exceedance (~69 per 1,000 homes nationally)."
              methods="CTNS 2022 national cohorts: Ages 15–19 past-30-day 13.6% (95% CI: 12.2–15.0%; daily 6.5%; ever 30.0%; dual-use among vapers 24.0%); Ages 20–24 past-30-day 19.7% (95% CI: 17.9–21.5%; daily 10.1%; ever 47.5%; OR = 6.05 vs adults 25+ at 3.9%). Gateway smoking initiation: Soneji et al. 2017 (PMID:28654986, n=17,389, 30.4% vs 7.9%, aOR = 3.62, 95% CI: 2.42–5.41)."
            />
          </article>
          </RevealOnScroll>
        </div>
      )}

      {/* Tab 2: LCINS & 20-Yr Latency */}
      {activeTab === "lcins" && (
        <RevealOnScroll delayMs={70}>
        <article
          role="tabpanel"
          aria-label="LCINS and 20-Year Latency"
          className="case-wash-lavender morpho-glass-pastel flex flex-col rounded-2xl p-5 sm:p-6"
        >
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h3 className="font-serif text-[1.4rem] font-bold text-[#111318] sm:text-[1.6rem]">
                  Never-smoker lung cancer promotion &amp; 20-year latency
                </h3>
                <span className="font-sans text-lg font-bold tabular-nums text-[#111318] sm:text-xl">
                  15–20%
                </span>
              </div>
              <p className="mt-1.5 max-w-3xl text-[15.5px] leading-relaxed text-[#252A34] sm:text-[16.5px]">
                Normal lung tissue often carries quiet{" "}
                <strong className="font-semibold text-[#111318]">EGFR mutations</strong>; airborne
                PM2.5, heated aerosol, and residential radon trigger{" "}
                <strong className="font-semibold text-[#111318]">macrophage IL-1β signalling</strong>{" "}
                and accumulate DNA methylation marks up to{" "}
                <strong className="font-semibold text-[#111318]">22 years before diagnosis</strong>
                .
              </p>
            </div>
            <span className="morpho-glass-pill shrink-0 rounded-full px-3 py-1 font-mono text-[11.5px] font-semibold text-[#4E5563]">
              831 DMRs · 535 CpGs
            </span>
          </div>

          <LcinsCascadeSimulator />

          <FigureLegendDisclosure
            figLabel="Fig. 3c |"
            caption="Interactive two-hit co-exposure model coupling residential radon initiation with macrophage IL-1β tumour promotion and epigenetic methylation bridge across 0–20 years of latency."
            methods="Hill & Swanton, Nature 2023 (PMID:37020004): PM2.5 induces macrophage influx and IL-1β release promoting EGFR-mutant AT2 progenitor expansion (EGFR/KRAS clones detected in 18%/53% of histologically normal lung tissue, n=295). Darby et al., BMJ 2005 (PMID:15613366): +8.4% lung cancer risk per 100 Bq/m³ radon (+16% dilution-adjusted). Epigenetic bridge: Tommasi et al., AJRCMB 2025 (PMID:39133188, 831 oral DMRs including HIC1); Herzog et al., Cancer Res 2024 (PMID:38503267, 535 shared CpG loci predictive up to 22 years pre-diagnosis)."
          />
        </article>
        </RevealOnScroll>
      )}

      {/* Tab 3: Youth Surge & Coil Heat */}
      {activeTab === "dosimetry" && (
        <div
          role="tabpanel"
          aria-label="Youth Surge and Coil Heat"
          className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12"
        >
          {/* Bento Card 1: CTNS 2019-2022 Surge Scrubber (Fig. 3d) */}
          <RevealOnScroll className="xl:col-span-6 h-full" delayMs={70}>
          <article className="case-wash-apricot morpho-glass-pastel flex h-full flex-col rounded-2xl p-5 sm:p-6">
            <div>
              <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <h3 className="font-serif text-[1.4rem] font-bold text-[#111318] sm:text-[1.6rem]">
                      CTNS 2019–2022 vaping surge
                    </h3>
                    <span className="font-sans text-lg font-bold tabular-nums text-[#111318] sm:text-xl">
                      19.7%
                    </span>
                  </div>
                  <p className="mt-1.5 text-[15.5px] leading-relaxed text-[#252A34] sm:text-[16.5px]">
                    Past-30-day vaping among Canadians aged 20–24 reached{" "}
                    <strong className="font-semibold text-[#111318]">nearly 1 in 5 by 2022</strong>,
                    over <strong className="font-semibold text-[#111318]">six times the odds</strong>{" "}
                    of adults aged 25 and older.
                  </p>
                </div>
              </div>

              <CtnsSurgeScrubber />
            </div>

            <FigureLegendDisclosure
              figLabel="Fig. 3d |"
              caption="Statistics Canada CTNS 2019–2022 past-30-day vaping and combustible smoking trajectories with 95% confidence intervals across three age cohorts."
              methods="STATCAN-CTNS-2019-2022: Ages 20–24 past-30-day vaping rose from 15.2% (2019) to 19.7% (2022, 95% CI: 17.9%–21.5%; daily 10.1%; ever 47.5%), OR = 6.05 vs adults 25+ (3.9% in 2022). Ages 15–19 stood at 13.6% (95% CI: 12.2%–15.0%) with 6.5% daily use."
            />
          </article>
          </RevealOnScroll>

          {/* Bento Card 2: Flavour Preference Bars (Fig. 3e) */}
          <RevealOnScroll className="xl:col-span-6 h-full" delayMs={140}>
          <article className="case-wash-rose morpho-glass-pastel flex h-full flex-col rounded-2xl p-5 sm:p-6">
            <div>
              <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <h3 className="font-serif text-[1.4rem] font-bold text-[#111318] sm:text-[1.6rem]">
                      Most-used e-liquid flavours
                    </h3>
                    <span className="font-sans text-lg font-bold tabular-nums text-[#111318] sm:text-xl">
                      63.1%
                    </span>
                  </div>
                  <p className="mt-1.5 text-[15.5px] leading-relaxed text-[#252A34] sm:text-[16.5px]">
                    <strong className="font-semibold text-[#111318]">Sweet fruit flavours</strong>{" "}
                    dominate youth use at <strong className="font-semibold text-[#111318]">63.1%</strong>,
                    while tobacco flavour is so uncommon among teens that Statistics Canada suppresses
                    the count.
                  </p>
                </div>
              </div>

              <FlavourPreferenceBars />
            </div>

            <FigureLegendDisclosure
              figLabel="Fig. 3e |"
              caption="Reported primary e-liquid flavour share across youth (15–19), young adults (20–24), overall 15+, and adults 25+ from CTNS 2022."
              methods="STATCAN-CTNS-2022 Flavour Table: Fruit is the primary flavour for 63.1% of ages 15–19, 59.6% of ages 20–24, and 53.4% overall 15+. Candy represents 7.2% in ages 15–19, while Tobacco is suppressed below publishable precision in 15–19 (null) vs 12.2% in adults 25+."
            />
          </article>
          </RevealOnScroll>

          {/* Bento Card 3 (Full Width): Coil Power Heat Translator (Fig. 3f) */}
          <RevealOnScroll className="xl:col-span-12" delayMs={70}>
          <article className="case-wash-apricot morpho-glass-pastel flex flex-col rounded-2xl p-5 sm:p-6">
            <div>
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <h3 className="font-serif text-[1.4rem] font-bold text-[#111318] sm:text-[1.6rem]">
                      Coil power heat &amp; aldehyde dosimetry (10W–80W)
                    </h3>
                    <span className="font-sans text-lg font-bold tabular-nums text-[#111318] sm:text-xl">
                      1,450× HQ
                    </span>
                  </div>
                  <p className="mt-1.5 max-w-3xl text-[15.5px] leading-relaxed text-[#252A34] sm:text-[16.5px]">
                    Increasing coil wattage superheats propylene glycol and vegetable glycerin into{" "}
                    <strong className="font-semibold text-[#111318]">
                      acrolein and formaldehyde
                    </strong>
                    , raising acrolein airway hazard from{" "}
                    <strong className="font-semibold text-[#111318]">30× in a 10W pod</strong> to{" "}
                    <strong className="font-semibold text-[#111318]">1,450× in a 25W sub-ohm tank</strong>
                    .
                  </p>
                </div>
                <span className="morpho-glass-pill shrink-0 rounded-full px-3 py-1 font-mono text-[11.5px] font-semibold text-[#4E5563]">
                  20 m³/day tidal volume
                </span>
              </div>

              <CoilDosimetryTranslator />
            </div>

            <FigureLegendDisclosure
              figLabel="Fig. 3f |"
              caption="Simulated daily inhalation dosimetry translating coil wattage (10W–80W) and daily puff volume into non-cancer acrolein hazard quotients and lifetime excess formaldehyde cancer risk."
              methods={`Dosimetry benchmarks (20 m³/day tidal volume; EPA-IRIS-OEHHA): Acrolein (IARC Group 2A, PMID:33248467) is evaluated strictly via non-cancer U.S. EPA IRIS RfC = 0.02 μg/m³ (no cancer IUR): 10W pod (150 puffs/d) HQ = ${COMPARATIVE_RISK_SCENARIOS.pod_moderate.acrolein_hazard_quotient.toFixed(1)}× vs 25W sub-ohm (400 puffs/d) HQ = ${COMPARATIVE_RISK_SCENARIOS.sub_ohm_heavy.acrolein_hazard_quotient.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}×. Cancer LECR sums Formaldehyde (EPA IRIS 2024 IUR 1.1e-5 per μg/m³), Acetaldehyde, Cd, Ni, Pb, NNN, and NNK (${COMPARATIVE_RISK_SCENARIOS.pod_moderate.cancer_risk_per_100k_population.toFixed(1)}/100k pod vs ${COMPARATIVE_RISK_SCENARIOS.sub_ohm_heavy.cancer_risk_per_100k_population.toFixed(1)}/100k sub-ohm vs ${COMPARATIVE_RISK_SCENARIOS.dual_user.cancer_risk_per_100k_population.toFixed(1)}/100k dual-use). Thermal kinetics: Sleiman et al. 2016 (PMID:27461870), Jensen et al. 2015 (PMID:25607446), Olmedo et al. 2018 (PMID:29467105).`}
            />
          </article>
          </RevealOnScroll>
        </div>
      )}
    </section>
  );
}
