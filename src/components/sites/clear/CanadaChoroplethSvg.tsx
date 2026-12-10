"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ZoomOut } from "lucide-react";
import {
  HEADLINE_METRICS,
  PROVINCIAL_DATA,
  type ProvincialDatum,
} from "@/data/clear-verified-data";

export type ChoroplethMode = "radon" | "ctns_youth";
type RegionKey = "full" | "atlantic" | "central" | "west" | "north";
type ViewBoxTuple = [number, number, number, number];
type CameraTarget =
  | { kind: "full" }
  | { kind: "region"; region: Exclude<RegionKey, "full"> }
  | { kind: "province"; code: string };

interface CanadaChoroplethSvgProps {
  selectedCode?: string;
  onSelectProvince?: (province: ProvincialDatum) => void;
}

const TERRITORY_CODES = new Set(["YT", "NT", "NU"]);
const FULL_VIEWBOX: ViewBoxTuple = [25, 25, 655, 555];
const NATIONAL_RADON_AVG = HEADLINE_METRICS.canada_radon_homes_above_200_bq_pct; // 6.9%
const NATIONAL_YOUTH_VAPING_AVG = HEADLINE_METRICS.ctns_2022_youth_15_19_vaping_pct; // 13.6%
const NATIONAL_ASIR_AVG = HEADLINE_METRICS.ccs_2023_canada_excl_qc_lung_asir; // 58.9 (CCS 2023 Table 1.2 Canada excl. QC)

const REGION_PRESETS: {
  key: RegionKey;
  label: string;
  codes: string[] | null;
}[] = [
  { key: "full", label: "Full Canada", codes: null },
  { key: "atlantic", label: "Atlantic", codes: ["NB", "NS", "PE", "NL"] },
  { key: "central", label: "Central", codes: ["ON", "QC"] },
  { key: "west", label: "West", codes: ["BC", "AB", "SK", "MB"] },
  { key: "north", label: "North", codes: ["YT", "NT", "NU"] },
];

function parsePathBounds(pathD: string): [number, number, number, number] {
  const nums = pathD.match(/[-+]?\d*\.?\d+/g);
  if (!nums || nums.length < 2) return [25, 25, 680, 580];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i + 1 < nums.length; i += 2) {
    const x = parseFloat(nums[i]);
    const y = parseFloat(nums[i + 1]);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return [minX, minY, maxX, maxY];
}

function computeTargetViewBox(bounds: [number, number, number, number]): ViewBoxTuple {
  const [minX, minY, maxX, maxY] = bounds;
  const rawW = Math.max(1, maxX - minX);
  const rawH = Math.max(1, maxY - minY);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  const paddedW = rawW * 1.35;
  const paddedH = rawH * 1.35;

  let w = Math.max(160, paddedW);
  let h = Math.max(130, paddedH);
  const targetAspect = FULL_VIEWBOX[2] / FULL_VIEWBOX[3];

  if (w / h < targetAspect) {
    w = h * targetAspect;
  } else {
    h = w / targetAspect;
  }

  if (w > FULL_VIEWBOX[2] || h > FULL_VIEWBOX[3]) {
    w = FULL_VIEWBOX[2];
    h = FULL_VIEWBOX[3];
  }

  const vx = Math.max(25, Math.min(680 - w, cx - w / 2));
  const vy = Math.max(25, Math.min(580 - h, cy - h / 2));
  return [vx, vy, w, h];
}

// Cohesive Nature sequential pastel palette:
// Warm Ivory (#EAE5DA) -> Mist Teal (#B6DDE0) -> Dusty Periwinkle (#9FAEE8) -> Blush Rose (#DD9BB1)
function getRadonFill(pct: number): string {
  if (pct >= 15.0) return "#DD9BB1";
  if (pct >= 10.0) return "#9FAEE8";
  if (pct >= 5.0) return "#B6DDE0";
  return "#EAE5DA";
}

function getCtnsYouthFill(prov: ProvincialDatum): string {
  if (TERRITORY_CODES.has(prov.code) || prov.vaping_15_19_pct === null) {
    return "url(#clear-ctns-hatch)";
  }
  const v = prov.vaping_15_19_pct;
  if (v >= 20.0) return "#DD9BB1";
  if (v >= 16.0) return "#9FAEE8";
  if (v >= 13.0) return "#B6DDE0";
  return "#EAE5DA";
}

