/**
 * WebGL2 Matte Premultiplied-Alpha Pointcloud Morphing Engine (CLEAR v7).
 * Decodes <HHHBB binary states (40,000 particles desktop, 15,000 prefix mobile),
 * arcs particles across a full-deck canvas via a staggered parabolic 3D wave-sweep
 * over 740ms, and composites over #0E1320 velvet-slate with restrained optical bloom.
 */

import { withBasePath } from "@/lib/base-path";

export type PointcloudStateId = "2d" | "3d" | "canada" | "multiexposure";

export interface PointcloudPaletteItem {
  color: string;
  name: string;
  detail: string;
}

export interface PointcloudMark {
  label: string;
  x: number;
  y: number;
  z: number;
  color: string;
}

export interface PointcloudRenderMeta {
  additive?: number;
  glow?: number;
  fog?: number;
}

export interface PointcloudCameraMeta {
  rotX: number;
  rotY: number;
  zoom: number;
  swayYawDeg?: number;
  swayPitchDeg?: number;
}

export interface PointcloudStateMeta {
  id: PointcloudStateId;
  file: string;
  kind: string;
  title: string;
  subtitle: string;
  caption: string;
  studentTakeaway: string;
  researchSpec: string;
  scaleLabel: string;
  scaleRatio: string;
  palette: PointcloudPaletteItem[];
  marks: PointcloudMark[];
  render?: PointcloudRenderMeta;
  camera?: PointcloudCameraMeta;
}

export interface PointcloudManifest {
  version: number;
  desktopCount: number;
  phoneCount: number;
  format: string;
  states: Record<PointcloudStateId, PointcloudStateMeta>;
}

export interface FrameRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ProjectedMark extends PointcloudMark {
  screenX: number;
  screenY: number;
  visible: boolean;
}

export interface HoverSample {
  label: string;
  paletteName: string;
  paletteDetail: string;
  color: string;
  screenX: number;
  screenY: number;
  nx: number;
  ny: number;
  nz: number;
}

export type RenderBackendMode = "webgl2-hdr" | "webgl2-ldr" | "canvas2d";

interface DecodedCloud {
  count: number;
  positions: Float32Array; // count * 3 in [-0.5, 0.5]
  colorIdx: Float32Array;  // count in [0..5]
  weights: Float32Array;   // count in [0..1]
}

interface FboTarget {
  fbo: WebGLFramebuffer;
  tex: WebGLTexture;
  width: number;
  height: number;
}

interface CameraPreset {
  rotX: number;
  rotY: number;
  zoom: number;
  swayYawDeg: number;
  swayPitchDeg: number;
}

const STATE_ORDER: PointcloudStateId[] = ["2d", "3d", "canada", "multiexposure"];

const CAMERA_PRESETS: Record<PointcloudStateId, CameraPreset> = {
  "2d": { rotX: 0.34, rotY: -0.28, zoom: 1.04, swayYawDeg: 4.5, swayPitchDeg: 2.0 },
  "3d": { rotX: 0.16, rotY: -0.34, zoom: 1.0, swayYawDeg: 4.5, swayPitchDeg: 2.0 },
  canada: { rotX: 0.54, rotY: -0.06, zoom: 1.0, swayYawDeg: 4.5, swayPitchDeg: 2.0 },
  multiexposure: { rotX: 0.36, rotY: 0.0, zoom: 1.02, swayYawDeg: 4.5, swayPitchDeg: 2.0 },
};

const CASE_LIFT_COLORS: Record<PointcloudStateId, string> = {
  "2d": "#EAB68C",
  "3d": "#A9B8EE",
  canada: "#94D2D6",
  multiexposure: "#E6AEC0",
};

const VELVET_RGB: [number, number, number] = [14 / 255, 19 / 255, 32 / 255]; // #0E1320
const MORPH_DURATION_MS = 740;
const PANEL_FADE_MS = 220;
const DEFAULT_BLOOM_STRENGTH = 0.15;
const DEFAULT_FOG = 0.28;

const VS_POINTS = `#version 300 es
precision highp float;

in vec3 aPosA;
in float aColorA;
in float aWeightA;
in vec3 aPosB;
in float aColorB;
in float aWeightB;
in float aSeed;

uniform float uMorph;
uniform float uTime;
uniform float uMotion;
uniform float uRotX;
uniform float uRotY;
uniform float uZoom;
uniform vec4 uFrameFrom;
uniform vec4 uFrameTo;
uniform vec2 uDeckSize;
uniform vec3 uSweepDir;
uniform float uDpr;
uniform float uGlobalOpacity;
uniform float uFog;
uniform vec3 uVelvetCol;
uniform vec3 uPaletteA[6];
uniform vec3 uPaletteB[6];

out vec3 vColor;
out float vAlpha;

vec3 samplePalette(vec3 pal[6], float idx) {
  int i = clamp(int(floor(idx + 0.5)), 0, 5);
  return pal[i];
}

void main() {
  float sweep = clamp(dot(aPosA, uSweepDir) + 0.5, 0.0, 1.0);
  float delay = 0.26 * mix(aSeed, sweep, 0.6);
  float tLocal = uMorph >= 0.9999
    ? 1.0
    : clamp((uMorph - delay) / 0.74, 0.0, 1.0);
  float e = tLocal * tLocal * (3.0 - 2.0 * tLocal);
  float arc = sin(3.14159265 * e);

  vec3 basePos = mix(aPosA, aPosB, e);

  // 3D curl displacement + vertical lift during parabolic stripe flight
  vec3 curl = vec3(
    sin(aPosA.y * 9.5 + aSeed * 6.2831 + uTime * 1.3),
    cos(aPosA.z * 9.5 - aSeed * 5.17 + uTime * 1.1),
    sin(aPosA.x * 9.5 + aSeed * 4.71)
  ) * (0.14 * arc * uMotion);
  basePos += curl;
  basePos.y += 0.16 * arc * uMotion;
  basePos.z += 0.10 * arc * (aSeed - 0.5) * uMotion;

  // Gentle biological Brownian micro-drift
  float driftAmp = 0.0038 * uMotion * (1.0 - 0.55 * arc);
  vec3 drift = vec3(
    sin(uTime * 0.88 + aSeed * 19.31),
    cos(uTime * 1.07 + aSeed * 27.17),
    sin(uTime * 0.74 + aSeed * 13.73)
  ) * driftAmp;

  vec3 p = (basePos + drift) * 2.38;

  float cy = cos(uRotY);
  float sy = sin(uRotY);
  float cx = cos(uRotX);
  float sx = sin(uRotX);

  float x1 = p.x * cy + p.z * sy;
  float z1 = -p.x * sy + p.z * cy;
  float y2 = p.y * cx - z1 * sx;
  float z2 = p.y * sx + z1 * cx;

  float camDist = 2.25 / max(uZoom, 0.4);
  float depth = clamp(camDist - z2, 0.45, 10.0);
  float focal = 1.65;

  vec4 frame = mix(uFrameFrom, uFrameTo, e);
  float frameAspect = max(0.35, frame.z / max(frame.w, 1.0));
  float localNdcX = (x1 * focal) / (depth * frameAspect);
  float localNdcY = (y2 * focal) / depth;

  float pxX = frame.x + (localNdcX * 0.5 + 0.5) * frame.z;
  float pxY = frame.y + (0.5 - localNdcY * 0.5) * frame.w;

  float deckNdcX = (pxX / max(uDeckSize.x, 1.0)) * 2.0 - 1.0;
  float deckNdcY = 1.0 - (pxY / max(uDeckSize.y, 1.0)) * 2.0;

  gl_Position = vec4(deckNdcX, deckNdcY, clamp(-z2 * 0.1, -0.95, 0.95), 1.0);

  float w = mix(aWeightA, aWeightB, e);
  float sizeScale = clamp(frame.w / 620.0, 0.75, 1.38);
  float pt = (2.35 + 2.85 * w) * (2.05 / depth) * sizeScale * uDpr;
  gl_PointSize = clamp(pt, 2.0 * uDpr, 11.5 * uDpr);

  vec3 colA = samplePalette(uPaletteA, aColorA);
  vec3 colB = samplePalette(uPaletteB, aColorB);
  vec3 baseCol = mix(colA, colB, e);

  // Perspective depth fog tinting distant particles toward #0E1320 velvet
  float fogT = clamp((depth - 1.68) / 1.15, 0.0, 1.0) * uFog;
  vColor = mix(baseCol, uVelvetCol, fogT);

  float depthFade = clamp(2.12 / depth, 0.52, 1.10);
  vAlpha = (0.42 + 0.36 * w) * depthFade * uGlobalOpacity;
}
`;

