"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  CircleDot,
  GitBranch,
  Grid2x2,
  Layers,
  Map as MapIcon,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  CLEAR_AUTHOR,
  HEADLINE_METRICS,
  MYTH_MISSIONS,
  type MythMission,
} from "@/data/clear-verified-data";
import { withBasePath } from "@/lib/base-path";
import { CLEAR_GITHUB_URL, GitHubMark } from "./GitHubMark";
import {
  PointcloudEngine,
  type FrameRect,
  type HoverSample,
  type PointcloudManifest,
  type PointcloudPaletteItem,
  type PointcloudStateId,
  type ProjectedMark,
} from "./pointcloud-engine";

export type HeroStripeId =
  | "2d"
  | "3d"
  | "canada"
  | "multiexposure"
  | "myth"
  | "evidence";

type StripeTone =
  | "apricot"
  | "periwinkle"
  | "teal"
  | "rose"
  | "sage"
  | "lavender";

interface StripeConfig {
  id: HeroStripeId;
  tone: StripeTone;
  title: string;
  sentence: string;
  figNote: string;
  washHex: string;
  accentHex: string;
  washClass: string;
  isPanel: boolean;
}

const STRIPE_CONFIGS: StripeConfig[] = [
  {
    id: "2d",
    tone: "apricot",
    title: "3D Alveolar Acinus",
    sentence:
      "Seven clustered alveolar sacs trace how inhaled PM2.5 recruits IL-1β macrophages around pre-existing EGFR-mutant cells in people who have never smoked.",
    figNote:
      "Fig. 1 · Hill & Swanton, Nature 2023 (PMID:37020004) · 180 μm acinus",
    washHex: "#F3D5BC",
    accentHex: "#EAB68C",
    washClass: "case-wash-apricot",
    isPanel: false,
  },
  {
    id: "3d",
    tone: "periwinkle",
    title: "3D Airway Volume",
    sentence:
      "Overheated vape coils deposit acrolein and formaldehyde along the upper bronchi while ultrafine particles and radon alpha emitters reach terminal air sacs.",
    figNote:
      "Fig. 2 · Sleiman 2016 (PMID:27461870) · Darby 2005 (PMID:15613366)",
    washHex: "#D5DDF8",
    accentHex: "#A9B8EE",
    washClass: "case-wash-periwinkle",
    isPanel: false,
  },
  {
    id: "canada",
    tone: "teal",
    title: "Canada Radon & Vaping Map",
    sentence:
      "Thirteen rising provincial pillars on a 3D Canadian coastline compare high-radon homes (>200 Bq/m³) in NB (20.6%) and YT (19.6%) against youth vaping in NL (23.4%) and NS (21.7%).",
    figNote:
      "Fig. 3 · HC-RADON-2012 & StatCan CTNS 2022 (YT/NT/NU not sampled; QC omitted in CCS)",
    washHex: "#CBE9EC",
    accentHex: "#94D2D6",
    washClass: "case-wash-teal",
    isPanel: false,
  },
  {
    id: "multiexposure",
    tone: "rose",
    title: "Healthy vs. Vaping Airway",
    sentence:
      "Side-by-side 3D bronchial cross-sections contrast a wide-open 9.8 Hz healthy airway tube on the left against a swollen, constricted vaping and radon airway on the right.",
    figNote:
      "Fig. 4 · Durra 2025 (PMID:40604837) · Tommasi 2025 (PMID:39133188)",
    washHex: "#F3D4DF",
    accentHex: "#E6AEC0",
    washClass: "case-wash-rose",
    isPanel: false,
  },
  {
    id: "myth",
    tone: "sage",
    title: "Myth-Scanner",
    sentence:
      "Check six widely repeated claims about e-cigarette vapour, food-grade flavours, and never-smoker lung cancer against laboratory measurements.",
    figNote:
      "Table 1 · EPA IRIS Acrolein RfC · Sleiman 2016 · Olmedo 2018 · CTNS 2022",
    washHex: "#CDEADF",
    accentHex: "#9FD5BE",
    washClass: "case-wash-sage",
    isPanel: true,
  },
  {
    id: "evidence",
    tone: "lavender",
    title: "Research Index",
    sentence:
      "Navigate directly to the bronchial cinema, Canadian provincial radar, coil-heat toxicology model, recovery milestones, or verified literature vault.",
    figNote: "Index · Twelve pathways across CLEAR sections 2–5",
    washHex: "#E0D8F5",
    accentHex: "#C7B7EA",
    washClass: "case-wash-lavender",
    isPanel: true,
  },
];

interface JumpTile {
  id: string;
  tag: string;
  metric: string;
  title: string;
  detail: string;
  targetSection: string;
  workspaceTab?: "radar" | "oncology" | "surveillance";
  washClass: string;
  accentHex: string;
}

