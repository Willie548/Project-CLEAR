"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, RotateCcw, ShieldAlert } from "lucide-react";
import { FigureLegendDisclosure } from "./BiomedicalCharts";
import { RevealOnScroll } from "./RevealOnScroll";

type RegimeKey = "clean" | "vape" | "dual";
type PkFormulationKey = "freebase20" | "salt20" | "salt40";

interface RegimeSpec {
  key: RegimeKey;
  pillLabel: string;
  hzLabel: string;
  ciliaHz: number;
  pkFocus: PkFormulationKey;
  alarmState: string;
  coughReflexPct: number;
  bendBias: number;
  ciliaAmp: number;
  ciliaLenScale: number;
  particleDensity: number;
  particleSpeed: number;
  crimsonMix: number;
  amberMix: number;
  alarmGlow: number;
  clearancePct: number;
  accentHex: string;
  washBg: string;
  phSummary: string;
}

const REGIMES: Record<RegimeKey, RegimeSpec> = {
  clean: {
    key: "clean",
    pillLabel: "Clean Air 9.8 Hz",
    hzLabel: "9.8 Hz",
    ciliaHz: 9.8,
    pkFocus: "freebase20",
    alarmState: "Normal Mucociliary Escalator (TRPA1 Intact)",
    coughReflexPct: 92,
    bendBias: 0.14,
    ciliaAmp: 0.36,
    ciliaLenScale: 1.0,
    particleDensity: 0.25,
    particleSpeed: 0.38,
    crimsonMix: 0.0,
    amberMix: 0.0,
    alarmGlow: 0.9,
    clearancePct: 100,
    accentHex: "#9FD5BE",
    washBg: "#CDEADF",
    phSummary: "Free-base challenge pH ~8.5 triggers immediate TRPA1 throat alarm",
  },
  vape: {
    key: "vape",
    pillLabel: "Vape Aerosol 5.6 Hz",
    hzLabel: "5.6 Hz",
    ciliaHz: 5.6,
    pkFocus: "salt20",
    alarmState: "Silent Alarm · Benzoic Acid Buffer (Ciliary Slowdown)",
    coughReflexPct: 18,
    bendBias: 0.52,
    ciliaAmp: 0.21,
    ciliaLenScale: 0.86,
    particleDensity: 0.82,
    particleSpeed: 0.68,
    crimsonMix: 0.0,
    amberMix: 1.0,
    alarmGlow: 0.22,
    clearancePct: 57,
    accentHex: "#EAB68C",
    washBg: "#F3D5BC",
    phSummary: "Canada 20 mg/mL salt cap (pH ~5.5) bypasses cough reflex; 1.8× Cmax",
  },
  dual: {
    key: "dual",
    pillLabel: "Dual / Heavy 3.1 Hz",
    hzLabel: "3.1 Hz",
    ciliaHz: 3.1,
    pkFocus: "salt40",
    alarmState: "Severe Ciliary Stasis · Acrolein Dynein Alkylation",
    coughReflexPct: 8,
    bendBias: 0.82,
    ciliaAmp: 0.1,
    ciliaLenScale: 0.7,
    particleDensity: 1.0,
    particleSpeed: 0.94,
    crimsonMix: 1.0,
    amberMix: 0.0,
    alarmGlow: 0.1,
    clearancePct: 32,
    accentHex: "#E6AEC0",
    washBg: "#F3D4DF",
    phSummary: "40–50 mg/mL salt (pH ~5.5) drives 12.0 ng/mL (4.0×) spike",
  },
};

interface PkCurveSpec {
  key: PkFormulationKey;
  label: string;
  shortLabel: string;
  phLabel: string;
  cmaxNgMl: number;
  tmaxMin: number;
  multiplierLabel: string;
  color: string;
  washBg: string;
  points: [number, number][];
}

// Anchored to Christen et al. 2024 (PMID: 38597729, n=20 crossover):
// Peak serum nicotine Cmax at 2.0-2.5 min: Free-base 20 mg/mL = 3.0 ng/mL,
// Nicotine salt 20 mg/mL = 5.4 ng/mL (1.8x), Nicotine salt 40 mg/mL = 12.0 ng/mL (4.0x).
const PK_CURVES: Record<PkFormulationKey, PkCurveSpec> = {
  freebase20: {
    key: "freebase20",
    label: "Free-base 20 mg/mL",
    shortLabel: "Free-base 20",
    phLabel: "pH ~8.5 (unprotonated)",
    cmaxNgMl: 3.0,
    tmaxMin: 2.5,
    multiplierLabel: "1.0× baseline",
    color: "#94D2D6",
    washBg: "#CBE9EC",
    points: [
      [0, 0.2],
      [1, 1.5],
      [2.5, 3.0],
      [5, 2.5],
      [10, 1.9],
      [15, 1.5],
      [20, 1.2],
      [25, 1.0],
      [30, 0.85],
    ],
  },
  salt20: {
    key: "salt20",
    label: "Nicotine Salt 20 mg/mL [Canada Cap]",
    shortLabel: "Salt 20 [CA Cap]",
    phLabel: "pH ~5.5 (benzoic buffered)",
    cmaxNgMl: 5.4,
    tmaxMin: 2.2,
    multiplierLabel: "1.8× Cmax",
    color: "#EAB68C",
    washBg: "#F3D5BC",
    points: [
      [0, 0.2],
      [1, 3.1],
      [2.2, 5.4],
      [5, 4.4],
      [10, 3.3],
      [15, 2.6],
      [20, 2.1],
      [25, 1.75],
      [30, 1.5],
    ],
  },
  salt40: {
    key: "salt40",
    label: "Nicotine Salt 40–50 mg/mL [US/Illicit]",
    shortLabel: "Salt 40–50 [US/Illicit]",
    phLabel: "pH ~5.5 (deep alveolar bolus)",
    cmaxNgMl: 12.0,
    tmaxMin: 2.0,
    multiplierLabel: "4.0× Cmax",
    color: "#E6AEC0",
    washBg: "#F3D4DF",
    points: [
      [0, 0.2],
      [1, 7.6],
      [2.0, 12.0],
      [5, 9.6],
      [10, 7.1],
      [15, 5.5],
      [20, 4.4],
      [25, 3.6],
      [30, 3.0],
    ],
  },
};