const FS_POINTS = `#version 300 es
precision highp float;

in vec3 vColor;
in float vAlpha;

out vec4 fragColor;

void main() {
  vec2 uv = gl_PointCoord - vec2(0.5);
  float r = length(uv) * 2.0;
  if (r > 1.0) discard;

  float edge = 0.34;
  float disc = 1.0 - smoothstep(1.0 - edge, 1.0, r);
  float shade = 0.88 + 0.12 * (1.0 - r * r);
  float alpha = clamp(vAlpha * disc, 0.0, 0.84);

  vec3 col = vColor * shade;
  fragColor = vec4(col * alpha, alpha);
}
`;

const VS_QUAD = `#version 300 es
precision highp float;

out vec2 vUv;

void main() {
  vec2 pos = vec2(
    float((gl_VertexID & 1) << 2) - 1.0,
    float((gl_VertexID & 2) << 1) - 1.0
  );
  vUv = pos * 0.5 + 0.5;
  gl_Position = vec4(pos, 0.0, 1.0);
}
`;

const FS_DOWN = `#version 300 es
precision highp float;

in vec2 vUv;
uniform sampler2D uScene;
uniform vec2 uTexelSize;

out vec4 fragColor;

void main() {
  vec2 o = uTexelSize * 0.75;
  vec3 c = texture(uScene, vUv + vec2(-o.x, -o.y)).rgb
         + texture(uScene, vUv + vec2( o.x, -o.y)).rgb
         + texture(uScene, vUv + vec2(-o.x,  o.y)).rgb
         + texture(uScene, vUv + vec2( o.x,  o.y)).rgb;
  c *= 0.25;
  vec3 bright = max(c - vec3(0.16), vec3(0.0));
  fragColor = vec4(bright * 0.85, 1.0);
}
`;

const FS_BLUR = `#version 300 es
precision highp float;

in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uDirection;

out vec4 fragColor;

void main() {
  vec3 sum = texture(uTex, vUv).rgb * 0.227027;
  vec2 d1 = uDirection * 1.384615;
  vec2 d2 = uDirection * 3.230769;
  sum += (texture(uTex, vUv + d1).rgb + texture(uTex, vUv - d1).rgb) * 0.316216;
  sum += (texture(uTex, vUv + d2).rgb + texture(uTex, vUv - d2).rgb) * 0.070270;
  fragColor = vec4(sum, 1.0);
}
`;

const FS_COMPOSITE = `#version 300 es
precision highp float;

in vec2 vUv;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomStrength;
uniform vec3 uVelvetCol;
uniform vec3 uLiftCol;
uniform vec2 uLiftCenterUv;
uniform float uGlobalOpacity;

out vec4 fragColor;

void main() {
  vec2 d = vUv - uLiftCenterUv;
  d.x *= 1.35;
  float rad = exp(-dot(d, d) * 3.8);
  vec3 bg = uVelvetCol + uLiftCol * (0.085 * rad * uGlobalOpacity);

  vec4 sc = texture(uScene, vUv) * uGlobalOpacity;
  vec3 bloom = texture(uBloom, vUv).rgb * uBloomStrength;

  vec3 hdr = sc.rgb + bg * (1.0 - clamp(sc.a, 0.0, 1.0)) + bloom;

  // Smooth pastel-preserving shoulder so overlapping points never clip to #FFFFFF
  vec3 excess = max(hdr - vec3(0.74), vec3(0.0));
  vec3 mapped = min(hdr, vec3(0.74)) + excess / (vec3(1.0) + excess * 2.2);
  mapped = min(mapped, vec3(0.95));

  fragColor = vec4(mapped, 1.0);
}
`;

function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const num = Number.parseInt(
    clean.length === 3
      ? clean
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : clean,
    16
  );
  if (Number.isNaN(num)) return [0.92, 0.89, 0.84];
  return [
    ((num >> 16) & 255) / 255,
    ((num >> 8) & 255) / 255,
    (num & 255) / 255,
  ];
}