const JUMP_TILES: JumpTile[] = [
  {
    id: "cilia-dive",
    tag: "Airway Dynamics · Sec 2",
    metric: "9.8 → 5.6 Hz",
    title: "Bronchial Cilia Dive",
    detail: "240-cilia mucociliary sweep slowing under PG/VG and smoke.",
    targetSection: "simulator",
    washClass: "case-wash-periwinkle",
    accentHex: "#A9B8EE",
  },
  {
    id: "nic-salt-pk",
    tag: "Airway Dynamics · Sec 2",
    metric: "5.4 vs 3.0 ng/mL",
    title: "Nicotine-Salt PK Curve",
    detail: "Free-base vs 20 mg/mL Canada cap vs 40–50 mg/mL spike.",
    targetSection: "simulator",
    washClass: "case-wash-apricot",
    accentHex: "#EAB68C",
  },
  {
    id: "canada-radar",
    tag: "Exposure Atlas · Radar",
    metric: "NB 20.6% Radon",
    title: "13-Jurisdiction Map",
    detail: "Borderless 3D/2D Canada relief; YT/NT/NU not sampled in CTNS.",
    targetSection: "workspace",
    workspaceTab: "radar",
    washClass: "case-wash-teal",
    accentHex: "#94D2D6",
  },
  {
    id: "school-cohort",
    tag: "Exposure Atlas · Radar",
    metric: "13.6% / 63.1%",
    title: "1,000-Student Cohort",
    detail: "High-school dot matrix for youth vaping and fruit flavours.",
    targetSection: "workspace",
    workspaceTab: "radar",
    washClass: "case-wash-sage",
    accentHex: "#9FD5BE",
  },
  {
    id: "egfr-il1b",
    tag: "Exposure Atlas · LCINS",
    metric: "15–20% LCINS",
    title: "EGFR & IL-1β Cascade",
    detail: "PM2.5 macrophage promotion of pre-existing EGFR clones.",
    targetSection: "workspace",
    workspaceTab: "oncology",
    washClass: "case-wash-rose",
    accentHex: "#E6AEC0",
  },
  {
    id: "cpg-bridge",
    tag: "Exposure Atlas · LCINS",
    metric: "831 DMRs · 535 CpGs",
    title: "Epigenetic Bridge",
    detail: "Vaper vs smoker methylation overlaps in airway epithelium.",
    targetSection: "workspace",
    workspaceTab: "oncology",
    washClass: "case-wash-lavender",
    accentHex: "#C7B7EA",
  },
  {
    id: "two-hit-latency",
    tag: "Exposure Atlas · LCINS",
    metric: `${HEADLINE_METRICS.dual_user_lecr_per_100k.toFixed(1)} / 100k LECR`,
    title: "20-Yr Two-Hit Synergy",
    detail: "Combined youth vaping, residential radon, and smoking risk.",
    targetSection: "workspace",
    workspaceTab: "oncology",
    washClass: "case-wash-apricot",
    accentHex: "#EAB68C",
  },
  {
    id: "ctns-surge",
    tag: "Exposure Atlas · Surge",
    metric: "19.7% · OR 6.05",
    title: "CTNS 2019–2022 Surge",
    detail: "Young adults 20–24 past-30-day and 47.5% ever-vaped trend.",
    targetSection: "workspace",
    workspaceTab: "surveillance",
    washClass: "case-wash-teal",
    accentHex: "#94D2D6",
  },
  {
    id: "coil-dosimetry",
    tag: "Exposure Atlas · Surge",
    metric: "0.02 μg/m³ RfC",
    title: "Coil Heat & Acrolein",
    detail: "10 W–80 W carbonyl scaling against EPA non-cancer RfC.",
    targetSection: "workspace",
    workspaceTab: "surveillance",
    washClass: "case-wash-rose",
    accentHex: "#E6AEC0",
  },
  {
    id: "python-pipeline",
    tag: "Analysis Methods · Sec 4",
    metric: "Scripts 00–06",
    title: "Reproducible Python",
    detail: "Regenerate verified JSONs, 40k .bin clouds, and report.",
    targetSection: "extend",
    washClass: "case-wash-sage",
    accentHex: "#9FD5BE",
  },
  {
    id: "recovery-orb",
    tag: "Analysis Methods · Sec 4",
    metric: "24h → 12 wk",
    title: "3D Airway Healing",
    detail: "Ciliary recovery stages and <200 Bq/m³ radon mitigation.",
    targetSection: "extend",
    washClass: "case-wash-periwinkle",
    accentHex: "#A9B8EE",
  },
  {
    id: "citation-vault",
    tag: "Literature · Sec 5",
    metric: "19 PMIDs + 4",
    title: "Verified Literature Vault",
    detail: "Filterable PubMed studies, OpenAlex links, and BibTeX.",
    targetSection: "cite",
    washClass: "case-wash-lavender",
    accentHex: "#C7B7EA",
  },
];

type VerdictChoice = "myth" | "fact";

function pmidUrl(citation: string): string {
  const digits = citation.replace(/[^0-9]/g, "");
  return `https://pubmed.ncbi.nlm.nih.gov/${digits}/`;
}

function StripeIcon({ id }: { id: HeroStripeId }) {
  switch (id) {
    case "2d":
      return <CircleDot className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />;
    case "3d":
      return <GitBranch className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />;
    case "canada":
      return <MapIcon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />;
    case "multiexposure":
      return <Layers className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />;
    case "myth":
      return <ShieldCheck className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />;
    case "evidence":
      return <Grid2x2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />;
  }
}

