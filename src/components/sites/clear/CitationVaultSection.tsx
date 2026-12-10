"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  Database,
  ExternalLink,
  Search,
  ShieldAlert,
} from "lucide-react";
import {
  ATTRIBUTION_NOTICES,
  SURVEILLANCE_SOURCES,
  VERIFIED_PAPERS,
  type SurveillanceSource,
  type VerifiedPaper,
} from "@/data/clear-verified-data";
import { RevealOnScroll } from "./RevealOnScroll";

type VaultCategory =
  | "all"
  | "lcins_egfr"
  | "radon_env"
  | "vape_tox"
  | "youth_surv";

const PAPER_CATEGORY_MAP: Record<string, Exclude<VaultCategory, "all">> = {
  brenner_2024_cmaj: "lcins_egfr",
  hill_swanton_2023_nature: "lcins_egfr",
  lopiccolo_2024_nrclinoncol: "lcins_egfr",
  torok_2011_lcins: "lcins_egfr",
  herzog_2024_cancerres: "lcins_egfr",
  darby_2005_bmj: "radon_env",
  burghele_2021_scitotenv: "radon_env",
  brossard_2012_healthphys: "radon_env",
  tang_2019_pnas: "vape_tox",
  sleiman_2016_est: "vape_tox",
  olmedo_2018_ehp: "vape_tox",
  goniewicz_2014_tobcontrol: "vape_tox",
  jensen_2015_nejm: "vape_tox",
  iarc_2021_acrolein: "vape_tox",
  christen_2024_ntr: "vape_tox",
  durra_2025_respres: "vape_tox",
  tommasi_2025_ajrcmb: "vape_tox",
  hammond_2025_jamanetwopen: "youth_surv",
  soneji_2017_jamapeds: "youth_surv",
};

const SOURCE_CATEGORY_MAP: Record<string, Exclude<VaultCategory, "all">> = {
  "STATCAN-CTNS-2019-2022": "youth_surv",
  "CCS-2023-TABLE-1-4": "youth_surv",
  "HC-RADON-2012": "radon_env",
  "EPA-IRIS-OEHHA": "vape_tox",
};

const CATEGORY_TABS: {
  id: VaultCategory;
  label: string;
  washBg: string;
  dotColor: string;
}[] = [
  { id: "all", label: "All (23)", washBg: "#EAE5DA", dotColor: "#15181E" },
  { id: "lcins_egfr", label: "LCINS & EGFR", washBg: "#F3D5BC", dotColor: "#EAB68C" },
  { id: "radon_env", label: "Radon & Env", washBg: "#CBE9EC", dotColor: "#94D2D6" },
  { id: "vape_tox", label: "Vape Toxicology", washBg: "#F3D4DF", dotColor: "#E6AEC0" },
  { id: "youth_surv", label: "Youth Surveillance", washBg: "#CDEADF", dotColor: "#9FD5BE" },
];

const CATEGORY_WASH_BY_KEY: Record<Exclude<VaultCategory, "all">, string> = {
  lcins_egfr: "#F3D5BC",
  radon_env: "#CBE9EC",
  vape_tox: "#F3D4DF",
  youth_surv: "#CDEADF",
};