function paletteToFlatRgb(palette: PointcloudPaletteItem[]): Float32Array {
  const out = new Float32Array(18);
  for (let i = 0; i < 6; i++) {
    const item = palette[i] ?? palette[0];
    const [r, g, b] = item ? hexToRgb01(item.color) : [0.92, 0.89, 0.84];
    out[i * 3] = r;
    out[i * 3 + 1] = g;
    out[i * 3 + 2] = b;
  }
  return out;
}

function decodePointcloudBin(buffer: ArrayBuffer, maxCount: number): DecodedCloud {
  const available = Math.floor(buffer.byteLength / 8);
  const count = Math.min(maxCount, available);
  const view = new DataView(buffer);
  const positions = new Float32Array(count * 3);
  const colorIdx = new Float32Array(count);
  const weights = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const off = i * 8;
    const x = view.getUint16(off, true) / 65535 - 0.5;
    const y = view.getUint16(off + 2, true) / 65535 - 0.5;
    const z = view.getUint16(off + 4, true) / 65535 - 0.5;
    const c = view.getUint8(off + 6);
    const w = view.getUint8(off + 7) / 255;

    const p3 = i * 3;
    positions[p3] = x;
    positions[p3 + 1] = y;
    positions[p3 + 2] = z;
    colorIdx[i] = c;
    weights[i] = w;
  }

  return { count, positions, colorIdx, weights };
}

function easeInOutCubic(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return clamped < 0.5
    ? 4 * clamped * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
}

function lerpRect(a: FrameRect, b: FrameRect, t: number): FrameRect {
  return {
    left: a.left + (b.left - a.left) * t,
    top: a.top + (b.top - a.top) * t,
    width: a.width + (b.width - a.width) * t,
    height: a.height + (b.height - a.height) * t,
  };
}

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Failed to allocate WebGL2 shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) || "Shader compile error";
    gl.deleteShader(shader);
    throw new Error(info);
  }
  return shader;
}

function createProgram(
  gl: WebGL2RenderingContext,
  vsSource: string,
  fsSource: string
): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
  const program = gl.createProgram();
  if (!program) throw new Error("Failed to allocate WebGL2 program");
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program) || "Program link error";
    gl.deleteProgram(program);
    throw new Error(info);
  }
  return program;
}

function createFbo(
  gl: WebGL2RenderingContext,
  width: number,
  height: number,
  useFloat: boolean
): FboTarget {
  const tex = gl.createTexture();
  const fbo = gl.createFramebuffer();
  if (!tex || !fbo) throw new Error("Failed to allocate FBO resources");

  const w = Math.max(2, width);
  const h = Math.max(2, height);

  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const internalFormat = useFloat ? gl.RGBA16F : gl.RGBA8;
  const type = useFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
  gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, gl.RGBA, type, null);

  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

  const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindTexture(gl.TEXTURE_2D, null);

  if (status !== gl.FRAMEBUFFER_COMPLETE) {
    gl.deleteTexture(tex);
    gl.deleteFramebuffer(fbo);
    throw new Error(`Incomplete FBO (${status})`);
  }

  return { fbo, tex, width: w, height: h };
}

function deleteFbo(gl: WebGL2RenderingContext, target: FboTarget | null): void {
  if (!target) return;
  gl.deleteTexture(target.tex);
  gl.deleteFramebuffer(target.fbo);
}

/**
 * Full-deck WebGL2 pointcloud morphing engine with premultiplied matte pastel shading,
 * staggered parabolic wave-sweep across chamber rects, and Canvas2D fallback.
 */