function StripePeekSilhouette({
  id,
  accent,
}: {
  id: HeroStripeId;
  accent: string;
}) {
  if (id === "2d") {
    return (
      <svg viewBox="0 0 36 44" className="hx__peek h-10 w-8" aria-hidden="true">
        <circle cx="18" cy="14" r="7" fill="none" stroke={accent} strokeDasharray="2 3" strokeWidth="1.4" />
        <circle cx="11" cy="26" r="6" fill="none" stroke={accent} strokeDasharray="2 3" strokeWidth="1.4" />
        <circle cx="25" cy="26" r="6" fill="none" stroke={accent} strokeDasharray="2 3" strokeWidth="1.4" />
        <circle cx="18" cy="35" r="2.2" fill={accent} />
      </svg>
    );
  }
  if (id === "3d") {
    return (
      <svg viewBox="0 0 36 44" className="hx__peek h-10 w-8" aria-hidden="true">
        <path
          d="M18 5 V18 M18 18 L9 30 M18 18 L27 30 M9 30 L5 39 M9 30 L14 39 M27 30 L22 39 M27 30 L31 39"
          stroke={accent}
          strokeWidth="1.5"
          strokeDasharray="2 3"
          fill="none"
        />
        <circle cx="18" cy="18" r="2" fill={accent} />
      </svg>
    );
  }
  if (id === "canada") {
    return (
      <svg viewBox="0 0 36 44" className="hx__peek h-10 w-8" aria-hidden="true">
        <rect x="6" y="20" width="6" height="16" rx="1" fill="none" stroke={accent} strokeDasharray="2 2" strokeWidth="1.3" />
        <rect x="15" y="12" width="6" height="24" rx="1" fill="none" stroke={accent} strokeDasharray="2 2" strokeWidth="1.3" />
        <rect x="24" y="16" width="6" height="20" rx="1" fill="none" stroke={accent} strokeDasharray="2 2" strokeWidth="1.3" />
        <circle cx="18" cy="8" r="2" fill={accent} />
      </svg>
    );
  }
  if (id === "multiexposure") {
    return (
      <svg viewBox="0 0 36 44" className="hx__peek h-10 w-8" aria-hidden="true">
        <polygon points="8,14 28,14 24,20 4,20" fill="none" stroke={accent} strokeDasharray="2 2" strokeWidth="1.2" />
        <polygon points="10,22 30,22 26,28 6,28" fill="none" stroke={accent} strokeDasharray="2 2" strokeWidth="1.2" />
        <polygon points="12,30 32,30 28,36 8,36" fill="none" stroke={accent} strokeDasharray="2 2" strokeWidth="1.2" />
      </svg>
    );
  }
  if (id === "myth") {
    return (
      <svg viewBox="0 0 36 44" className="hx__peek h-10 w-8" aria-hidden="true">
        {[12, 22, 32].map((y) => (
          <g key={y}>
            <circle cx="10" cy={y} r="2" fill={accent} />
            <line x1="15" y1={y} x2="28" y2={y} stroke={accent} strokeDasharray="2 3" strokeWidth="1.4" />
          </g>
        ))}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 44" className="hx__peek h-10 w-8" aria-hidden="true">
      {[10, 20, 30].map((y) =>
        [10, 18, 26].map((x) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.7" fill={accent} />
        ))
      )}
    </svg>
  );
}

interface PlacedMark extends ProjectedMark {
  pillX: number;
  pillY: number;
  pillW: number;
  pillH: number;
  needsLeader: boolean;
}

const MARK_OFFSETS: readonly [number, number][] = [
  [0, -34],
  [0, 34],
  [-92, -48],
  [92, -48],
  [-92, 48],
  [92, 48],
  [0, -72],
  [0, 72],
  [-140, -24],
  [140, -24],
  [-140, 28],
  [140, 28],
  [-108, -86],
  [108, -86],
  [-108, 86],
  [108, 86],
];

function layoutMarkPills(
  marks: ProjectedMark[],
  width: number,
  height: number
): PlacedMark[] {
  const visibleMarks = marks.filter((m) => m.visible);
  if (visibleMarks.length === 0 || width < 160 || height < 120) return [];

  const isDesktop = width >= 720;
  const minY = 26;
  const maxY = Math.max(minY + 40, height - 26);
  const minX = isDesktop ? 104 : 76;
  const maxX = Math.max(minX + 30, width - (isDesktop ? 104 : 76));

  const placedBoxes: { left: number; right: number; top: number; bottom: number }[] =
    [];
  const results: PlacedMark[] = [];

  for (const mark of visibleMarks) {
    const estWidth = Math.min(212, Math.max(118, mark.label.length * 7.2 + 28));
    const estHeight = mark.label.length * 7.2 + 28 > 212 ? 38 : 28;
    const halfW = estWidth / 2;
    const halfH = estHeight / 2;

    let bestX = Math.max(minX, Math.min(maxX, mark.screenX));
    let bestY = Math.max(minY, Math.min(maxY, mark.screenY - 34));
    let bestOverlap = Number.POSITIVE_INFINITY;

    for (const [dx, dy] of MARK_OFFSETS) {
      const cx = Math.max(minX, Math.min(maxX, mark.screenX + dx));
      const cy = Math.max(minY, Math.min(maxY, mark.screenY + dy));
      const box = {
        left: cx - halfW - 6,
        right: cx + halfW + 6,
        top: cy - halfH - 5,
        bottom: cy + halfH + 5,
      };

      let overlap = 0;
      for (const other of placedBoxes) {
        const ox = Math.max(
          0,
          Math.min(box.right, other.right) - Math.max(box.left, other.left)
        );
        const oy = Math.max(
          0,
          Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top)
        );
        overlap += ox * oy;
      }

      for (const otherMark of visibleMarks) {
        if (
          otherMark.screenX >= box.left - 4 &&
          otherMark.screenX <= box.right + 4 &&
          otherMark.screenY >= box.top - 4 &&
          otherMark.screenY <= box.bottom + 4
        ) {
          overlap += 420;
        }
      }

      if (overlap === 0) {
        bestX = cx;
        bestY = cy;
        bestOverlap = 0;
        break;
      }
      if (overlap < bestOverlap) {
        bestOverlap = overlap;
        bestX = cx;
        bestY = cy;
      }
    }

    placedBoxes.push({
      left: bestX - halfW - 6,
      right: bestX + halfW + 6,
      top: bestY - halfH - 5,
      bottom: bestY + halfH + 5,
    });

    const dist = Math.hypot(bestX - mark.screenX, bestY - mark.screenY);
    results.push({
      ...mark,
      pillX: bestX,
      pillY: bestY,
      pillW: estWidth,
      pillH: estHeight,
      needsLeader: dist > 18,
    });
  }

  return results;
}

/**
 * CLEAR v7 Hero Section (#top):
 * Two-column Newsreader/SF Pro editorial header on warm alabaster (#F8F6F1)
 * above PointillViz's seamless 6-stripe color-field .hx__deck with a shared
 * full-deck WebGL2 canvas performing 740ms parabolic 3D wave-sweep flight.
 */