function formatAsirDisplay(prov: ProvincialDatum): string {
  if (prov.lung_cancer_asir_per_100k !== null) {
    return `${prov.lung_cancer_asir_per_100k.toFixed(1)} per 100k`;
  }
  if (prov.code === "QC") {
    return "Omitted (CCS Table 1.4)";
  }
  return "Omitted (small counts)";
}

function formatCtns15_19(prov: ProvincialDatum): string {
  if (TERRITORY_CODES.has(prov.code) || prov.vaping_15_19_pct === null) {
    return "Not sampled (CTNS)";
  }
  return `${prov.vaping_15_19_pct.toFixed(1)}%`;
}

function getLabelPlacement(
  prov: ProvincialDatum,
  labelScale: number
): {
  tx: number;
  ty: number;
  hasLeader: boolean;
} {
  if (prov.code === "PE") {
    return {
      tx: prov.labelX + 24 * labelScale,
      ty: prov.labelY - 12 * labelScale,
      hasLeader: true,
    };
  }
  if (prov.code === "NS") {
    return {
      tx: prov.labelX + 24 * labelScale,
      ty: prov.labelY + 12 * labelScale,
      hasLeader: true,
    };
  }
  if (prov.code === "NB") {
    return {
      tx: prov.labelX - 5 * labelScale,
      ty: prov.labelY + 2 * labelScale,
      hasLeader: false,
    };
  }
  return { tx: prov.labelX, ty: prov.labelY, hasLeader: false };
}

const EXTRUSION_LAYERS = [
  { dy: 7, fill: "#B8B1A5", stroke: "rgba(21, 24, 30, 0.14)" },
  { dy: 4.5, fill: "#C8C1B6", stroke: "rgba(21, 24, 30, 0.11)" },
  { dy: 2.2, fill: "#D7D1C7", stroke: "rgba(21, 24, 30, 0.08)" },
] as const;