function interpolateCurve(points: [number, number][], tMin: number): number {
  if (tMin <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i += 1) {
    const [t0, y0] = points[i - 1];
    const [t1, y1] = points[i];
    if (tMin <= t1) {
      const frac = (tMin - t0) / (t1 - t0);
      return y0 + (y1 - y0) * frac;
    }
  }
  return points[points.length - 1][1];
}

function computeDesensitizationPct(concNgMl: number, tMin: number): number {
  if (tMin <= 0.1) return 4;
  const peakDrive = (concNgMl / (concNgMl + 2.6)) * 78;
  const kineticCarry = Math.min(18, tMin * 0.85) * Math.min(1, concNgMl / 3.0);
  return Math.min(96, Math.round(peakDrive + kineticCarry));
}

function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface CiliumNode {
  theta: number;
  z: number;
  phaseOffset: number;
  lenJitter: number;
}

interface AerosolParticle {
  theta: number;
  z: number;
  radialFrac: number;
  speedJitter: number;
  size: number;
  isHot: boolean;
}

const CILIA_COUNT = 240;
const PARTICLE_COUNT = 160;
const RING_COUNT = 20;
const RIB_COUNT = 14;

export function BronchialCinemaSection() {
  const [regimeKey, setRegimeKey] = useState<RegimeKey>("vape");
  const [pkFocus, setPkFocus] = useState<PkFormulationKey>("salt20");
  const [timeMin, setTimeMin] = useState<number>(2.5);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const stateRef = useRef<{
    regime: RegimeSpec;
    timeMin: number;
    isPaused: boolean;
    curHz: number;
    curBend: number;
    curAmp: number;
    curLenScale: number;
    curCrimson: number;
    curAmber: number;
    curAlarmGlow: number;
    curDensity: number;
  }>({
    regime: REGIMES.vape,
    timeMin: 2.5,
    isPaused: false,
    curHz: REGIMES.vape.ciliaHz,
    curBend: REGIMES.vape.bendBias,
    curAmp: REGIMES.vape.ciliaAmp,
    curLenScale: REGIMES.vape.ciliaLenScale,
    curCrimson: REGIMES.vape.crimsonMix,
    curAmber: REGIMES.vape.amberMix,
    curAlarmGlow: REGIMES.vape.alarmGlow,
    curDensity: REGIMES.vape.particleDensity,
  });

  const activeRegime = REGIMES[regimeKey];

  useEffect(() => {
    stateRef.current.regime = activeRegime;
    stateRef.current.timeMin = timeMin;
    stateRef.current.isPaused = isPaused;
  }, [activeRegime, timeMin, isPaused]);

  const handleSelectRegime = (next: RegimeKey) => {
    setRegimeKey(next);
    setPkFocus(REGIMES[next].pkFocus);
  };

  const handleSelectPk = (pk: PkFormulationKey) => {
    setPkFocus(pk);
    if (pk === "freebase20") setRegimeKey("clean");
    else if (pk === "salt20") setRegimeKey("vape");
    else setRegimeKey("dual");
  };

  const handleReset = () => {
    setRegimeKey("vape");
    setPkFocus("salt20");
    setTimeMin(2.5);
    setIsPaused(false);
    pointerOffsetRef.current = { x: 0, y: 0 };
  };

  const geometry = useMemo(() => {
    const rng = createSeededRng(20260409);
    const cilia: CiliumNode[] = [];
    for (let i = 0; i < CILIA_COUNT; i += 1) {
      const band = Math.floor(i / 24);
      const slot = i % 24;
      const theta = (slot / 24) * Math.PI * 2 + (band % 2) * (Math.PI / 24) + (rng() - 0.5) * 0.09;
      const z = 0.08 + (band / 9.5) * 0.86 + (rng() - 0.5) * 0.03;
      cilia.push({
        theta,
        z,
        phaseOffset: theta * 1.4 + z * 8.5,
        lenJitter: 0.88 + rng() * 0.24,
      });
    }

    const particles: AerosolParticle[] = [];
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      particles.push({
        theta: rng() * Math.PI * 2,
        z: rng(),
        radialFrac: 0.14 + rng() * 0.68,
        speedJitter: 0.72 + rng() * 0.56,
        size: 1.4 + rng() * 2.4,
        isHot: rng() > 0.64,
      });
    }

    return { cilia, particles };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let lastTs = performance.now();
    let simTime = 0;

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, Math.round(rect.width));
      const h = Math.max(260, Math.round(rect.height));
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w, h };
    };

    let size = resizeCanvas();
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            size = resizeCanvas();
          })
        : null;
    if (ro) ro.observe(canvas);

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const s = stateRef.current;
      const target = s.regime;
      const blend = 1 - Math.exp(-dt * 7.5);
      s.curHz += (target.ciliaHz - s.curHz) * blend;
      s.curBend += (target.bendBias - s.curBend) * blend;
      s.curAmp += (target.ciliaAmp - s.curAmp) * blend;
      s.curLenScale += (target.ciliaLenScale - s.curLenScale) * blend;
      s.curCrimson += (target.crimsonMix - s.curCrimson) * blend;
      s.curAmber += (target.amberMix - s.curAmber) * blend;
      s.curAlarmGlow += (target.alarmGlow - s.curAlarmGlow) * blend;
      s.curDensity += (target.particleDensity - s.curDensity) * blend;

      if (!s.isPaused && !prefersReduced) {
        simTime += dt * 1.02;
      }

      const bolusBoost = s.timeMin <= 6 ? 1 + (1 - Math.abs(s.timeMin - 2.2) / 4) * 0.25 : 0.85;

      const { w, h } = size;
      const cx = w * 0.5 + pointerOffsetRef.current.x * 18;
      const cy = h * 0.5 + pointerOffsetRef.current.y * 14;
      const maxR = Math.min(w, h) * 0.585;

      // Deep velvet-slate specimen chamber (#0E1320)
      ctx.fillStyle = "#0E1320";
      ctx.fillRect(0, 0, w, h);

      // Restrained matte radial lumen atmosphere
      const bgGrad = ctx.createRadialGradient(cx, cy, maxR * 0.08, cx, cy, maxR * 1.15);
      const centerColor =
        s.curCrimson > 0.45
          ? "rgba(230, 174, 192, 0.14)"
          : s.curAmber > 0.25
          ? "rgba(234, 182, 140, 0.13)"
          : "rgba(159, 213, 190, 0.12)";
      bgGrad.addColorStop(0, centerColor);
      bgGrad.addColorStop(0.55, "rgba(20, 27, 45, 0.55)");
      bgGrad.addColorStop(1, "rgba(14, 19, 32, 0.96)");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      const project = (zNorm: number, theta: number, radialMul = 1.0) => {
        const depthScale = 1 / (1 + zNorm * 3.15);
        const r = maxR * depthScale * radialMul;
        const driftX = Math.sin(zNorm * 3.2 + simTime * 0.95) * 10 * zNorm;
        const driftY = Math.cos(zNorm * 2.5 + simTime * 0.78) * 6 * zNorm;
        return {
          x: cx + driftX + Math.cos(theta) * r,
          y: cy + driftY + Math.sin(theta) * r * 0.9,
          depthScale,
        };
      };

      // Longitudinal bronchial wall ribs in quiet slate-periwinkle
      ctx.lineWidth = 1;
      for (let rIdx = 0; rIdx < RIB_COUNT; rIdx += 1) {
        const theta = (rIdx / RIB_COUNT) * Math.PI * 2;
        const pNear = project(0.03, theta, 1.0);
        const pFar = project(0.98, theta, 1.0);
        ctx.strokeStyle = "rgba(169, 184, 238, 0.14)";
        ctx.beginPath();
        ctx.moveTo(pNear.x, pNear.y);
        ctx.lineTo(pFar.x, pFar.y);
        ctx.stroke();
      }

      // Concentric Weibel G4-G16 lumen rings (far -> near)
      for (let ring = RING_COUNT - 1; ring >= 0; ring -= 1) {
        const zNorm = ring / RING_COUNT;
        const p0 = project(zNorm, 0, 1.0);
        const pPi = project(zNorm, Math.PI, 1.0);
        const rx = Math.abs(p0.x - pPi.x) * 0.5;
        const ry = rx * 0.9;
        const ringCenterX = (p0.x + pPi.x) * 0.5;
        const ringCenterY = (p0.y + pPi.y) * 0.5;

        const isEntranceRing = ring <= 2;
        ctx.beginPath();
        ctx.ellipse(ringCenterX, ringCenterY, rx, ry, 0, 0, Math.PI * 2);
        if (isEntranceRing) {
          const alarmAlpha = 0.16 + s.curAlarmGlow * 0.36;
          ctx.strokeStyle =
            s.curAlarmGlow > 0.5
              ? `rgba(148, 210, 214, ${alarmAlpha.toFixed(3)})`
              : `rgba(234, 182, 140, ${(0.22 + s.curCrimson * 0.2).toFixed(3)})`;
          ctx.lineWidth = 1.5;
        } else {
          ctx.strokeStyle = `rgba(248, 246, 241, ${(0.16 * (1 - zNorm * 0.65)).toFixed(3)})`;
          ctx.lineWidth = 0.9;
        }
        ctx.stroke();
      }

      // Render 240 waving bronchial cilia filaments in harmonized pastels:
      // Misty Sage #9FD5BE (159,213,190) -> Pale Apricot #EAB68C (234,182,140) -> Blush Rose #E6AEC0 (230,174,192)
      const sageW = Math.max(0, 1 - s.curAmber - s.curCrimson);
      const sumW = sageW + s.curAmber + s.curCrimson || 1;
      const wS = sageW / sumW;
      const wA = s.curAmber / sumW;
      const wR = s.curCrimson / sumW;
      const rCol = Math.round(159 * wS + 234 * wA + 230 * wR);
      const gCol = Math.round(213 * wS + 182 * wA + 174 * wR);
      const bCol = Math.round(190 * wS + 140 * wA + 192 * wR);

      const ciliaSorted = [...geometry.cilia].sort((a, b) => b.z - a.z);
      const omega = (s.curHz / 3.2) * Math.PI * 2;
      for (let i = 0; i < ciliaSorted.length; i += 1) {
        const c = ciliaSorted[i];
        const base = project(c.z, c.theta, 1.0);
        const inwardAngle = c.theta + Math.PI;
        const wave = Math.sin(simTime * omega - c.phaseOffset);
        const strokeAngle =
          inwardAngle +
          s.curBend * 0.95 * Math.sin(c.theta + 0.6) +
          wave * s.curAmp * 1.45;

        const len = maxR * 0.16 * base.depthScale * s.curLenScale * c.lenJitter;
        const tipX = base.x + Math.cos(strokeAngle) * len;
        const tipY = base.y + Math.sin(strokeAngle) * len * 0.9;
        const ctrlX = base.x + Math.cos(inwardAngle) * (len * 0.55);
        const ctrlY = base.y + Math.sin(inwardAngle) * (len * 0.5);

        const alpha = 0.36 + (1 - c.z) * 0.56;
        ctx.strokeStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = Math.max(1.0, 2.2 * base.depthScale);
        ctx.beginPath();
        ctx.moveTo(base.x, base.y);
        ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
        ctx.stroke();

        // Warm ivory ciliary tip bead
        ctx.fillStyle = `rgba(248, 246, 241, ${(alpha * 0.72).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(tipX, tipY, Math.max(0.8, 1.4 * base.depthScale), 0, Math.PI * 2);
        ctx.fill();
      }

      // Render streaming inhaled aerosol particles (G4 -> G16) in matte pastel hues
      const activeParticles = Math.floor(PARTICLE_COUNT * Math.min(1, s.curDensity * bolusBoost));
      const pSpeed = target.particleSpeed;
      for (let i = 0; i < activeParticles; i += 1) {
        const p = geometry.particles[i];
        const zTravel = (p.z + simTime * pSpeed * 0.52 * p.speedJitter) % 1;
        const pos = project(zTravel, p.theta + simTime * 0.22 * p.speedJitter, p.radialFrac);
        const radius = Math.max(0.95, p.size * 1.15 * pos.depthScale);
        const alpha = (1 - zTravel * 0.7) * 0.82;

        if (p.isHot && s.curCrimson > 0.3) {
          ctx.fillStyle = `rgba(230, 174, 192, ${alpha.toFixed(3)})`;
        } else if (p.isHot) {
          ctx.fillStyle = `rgba(234, 182, 140, ${alpha.toFixed(3)})`;
        } else {
          ctx.fillStyle = `rgba(148, 210, 214, ${(alpha * 0.85).toFixed(3)})`;
        }

        ctx.beginPath();
        ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle central terminal bronchiole aperture glow
      const farCenter = project(0.98, 0, 0);
      const apertureGrad = ctx.createRadialGradient(
        farCenter.x,
        farCenter.y,
        2,
        farCenter.x,
        farCenter.y,
        maxR * 0.22
      );
      apertureGrad.addColorStop(0, "rgba(169, 184, 238, 0.22)");
      apertureGrad.addColorStop(1, "rgba(14, 19, 32, 0)");
      ctx.fillStyle = apertureGrad;
      ctx.beginPath();
      ctx.arc(farCenter.x, farCenter.y, maxR * 0.22, 0, Math.PI * 2);
      ctx.fill();

      rafId = window.requestAnimationFrame(drawFrame);
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
    };
  }, [geometry]);

  // SVG Pharmacokinetics Chart geometry (0-30 min, 0-13.5 ng/mL)
  const pkChart = useMemo(() => {
    const W = 620;
    const H = 310;
    const pad = { top: 24, right: 24, bottom: 44, left: 52 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const xOf = (t: number) => pad.left + (t / 30) * plotW;
    const yOf = (c: number) => pad.top + plotH - (c / 13.5) * plotH;

    const makePath = (pts: [number, number][]) =>
      pts
        .map(([t, c], idx) => `${idx === 0 ? "M" : "L"} ${xOf(t).toFixed(1)},${yOf(c).toFixed(1)}`)
        .join(" ");

    const makeArea = (pts: [number, number][]) => {
      const top = makePath(pts);
      const lastX = xOf(pts[pts.length - 1][0]).toFixed(1);
      const firstX = xOf(pts[0][0]).toFixed(1);
      const baseY = yOf(0).toFixed(1);
      return `${top} L ${lastX},${baseY} L ${firstX},${baseY} Z`;
    };

    return { W, H, pad, plotW, plotH, xOf, yOf, makePath, makeArea };
  }, []);

  const liveReadouts = useMemo(() => {
    const fb = interpolateCurve(PK_CURVES.freebase20.points, timeMin);
    const s20 = interpolateCurve(PK_CURVES.salt20.points, timeMin);
    const s40 = interpolateCurve(PK_CURVES.salt40.points, timeMin);
    const focusedConc = pkFocus === "freebase20" ? fb : pkFocus === "salt20" ? s20 : s40;
    const desensPct = computeDesensitizationPct(focusedConc, timeMin);
    return { fb, s20, s40, focusedConc, desensPct };
  }, [timeMin, pkFocus]);

  const focusedSpec = PK_CURVES[pkFocus];

  return (
    <section
      id="simulator"
      className="relative mx-auto w-full max-w-[1440px] px-4 py-16 sm:px-8 lg:py-24 lg:pr-20"
    >
      {/* Tier 1 + Tier 2: Full-Width Single-Line Headline, Lede & Controls Row Below */}
      <RevealOnScroll>
        <div className="mb-8 flex w-full flex-col items-start gap-3.5">
        <h2 className="w-full font-serif font-bold text-[1.95rem] sm:max-lg:text-[2.35rem] lg:max-xl:text-[2.05rem] xl:max-[1439px]:text-[2.45rem] min-[1440px]:text-[2.75rem] leading-[1.1] tracking-[-0.024em] text-[#111318] lg:whitespace-nowrap">
          Bronchial cilia slowdown &amp; nicotine-salt surge
        </h2>
        <p className="max-w-4xl text-[18.5px] leading-[1.55] text-[#222730] sm:text-[20px]">
          Benzoic acid lowers nicotine-salt pH so inhaled aerosol{" "}
          <strong className="font-semibold text-[#111318]">
            slips past the throat&apos;s cough reflex
          </strong>{" "}
          and slows the{" "}
          <strong className="font-semibold text-[#111318]">mucociliary escalator</strong> that
          sweeps particles out of the lungs.
        </p>

        {/* Controls Row Below Title/Subtitle: Interactive Regime Pills + Key Metric Pill */}
        <div className="flex w-full flex-wrap items-center justify-between gap-3 pt-1">
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Ciliary exposure regimes"
          >
            {(Object.keys(REGIMES) as RegimeKey[]).map((key) => {
              const item = REGIMES[key];
              const active = regimeKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectRegime(key)}
                  aria-pressed={active}
                  className={`btn-tactile cursor-pointer rounded-full px-4 py-2 text-[13.5px] font-semibold sm:text-[14px] ${
                    active
                      ? "morpho-glass-pill border border-[#15181E]/25 bg-white text-[#111318]"
                      : "morpho-glass-pill border border-[#15181E]/12 text-[#242933] hover:border-[#15181E]/25 hover:text-[#111318]"
                  }`}
                >
                  <span
                    className="mr-2 inline-block h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.accentHex }}
                  />
                  {item.pillLabel}
                </button>
              );
            })}
          </div>

          <span className="morpho-glass-pill inline-flex items-baseline rounded-full px-4 py-1.5 font-sans text-lg font-bold tabular-nums text-[#111318] sm:text-xl">
            9.8 → 3.1 Hz
          </span>
        </div>
      </div>
      </RevealOnScroll>

      {/* Main Cinema Stage Grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Card: 240-Cilia Velvet Specimen Tunnel (Fig. 2a) */}
        <RevealOnScroll className="lg:col-span-6 h-full" delayMs={70}>
        <article className="case-wash-sage morpho-glass-pastel flex h-full flex-col rounded-2xl p-5 sm:p-6">
          <div>
            {/* Tier 1 + Tier 2 inside Card */}
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <h3 className="font-serif text-[1.4rem] font-bold text-[#111318] sm:text-[1.6rem]">
                    Weibel G4–G16 airway tunnel
                  </h3>
                  <span className="font-sans text-lg font-bold tabular-nums text-[#111318] sm:text-xl">
                    {activeRegime.hzLabel}
                  </span>
                </div>
                <p className="mt-1.5 text-[15.5px] leading-relaxed text-[#252A34] sm:text-[16.5px]">
                  <strong className="font-semibold text-[#111318]">
                    {activeRegime.phSummary}
                  </strong>
                  .
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span
                  className="morpho-glass-pill rounded-full px-3 py-1 font-mono text-[12px] font-semibold tabular-nums text-[#111318]"
                  style={{ background: activeRegime.washBg }}
                >
                  {activeRegime.clearancePct}% clearance
                </span>
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  aria-label={isPaused ? "Resume cilia animation" : "Pause cilia animation"}
                  className="btn-tactile morpho-glass-pill flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#111318] hover:border-[#15181E]/30"
                >
                  {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Reset simulator view"
                  className="btn-tactile morpho-glass-pill flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#242933] hover:border-[#15181E]/30 hover:text-[#111318]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Tier 3: Velvet-Slate Specimen Chamber with 12px Corner Registration Hairlines & Hover Micro-Zoom */}
            <div
              className="pv-reg-marks pv-zoom-stage relative h-[340px] w-full overflow-hidden rounded-xl border border-[#15181E]/18 bg-[#0E1320] sm:h-[380px]"
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
                const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
                pointerOffsetRef.current = { x: nx, y: ny };
              }}
              onMouseLeave={() => {
                pointerOffsetRef.current = { x: 0, y: 0 };
              }}
            >
              <canvas
                ref={canvasRef}
                aria-label={`Interactive 240-cilia bronchial airway tunnel at ${activeRegime.hzLabel}`}
                className="block h-full w-full"
              />
              {/* Crisp Morphoglass Dark Specimen Overlay Readouts */}
              <div className="pointer-events-none absolute left-4 top-4 flex flex-col gap-2">
                <div className="morpho-glass-dark rounded-lg px-3 py-1.5 font-mono text-[12px] font-semibold text-[#F8F6F1] sm:text-[12.5px]">
                  {activeRegime.alarmState}
                </div>
                <div className="morpho-glass-dark w-fit rounded-lg px-3 py-1.5 font-mono text-[12px] font-medium text-[#E6E9F0] sm:text-[12.5px]">
                  TRPA1 Cough Reflex:{" "}
                  <span className="font-bold tabular-nums text-white">
                    {activeRegime.coughReflexPct}%
                  </span>
                </div>
              </div>
              <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                <span className="morpho-glass-dark rounded-lg px-3 py-1 font-mono text-[12px] font-medium text-[#E6E9F0]">
                  Move pointer to tilt lumen · t = {timeMin.toFixed(1)} min
                </span>
                <span className="morpho-glass-dark rounded-lg px-3 py-1 font-mono text-[12px] font-semibold text-[#F8F6F1]">
                  240 epithelial cilia
                </span>
              </div>
            </div>

            {/* 3-metric telemetry bar */}
            <div className="mt-4 grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-[#15181E]/10 bg-white/80 p-3.5">
                <div className="font-mono text-[11.5px] font-medium text-[#4E5563]">
                  Cilia Beat Freq
                </div>
                <div className="mt-1 flex items-center gap-2 font-sans text-lg font-bold tabular-nums text-[#111318]">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: activeRegime.accentHex }}
                  />
                  {activeRegime.hzLabel}
                </div>
              </div>
              <div className="rounded-xl border border-[#15181E]/10 bg-white/80 p-3.5">
                <div className="font-mono text-[11.5px] font-medium text-[#4E5563]">
                  Mucus Clearance
                </div>
                <div className="mt-1 font-sans text-lg font-bold tabular-nums text-[#111318]">
                  {activeRegime.clearancePct}%
                </div>
              </div>
              <div className="rounded-xl border border-[#15181E]/10 bg-white/80 p-3.5">
                <div className="font-mono text-[11.5px] font-medium text-[#4E5563]">
                  Youth Salt TNE-2
                </div>
                <div className="mt-1 font-sans text-lg font-bold tabular-nums text-[#111318]">
                  10.78 <span className="text-xs font-medium text-[#4E5563]">vs 2.72</span>
                </div>
              </div>
            </div>
          </div>

          {/* Tier 4: Quiet Nature Figure Legend */}
          <FigureLegendDisclosure
            figLabel="Fig. 2a |"
            caption="Simulated 240-filament mucociliary escalator inside Weibel generations G4–G16. Alkaline free-base vapour triggers immediate TRPA1 throat irritation, whereas benzoic-acid buffered salts reduce cough warning and expose cilia to acrolein."
            methods="Unflavoured PG:VG (30:70) + nicotine suppresses primary human airway ciliary beat frequency and alters ultrastructure (Durra et al., Respir Res 2025, PMID:40604837). Acrolein alkylates ciliary dynein (IARC Monographs Vol 128, PMID:33248467; U.S. EPA IRIS non-cancer RfC = 0.02 μg/m³). Youth salt urinary TNE-2: 10.78 vs 2.72 nmol/mg creatinine (Hammond et al., JAMA Netw Open 2025, n=364, P=.03, PMID:40072439)."
          />
        </article>
        </RevealOnScroll>

        {/* Right Card: Nicotine-Salt Pharmacokinetics Curve on Crisp Nature Paper (Fig. 2b) */}
        <RevealOnScroll className="lg:col-span-6 h-full" delayMs={140}>
        <article className="case-wash-apricot morpho-glass-pastel flex h-full flex-col rounded-2xl p-5 sm:p-6">
          <div>
            {/* Tier 1 + Tier 2 inside Card */}
            <div className="mb-3.5 flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <h3 className="font-serif text-[1.4rem] font-bold text-[#111318] sm:text-[1.6rem]">
                    Serum nicotine pharmacokinetics
                  </h3>
                  <span className="font-sans text-lg font-bold tabular-nums text-[#111318] sm:text-xl">
                    {focusedSpec.cmaxNgMl.toFixed(1)} ng/mL
                  </span>
                </div>
                <p className="mt-1.5 text-[15.5px] leading-relaxed text-[#252A34] sm:text-[16.5px]">
                  Peak arterial uptake arrives in{" "}
                  <strong className="font-semibold text-[#111318]">2.0–2.5 minutes</strong>,
                  delivering{" "}
                  <strong className="font-semibold text-[#111318]">1.8× to 4.0×</strong> higher
                  nicotine Cmax from salt formulations than free-base liquid.
                </p>
              </div>
              <span className="morpho-glass-pill shrink-0 rounded-full px-3 py-1 font-mono text-[11.5px] font-semibold text-[#4E5563]">
                0–30 min window
              </span>
            </div>

            {/* Formulation Toggle Pills (Frameless Legend + Focus Selector) */}
            <div className="mb-3.5 flex flex-wrap gap-2">
              {(Object.keys(PK_CURVES) as PkFormulationKey[]).map((key) => {
                const c = PK_CURVES[key];
                const isSelected = pkFocus === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectPk(key)}
                    className={`btn-tactile cursor-pointer rounded-full border px-3.5 py-1.5 text-left text-[13.5px] font-semibold sm:text-[14px] ${
                      isSelected
                        ? "border-[#15181E]/25 text-[#111318]"
                        : "morpho-glass-pill text-[#242933] hover:border-[#15181E]/25 hover:text-[#111318]"
                    }`}
                    style={isSelected ? { backgroundColor: c.washBg } : undefined}
                  >
                    <span
                      className="mr-2 inline-block h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: c.color }}
                    />
                    {c.shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Tier 3: Minimalist Nature SVG PK Chart (Left + Bottom Charcoal Axes Only, Zero Grid Clutter) */}
            <div className="pv-zoom-card morpho-glass w-full overflow-hidden rounded-xl p-2.5">
              <svg
                viewBox={`0 0 ${pkChart.W} ${pkChart.H}`}
                className="h-auto w-full"
                role="img"
                aria-label="Serum nicotine concentration curve from 0 to 30 minutes comparing free-base 20 mg/mL, nicotine salt 20 mg/mL Canada cap, and nicotine salt 40 to 50 mg/mL"
              >
                <defs>
                  <linearGradient id="pk-focus-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={focusedSpec.color} stopOpacity="0.34" />
                    <stop offset="100%" stopColor={focusedSpec.color} stopOpacity="0.03" />
                  </linearGradient>
                </defs>

                {/* Left & Bottom Dark Charcoal Spines Only */}
                <line
                  x1={pkChart.pad.left}
                  y1={pkChart.pad.top}
                  x2={pkChart.pad.left}
                  y2={pkChart.H - pkChart.pad.bottom}
                  stroke="#15181E"
                  strokeWidth="1.25"
                />
                <line
                  x1={pkChart.pad.left}
                  y1={pkChart.H - pkChart.pad.bottom}
                  x2={pkChart.W - pkChart.pad.right}
                  y2={pkChart.H - pkChart.pad.bottom}
                  stroke="#15181E"
                  strokeWidth="1.25"
                />

                {/* Y-axis ticks (no background grid lines) */}
                {[0, 3, 6, 9, 12].map((val) => {
                  const y = pkChart.yOf(val);
                  return (
                    <g key={val}>
                      <line
                        x1={pkChart.pad.left - 4}
                        y1={y}
                        x2={pkChart.pad.left}
                        y2={y}
                        stroke="#15181E"
                        strokeWidth="1.1"
                      />
                      <text
                        x={pkChart.pad.left - 8}
                        y={y + 4}
                        textAnchor="end"
                        fill="#484E5A"
                        fontSize="11"
                        fontFamily="var(--font-mono)"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                {/* X-axis ticks */}
                {[0, 2.5, 5, 10, 15, 20, 25, 30].map((t) => {
                  const x = pkChart.xOf(t);
                  return (
                    <g key={t}>
                      <line
                        x1={x}
                        y1={pkChart.H - pkChart.pad.bottom}
                        x2={x}
                        y2={pkChart.H - pkChart.pad.bottom + 4}
                        stroke="#15181E"
                        strokeWidth="1.1"
                      />
                      <text
                        x={x}
                        y={pkChart.H - pkChart.pad.bottom + 17}
                        textAnchor="middle"
                        fill="#484E5A"
                        fontSize="10.5"
                        fontFamily="var(--font-mono)"
                      >
                        {t}m
                      </text>
                    </g>
                  );
                })}

                {/* Axis Titles */}
                <text
                  x={14}
                  y={pkChart.pad.top + pkChart.plotH / 2}
                  textAnchor="middle"
                  fill="#15181E"
                  fontSize="11"
                  fontWeight="500"
                  fontFamily="var(--font-sans)"
                  transform={`rotate(-90 14 ${pkChart.pad.top + pkChart.plotH / 2})`}
                >
                  Serum Nicotine (ng/mL)
                </text>
                <text
                  x={pkChart.pad.left + pkChart.plotW / 2}
                  y={pkChart.H - 6}
                  textAnchor="middle"
                  fill="#15181E"
                  fontSize="11"
                  fontWeight="500"
                  fontFamily="var(--font-sans)"
                >
                  Time Post-Inhalation (0–30 min)
                </text>

                {/* Shaded pastel band under focused curve */}
                <path d={pkChart.makeArea(focusedSpec.points)} fill="url(#pk-focus-fill)" />

                {/* All 3 Pastel Curves */}
                {(Object.keys(PK_CURVES) as PkFormulationKey[]).map((key) => {
                  const curve = PK_CURVES[key];
                  const isFocused = key === pkFocus;
                  return (
                    <path
                      key={key}
                      d={pkChart.makePath(curve.points)}
                      fill="none"
                      stroke={curve.color}
                      strokeWidth={isFocused ? 3.2 : 2.1}
                      strokeOpacity={isFocused ? 1 : 0.72}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  );
                })}

                {/* Direct Cmax Callout Labels */}
                <text
                  x={pkChart.xOf(2.0) + 12}
                  y={pkChart.yOf(12.0) + 4}
                  fill="#15181E"
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="var(--font-mono)"
                >
                  12.0 ng/mL (4.0×)
                </text>
                <text
                  x={pkChart.xOf(2.2) + 14}
                  y={pkChart.yOf(5.4) - 6}
                  fill="#15181E"
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="var(--font-mono)"
                >
                  5.4 ng/mL (1.8×)
                </text>
                <text
                  x={pkChart.xOf(2.5) + 14}
                  y={pkChart.yOf(3.0) + 12}
                  fill="#484E5A"
                  fontSize="11"
                  fontWeight="500"
                  fontFamily="var(--font-mono)"
                >
                  3.0 ng/mL
                </text>

                {/* Interactive Time Scrubber Line */}
                <line
                  x1={pkChart.xOf(timeMin)}
                  y1={pkChart.pad.top}
                  x2={pkChart.xOf(timeMin)}
                  y2={pkChart.H - pkChart.pad.bottom}
                  stroke="#15181E"
                  strokeWidth="1.25"
                  strokeDasharray="4 3"
                  strokeOpacity="0.6"
                />

                {/* Live Dot on each curve at timeMin */}
                <circle
                  cx={pkChart.xOf(timeMin)}
                  cy={pkChart.yOf(liveReadouts.fb)}
                  r={pkFocus === "freebase20" ? 5.5 : 3.8}
                  fill="#94D2D6"
                  stroke="#15181E"
                  strokeWidth="1.4"
                />
                <circle
                  cx={pkChart.xOf(timeMin)}
                  cy={pkChart.yOf(liveReadouts.s20)}
                  r={pkFocus === "salt20" ? 5.5 : 3.8}
                  fill="#EAB68C"
                  stroke="#15181E"
                  strokeWidth="1.4"
                />
                <circle
                  cx={pkChart.xOf(timeMin)}
                  cy={pkChart.yOf(liveReadouts.s40)}
                  r={pkFocus === "salt40" ? 5.5 : 3.8}
                  fill="#E6AEC0"
                  stroke="#15181E"
                  strokeWidth="1.4"
                />
              </svg>
            </div>

            {/* Scrubbable Time Slider (0–30 min) + nAChR Desensitization */}
            <div className="mt-4 rounded-xl border border-[#15181E]/10 bg-white/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="pk-time-slider"
                  className="font-sans text-[13.5px] font-semibold text-[#111318]"
                >
                  Post-Puff Time Window:{" "}
                  <span className="font-mono font-bold tabular-nums text-[#111318]">
                    {timeMin.toFixed(1)} min
                  </span>
                </label>
                <span className="font-mono text-[12px] font-medium text-[#242933]">
                  {focusedSpec.phLabel} · {focusedSpec.multiplierLabel}
                </span>
              </div>
              <input
                id="pk-time-slider"
                type="range"
                min={0}
                max={30}
                step={0.5}
                value={timeMin}
                onChange={(e) => setTimeMin(Number(e.target.value))}
                className="mt-2.5 h-2 w-full cursor-pointer accent-[#15181E]"
              />
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <div className="flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase text-[#4E5563]">
                    <span className="h-2 w-2 rounded-full bg-[#94D2D6]" />
                    <span>Free-base 20</span>
                  </div>
                  <div className="mt-0.5 font-sans text-[15px] font-bold tabular-nums text-[#111318]">
                    {liveReadouts.fb.toFixed(1)} ng/mL
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase text-[#4E5563]">
                    <span className="h-2 w-2 rounded-full bg-[#EAB68C]" />
                    <span>Salt 20 [CA]</span>
                  </div>
                  <div className="mt-0.5 font-sans text-[15px] font-bold tabular-nums text-[#111318]">
                    {liveReadouts.s20.toFixed(1)} ng/mL
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase text-[#4E5563]">
                    <span className="h-2 w-2 rounded-full bg-[#E6AEC0]" />
                    <span>Salt 40–50</span>
                  </div>
                  <div className="mt-0.5 font-sans text-[15px] font-bold tabular-nums text-[#111318]">
                    {liveReadouts.s40.toFixed(1)} ng/mL
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-1 font-mono text-[11px] font-medium uppercase text-[#4E5563]">
                    <ShieldAlert className="h-3.5 w-3.5 text-[#242933]" />
                    <span>nAChR Desensit.</span>
                  </div>
                  <div className="mt-0.5 font-sans text-[15px] font-bold tabular-nums text-[#111318]">
                    {liveReadouts.desensPct}%
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Tier 4: Quiet Nature Figure Legend */}
          <FigureLegendDisclosure
            figLabel="Fig. 2b |"
            caption="Venous serum nicotine concentration over 0–30 minutes post-inhalation across free-base 20 mg/mL, Canada-capped 20 mg/mL nicotine salt, and 40–50 mg/mL salt formulations."
            methods="Randomized double-blind crossover trial (Christen et al., Nicotine Tob Res 2024, n=20, PMID:38597729): peak serum nicotine Cmax reached 5.4 ng/mL for 20 mg/mL nicotine salt vs 3.0 ng/mL for 20 mg/mL free-base (1.8×) and 12.0 ng/mL for 40 mg/mL salt at 2.0–2.5 min with lower upper-airway harshness. Urinary TNE-2 comparisons across Canada, England, and the US (Hammond et al., JAMA Netw Open 2025, n=364, PMID:40072439)."
          />
        </article>
        </RevealOnScroll>
      </div>
    </section>
  );
}