export function HeroDeck() {
  const deckRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeHeaderRef = useRef<HTMLDivElement | null>(null);
  const activeBottomRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PointcloudEngine | null>(null);
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });
  const pinchDistRef = useRef<number | null>(null);
  const prevIndexRef = useRef<number>(0);

  const [manifest, setManifest] = useState<PointcloudManifest | null>(null);
  const [activeStripe, setActiveStripe] = useState<HeroStripeId>("2d");
  const [revealFrom, setRevealFrom] = useState<"start" | "end">("end");
  const [paused, setPaused] = useState(false);
  const [marks, setMarks] = useState<ProjectedMark[]>([]);
  const [chamberSize, setChamberSize] = useState<{ w: number; h: number }>({
    w: 960,
    h: 460,
  });
  const [deckWidth, setDeckWidth] = useState<number>(1360);
  const [hoverSample, setHoverSample] = useState<HoverSample | null>(null);

  const [activeMythIdx, setActiveMythIdx] = useState(0);
  const [verdicts, setVerdicts] = useState<Record<number, VerdictChoice>>({});

  const activeIdx = useMemo(
    () => Math.max(0, STRIPE_CONFIGS.findIndex((s) => s.id === activeStripe)),
    [activeStripe]
  );
  const currentStripeConfig = STRIPE_CONFIGS[activeIdx] ?? STRIPE_CONFIGS[0];

  const activeWebglState: PointcloudStateId = currentStripeConfig.isPanel
    ? "2d"
    : (currentStripeConfig.id as PointcloudStateId);

  const activeStateMeta = manifest?.states[activeWebglState] ?? null;

  const placedMarks = useMemo(
    () => layoutMarkPills(marks, chamberSize.w, chamberSize.h),
    [marks, chamberSize.w, chamberSize.h]
  );

  // Compute active chamber rect relative to .hx__deck and feed PointcloudEngine
  const syncFrameRect = useCallback(() => {
    const deckEl = deckRef.current;
    if (!deckEl) return;
    const deckRect = deckEl.getBoundingClientRect();
    if (deckRect.width < 120 || deckRect.height < 120) return;

    setDeckWidth(deckRect.width);
    const isDesktop = deckRect.width >= 900;
    const closedWidth = 64;
    const left = isDesktop ? activeIdx * closedWidth : 0;
    const width = isDesktop
      ? Math.max(220, deckRect.width - (STRIPE_CONFIGS.length - 1) * closedWidth)
      : deckRect.width;

    const rawHeaderH = activeHeaderRef.current?.offsetHeight ?? 116;
    const headerH = isDesktop ? Math.min(200, Math.max(84, rawHeaderH)) : rawHeaderH;
    const rawBottomH = activeBottomRef.current?.offsetHeight ?? 68;
    const bottomH = isDesktop ? Math.min(140, Math.max(52, rawBottomH)) : rawBottomH;
    const top = headerH;
    const height = Math.max(200, deckRect.height - headerH - bottomH);

    const rect: FrameRect = { left, top, width, height };
    setChamberSize({ w: width, h: height });
    engineRef.current?.setFrameRect(rect, deckRect.width, deckRect.height);
  }, [activeIdx]);

  useEffect(() => {
    const raf = requestAnimationFrame(syncFrameRect);
    const deckEl = deckRef.current;
    if (!deckEl || typeof ResizeObserver === "undefined") {
      return () => cancelAnimationFrame(raf);
    }
    const obs = new ResizeObserver(syncFrameRect);
    obs.observe(deckEl);
    if (activeHeaderRef.current) obs.observe(activeHeaderRef.current);
    if (activeBottomRef.current) obs.observe(activeBottomRef.current);
    return () => {
      cancelAnimationFrame(raf);
      obs.disconnect();
    };
  }, [syncFrameRect, activeStripe]);

  // Boot manifest + full-deck PointcloudEngine
  useEffect(() => {
    let cancelled = false;

    fetch(withBasePath("/data/pointcloud/manifest.json"))
      .then((res) => {
        if (!res.ok) throw new Error(`Manifest HTTP ${res.status}`);
        return res.json() as Promise<PointcloudManifest>;
      })
      .then((loadedManifest) => {
        if (cancelled || !canvasRef.current) return;
        setManifest(loadedManifest);

        const engine = new PointcloudEngine({
          canvas: canvasRef.current,
          manifest: loadedManifest,
          initialState: "2d",
          onMarksUpdate: (projected) => {
            if (!cancelled) setMarks(projected);
          },
        });

        engineRef.current = engine;
        syncFrameRect();

        void engine.setState("2d").then(() => {
          if (!cancelled) {
            syncFrameRect();
            void engine.preloadAll();
          }
        });
      })
      .catch((err) => {
        console.error("Failed to initialize PointcloudEngine:", err);
      });

    return () => {
      cancelled = true;
      engineRef.current?.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync active stripe with PointcloudEngine morph & panel fade
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (currentStripeConfig.isPanel) {
      engine.setPanelMode(true);
    } else {
      engine.setPanelMode(false);
      void engine.setState(currentStripeConfig.id as PointcloudStateId);
    }
    syncFrameRect();
  }, [currentStripeConfig, syncFrameRect]);

  useEffect(() => {
    engineRef.current?.setPaused(paused);
  }, [paused]);

  const selectStripe = useCallback((id: HeroStripeId) => {
    const nextIdx = STRIPE_CONFIGS.findIndex((s) => s.id === id);
    setRevealFrom(nextIdx >= prevIndexRef.current ? "end" : "start");
    prevIndexRef.current = nextIdx;
    setActiveStripe(id);
    setHoverSample(null);
  }, []);

  const handleTogglePlayPause = useCallback(() => {
    setPaused((prev) => !prev);
  }, []);

  const handleResetView = useCallback(() => {
    engineRef.current?.resetView();
    setHoverSample(null);
  }, []);

  const handleScrollTo = (
    e: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string
  ) => {
    e.preventDefault();
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // Pointer orbit, micro-zoom & hover inspection on full-deck canvas
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (currentStripeConfig.isPanel) return;
    dragRef.current = { active: true, x: e.clientX, y: e.clientY };
    engineRef.current?.setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const engine = engineRef.current;
    if (!engine || currentStripeConfig.isPanel) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const deckX = e.clientX - rect.left;
    const deckY = e.clientY - rect.top;

    // Normalized pointer offset inside active chamber for subtle parallax + micro-zoom
    const isDesktop = rect.width >= 900;
    const chamberLeft = isDesktop ? activeIdx * 64 : 0;
    const chamberWidth = isDesktop
      ? Math.max(220, rect.width - (STRIPE_CONFIGS.length - 1) * 64)
      : rect.width;
    const normX = ((deckX - chamberLeft) / Math.max(1, chamberWidth)) * 2 - 1;
    const normY = (deckY / Math.max(1, rect.height)) * 2 - 1;
    engine.setHovered(true, normX, normY);

    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.x;
      const dy = e.clientY - dragRef.current.y;
      dragRef.current.x = e.clientX;
      dragRef.current.y = e.clientY;
      engine.nudgeRotation(dy * 0.0055, dx * 0.0065);
      setHoverSample(null);
      return;
    }

    setHoverSample(engine.lookupHover(deckX, deckY));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current.active) {
      dragRef.current.active = false;
      engineRef.current?.setDragging(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if already released
      }
    }
  };

  const handlePointerLeave = () => {
    setHoverSample(null);
    engineRef.current?.setHovered(false);
    if (!dragRef.current.active) {
      engineRef.current?.setDragging(false);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (!e.ctrlKey && !e.altKey) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.07 : 0.93;
    engineRef.current?.zoomBy(factor);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (pinchDistRef.current !== null && dist > 0) {
        const ratio = dist / pinchDistRef.current;
        engineRef.current?.zoomBy(Math.max(0.9, Math.min(1.1, ratio)));
      }
      pinchDistRef.current = dist;
    }
  };

  const handleTouchEnd = () => {
    pinchDistRef.current = null;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      engine.nudgeRotation(0, -0.12);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      engine.nudgeRotation(0, 0.12);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      engine.nudgeRotation(-0.1, 0);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      engine.nudgeRotation(0.1, 0);
    } else if (e.key >= "1" && e.key <= "6") {
      const idx = Number(e.key) - 1;
      const stripe = STRIPE_CONFIGS[idx];
      if (stripe) selectStripe(stripe.id);
    }
  };

  const handleJumpTile = (tile: JumpTile) => {
    if (tile.workspaceTab) {
      window.dispatchEvent(
        new CustomEvent("clear:workspace-tab", {
          detail: { tab: tile.workspaceTab },
        })
      );
    }
    const target = document.getElementById(tile.targetSection);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const activeMyth: MythMission =
    MYTH_MISSIONS[activeMythIdx] ?? MYTH_MISSIONS[0];
  const selectedVerdict = verdicts[activeMyth.id];
  const reviewedCount = Object.keys(verdicts).length;
  const correctMythCount = Object.values(verdicts).filter(
    (v) => v === "myth"
  ).length;

  const palette: PointcloudPaletteItem[] = activeStateMeta?.palette ?? [];
  const scaleLabel = activeStateMeta?.scaleLabel ?? "40,000 pts";

  return (
    <section
      id="top"
      aria-label="CLEAR PointillViz Hero Deck"
      onKeyDown={handleKeyDown}
      className="relative w-full bg-[#F8F6F1] text-[#15181E] pt-20 sm:pt-24 pb-8 sm:pb-12"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:pr-20">
        {/* Two-column PointillViz .hx__intro editorial header on warm alabaster */}
        <div className="hx__intro grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-end mb-6 sm:mb-7">
          <div className="lg:col-span-7">
            <div className="mb-2.5 inline-flex flex-wrap items-center gap-2 text-[13.5px] sm:text-[15px] font-semibold tracking-[-0.01em] text-[#1E232C]">
              <span className="font-mono text-[12px] sm:text-[12.5px] font-bold uppercase tracking-[0.08em] text-[#111318] rounded-full bg-[#EAB68C]/35 border border-[#111318]/12 px-2.5 py-0.5">
                Project CLEAR
              </span>
              <span className="text-[#111318] font-semibold">
                Canadian Landscape of E-cigarette Awareness &amp; Research
              </span>
            </div>
            <h1 className="font-serif font-bold tracking-[-0.026em] text-[#111318] max-sm:text-[2.1rem] sm:max-lg:text-[2.45rem] lg:max-xl:text-[2.15rem] xl:max-[1439px]:text-[2.68rem] min-[1440px]:text-[3.0rem] leading-[1.08]">
              How lungs respond to{" "}
              <br className="hidden sm:inline" />
              <span className="sm:whitespace-nowrap">vaping, radon, and polluted air</span>
            </h1>
            <div className="mt-4 flex flex-col items-start gap-2.5">
              <div className="flex flex-wrap xl:flex-nowrap items-center gap-2">
                <p className="inline-flex items-center gap-2 rounded-full morpho-glass-pill px-3.5 sm:px-4 py-1.5 max-sm:text-[13.5px] sm:max-xl:text-[14.5px] xl:max-[1439px]:text-[13.25px] min-[1440px]:text-[14.75px] font-semibold text-[#111318]">
                  <span
                    className="h-2 w-2 rounded-full bg-[#9FD5BE] ring-1 ring-[#111318]/20 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    {CLEAR_AUTHOR} · MSc in Interdisciplinary Oncology at UBC and BC Cancer Research Institute
                  </span>
                </p>
                <a
                  href={CLEAR_GITHUB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open Project CLEAR GitHub repository"
                  title="View Project CLEAR on GitHub (Willie548/Project-Clear)"
                  className="morpho-glass-pill btn-tactile inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#111318] hover:text-black"
                >
                  <GitHubMark className="h-[18px] w-[18px]" />
                </a>
              </div>
              <a
                href="https://www.glocalfoundation.ca/programs/canconnect-microgrants/"
                target="_blank"
                rel="noopener noreferrer"
                className="morpho-glass-pill btn-tactile inline-flex flex-wrap sm:flex-nowrap items-center gap-2.5 rounded-full px-4 py-1.5 text-[13px] sm:text-[14px] font-semibold text-[#111318]"
              >
                <Image
                  src={withBasePath("/images/glocal-logo.png")}
                  alt="GLOCAL Foundation of Canada"
                  width={1600}
                  height={375}
                  className="h-4 sm:h-4.5 w-auto object-contain shrink-0"
                />
                <span
                  className="h-3.5 w-px bg-[#111318]/15 shrink-0"
                  aria-hidden="true"
                />
                <span>Supported by GLOCAL CANConnect Micro-grant Program (2026–27)</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#111318]/70 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-start gap-4">
            <p className="text-[18.5px] sm:text-[20px] leading-[1.55] text-[#222730] font-normal">
              Six interactive views tracing{" "}
              <strong className="font-semibold text-[#111318]">
                aerosol chemistry
              </strong>
              ,{" "}
              <strong className="font-semibold text-[#111318]">
                ciliary clearance
              </strong>
              , and{" "}
              <strong className="font-semibold text-[#111318]">
                Canadian indoor radon
              </strong>{" "}
              across peer-reviewed toxicology and national surveys.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="#workspace"
                onClick={(e) => handleScrollTo(e, "workspace")}
                className="btn-tactile inline-flex items-center gap-2 rounded-full bg-[#111318] hover:bg-[#242933] px-5 py-2.5 text-[14.5px] font-semibold text-[#F8F6F1] transition-colors"
              >
                <span>Explore Exposure Atlas</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="#extend"
                onClick={(e) => handleScrollTo(e, "extend")}
                className="btn-tactile inline-flex items-center gap-2 rounded-full morpho-glass-pill hover:bg-white px-5 py-2.5 text-[14.5px] font-semibold text-[#111318] transition-colors"
              >
                <span>Analysis Methods</span>
              </a>
            </div>
          </div>
        </div>

        {/* Mobile <900px: Clean 2-col pastel pills without truncation */}
        <div className="mb-3 lg:hidden">
          <div
            role="tablist"
            aria-label="Hero visualization stripes"
            className="grid grid-cols-2 gap-2"
          >
            {STRIPE_CONFIGS.map((stripe) => {
              const isActive = stripe.id === activeStripe;
              return (
                <button
                  key={stripe.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => selectStripe(stripe.id)}
                  className={`morpho-glass-pastel btn-tactile ${stripe.washClass} flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-[13.5px] font-semibold text-[#111318] transition-all ${
                    isActive
                      ? "ring-2 ring-[#111318]/45 shadow-md"
                      : "opacity-88 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: stripe.washHex }}
                >
                  <span className="shrink-0 text-[#111318]/85">
                    <StripeIcon id={stripe.id} />
                  </span>
                  <span className="leading-snug">{stripe.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* PointillViz 6-Stripe Seamless Color-Field Deck */}
        <div
          ref={deckRef}
          className="hx__deck relative min-h-[560px] lg:h-[670px] xl:h-[710px]"
        >
          {/* Single Full-Deck WebGL2 / Canvas2D Surface */}
          <canvas
            ref={canvasRef}
            tabIndex={0}
            aria-label={`Interactive ${currentStripeConfig.title} 3D point cloud. Drag to orbit or use arrow keys.`}
            data-active-stripe={activeStripe}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={handlePointerLeave}
            onWheel={handleWheel}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className="absolute inset-0 z-10 block h-full w-full cursor-grab active:cursor-grabbing focus:outline-none"
          />

          {STRIPE_CONFIGS.map((stripe) => {
            const isActive = stripe.id === activeStripe;

            if (!isActive) {
              return (
                <div
                  key={stripe.id}
                  data-tone={stripe.tone}
                  data-active="false"
                  className="hx__col relative z-20 hidden lg:flex"
                >
                  <div className="hx__field">
                    <button
                      type="button"
                      onClick={() => selectStripe(stripe.id)}
                      aria-label={`Open ${stripe.title}`}
                      className="hx__tab focus:outline-none focus-visible:ring-2 focus-visible:ring-[#15181E]/40"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#15181E]/8 text-[#15181E]">
                        <StripeIcon id={stripe.id} />
                      </span>

                      <span
                        className="font-sans text-[1.125rem] font-semibold tracking-[0.01em] text-[#F8F6F1]/95 whitespace-nowrap"
                        style={{
                          writingMode: "vertical-rl",
                          transform: "rotate(180deg)",
                        }}
                      >
                        {stripe.title}
                      </span>

                      <StripePeekSilhouette
                        id={stripe.id}
                        accent={stripe.accentHex}
                      />
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={stripe.id}
                data-tone={stripe.tone}
                data-active="true"
                className={`hx__col is-active relative z-20 flex ${
                  stripe.isPanel ? "pointer-events-auto" : "pointer-events-none"
                }`}
              >
                <div
                  key={`panel-${stripe.id}`}
                  data-from={revealFrom}
                  style={{
                    minWidth:
                      deckWidth >= 900
                        ? `${Math.max(480, deckWidth - (STRIPE_CONFIGS.length - 1) * 64)}px`
                        : undefined,
                  }}
                  className={`hx__panel ${
                    stripe.isPanel ? "hx__field" : "bg-transparent"
                  }`}
                >
                  {/* Pastel Top Header Band with 1 Clean Title + 1 Human Sentence */}
                  <div
                    ref={activeHeaderRef}
                    className="pointer-events-auto relative z-20 px-5 sm:px-7 pt-5 pb-6"
                    style={{
                      background: stripe.isPanel
                        ? "transparent"
                        : `linear-gradient(180deg, ${stripe.washHex} 0%, ${stripe.washHex} 76%, rgba(14, 19, 32, 0) 100%)`,
                    }}
                  >
                    <h2 className="font-serif font-bold text-[1.95rem] sm:text-[2.35rem] tracking-[-0.02em] text-[#111318] leading-tight">
                      {stripe.title}
                    </h2>
                    <p className="mt-1.5 text-[16.5px] sm:text-[18px] font-medium leading-[1.45] text-[#1D222B] max-w-4xl">
                      {stripe.sentence}
                    </p>
                  </div>

                  {/* Middle Specimen Chamber or Interactive Panel */}
                  {!stripe.isPanel ? (
                    <div className="pv-reg-marks relative flex-1 min-h-[300px] sm:min-h-[340px] pointer-events-none overflow-hidden">
                      {/* Collision-Solved SVG Leader Pills */}
                      <svg
                        aria-hidden="true"
                        className="hidden sm:block absolute inset-0 h-full w-full"
                      >
                        {placedMarks.map((mark) =>
                          mark.needsLeader ? (
                            <line
                              key={`leader-${mark.label}`}
                              x1={mark.screenX}
                              y1={mark.screenY}
                              x2={mark.pillX}
                              y2={mark.pillY}
                              stroke={mark.color}
                              strokeOpacity={0.55}
                              strokeWidth={1}
                              strokeDasharray="2 2"
                            />
                          ) : null
                        )}
                      </svg>

                      {placedMarks.map((mark) => (
                        <React.Fragment key={mark.label}>
                          <span
                            className="absolute -translate-x-1/2 -translate-y-1/2 h-2 w-2 rounded-full ring-2 ring-[#0E1320]"
                            style={{
                              left: `${mark.screenX}px`,
                              top: `${mark.screenY}px`,
                              backgroundColor: mark.color,
                            }}
                          />
                          <span
                            className="hidden sm:inline-block absolute -translate-x-1/2 -translate-y-1/2 max-w-[212px] text-center rounded-lg morpho-glass-dark px-2.5 py-1 font-mono text-[12.5px] font-semibold leading-tight text-[#F8F6F1]"
                            style={{
                              left: `${mark.pillX}px`,
                              top: `${mark.pillY}px`,
                              borderColor: `${mark.color}88`,
                            }}
                          >
                            {mark.label}
                          </span>
                        </React.Fragment>
                      ))}

                      {/* Hover Particle Spatial Inspection Tooltip */}
                      {hoverSample && (
                        <div
                          className="absolute z-30 -translate-x-1/2 -translate-y-[115%] max-w-[250px] rounded-xl morpho-glass-dark px-3.5 py-2.5"
                          style={{
                            left: `${Math.max(125, Math.min(chamberSize.w - 125, hoverSample.screenX))}px`,
                            top: `${Math.max(72, hoverSample.screenY)}px`,
                          }}
                        >
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: hoverSample.color }}
                            />
                            <span className="font-mono text-[12.5px] font-semibold text-[#F8F6F1] truncate">
                              {hoverSample.label}
                            </span>
                          </div>
                          <p className="text-[12px] leading-snug text-[#F8F6F1]/85">
                            {hoverSample.paletteDetail}
                          </p>
                        </div>
                      )}
                    </div>
                  ) : stripe.id === "myth" ? (
                    <div className="pointer-events-auto flex-1 min-h-0 overflow-y-auto px-5 sm:px-7 pb-3 flex flex-col justify-center">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {MYTH_MISSIONS.map((m, idx) => {
                            const doneVerdict = verdicts[m.id];
                            const selected = idx === activeMythIdx;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => setActiveMythIdx(idx)}
                                className={`btn-tactile inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[12.5px] font-semibold transition-colors ${
                                  selected
                                    ? "border border-[#111318] bg-[#111318] text-[#F8F6F1]"
                                    : "morpho-glass-pill text-[#111318] hover:bg-white"
                                }`}
                              >
                                <span>Claim {m.id}</span>
                                {doneVerdict && (
                                  <CheckCircle2
                                    className={`h-3.5 w-3.5 ${
                                      doneVerdict === "myth"
                                        ? "text-[#9FD5BE]"
                                        : "text-[#EAB68C]"
                                    }`}
                                    aria-hidden="true"
                                  />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        <div className="morpho-glass-pill rounded-full px-3.5 py-1 font-mono text-[12px] font-semibold text-[#111318]">
                          {correctMythCount}/6 identified · {reviewedCount}/6 checked
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
                        {/* Claim Prompt Card */}
                        <div className="pv-zoom-card morpho-glass-pastel case-wash-sage lg:col-span-7 flex flex-col justify-between rounded-2xl p-4 sm:p-5 text-[#111318]">
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                              <span className="text-[12.5px] font-semibold text-[#242933]">
                                {activeMyth.anatomical_zone}
                              </span>
                              <span className="font-mono text-[11.5px] font-semibold text-[#4E5563]">
                                {activeMyth.title}
                              </span>
                            </div>
                            <p className="font-serif font-bold text-[1.35rem] sm:text-[1.55rem] text-[#111318] leading-snug">
                              &ldquo;{activeMyth.myth}&rdquo;
                            </p>
                          </div>

                          <div className="mt-4 pt-3 border-t border-[#111318]/10 flex flex-wrap items-center gap-2">
                            <span className="text-[12.5px] font-semibold text-[#242933] mr-1">
                              Your verdict:
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setVerdicts((prev) => ({
                                  ...prev,
                                  [activeMyth.id]: "myth",
                                }))
                              }
                              className={`btn-tactile inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-semibold transition-all ${
                                selectedVerdict === "myth"
                                  ? "border border-[#111318] bg-[#111318] text-[#F8F6F1]"
                                  : "morpho-glass-pill text-[#111318] hover:bg-[#CDEADF]/70"
                              }`}
                            >
                              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Myth (False)</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setVerdicts((prev) => ({
                                  ...prev,
                                  [activeMyth.id]: "fact",
                                }))
                              }
                              className={`btn-tactile inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-semibold transition-all ${
                                selectedVerdict === "fact"
                                  ? "border border-[#111318] bg-[#111318] text-[#F8F6F1]"
                                  : "morpho-glass-pill text-[#111318] hover:bg-[#F3D4DF]/70"
                              }`}
                            >
                              <span>Verified Fact</span>
                            </button>
                          </div>
                        </div>

                        {/* Evidence Readout Card */}
                        <div className="pv-zoom-card morpho-glass-pastel case-wash-apricot lg:col-span-5 flex flex-col justify-between rounded-2xl p-4 sm:p-5 text-[#111318]">
                          <div>
                            <div className="flex items-baseline justify-between gap-2 mb-2">
                              <span className="text-[12.5px] font-semibold text-[#242933]">
                                {selectedVerdict
                                  ? selectedVerdict === "myth"
                                    ? "Refuted by measurements"
                                    : "Counter-evidence benchmark"
                                  : "Measured benchmark"}
                              </span>
                              <span className="font-mono text-[1.05rem] font-bold text-[#111318]">
                                {activeMyth.measured_figure}{" "}
                                {activeMyth.measured_unit}
                              </span>
                            </div>
                            <p className="text-[14px] sm:text-[14.5px] leading-relaxed text-[#242933] font-medium">
                              {activeMyth.fact}
                            </p>
                            <p className="mt-2 font-mono text-[11.5px] font-semibold text-[#4E5563]">
                              {activeMyth.measured_label}
                            </p>
                          </div>

                          <div className="mt-3 pt-2.5 border-t border-[#111318]/10 flex flex-wrap items-center gap-1.5">
                            {activeMyth.citations.map((cit) => (
                              <a
                                key={cit}
                                href={pmidUrl(cit)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="morpho-glass-pill btn-tactile inline-flex items-center gap-1 rounded-full hover:bg-[#CDEADF] px-3 py-0.5 font-mono text-[11.5px] font-semibold text-[#111318] transition-colors"
                              >
                                <span>{cit}</span>
                                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                              </a>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Panel 06: 12-Tile Quick-Jump Research Index */
                    <div className="pointer-events-auto flex-1 min-h-0 overflow-y-auto px-5 sm:px-7 pb-3 flex flex-col justify-center">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        {JUMP_TILES.map((tile) => (
                          <button
                            key={tile.id}
                            type="button"
                            onClick={() => handleJumpTile(tile)}
                            className={`pv-zoom-card morpho-glass-pastel btn-tactile ${tile.washClass} group flex flex-col justify-between text-left rounded-xl p-3.5 text-[#111318]`}
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#242933]">
                                  <span
                                    className="h-2 w-2 rounded-full shrink-0"
                                    style={{ backgroundColor: tile.accentHex }}
                                  />
                                  {tile.tag}
                                </span>
                                <ArrowUpRight
                                  className="h-3.5 w-3.5 text-[#4E5563] group-hover:text-[#111318] transition-colors shrink-0"
                                  aria-hidden="true"
                                />
                              </div>
                              <h3 className="text-[14px] font-bold text-[#111318] leading-snug">
                                {tile.title}
                              </h3>
                              <p className="mt-1 text-[12px] text-[#242933] leading-snug">
                                {tile.detail}
                              </p>
                            </div>
                            <div className="mt-2 pt-1.5 border-t border-[#111318]/10 font-mono text-[11.5px] font-semibold text-[#111318]">
                              {tile.metric}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Restrained Bottom Strip */}
                  <div
                    ref={activeBottomRef}
                    className="pointer-events-auto relative z-20 morpho-glass-dark !rounded-none !border-x-0 !border-b-0 px-5 sm:px-7 py-3 text-[#F8F6F1]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleTogglePlayPause}
                          className="morpho-glass-dark btn-tactile inline-flex items-center gap-1.5 rounded-full hover:bg-white/18 px-3 py-1 text-[12.5px] font-semibold text-[#F8F6F1] transition-colors"
                          aria-label={paused ? "Play animation" : "Pause animation"}
                        >
                          {paused ? (
                            <>
                              <Play className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Play</span>
                            </>
                          ) : (
                            <>
                              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Pause</span>
                            </>
                          )}
                        </button>

                        {!stripe.isPanel && (
                          <>
                            <button
                              type="button"
                              onClick={handleResetView}
                              className="morpho-glass-dark btn-tactile inline-flex items-center gap-1.5 rounded-full hover:bg-white/18 px-3 py-1 text-[12.5px] font-semibold text-[#F8F6F1] transition-colors"
                              aria-label="Reset 3D view"
                            >
                              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Reset</span>
                            </button>
                            <span className="morpho-glass-dark rounded-full px-3 py-1 text-[12.5px] font-medium text-[#F8F6F1]/90">
                              Gentle 3D Motion · Drag to rotate
                            </span>
                          </>
                        )}
                      </div>

                      {!stripe.isPanel && (
                        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
                          {palette.map((item) => (
                            <span
                              key={item.name}
                              title={item.detail}
                              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#F8F6F1]/92"
                            >
                              <span
                                className="h-2.5 w-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: item.color }}
                              />
                              <span>{item.name}</span>
                            </span>
                          ))}
                        </div>
                      )}

                      {!stripe.isPanel && (
                        <div className="flex items-center gap-2 font-mono text-[12px] font-semibold text-[#F8F6F1]/85 shrink-0">
                          <span className="inline-block h-px w-8 bg-[#F8F6F1]/60" />
                          <span>{scaleLabel}</span>
                        </div>
                      )}
                    </div>

                    <p className="mt-1.5 text-[12.5px] font-medium text-[#F8F6F1]/78 leading-snug">
                      {stripe.figNote}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