export function CanadaChoroplethSvg({
  selectedCode: controlledCode,
  onSelectProvince,
}: CanadaChoroplethSvgProps) {
  const [internalCode, setInternalCode] = useState<string>("NB");
  const [hoveredCode, setHoveredCode] = useState<string | null>(null);
  const [mode, setMode] = useState<ChoroplethMode>("radon");
  const [cameraTarget, setCameraTarget] = useState<CameraTarget>({ kind: "full" });
  const [viewBox, setViewBox] = useState<ViewBoxTuple>(FULL_VIEWBOX);

  const currentViewBoxRef = useRef<ViewBoxTuple>(FULL_VIEWBOX);

  const activeCode = controlledCode ?? internalCode;

  const { provinceMap, boundsMap } = useMemo(() => {
    const pMap = new Map<string, ProvincialDatum>();
    const bMap = new Map<string, [number, number, number, number]>();
    PROVINCIAL_DATA.forEach((p) => {
      pMap.set(p.code, p);
      bMap.set(p.code, parsePathBounds(p.pathD));
    });
    return { provinceMap: pMap, boundsMap: bMap };
  }, []);

  const targetViewBox = useMemo<ViewBoxTuple>(() => {
    if (cameraTarget.kind === "full") {
      return FULL_VIEWBOX;
    }
    if (cameraTarget.kind === "province") {
      const b = boundsMap.get(cameraTarget.code);
      return b ? computeTargetViewBox(b) : FULL_VIEWBOX;
    }
    const preset = REGION_PRESETS.find((r) => r.key === cameraTarget.region);
    if (!preset?.codes) return FULL_VIEWBOX;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const code of preset.codes) {
      const b = boundsMap.get(code);
      if (!b) continue;
      if (b[0] < minX) minX = b[0];
      if (b[1] < minY) minY = b[1];
      if (b[2] > maxX) maxX = b[2];
      if (b[3] > maxY) maxY = b[3];
    }
    return Number.isFinite(minX) ? computeTargetViewBox([minX, minY, maxX, maxY]) : FULL_VIEWBOX;
  }, [cameraTarget, boundsMap]);

  useEffect(() => {
    const from = currentViewBoxRef.current;
    const to = targetViewBox;

    const prefersReduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const durationMs = prefersReduced ? 0 : 480;
    const startTs = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const elapsed = now - startTs;
      const t = durationMs === 0 ? 1 : Math.min(1, elapsed / durationMs);
      const ease = 1 - Math.pow(1 - t, 3);
      const next: ViewBoxTuple = [
        from[0] + (to[0] - from[0]) * ease,
        from[1] + (to[1] - from[1]) * ease,
        from[2] + (to[2] - from[2]) * ease,
        from[3] + (to[3] - from[3]) * ease,
      ];
      currentViewBoxRef.current = next;
      setViewBox(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [targetViewBox]);

  const selectedProvince = provinceMap.get(activeCode) ?? PROVINCIAL_DATA[0];
  const inspectedProvince =
    (hoveredCode ? provinceMap.get(hoveredCode) : null) ?? selectedProvince;

  const handleSelectProvinceAndZoom = (prov: ProvincialDatum) => {
    if (controlledCode === undefined) {
      setInternalCode(prov.code);
    }
    onSelectProvince?.(prov);
    setCameraTarget({ kind: "province", code: prov.code });
  };

  const handleSelectRegion = (key: RegionKey) => {
    if (key === "full") {
      setCameraTarget({ kind: "full" });
      return;
    }
    setCameraTarget({ kind: "region", region: key });
    const preset = REGION_PRESETS.find((r) => r.key === key);
    if (preset?.codes && !preset.codes.includes(activeCode)) {
      const firstProv = provinceMap.get(preset.codes[0]);
      if (firstProv) {
        if (controlledCode === undefined) {
          setInternalCode(firstProv.code);
        }
        onSelectProvince?.(firstProv);
      }
    }
  };

  const zoomRatio = viewBox[2] / FULL_VIEWBOX[2];
  const labelScale = Math.max(0.32, Math.pow(zoomRatio, 0.72));
  const strokeScale = Math.max(0.36, Math.pow(zoomRatio, 0.78));
  const isZoomedIn = viewBox[2] < 650;

  const radonDelta = inspectedProvince.radon_homes_above_200_bq_pct - NATIONAL_RADON_AVG;
  const isTerrInspected =
    TERRITORY_CODES.has(inspectedProvince.code) || inspectedProvince.vaping_15_19_pct === null;
  const vapeDelta =
    !isTerrInspected && inspectedProvince.vaping_15_19_pct !== null
      ? inspectedProvince.vaping_15_19_pct - NATIONAL_YOUTH_VAPING_AVG
      : null;
  const asirDelta =
    inspectedProvince.lung_cancer_asir_per_100k !== null
      ? inspectedProvince.lung_cancer_asir_per_100k - NATIONAL_ASIR_AVG
      : null;

  const legendItems =
    mode === "radon"
      ? [
          { swatch: "#EAE5DA", label: "< 5.0%" },
          { swatch: "#B6DDE0", label: "5.0–9.9%" },
          { swatch: "#9FAEE8", label: "10.0–14.9%" },
          { swatch: "#DD9BB1", label: "≥ 15.0%" },
        ]
      : [
          { swatch: "#EAE5DA", label: "< 13.0%" },
          { swatch: "#B6DDE0", label: "13.0–15.9%" },
          { swatch: "#9FAEE8", label: "16.0–19.9%" },
          { swatch: "#DD9BB1", label: "≥ 20.0%" },
          { swatch: "hatch", label: "Not sampled (CTNS)" },
        ];

  return (
    <div className="flex flex-col gap-4">
      {/* Mode Switcher, Region Camera Presets & Frameless Legend */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div
            className="inline-flex flex-wrap gap-2"
            role="tablist"
            aria-label="Canadian Choropleth Layer Mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "radon"}
              onClick={() => setMode("radon")}
              className={`btn-tactile cursor-pointer rounded-full border px-4 py-1.5 text-[13.5px] font-semibold sm:text-[14px] ${
                mode === "radon"
                  ? "border-[#15181E]/25 bg-[#F3D5BC] text-[#111318]"
                  : "morpho-glass-pill text-[#242933] hover:border-[#15181E]/25 hover:text-[#111318]"
              }`}
            >
              Residential Radon (&gt;200 Bq/m³)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "ctns_youth"}
              onClick={() => setMode("ctns_youth")}
              className={`btn-tactile cursor-pointer rounded-full border px-4 py-1.5 text-[13.5px] font-semibold sm:text-[14px] ${
                mode === "ctns_youth"
                  ? "border-[#15181E]/25 bg-[#CBE9EC] text-[#111318]"
                  : "morpho-glass-pill text-[#242933] hover:border-[#15181E]/25 hover:text-[#111318]"
              }`}
            >
              Youth Vaping (15–19, CTNS 2022)
            </button>
          </div>

          {/* Region Camera Zoom Presets */}
          <div
            className="inline-flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Map camera region presets"
          >
            {REGION_PRESETS.map((preset) => {
              const active =
                (preset.key === "full" && cameraTarget.kind === "full") ||
                (cameraTarget.kind === "region" && cameraTarget.region === preset.key);
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => handleSelectRegion(preset.key)}
                  aria-pressed={active}
                  className={`btn-tactile cursor-pointer rounded-full border px-3 py-1 text-[12.5px] font-semibold sm:text-[13px] ${
                    active
                      ? "border-[#15181E]/30 bg-white text-[#111318]"
                      : "morpho-glass-pill text-[#242933] hover:border-[#15181E]/25 hover:text-[#111318]"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Frameless Nature Sequential Pastel Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-3.5">
            {legendItems.map((item) => (
              <div key={item.label} className="flex items-center gap-1.5">
                {item.swatch === "hatch" ? (
                  <span
                    aria-hidden="true"
                    className="inline-block h-3.5 w-3.5 rounded-[3px] border border-[#15181E]/25"
                    style={{
                      backgroundImage:
                        "repeating-linear-gradient(45deg, #F1EDE4 0 2px, #8E939E 2px 3.5px)",
                    }}
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="inline-block h-3.5 w-3.5 rounded-[3px] border border-[#15181E]/20"
                    style={{ backgroundColor: item.swatch }}
                  />
                )}
                <span className="font-mono text-[11.5px] font-medium text-[#242933]">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
          <span className="font-mono text-[11px] font-medium text-[#4E5563]">
            Click any province or region to zoom camera
          </span>
        </div>
      </div>

      {/* Full-Width Un-Squished 3D Extruded Isometric Relief Map Viewport */}
      <div className="pv-zoom-card morpho-glass relative overflow-hidden rounded-2xl p-3 sm:p-4">
        {isZoomedIn && (
          <button
            type="button"
            onClick={() => handleSelectRegion("full")}
            className="btn-tactile morpho-glass-pill absolute right-3 top-3 z-10 inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[12px] font-bold text-[#111318] sm:right-4 sm:top-4"
          >
            <ZoomOut className="h-3.5 w-3.5" />
            Zoom Out · Full Canada
          </button>
        )}

        <svg
          viewBox={viewBox.map((v) => v.toFixed(2)).join(" ")}
          className="block h-auto w-full select-none"
          role="img"
          aria-label="Interactive 3D-extruded relief map of 13 Canadian provinces and territories for residential radon and youth vaping prevalence"
        >
          <defs>
            <pattern
              id="clear-ctns-hatch"
              width="7"
              height="7"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="7" height="7" fill="#F1EDE4" />
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="7"
                stroke="#747A86"
                strokeWidth="1.5"
              />
            </pattern>

            <filter id="clear-prov-ambient" x="-12%" y="-12%" width="124%" height="128%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="6"
                floodColor="#15181E"
                floodOpacity="0.16"
              />
            </filter>

            <filter id="clear-prov-lift" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow
                dx="0"
                dy="7"
                stdDeviation="5"
                floodColor="#15181E"
                floodOpacity="0.24"
              />
            </filter>
          </defs>

          {/* Permanent 3D Extruded Prism Depth Walls (warm slate-taupe) */}
          <g filter="url(#clear-prov-ambient)" pointerEvents="none">
            {EXTRUSION_LAYERS.map((layer) => (
              <g key={layer.dy} transform={`translate(0, ${layer.dy * strokeScale})`}>
                {PROVINCIAL_DATA.map((prov) => (
                  <path
                    key={`wall-${layer.dy}-${prov.code}`}
                    d={prov.pathD}
                    fill={layer.fill}
                    stroke={layer.stroke}
                    strokeWidth={0.7 * strokeScale}
                    strokeLinejoin="round"
                  />
                ))}
              </g>
            ))}
          </g>

          {/* Interactive 13 Provincial & Territorial Surfaces */}
          <g>
            {PROVINCIAL_DATA.map((prov) => {
              const isSelected = prov.code === selectedProvince.code;
              const isHovered = prov.code === hoveredCode;
              const isElevated = isSelected || isHovered;
              const fill =
                mode === "radon"
                  ? getRadonFill(prov.radon_homes_above_200_bq_pct)
                  : getCtnsYouthFill(prov);

              const liftPx = isElevated ? -5 * strokeScale : 0;

              return (
                <g
                  key={prov.code}
                  style={{
                    transform: `translateY(${liftPx}px)`,
                    transition: "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                >
                  {isElevated && (
                    <path
                      d={prov.pathD}
                      transform={`translate(0, ${7 * strokeScale})`}
                      fill="#AFA89B"
                      stroke="rgba(21, 24, 30, 0.16)"
                      strokeWidth={0.8 * strokeScale}
                      pointerEvents="none"
                    />
                  )}
                  <path
                    d={prov.pathD}
                    data-code={prov.code}
                    tabIndex={0}
                    role="button"
                    aria-label={`${prov.name} (${prov.code}): Radon ${prov.radon_homes_above_200_bq_pct}%, Youth vaping 15–19 ${formatCtns15_19(prov)}`}
                    onClick={() => handleSelectProvinceAndZoom(prov)}
                    onMouseEnter={() => setHoveredCode(prov.code)}
                    onMouseLeave={() => setHoveredCode((c) => (c === prov.code ? null : c))}
                    onFocus={() => setHoveredCode(prov.code)}
                    onBlur={() => setHoveredCode((c) => (c === prov.code ? null : c))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleSelectProvinceAndZoom(prov);
                      }
                    }}
                    fill={fill}
                    stroke={
                      isSelected
                        ? "#15181E"
                        : isHovered
                        ? "#15181E"
                        : "rgba(21, 24, 30, 0.28)"
                    }
                    strokeWidth={(isSelected ? 1.85 : isHovered ? 1.4 : 0.85) * strokeScale}
                    strokeLinejoin="round"
                    filter={isElevated ? "url(#clear-prov-lift)" : undefined}
                    className="cursor-pointer outline-none"
                  />
                </g>
              );
            })}
          </g>

          {/* Crisp Zoom-Scaled Charcoal Jurisdiction Labels */}
          <g pointerEvents="none">
            {PROVINCIAL_DATA.map((prov) => {
              const isSelected = prov.code === selectedProvince.code;
              const isHovered = prov.code === hoveredCode;
              const isTerrCtns = mode === "ctns_youth" && TERRITORY_CODES.has(prov.code);
              const { tx, ty, hasLeader } = getLabelPlacement(prov, labelScale);
              const liftPx = isSelected || isHovered ? -5 * strokeScale : 0;

              const valueTag =
                mode === "radon"
                  ? `${prov.radon_homes_above_200_bq_pct.toFixed(1)}%`
                  : isTerrCtns
                  ? "N/S"
                  : prov.vaping_15_19_pct !== null
                  ? `${prov.vaping_15_19_pct.toFixed(1)}%`
                  : "N/S";

              return (
                <g
                  key={`label-${prov.code}`}
                  style={{
                    transform: `translateY(${liftPx}px)`,
                    transition: "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                >
                  {hasLeader && (
                    <>
                      <circle
                        cx={prov.labelX}
                        cy={prov.labelY}
                        r={2.1 * labelScale}
                        fill="#15181E"
                        opacity={0.8}
                      />
                      <line
                        x1={prov.labelX}
                        y1={prov.labelY}
                        x2={tx - 10 * labelScale}
                        y2={ty}
                        stroke="rgba(21, 24, 30, 0.45)"
                        strokeWidth={0.9 * labelScale}
                      />
                    </>
                  )}
                  <text
                    x={tx}
                    y={ty}
                    textAnchor="middle"
                    fill="#15181E"
                    fontSize={(isSelected ? 11.5 : 10) * labelScale}
                    fontWeight={isSelected ? "700" : "600"}
                    fontFamily="var(--font-jetbrains-mono), monospace"
                    style={{
                      paintOrder: "stroke",
                      stroke: "#F8F6F1",
                      strokeWidth: `${(3.2 * labelScale).toFixed(2)}px`,
                      strokeLinejoin: "round",
                    }}
                  >
                    {prov.code}
                  </text>
                  <text
                    x={tx}
                    y={ty + 11.5 * labelScale}
                    textAnchor="middle"
                    fill={isTerrCtns ? "#747A86" : "#15181E"}
                    fontSize={9 * labelScale}
                    fontWeight={isSelected ? "600" : "500"}
                    fontFamily="var(--font-jetbrains-mono), monospace"
                    style={{
                      paintOrder: "stroke",
                      stroke: "#F8F6F1",
                      strokeWidth: `${(2.8 * labelScale).toFixed(2)}px`,
                      strokeLinejoin: "round",
                    }}
                  >
                    {valueTag}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>

        {/* Bottom Viewport Readout Bar */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#15181E]/10 pt-2.5 font-mono text-[11.5px] font-medium text-[#4E5563]">
          <span>
            {hoveredCode
              ? `Inspecting ${inspectedProvince.name} (${inspectedProvince.code})`
              : `Selected: ${selectedProvince.name} (${selectedProvince.code})`}
          </span>
          <span>
            {mode === "ctns_youth"
              ? "YT/NT/NU: Not sampled (CTNS)"
              : `Canada average: ${NATIONAL_RADON_AVG.toFixed(1)}% > 200 Bq/m³`}
          </span>
        </div>
      </div>

      {/* 4-Column Horizontal Morphoglass Jurisdiction Inspector Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* Col 1: Jurisdiction, Code, Flavour Policy Badge & Brief Policy Note */}
        <div className="morpho-glass flex flex-col justify-between gap-2 rounded-xl p-3.5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4E5563]">
                Jurisdiction · {inspectedProvince.code}
              </span>
              <span className="morpho-glass-pill rounded-full px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#242933]">
                Age {inspectedProvince.min_legal_age}
              </span>
            </div>
            <h4 className="mt-1 font-serif text-[1.25rem] font-bold leading-tight text-[#111318]">
              {inspectedProvince.name}
            </h4>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="w-fit rounded-full bg-[#F1EDE4] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#242933]">
              {inspectedProvince.flavour_ban_type === "comprehensive"
                ? `Comprehensive Ban (${inspectedProvince.flavour_ban_year ?? ""})`
                : inspectedProvince.flavour_ban_type === "specialty_only"
                ? `Specialty Store Only (${inspectedProvince.flavour_ban_year ?? ""})`
                : "No Provincial Flavour Ban"}
            </span>
            <p className="text-[12.5px] leading-snug text-[#252A34]">
              {inspectedProvince.flavour_ban_scope}
            </p>
          </div>
        </div>

        {/* Col 2: Homes >200 Bq/m³ Radon + vs. 6.9% Canada avg Delta Badge */}
        <div className="morpho-glass flex flex-col justify-between gap-2 rounded-xl p-3.5">
          <div className="flex items-baseline justify-between gap-1.5">
            <span className="text-[12.5px] font-semibold text-[#242933]">
              Homes &gt;200 Bq/m³ Radon
            </span>
            <span className="font-mono text-[10px] font-medium text-[#4E5563]">
              HC-RADON
            </span>
          </div>

          <div className="flex items-center gap-2 font-sans text-xl font-bold tabular-nums text-[#111318]">
            <span
              className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
              style={{
                backgroundColor: getRadonFill(inspectedProvince.radon_homes_above_200_bq_pct),
              }}
            />
            {inspectedProvince.radon_homes_above_200_bq_pct.toFixed(1)}%
          </div>

          <div>
            <span
              className={`inline-block rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-semibold ${
                radonDelta > 0
                  ? "bg-[#F3D4DF] text-[#111318]"
                  : "bg-[#CDEADF] text-[#111318]"
              }`}
            >
              {radonDelta >= 0 ? "+" : ""}
              {radonDelta.toFixed(1)}% vs. {NATIONAL_RADON_AVG.toFixed(1)}% Canada avg
            </span>
          </div>
        </div>

        {/* Col 3: Youth Vaping (15–19, CTNS 2022) + vs. 13.6% Canada avg Delta Badge */}
        <div className="morpho-glass flex flex-col justify-between gap-2 rounded-xl p-3.5">
          <div className="flex items-baseline justify-between gap-1.5">
            <span className="text-[12.5px] font-semibold text-[#242933]">
              Youth Vaping (15–19)
            </span>
            <span className="font-mono text-[10px] font-medium text-[#4E5563]">
              CTNS 2022
            </span>
          </div>

          <div
            className={`font-sans text-xl font-bold tabular-nums ${
              isTerrInspected ? "text-[16px] text-[#4E5563]" : "text-[#111318]"
            }`}
          >
            {formatCtns15_19(inspectedProvince)}
          </div>

          <div className="flex flex-col gap-1">
            {vapeDelta !== null ? (
              <span
                className={`w-fit rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-semibold ${
                  vapeDelta > 0
                    ? "bg-[#F3D5BC] text-[#111318]"
                    : "bg-[#CBE9EC] text-[#111318]"
                }`}
              >
                {vapeDelta >= 0 ? "+" : ""}
                {vapeDelta.toFixed(1)}% vs. {NATIONAL_YOUTH_VAPING_AVG.toFixed(1)}% Canada avg
              </span>
            ) : (
              <span className="w-fit rounded-full bg-[#F1EDE4] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#4E5563]">
                Not sampled (CTNS)
              </span>
            )}
            <span className="font-mono text-[10.5px] text-[#4E5563]">
              {isTerrInspected
                ? "10-province CTNS scope"
                : `15+: ${inspectedProvince.vaping_15plus_pct?.toFixed(1)}% · 20–24: ${inspectedProvince.vaping_20_24_pct?.toFixed(1)}%`}
            </span>
          </div>
        </div>

        {/* Col 4: Lung Cancer ASIR (CCS 2023) + vs. 58.9 CCS CA excl. QC Delta Badge */}
        <div className="morpho-glass flex flex-col justify-between gap-2 rounded-xl p-3.5">
          <div className="flex items-baseline justify-between gap-1.5">
            <span className="text-[12.5px] font-semibold text-[#242933]">
              Lung Cancer ASIR
            </span>
            <span className="font-mono text-[10px] font-medium text-[#4E5563]">
              CCS 2023
            </span>
          </div>

          <div
            className={`font-sans text-xl font-bold tabular-nums ${
              asirDelta === null ? "text-[16px] text-[#4E5563]" : "text-[#111318]"
            }`}
          >
            {formatAsirDisplay(inspectedProvince)}
          </div>

          <div className="flex flex-col gap-1">
            {asirDelta !== null ? (
              <span
                className={`w-fit rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-semibold ${
                  asirDelta > 0
                    ? "bg-[#F3D4DF] text-[#111318]"
                    : "bg-[#CDEADF] text-[#111318]"
                }`}
              >
                {asirDelta >= 0 ? "+" : ""}
                {asirDelta.toFixed(1)} vs. {NATIONAL_ASIR_AVG.toFixed(1)} CCS CA excl. QC
              </span>
            ) : (
              <span className="w-fit rounded-full bg-[#F1EDE4] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#4E5563]">
                {inspectedProvince.code === "QC"
                  ? "Separate projection method"
                  : "Suppressed (small counts)"}
              </span>
            )}
            {inspectedProvince.lung_cancer_asir_male_per_100k != null &&
            inspectedProvince.lung_cancer_asir_female_per_100k != null ? (
              <span className="font-mono text-[10.5px] text-[#4E5563]">
                {inspectedProvince.lung_cancer_asir_male_per_100k.toFixed(1)} M ·{" "}
                {inspectedProvince.lung_cancer_asir_female_per_100k.toFixed(1)} F · CCS 2023 Table 1.4
              </span>
            ) : (
              <span className="font-mono text-[10.5px] text-[#4E5563]">
                Table 1.4 · 2011 std pop
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 13-Jurisdiction Quick-Select Pills */}
      <div
        className="flex flex-wrap items-center gap-1.5"
        aria-label="All 13 Canadian jurisdictions"
      >
        {PROVINCIAL_DATA.map((p) => {
          const isSelected = p.code === selectedProvince.code;
          return (
            <button
              key={p.code}
              type="button"
              onClick={() => handleSelectProvinceAndZoom(p)}
              className={`btn-tactile cursor-pointer rounded-md border px-2.5 py-1 font-mono text-[11.5px] font-semibold ${
                isSelected
                  ? "border-[#111318] bg-[#111318] text-[#F8F6F1]"
                  : "border-[#15181E]/14 bg-white/90 text-[#242933] hover:border-[#15181E]/35 hover:text-[#111318]"
              }`}
            >
              {p.code}
            </button>
          );
        })}
      </div>
    </div>
  );
}