export function CitationVaultSection() {
  const [category, setCategory] = useState<VaultCategory>("all");
  const [query, setQuery] = useState<string>("");

  const normalizedQuery = query.trim().toLowerCase();

  const filteredPapers = useMemo<VerifiedPaper[]>(() => {
    return VERIFIED_PAPERS.filter((paper) => {
      const paperCat = PAPER_CATEGORY_MAP[paper.key] ?? "vape_tox";
      if (category !== "all" && paperCat !== category) return false;
      if (!normalizedQuery) return true;
      const haystack = [
        paper.pmid,
        paper.doi,
        paper.journal,
        paper.title,
        paper.topic,
        paper.verified_findings,
        paper.authors.join(" "),
        String(paper.year),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [category, normalizedQuery]);

  const filteredSources = useMemo<SurveillanceSource[]>(() => {
    return SURVEILLANCE_SOURCES.filter((src) => {
      const srcCat = SOURCE_CATEGORY_MAP[src.source_id] ?? "youth_surv";
      if (category !== "all" && srcCat !== category) return false;
      if (!normalizedQuery) return true;
      const sourceLinkLabels = (src.source_links ?? []).map((link) => link.label);
      const haystack = [
        src.source_id,
        src.title,
        src.publisher,
        src.scope,
        ...sourceLinkLabels,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [category, normalizedQuery]);

  const totalVisible = filteredPapers.length + filteredSources.length;

  return (
    <section
      id="cite"
      aria-labelledby="cite-heading"
      className="relative border-t border-[#15181E]/10 bg-[#F1EDE4] py-16 sm:py-24 px-4 sm:px-8"
    >
      <div className="mx-auto max-w-[1440px] lg:pr-20 space-y-8">
        {/* Full-Width Single-Line Academic Bibliography Header */}
        <RevealOnScroll>
        <div className="flex flex-col items-start gap-3 w-full">
          <h2
            id="cite-heading"
            className="w-full font-serif font-bold text-[1.95rem] sm:max-lg:text-[2.35rem] lg:max-xl:text-[2.05rem] xl:max-[1439px]:text-[2.45rem] min-[1440px]:text-[2.75rem] leading-[1.1] tracking-[-0.024em] text-[#111318] lg:whitespace-nowrap"
          >
            Verified literature &amp; national surveillance datasets
          </h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="morpho-glass-pill inline-flex items-baseline rounded-full px-4 py-1.5 font-sans text-base sm:text-lg font-bold tabular-nums text-[#111318]">
              19 PMIDs · 4 datasets
            </span>
          </div>
          <p className="max-w-4xl text-[18.5px] sm:text-[20px] leading-[1.55] text-[#242933]">
            Every epidemiological rate, toxicology benchmark, and molecular mechanism in{" "}
            <strong>Project CLEAR</strong> links directly to an{" "}
            <strong>indexed PubMed study</strong> or official Canadian and U.S. agency table.
          </p>
        </div>
        </RevealOnScroll>

        {/* Search + Harmonized Pastel Filter Controls */}
        <RevealOnScroll delayMs={70}>
        <div className="morpho-glass rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div
              className="flex flex-wrap items-center gap-2"
              role="group"
              aria-label="Filter verified literature by domain"
            >
              {CATEGORY_TABS.map((tab) => {
                const active = category === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategory(tab.id)}
                    className={`btn-tactile inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[12.5px] font-semibold cursor-pointer ${
                      active
                        ? "border-[#111318]/35 text-[#111318]"
                        : "morpho-glass-pill text-[#242933] hover:text-[#111318]"
                    }`}
                    style={{
                      backgroundColor: active ? tab.washBg : undefined,
                    }}
                  >
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: tab.dotColor }}
                      aria-hidden="true"
                    />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-76">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4E5563]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search PMID, author, EGFR, CTNS..."
                aria-label="Search verified papers and surveillance sources"
                className="w-full rounded-full border border-[#15181E]/16 bg-[#F8F6F1]/90 pl-9 pr-4 py-2 text-[13px] font-medium text-[#111318] placeholder:text-[#4E5563] focus:outline-none focus:border-[#111318]/45 focus:bg-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#4E5563] font-mono">
            <span>
              Showing {totalVisible} of 23 verified records ({filteredPapers.length} PMIDs ·{" "}
              {filteredSources.length} surveillance sources)
            </span>
            <span>Cross-verified via NCBI PubMed &amp; OpenAlex</span>
          </div>
        </div>
        </RevealOnScroll>

        {/* Official Surveillance & Regulatory Datasets */}
        {filteredSources.length > 0 && (
          <RevealOnScroll delayMs={70}>
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#242933]">
              <Database className="h-3.5 w-3.5 text-[#111318]" aria-hidden="true" />
              Official Surveillance &amp; Regulatory Datasets ({filteredSources.length})
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              {filteredSources.map((src) => {
                const srcCat = SOURCE_CATEGORY_MAP[src.source_id] ?? "youth_surv";
                const pillWash = CATEGORY_WASH_BY_KEY[srcCat];
                const verifiedLinks =
                  src.source_links && src.source_links.length > 0
                    ? src.source_links
                    : [{ label: "Official Dataset Source", url: src.url }];
                return (
                  <article
                    key={src.source_id}
                    className="morpho-glass btn-tactile rounded-2xl p-5 flex flex-col gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className="rounded-full border border-[#15181E]/12 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#111318]"
                          style={{ backgroundColor: pillWash }}
                        >
                          {src.source_id}
                        </span>
                        <span className="font-mono text-[11.5px] font-medium text-[#4E5563]">
                          {src.publisher}
                        </span>
                      </div>
                      <h3 className="font-serif text-[17.5px] sm:text-[18.5px] font-bold leading-snug text-[#111318]">
                        {src.title}
                      </h3>
                      <p className="text-[14px] sm:text-[14.5px] leading-relaxed text-[#242933]">
                        {src.scope}
                      </p>
                    </div>
                    <div className="pt-2.5 border-t border-[#15181E]/10 space-y-2">
                      <div className="font-mono text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#4E5563]">
                        Direct Verified Sources ({verifiedLinks.length})
                      </div>
                      <div className="flex flex-wrap gap-2 font-mono text-xs font-semibold">
                        {verifiedLinks.map((link) => (
                          <a
                            key={`${src.source_id}-${link.url}-${link.label}`}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="morpho-glass-pill btn-tactile inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] text-[#111318]"
                          >
                            <span>{link.label}</span>
                            <ExternalLink className="h-3 w-3 shrink-0 text-[#242933]" aria-hidden="true" />
                          </a>
                        ))}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
          </RevealOnScroll>
        )}

        {/* Peer-Reviewed PubMed Literature Grid */}
        {filteredPapers.length > 0 && (
          <RevealOnScroll delayMs={140}>
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#242933]">
              <BookOpen className="h-3.5 w-3.5 text-[#111318]" aria-hidden="true" />
              Peer-Reviewed PubMed Literature ({filteredPapers.length})
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredPapers.map((paper) => {
                const paperCat = PAPER_CATEGORY_MAP[paper.key] ?? "vape_tox";
                const pillWash = CATEGORY_WASH_BY_KEY[paperCat];
                return (
                  <article
                    key={paper.key}
                    className="morpho-glass btn-tactile rounded-2xl p-5 flex flex-col justify-between gap-3.5"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <a
                          href={`https://pubmed.ncbi.nlm.nih.gov/${paper.pmid}/`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full border border-[#15181E]/12 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#111318] transition-colors hover:border-[#111318]/40"
                          style={{ backgroundColor: pillWash }}
                        >
                          PMID:{paper.pmid}
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                        <span className="font-mono text-[11.5px] font-medium text-[#4E5563]">
                          {paper.journal} · {paper.year}
                        </span>
                      </div>

                      <div className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#4E5563]">
                        {paper.topic}
                      </div>

                      <h3 className="font-serif text-[17.5px] sm:text-[18.5px] font-bold leading-snug text-[#111318]">
                        {paper.title}
                      </h3>

                      <p className="text-[11.5px] font-mono font-medium text-[#4E5563]">
                        {paper.authors.join(", ")}
                      </p>

                      <p className="text-[14px] sm:text-[14.5px] leading-relaxed text-[#242933]">
                        {paper.verified_findings}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-2.5 border-t border-[#15181E]/10 font-mono text-[11.5px]">
                      <a
                        href={`https://pubmed.ncbi.nlm.nih.gov/${paper.pmid}/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#111318] hover:underline"
                      >
                        PubMed
                        <ExternalLink className="h-3 w-3 text-[#4E5563]" aria-hidden="true" />
                      </a>
                      <a
                        href={paper.doi_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#242933] hover:text-[#111318] hover:underline"
                      >
                        DOI
                        <ExternalLink className="h-3 w-3 text-[#4E5563]" aria-hidden="true" />
                      </a>
                      {paper.openalex_id && (
                        <a
                          href={paper.openalex_id}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[#242933] hover:text-[#111318] hover:underline"
                        >
                          OpenAlex
                          <ExternalLink className="h-3 w-3 text-[#4E5563]" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
          </RevealOnScroll>
        )}

        {totalVisible === 0 && (
          <div className="morpho-glass rounded-2xl p-8 text-center space-y-2">
            <p className="font-serif text-lg font-bold text-[#111318]">
              No matching records for &ldquo;{query}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory("all");
                setQuery("");
              }}
              className="font-mono text-xs font-semibold text-[#111318] underline cursor-pointer"
            >
              Reset filter to All (23)
            </button>
          </div>
        )}

        {/* Full-Width NCBI PubMed & OpenAlex Attribution Notice */}
        <RevealOnScroll delayMs={70}>
        <div className="pt-2">
          <div className="w-full morpho-glass-pastel case-wash-lavender rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-2.5 max-w-3xl">
              <div className="flex items-center gap-2.5 text-[#111318]">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#15181E]/10 bg-[#E0D8F5] text-[#111318]">
                  <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                </span>
                <h3 className="font-serif text-[17.5px] sm:text-[18.5px] font-bold text-[#111318]">
                  NCBI PubMed &amp; OpenAlex Attribution Notice
                </h3>
              </div>
              <p className="text-[14px] sm:text-[14.5px] leading-relaxed text-[#242933]">
                Bibliographic metadata and PMID citations are retrieved and cross-verified in
                compliance with NLM/NCBI PubMed policies and OpenAlex open metadata documentation.
                CLEAR is an educational and research synthesis resource and does not provide
                clinical diagnosis.
              </p>
            </div>

            <div className="flex flex-wrap shrink-0 gap-2.5 font-mono text-xs font-semibold">
              <a
                href="https://pubmed.ncbi.nlm.nih.gov/disclaimer/"
                target="_blank"
                rel="noopener noreferrer"
                className="morpho-glass-pill btn-tactile inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[#111318]"
              >
                PubMed Disclaimer
                <ExternalLink className="h-3 w-3 text-[#242933]" aria-hidden="true" />
              </a>
              <a
                href="https://www.ncbi.nlm.nih.gov/home/about/policies/"
                target="_blank"
                rel="noopener noreferrer"
                className="morpho-glass-pill btn-tactile inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[#111318]"
              >
                NCBI Policies
                <ExternalLink className="h-3 w-3 text-[#242933]" aria-hidden="true" />
              </a>
              <a
                href={ATTRIBUTION_NOTICES.openalex}
                target="_blank"
                rel="noopener noreferrer"
                className="morpho-glass-pill btn-tactile inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[#111318]"
              >
                OpenAlex Help
                <ExternalLink className="h-3 w-3 text-[#242933]" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
        </RevealOnScroll>

        {/* Quiet Nature-style Figure Note */}
        <p className="border-t border-[#15181E]/10 pt-3.5 text-[14px] leading-relaxed text-[#242933]">
          <span className="font-bold text-[#111318]">Fig. 6 |</span> Bibliography compiled and
          verified against NCBI PubMed E-utilities, OpenAlex, Statistics Canada CTNS (2019–2022),
          Health Canada Cross-Canada Radon Survey (2012), Canadian Cancer Statistics (2023), and
          U.S. EPA IRIS.
        </p>
      </div>
    </section>
  );
}