export class PointcloudEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly manifest: PointcloudManifest;
  private readonly maxParticles: number;
  private readonly onMarksUpdate?: (marks: ProjectedMark[]) => void;

  private backendMode: RenderBackendMode = "canvas2d";
  private gl: WebGL2RenderingContext | null = null;
  private ctx2d: CanvasRenderingContext2D | null = null;
  private useFloatFbo = false;

  // WebGL2 programs and buffers
  private progPoints: WebGLProgram | null = null;
  private progDown: WebGLProgram | null = null;
  private progBlur: WebGLProgram | null = null;
  private progComp: WebGLProgram | null = null;
  private vaoPoints: WebGLVertexArrayObject | null = null;
  private vaoQuad: WebGLVertexArrayObject | null = null;

  private bufPosA: WebGLBuffer | null = null;
  private bufColorA: WebGLBuffer | null = null;
  private bufWeightA: WebGLBuffer | null = null;
  private bufPosB: WebGLBuffer | null = null;
  private bufColorB: WebGLBuffer | null = null;
  private bufWeightB: WebGLBuffer | null = null;
  private bufSeed: WebGLBuffer | null = null;

  private fboScene: FboTarget | null = null;
  private fboDown: FboTarget | null = null;
  private fboBlurA: FboTarget | null = null;
  private fboBlurB: FboTarget | null = null;

  // State caches and morphing state
  private readonly cloudCache = new Map<PointcloudStateId, DecodedCloud>();
  private readonly inflight = new Map<PointcloudStateId, Promise<DecodedCloud>>();
  private fromId: PointcloudStateId = "2d";
  private toId: PointcloudStateId = "2d";
  private morphProgress = 1;
  private morphStartMs = 0;
  private activeCount = 0;
  private sweepDir: [number, number, number] = [0.96, 0.14, 0.22];

  // Full-deck frame interpolation state
  private deckWidth = 1280;
  private deckHeight = 680;
  private frameFrom: FrameRect = { left: 0, top: 120, width: 960, height: 480 };
  private frameTo: FrameRect = { left: 0, top: 120, width: 960, height: 480 };
  private currentFrame: FrameRect = { left: 0, top: 120, width: 960, height: 480 };
  private frameAnimProgress = 1;
  private frameAnimStartMs = 0;
  private hasInitialFrame = false;
  private pendingFrameSweep = false;

  // Camera, idle 3D sway, and pointer hover micro-zoom
  private rotX = CAMERA_PRESETS["2d"].rotX;
  private rotY = CAMERA_PRESETS["2d"].rotY;
  private zoom = CAMERA_PRESETS["2d"].zoom;
  private targetRotX = CAMERA_PRESETS["2d"].rotX;
  private targetRotY = CAMERA_PRESETS["2d"].rotY;
  private targetZoom = CAMERA_PRESETS["2d"].zoom;

  private isHovered = false;
  private hoverZoom = 1.0;
  private hoverNormX = 0;
  private hoverNormY = 0;
  private parallaxX = 0;
  private parallaxY = 0;

  private panelMode = false;
  private cloudOpacity = 1.0;
  private paused = false;
  private reducedMotion = false;
  private spinAngle = 0;
  private isDragging = false;
  private simTime = 0;
  private lastFrameMs = 0;
  private dpr = 1;

  private rafId: number | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private destroyed = false;

  constructor(options: {
    canvas: HTMLCanvasElement;
    manifest: PointcloudManifest;
    initialState?: PointcloudStateId;
    onMarksUpdate?: (marks: ProjectedMark[]) => void;
  }) {
    this.canvas = options.canvas;
    this.manifest = options.manifest;
    this.onMarksUpdate = options.onMarksUpdate;

    const initial = options.initialState ?? "2d";
    this.fromId = initial;
    this.toId = initial;
    const preset = this.getCameraPreset(initial);
    this.rotX = this.targetRotX = preset.rotX;
    this.rotY = this.targetRotY = preset.rotY;
    this.zoom = this.targetZoom = preset.zoom;

    const isNarrow = typeof window !== "undefined" && window.innerWidth < 768;
    const navMem =
      typeof navigator !== "undefined"
        ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory
        : undefined;
    const lowMem = typeof navMem === "number" && navMem <= 4;

    this.maxParticles =
      isNarrow || lowMem
        ? this.manifest.phoneCount
        : this.manifest.desktopCount;

    if (typeof window !== "undefined" && window.matchMedia) {
      this.reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
    }

    this.initRenderer();
    this.observeSize();
    this.startLoop();
  }

  public getMode(): RenderBackendMode {
    return this.backendMode;
  }

  public getActiveParticleCount(): number {
    return this.activeCount || this.maxParticles;
  }

  public async preloadAll(): Promise<void> {
    const ids: PointcloudStateId[] = ["2d", "3d", "canada", "multiexposure"];
    await Promise.all(ids.map((id) => this.loadState(id).catch(() => null)));
  }

  public setFrameRect(
    rect: FrameRect,
    deckWidth: number,
    deckHeight: number
  ): void {
    this.deckWidth = Math.max(240, deckWidth);
    this.deckHeight = Math.max(220, deckHeight);

    const safeRect: FrameRect = {
      left: Math.max(0, rect.left),
      top: Math.max(0, rect.top),
      width: Math.max(160, rect.width),
      height: Math.max(160, rect.height),
    };

    const movedFar =
      Math.abs(safeRect.left - this.frameTo.left) > 16 ||
      Math.abs(safeRect.width - this.frameTo.width) > 40;

    if (!this.hasInitialFrame) {
      this.hasInitialFrame = true;
      this.frameFrom = { ...safeRect };
      this.frameTo = { ...safeRect };
      this.currentFrame = { ...safeRect };
      this.frameAnimProgress = 1;
      this.pendingFrameSweep = false;
    } else if ((this.pendingFrameSweep || movedFar) && !this.reducedMotion) {
      this.frameFrom = { ...this.currentFrame };
      this.frameTo = { ...safeRect };
      this.frameAnimProgress = 0;
      this.frameAnimStartMs = performance.now();
      this.pendingFrameSweep = false;
    } else {
      this.frameTo = { ...safeRect };
      if (this.frameAnimProgress >= 1 || this.reducedMotion) {
        this.frameFrom = { ...safeRect };
        this.currentFrame = { ...safeRect };
        this.frameAnimProgress = 1;
      }
    }

    this.emitProjectedMarks();
  }

  public setHovered(isHovered: boolean, normX = 0, normY = 0): void {
    this.isHovered = isHovered;
    if (isHovered) {
      this.hoverNormX = Math.max(-1, Math.min(1, normX));
      this.hoverNormY = Math.max(-1, Math.min(1, normY));
    } else {
      this.hoverNormX = 0;
      this.hoverNormY = 0;
    }
  }

  public async setState(id: PointcloudStateId): Promise<void> {
    if (this.destroyed) return;

    const prevIndex = STATE_ORDER.indexOf(this.toId);
    const nextIndex = STATE_ORDER.indexOf(id);
    if (nextIndex < prevIndex) {
      this.sweepDir = [-0.96, 0.14, 0.22];
    } else {
      this.sweepDir = [0.96, 0.14, 0.22];
    }

    const targetPreset = this.getCameraPreset(id);
    this.targetRotX = targetPreset.rotX;
    this.targetRotY = targetPreset.rotY;
    this.targetZoom = targetPreset.zoom;
    this.pendingFrameSweep = true;

    const targetCloud = await this.loadState(id);
    if (this.destroyed) return;

    const prevCloud = this.cloudCache.get(this.toId) ?? targetCloud;
    this.fromId = this.toId;
    this.toId = id;

    if (this.fromId === this.toId) {
      this.uploadSlotA(targetCloud);
      this.uploadSlotB(targetCloud);
      this.morphProgress = 1;
      this.pendingFrameSweep = false;
    } else {
      this.uploadSlotA(prevCloud);
      this.uploadSlotB(targetCloud);
      this.morphProgress = this.reducedMotion ? 1 : 0;
      this.morphStartMs = performance.now();
    }

    this.activeCount = targetCloud.count;
    this.emitProjectedMarks();
  }

  public setPanelMode(isPanel: boolean): void {
    this.panelMode = isPanel;
    if (this.reducedMotion) {
      this.cloudOpacity = isPanel ? 0 : 1;
    }
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  public setDragging(dragging: boolean): void {
    this.isDragging = dragging;
  }

  public resetView(): void {
    const preset = this.getCameraPreset(this.toId);
    this.targetRotX = preset.rotX;
    this.targetRotY = preset.rotY;
    this.targetZoom = preset.zoom;
    this.spinAngle = 0;
  }

  public nudgeRotation(dRotX: number, dRotY: number): void {
    const maxPitch = 1.15;
    this.targetRotX = Math.max(-maxPitch, Math.min(maxPitch, this.targetRotX + dRotX));
    this.targetRotY += dRotY;
  }

  public zoomBy(factor: number): void {
    this.targetZoom = Math.max(0.58, Math.min(2.45, this.targetZoom * factor));
  }

  public lookupHover(deckCssX: number, deckCssY: number): HoverSample | null {
    if (this.panelMode || this.cloudOpacity < 0.25) return null;
    const meta = this.manifest.states[this.toId];
    const cloud = this.cloudCache.get(this.toId);
    if (!meta || !cloud) return null;

    let bestMark: {
      mark: PointcloudMark;
      dist: number;
      fx: number;
      fy: number;
    } | null = null;
    for (const mark of meta.marks) {
      const proj = this.projectNormalized(mark.x - 0.5, mark.y - 0.5, mark.z - 0.5);
      if (!proj.visible) continue;
      const dx = proj.deckX - deckCssX;
      const dy = proj.deckY - deckCssY;
      const dist = Math.hypot(dx, dy);
      if (dist < 28 && (!bestMark || dist < bestMark.dist)) {
        bestMark = { mark, dist, fx: proj.frameX, fy: proj.frameY };
      }
    }

    if (bestMark) {
      const pal =
        meta.palette.find(
          (p) => p.color.toLowerCase() === bestMark.mark.color.toLowerCase()
        ) ?? meta.palette[0];
      return {
        label: bestMark.mark.label,
        paletteName: pal?.name ?? meta.title,
        paletteDetail: pal?.detail ?? meta.subtitle,
        color: bestMark.mark.color,
        screenX: bestMark.fx,
        screenY: bestMark.fy,
        nx: bestMark.mark.x,
        ny: bestMark.mark.y,
        nz: bestMark.mark.z,
      };
    }

    const stride = 5;
    let bestDist = 20;
    let bestIdx = -1;
    let bestFx = 0;
    let bestFy = 0;

    for (let i = 0; i < cloud.count; i += stride) {
      const p3 = i * 3;
      const proj = this.projectNormalized(
        cloud.positions[p3],
        cloud.positions[p3 + 1],
        cloud.positions[p3 + 2]
      );
      if (!proj.visible) continue;
      const dist = Math.hypot(proj.deckX - deckCssX, proj.deckY - deckCssY);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
        bestFx = proj.frameX;
        bestFy = proj.frameY;
      }
    }

    if (bestIdx < 0) return null;

    const cIdx = Math.max(0, Math.min(5, Math.round(cloud.colorIdx[bestIdx])));
    const pal = meta.palette[cIdx] ?? meta.palette[0];
    const p3 = bestIdx * 3;
    return {
      label: pal?.name ?? meta.title,
      paletteName: meta.title,
      paletteDetail: pal?.detail ?? meta.subtitle,
      color: pal?.color ?? "#EAE4D7",
      screenX: bestFx,
      screenY: bestFy,
      nx: cloud.positions[p3] + 0.5,
      ny: cloud.positions[p3 + 1] + 0.5,
      nz: cloud.positions[p3 + 2] + 0.5,
    };
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    if (this.gl) {
      const gl = this.gl;
      deleteFbo(gl, this.fboScene);
      deleteFbo(gl, this.fboDown);
      deleteFbo(gl, this.fboBlurA);
      deleteFbo(gl, this.fboBlurB);
      [
        this.bufPosA,
        this.bufColorA,
        this.bufWeightA,
        this.bufPosB,
        this.bufColorB,
        this.bufWeightB,
        this.bufSeed,
      ].forEach((b) => b && gl.deleteBuffer(b));
      [this.vaoPoints, this.vaoQuad].forEach((v) => v && gl.deleteVertexArray(v));
      [this.progPoints, this.progDown, this.progBlur, this.progComp].forEach(
        (p) => p && gl.deleteProgram(p)
      );
      this.gl = null;
    }
    this.ctx2d = null;
  }

  private getCameraPreset(id: PointcloudStateId): CameraPreset {
    const fallback = CAMERA_PRESETS[id];
    const cam = this.manifest.states[id]?.camera;
    return {
      rotX: cam?.rotX ?? fallback.rotX,
      rotY: cam?.rotY ?? fallback.rotY,
      zoom: cam?.zoom ?? fallback.zoom,
      swayYawDeg: cam?.swayYawDeg ?? fallback.swayYawDeg,
      swayPitchDeg: cam?.swayPitchDeg ?? fallback.swayPitchDeg,
    };
  }

  private getEffectiveCamera(): { rotX: number; rotY: number; zoom: number } {
    const pitchBreath = this.reducedMotion
      ? 0
      : Math.cos(this.simTime * 0.25) * 0.045;
    const autoYaw = this.reducedMotion
      ? 0
      : this.toId === "canada" || this.toId === "multiexposure"
        ? Math.sin(this.simTime * 0.30) * 0.36
        : this.spinAngle;

    return {
      rotX: this.rotX + pitchBreath + this.parallaxX,
      rotY: this.rotY + autoYaw + this.parallaxY,
      zoom: this.zoom * this.hoverZoom,
    };
  }

  private async loadState(id: PointcloudStateId): Promise<DecodedCloud> {
    const cached = this.cloudCache.get(id);
    if (cached) return cached;

    const existing = this.inflight.get(id);
    if (existing) return existing;

    const meta = this.manifest.states[id];
    const promise = fetch(withBasePath(meta.file))
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${meta.file}`);
        return res.arrayBuffer();
      })
      .then((buf) => {
        const decoded = decodePointcloudBin(buf, this.maxParticles);
        this.cloudCache.set(id, decoded);
        this.inflight.delete(id);
        return decoded;
      })
      .catch((err) => {
        this.inflight.delete(id);
        throw err;
      });

    this.inflight.set(id, promise);
    return promise;
  }

  private initRenderer(): void {
    try {
      const gl = this.canvas.getContext("webgl2", {
        alpha: false,
        antialias: false,
        depth: false,
        powerPreference: "high-performance",
      });
      if (gl) {
        this.gl = gl;
        this.setupWebGL2(gl);
        return;
      }
    } catch {
      this.gl = null;
    }

    this.backendMode = "canvas2d";
    this.ctx2d = this.canvas.getContext("2d");
  }

  private setupWebGL2(gl: WebGL2RenderingContext): void {
    const extFloat = gl.getExtension("EXT_color_buffer_float");
    this.useFloatFbo = Boolean(extFloat);

    this.progPoints = createProgram(gl, VS_POINTS, FS_POINTS);
    this.progDown = createProgram(gl, VS_QUAD, FS_DOWN);
    this.progBlur = createProgram(gl, VS_QUAD, FS_BLUR);
    this.progComp = createProgram(gl, VS_QUAD, FS_COMPOSITE);

    this.vaoQuad = gl.createVertexArray();
    this.vaoPoints = gl.createVertexArray();
    if (!this.vaoQuad || !this.vaoPoints) {
      throw new Error("Failed to allocate WebGL2 VAOs");
    }

    this.bufPosA = gl.createBuffer();
    this.bufColorA = gl.createBuffer();
    this.bufWeightA = gl.createBuffer();
    this.bufPosB = gl.createBuffer();
    this.bufColorB = gl.createBuffer();
    this.bufWeightB = gl.createBuffer();
    this.bufSeed = gl.createBuffer();

    const seeds = new Float32Array(this.maxParticles);
    for (let i = 0; i < this.maxParticles; i++) {
      seeds[i] = ((i * 0.61803398875) % 1 + 1) % 1;
    }

    gl.bindVertexArray(this.vaoPoints);

    const bindAttr = (
      buf: WebGLBuffer | null,
      name: string,
      size: number,
      data?: Float32Array
    ) => {
      if (!buf || !this.progPoints) return;
      const loc = gl.getAttribLocation(this.progPoints, name);
      if (loc < 0) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      if (data) {
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      } else {
        gl.bufferData(
          gl.ARRAY_BUFFER,
          this.maxParticles * size * 4,
          gl.DYNAMIC_DRAW
        );
      }
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    };

    bindAttr(this.bufPosA, "aPosA", 3);
    bindAttr(this.bufColorA, "aColorA", 1);
    bindAttr(this.bufWeightA, "aWeightA", 1);
    bindAttr(this.bufPosB, "aPosB", 3);
    bindAttr(this.bufColorB, "aColorB", 1);
    bindAttr(this.bufWeightB, "aWeightB", 1);
    bindAttr(this.bufSeed, "aSeed", 1, seeds);

    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);

    this.resizeTargets();
    this.backendMode = this.useFloatFbo ? "webgl2-hdr" : "webgl2-ldr";
  }

  private uploadSlotA(cloud: DecodedCloud): void {
    const gl = this.gl;
    if (!gl) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufPosA);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, cloud.positions);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufColorA);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, cloud.colorIdx);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufWeightA);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, cloud.weights);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
  }

  private uploadSlotB(cloud: DecodedCloud): void {
    const gl = this.gl;
    if (!gl) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufPosB);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, cloud.positions);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufColorB);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, cloud.colorIdx);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufWeightB);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, cloud.weights);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
  }

  private resizeTargets(): void {
    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(240, Math.round(rect.width || this.canvas.clientWidth || this.deckWidth));
    const cssH = Math.max(220, Math.round(rect.height || this.canvas.clientHeight || this.deckHeight));
    const dpr = Math.min(2, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);

    this.deckWidth = cssW;
    this.deckHeight = cssH;
    this.dpr = dpr;

    const pxW = Math.max(2, Math.round(cssW * dpr));
    const pxH = Math.max(2, Math.round(cssH * dpr));

    if (this.canvas.width !== pxW || this.canvas.height !== pxH) {
      this.canvas.width = pxW;
      this.canvas.height = pxH;
    }

    if (!this.gl) return;
    const gl = this.gl;

    deleteFbo(gl, this.fboScene);
    deleteFbo(gl, this.fboDown);
    deleteFbo(gl, this.fboBlurA);
    deleteFbo(gl, this.fboBlurB);

    const halfW = Math.max(2, Math.floor(pxW / 2));
    const halfH = Math.max(2, Math.floor(pxH / 2));

    try {
      this.fboScene = createFbo(gl, pxW, pxH, this.useFloatFbo);
      this.fboDown = createFbo(gl, halfW, halfH, this.useFloatFbo);
      this.fboBlurA = createFbo(gl, halfW, halfH, this.useFloatFbo);
      this.fboBlurB = createFbo(gl, halfW, halfH, this.useFloatFbo);
    } catch {
      if (this.useFloatFbo) {
        this.useFloatFbo = false;
        this.backendMode = "webgl2-ldr";
        this.fboScene = createFbo(gl, pxW, pxH, false);
        this.fboDown = createFbo(gl, halfW, halfH, false);
        this.fboBlurA = createFbo(gl, halfW, halfH, false);
        this.fboBlurB = createFbo(gl, halfW, halfH, false);
      } else {
        this.gl = null;
        this.backendMode = "canvas2d";
        this.ctx2d = this.canvas.getContext("2d");
      }
    }
  }

  private observeSize(): void {
    this.resizeTargets();
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => {
        if (!this.destroyed) {
          this.resizeTargets();
          this.emitProjectedMarks();
        }
      });
      this.resizeObserver.observe(this.canvas);
    }
  }

  private startLoop(): void {
    this.lastFrameMs = performance.now();
    const tick = (now: number) => {
      if (this.destroyed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameMs) / 1000));
      this.lastFrameMs = now;

      if (!this.paused && !this.reducedMotion) {
        this.simTime += dt;
        if (
          !this.isDragging &&
          this.toId !== "canada" &&
          this.toId !== "multiexposure"
        ) {
          this.spinAngle += dt * 0.24;
        }
      }

      if (this.morphProgress < 1) {
        const raw = (now - this.morphStartMs) / MORPH_DURATION_MS;
        this.morphProgress = raw >= 1 ? 1 : Math.min(1, Math.max(0, raw));
      }

      if (this.frameAnimProgress < 1) {
        const raw = (now - this.frameAnimStartMs) / MORPH_DURATION_MS;
        this.frameAnimProgress = raw >= 1 ? 1 : easeInOutCubic(raw);
        this.currentFrame = lerpRect(
          this.frameFrom,
          this.frameTo,
          this.frameAnimProgress
        );
      } else {
        this.currentFrame = { ...this.frameTo };
      }

      const camLerp = 1 - Math.exp(-dt * 9.0);
      this.rotX += (this.targetRotX - this.rotX) * camLerp;
      this.rotY += (this.targetRotY - this.rotY) * camLerp;
      this.zoom += (this.targetZoom - this.zoom) * camLerp;

      const targetHoverZoom = this.isHovered && !this.reducedMotion ? 1.028 : 1.0;
      this.hoverZoom += (targetHoverZoom - this.hoverZoom) * camLerp;

      const targetPX = this.isHovered && !this.reducedMotion ? -this.hoverNormY * 0.032 : 0;
      const targetPY = this.isHovered && !this.reducedMotion ? this.hoverNormX * 0.042 : 0;
      this.parallaxX += (targetPX - this.parallaxX) * camLerp;
      this.parallaxY += (targetPY - this.parallaxY) * camLerp;

      const targetOpacity = this.panelMode ? 0 : 1;
      const fadeStep = dt / (PANEL_FADE_MS / 1000);
      if (this.cloudOpacity < targetOpacity) {
        this.cloudOpacity = Math.min(targetOpacity, this.cloudOpacity + fadeStep);
      } else if (this.cloudOpacity > targetOpacity) {
        this.cloudOpacity = Math.max(targetOpacity, this.cloudOpacity - fadeStep);
      }

      this.renderFrame();
      this.emitProjectedMarks();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private projectNormalized(
    nxCentered: number,
    nyCentered: number,
    nzCentered: number
  ): {
    frameX: number;
    frameY: number;
    deckX: number;
    deckY: number;
    depth: number;
    visible: boolean;
  } {
    const cam = this.getEffectiveCamera();
    const px = nxCentered * 2.38;
    const py = nyCentered * 2.38;
    const pz = nzCentered * 2.38;

    const cy = Math.cos(cam.rotY);
    const sy = Math.sin(cam.rotY);
    const cx = Math.cos(cam.rotX);
    const sx = Math.sin(cam.rotX);

    const x1 = px * cy + pz * sy;
    const z1 = -px * sy + pz * cy;
    const y2 = py * cx - z1 * sx;
    const z2 = py * sx + z1 * cx;

    const camDist = 2.25 / Math.max(cam.zoom, 0.4);
    const depth = Math.max(0.45, Math.min(10.0, camDist - z2));
    const focal = 1.65;

    const frame = this.currentFrame;
    const frameAspect = Math.max(0.35, frame.width / Math.max(1, frame.height));

    const localNdcX = (x1 * focal) / (depth * frameAspect);
    const localNdcY = (y2 * focal) / depth;

    const frameX = (localNdcX * 0.5 + 0.5) * frame.width;
    const frameY = (0.5 - localNdcY * 0.5) * frame.height;
    const deckX = frame.left + frameX;
    const deckY = frame.top + frameY;

    const visible =
      frameX >= 18 &&
      frameX <= frame.width - 18 &&
      frameY >= 18 &&
      frameY <= frame.height - 18;

    return { frameX, frameY, deckX, deckY, depth, visible };
  }

  private emitProjectedMarks(): void {
    if (!this.onMarksUpdate) return;
    const meta = this.manifest.states[this.toId];
    if (!meta) return;
    const showMarks = !this.panelMode && this.cloudOpacity > 0.25 && this.morphProgress > 0.85;
    const projected: ProjectedMark[] = meta.marks.map((m) => {
      const p = this.projectNormalized(m.x - 0.5, m.y - 0.5, m.z - 0.5);
      return {
        ...m,
        screenX: p.frameX,
        screenY: p.frameY,
        visible: p.visible && showMarks,
      };
    });
    this.onMarksUpdate(projected);
  }

  private renderFrame(): void {
    if (this.gl && this.fboScene && this.fboDown && this.fboBlurA && this.fboBlurB) {
      this.renderWebGL2(this.gl);
    } else if (this.ctx2d) {
      this.renderCanvas2D(this.ctx2d);
    }
  }

  private renderWebGL2(gl: WebGL2RenderingContext): void {
    const fboScene = this.fboScene!;
    const fboDown = this.fboDown!;
    const fboBlurA = this.fboBlurA!;
    const fboBlurB = this.fboBlurB!;
    const count = this.activeCount;
    const cam = this.getEffectiveCamera();
    const metaB = this.manifest.states[this.toId];

    // Pass 1: Render premultiplied matte pastel discs into transparent scene FBO
    gl.bindFramebuffer(gl.FRAMEBUFFER, fboScene.fbo);
    gl.viewport(0, 0, fboScene.width, fboScene.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    if (count > 0 && this.cloudOpacity > 0.002 && this.progPoints && this.vaoPoints) {
      const metaA = this.manifest.states[this.fromId];
      const fog = metaB?.render?.fog ?? DEFAULT_FOG;

      gl.useProgram(this.progPoints);
      gl.bindVertexArray(this.vaoPoints);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      gl.uniform1f(gl.getUniformLocation(this.progPoints, "uMorph"), this.morphProgress);
      gl.uniform1f(gl.getUniformLocation(this.progPoints, "uTime"), this.simTime);
      gl.uniform1f(
        gl.getUniformLocation(this.progPoints, "uMotion"),
        this.paused || this.reducedMotion ? 0.0 : 1.0
      );
      gl.uniform1f(gl.getUniformLocation(this.progPoints, "uRotX"), cam.rotX);
      gl.uniform1f(gl.getUniformLocation(this.progPoints, "uRotY"), cam.rotY);
      gl.uniform1f(gl.getUniformLocation(this.progPoints, "uZoom"), cam.zoom);
      gl.uniform4f(
        gl.getUniformLocation(this.progPoints, "uFrameFrom"),
        this.frameFrom.left,
        this.frameFrom.top,
        this.frameFrom.width,
        this.frameFrom.height
      );
      gl.uniform4f(
        gl.getUniformLocation(this.progPoints, "uFrameTo"),
        this.frameTo.left,
        this.frameTo.top,
        this.frameTo.width,
        this.frameTo.height
      );
      gl.uniform2f(
        gl.getUniformLocation(this.progPoints, "uDeckSize"),
        this.deckWidth,
        this.deckHeight
      );
      gl.uniform3f(
        gl.getUniformLocation(this.progPoints, "uSweepDir"),
        this.sweepDir[0],
        this.sweepDir[1],
        this.sweepDir[2]
      );
      gl.uniform1f(gl.getUniformLocation(this.progPoints, "uDpr"), this.dpr);
      gl.uniform1f(
        gl.getUniformLocation(this.progPoints, "uGlobalOpacity"),
        this.cloudOpacity
      );
      gl.uniform1f(gl.getUniformLocation(this.progPoints, "uFog"), fog);
      gl.uniform3f(
        gl.getUniformLocation(this.progPoints, "uVelvetCol"),
        VELVET_RGB[0],
        VELVET_RGB[1],
        VELVET_RGB[2]
      );
      gl.uniform3fv(
        gl.getUniformLocation(this.progPoints, "uPaletteA"),
        paletteToFlatRgb(metaA.palette)
      );
      gl.uniform3fv(
        gl.getUniformLocation(this.progPoints, "uPaletteB"),
        paletteToFlatRgb(metaB.palette)
      );

      gl.drawArrays(gl.POINTS, 0, count);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
    }

    // Pass 2: Half-res bloom downsample
    if (this.progDown && this.vaoQuad) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fboDown.fbo);
      gl.viewport(0, 0, fboDown.width, fboDown.height);
      gl.useProgram(this.progDown);
      gl.bindVertexArray(this.vaoQuad);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fboScene.tex);
      gl.uniform1i(gl.getUniformLocation(this.progDown, "uScene"), 0);
      gl.uniform2f(
        gl.getUniformLocation(this.progDown, "uTexelSize"),
        1 / fboScene.width,
        1 / fboScene.height
      );
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // Pass 3: Separable Gaussian blur
    if (this.progBlur && this.vaoQuad) {
      gl.useProgram(this.progBlur);
      gl.bindVertexArray(this.vaoQuad);

      gl.bindFramebuffer(gl.FRAMEBUFFER, fboBlurA.fbo);
      gl.viewport(0, 0, fboBlurA.width, fboBlurA.height);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fboDown.tex);
      gl.uniform1i(gl.getUniformLocation(this.progBlur, "uTex"), 0);
      gl.uniform2f(
        gl.getUniformLocation(this.progBlur, "uDirection"),
        1.25 / fboBlurA.width,
        0
      );
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, fboBlurB.fbo);
      gl.viewport(0, 0, fboBlurB.width, fboBlurB.height);
      gl.bindTexture(gl.TEXTURE_2D, fboBlurA.tex);
      gl.uniform2f(
        gl.getUniformLocation(this.progBlur, "uDirection"),
        0,
        1.25 / fboBlurB.height
      );
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // Pass 4: Composite over #0E1320 velvet + radial case-tinted lift + restrained bloom
    if (this.progComp && this.vaoQuad) {
      const liftRgb = hexToRgb01(CASE_LIFT_COLORS[this.toId]);
      const cx = (this.currentFrame.left + this.currentFrame.width * 0.5) / Math.max(1, this.deckWidth);
      const cy = 1 - (this.currentFrame.top + this.currentFrame.height * 0.5) / Math.max(1, this.deckHeight);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.useProgram(this.progComp);
      gl.bindVertexArray(this.vaoQuad);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fboScene.tex);
      gl.uniform1i(gl.getUniformLocation(this.progComp, "uScene"), 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, fboBlurB.tex);
      gl.uniform1i(gl.getUniformLocation(this.progComp, "uBloom"), 1);

      gl.uniform1f(
        gl.getUniformLocation(this.progComp, "uBloomStrength"),
        DEFAULT_BLOOM_STRENGTH * this.cloudOpacity
      );
      gl.uniform3f(
        gl.getUniformLocation(this.progComp, "uVelvetCol"),
        VELVET_RGB[0],
        VELVET_RGB[1],
        VELVET_RGB[2]
      );
      gl.uniform3f(
        gl.getUniformLocation(this.progComp, "uLiftCol"),
        liftRgb[0],
        liftRgb[1],
        liftRgb[2]
      );
      gl.uniform2f(gl.getUniformLocation(this.progComp, "uLiftCenterUv"), cx, cy);
      gl.uniform1f(
        gl.getUniformLocation(this.progComp, "uGlobalOpacity"),
        this.cloudOpacity
      );
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    }
  }

  private renderCanvas2D(ctx: CanvasRenderingContext2D): void {
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#0E1320";
    ctx.fillRect(0, 0, w, h);

    // Subtle radial case-tinted lift in velvet chamber
    const liftHex = CASE_LIFT_COLORS[this.toId];
    const cx = (this.currentFrame.left + this.currentFrame.width * 0.5) * this.dpr;
    const cy = (this.currentFrame.top + this.currentFrame.height * 0.5) * this.dpr;
    const rad = Math.max(this.currentFrame.width, this.currentFrame.height) * 0.65 * this.dpr;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(20, rad));
    grad.addColorStop(0, `${liftHex}18`);
    grad.addColorStop(1, "rgba(14, 19, 32, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const cloudB = this.cloudCache.get(this.toId);
    if (!cloudB || this.cloudOpacity <= 0.002) {
      ctx.restore();
      return;
    }
    const cloudA = this.cloudCache.get(this.fromId) ?? cloudB;
    const metaA = this.manifest.states[this.fromId];
    const metaB = this.manifest.states[this.toId];

    // Non-neon source-over matte pastel circles with subtle soft halo
    ctx.globalCompositeOperation = "source-over";
    const stride = Math.max(1, Math.floor(cloudB.count / 9000));
    const t = easeInOutCubic(this.morphProgress);
    const arc = Math.sin(Math.PI * t);

    for (let i = 0; i < cloudB.count; i += stride) {
      const p3 = i * 3;
      const nx = cloudA.positions[p3] * (1 - t) + cloudB.positions[p3] * t;
      const ny =
        cloudA.positions[p3 + 1] * (1 - t) +
        cloudB.positions[p3 + 1] * t +
        0.12 * arc;
      const nz = cloudA.positions[p3 + 2] * (1 - t) + cloudB.positions[p3 + 2] * t;

      const proj = this.projectNormalized(nx, ny, nz);
      const sx = proj.deckX * this.dpr;
      const sy = proj.deckY * this.dpr;
      if (sx < -6 || sx > w + 6 || sy < -6 || sy > h + 6) continue;

      const cIdx = Math.max(
        0,
        Math.min(5, Math.round(t < 0.5 ? cloudA.colorIdx[i] : cloudB.colorIdx[i]))
      );
      const pal = (t < 0.5 ? metaA : metaB).palette[cIdx] ?? metaB.palette[0];
      const weight = cloudA.weights[i] * (1 - t) + cloudB.weights[i] * t;
      const radius = (1.35 + weight * 1.55) * this.dpr;
      const color = pal?.color ?? "#EAE4D7";

      // Subtle soft halo
      ctx.globalAlpha = (0.10 + weight * 0.08) * this.cloudOpacity;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(sx, sy, radius * 1.85, 0, Math.PI * 2);
      ctx.fill();

      // Crisp matte-pastel disc
      ctx.globalAlpha = (0.48 + weight * 0.34) * this.cloudOpacity;
      ctx.beginPath();
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
