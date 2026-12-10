#!/usr/bin/env python3
"""
CLEAR: Canadian Landscape of E-cigarette Awareness & Research
Script 06: Synthesize Deterministic 40,000-Particle 3D Pointcloud States
Author: Willie Wu

Description:
    Synthesizes 4 bespoke, deterministic 40,000-particle 3D volumetric binary
    pointcloud states in <HHHBB format (8 bytes/particle = 320,000 bytes/file)
    under public/data/pointcloud/, plus public/data/pointcloud/manifest.json:
      - alveolar2d.bin ("2d"): 3D Alveolar Micro-Acinus (7 clustered 3D domes)
      - lung3d.bin ("3d"): 3D Airway Volume (G0-G23)
      - canada.bin ("canada"): Canada Radon & Vaping Map (3D coastline basemap + 13 pillars)
      - multiexposure.bin ("multiexposure"): Healthy vs. Vaping Airway (2 side-by-side 3D bronchial tubes)

    Coordinate convention (normalized 0.0..1.0 -> uint16 0..65535):
      - x: 0.0 left -> 1.0 right
      - y: 0.0 bottom -> 1.0 top (+y up Cartesian)
      - z: 0.0 back -> 1.0 front (center = 0.50 -> 32768)
      - colorIdx (uint8): index 0..5 into state.palette
      - weight (uint8): 0..255 relative particle size / matte opacity weight

    Mobile stratification rule:
      - Indices [0..14999] (first 15,000 particles = 120,000 bytes) are strictly
        stratified proportionally across every anatomical region / jurisdiction /
        exposure slab so mobile devices receive complete 3D spatial coverage.
"""

import json
import logging
import math
import os
import re
from typing import Any, Dict, List, Tuple

import numpy as np
from shapely.geometry import MultiPolygon, Point, Polygon
from shapely.ops import unary_union
from shapely.prepared import prep

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] (06_pointcloud) %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("CLEAR_Pointcloud")

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
WEB_DATA_DIR = os.path.join(BASE_DIR, "web", "data")
OUT_DIR = os.path.join(BASE_DIR, "public", "data", "pointcloud")

DESKTOP_COUNT = 40000
MOBILE_COUNT = 15000
EXPECTED_BYTES = DESKTOP_COUNT * 8  # 320,000 bytes

# Harmonized Nature / NMI matte pastel accents (indices 0..5)
ACCENT_COLORS = [
    "#EAB68C",  # 0: Pale Apricot
    "#A9B8EE",  # 1: Dusty Periwinkle
    "#94D2D6",  # 2: Mist Teal
    "#E6AEC0",  # 3: Blush Rose
    "#9FD5BE",  # 4: Misty Sage
    "#C7B7EA",  # 5: Soft Lavender
]

# Quiet structural neutral so anatomical & terrain scaffolds recede gently
NEUTRAL_IVORY = "#EAE4D7"

DEFAULT_RENDER_META: Dict[str, float] = {
    "additive": 0,
    "glow": 0.16,
    "fog": 0.28,
}

DTYPE_HHHBB = np.dtype(
    [
        ("x", "<u2"),
        ("y", "<u2"),
        ("z", "<u2"),
        ("c", "u1"),
        ("w", "u1"),
    ]
)


def _orthonormal_basis(axis: np.ndarray) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Returns unit axis k and two orthogonal unit vectors u, v."""
    norm = float(np.linalg.norm(axis))
    if norm < 1e-8:
        return np.array([0.0, 0.0, 1.0]), np.array([1.0, 0.0, 0.0]), np.array([0.0, 1.0, 0.0])
    k = axis / norm
    ref = np.array([1.0, 0.0, 0.0]) if abs(k[0]) < 0.85 else np.array([0.0, 1.0, 0.0])
    u = np.cross(k, ref)
    u /= max(1e-8, float(np.linalg.norm(u)))
    v = np.cross(k, u)
    return k, u, v


def _pack_and_stratify(
    rng: np.random.Generator,
    xyz: np.ndarray,
    color_idx: np.ndarray,
    weight: np.ndarray,
    strata: np.ndarray,
) -> bytes:
    """
    Validates 40,000 particles, stratifies indices [0..14999] proportionally across
    all strata labels, shuffles within the mobile prefix and desktop tail, and packs
    to <HHHBB binary bytes (320,000 bytes).
    """
    n = len(xyz)
    assert n == DESKTOP_COUNT, f"Expected {DESKTOP_COUNT} particles, got {n}"
    assert len(color_idx) == n and len(weight) == n and len(strata) == n

    unique_strata, counts = np.unique(strata, return_counts=True)
    exact_mobile = counts * (MOBILE_COUNT / float(DESKTOP_COUNT))
    mobile_alloc = np.floor(exact_mobile).astype(int)
    mobile_alloc = np.maximum(mobile_alloc, np.minimum(1, counts))
    diff = MOBILE_COUNT - int(mobile_alloc.sum())
    if diff > 0:
        frac = exact_mobile - mobile_alloc
        order = np.argsort(-frac)
        for idx in order:
            if diff == 0:
                break
            if mobile_alloc[idx] < counts[idx]:
                mobile_alloc[idx] += 1
                diff -= 1
    elif diff < 0:
        frac = exact_mobile - mobile_alloc
        order = np.argsort(frac)
        for idx in order:
            if diff == 0:
                break
            if mobile_alloc[idx] > 1:
                take = min(-diff, mobile_alloc[idx] - 1)
                mobile_alloc[idx] -= take
                diff += take

    assert int(mobile_alloc.sum()) == MOBILE_COUNT, "Mobile stratification sum mismatch"

    mobile_indices_list: List[np.ndarray] = []
    tail_indices_list: List[np.ndarray] = []
    for s_val, m_cnt in zip(unique_strata, mobile_alloc):
        idxs = np.flatnonzero(strata == s_val)
        perm = rng.permutation(idxs)
        mobile_indices_list.append(perm[:m_cnt])
        tail_indices_list.append(perm[m_cnt:])

    mobile_indices = np.concatenate(mobile_indices_list)
    tail_indices = np.concatenate(tail_indices_list)
    mobile_indices = mobile_indices[rng.permutation(len(mobile_indices))]
    tail_indices = tail_indices[rng.permutation(len(tail_indices))]
    final_order = np.concatenate([mobile_indices, tail_indices])

    xyz_c = np.clip(xyz[final_order], 0.0, 1.0)
    col_c = np.clip(color_idx[final_order], 0, 255).astype(np.uint8)
    wgt_c = np.clip(weight[final_order], 0, 255).astype(np.uint8)

    rec = np.empty(DESKTOP_COUNT, dtype=DTYPE_HHHBB)
    rec["x"] = np.rint(xyz_c[:, 0] * 65535.0).astype(np.uint16)
    rec["y"] = np.rint(xyz_c[:, 1] * 65535.0).astype(np.uint16)
    rec["z"] = np.rint(xyz_c[:, 2] * 65535.0).astype(np.uint16)
    rec["c"] = col_c
    rec["w"] = wgt_c

    raw = rec.tobytes()
    assert len(raw) == EXPECTED_BYTES, f"Expected {EXPECTED_BYTES} bytes, got {len(raw)}"
    return raw


def _sample_segment_3d(
    rng: np.random.Generator,
    p0: np.ndarray,
    p1: np.ndarray,
    count: int,
    spread: float,
) -> np.ndarray:
    """Samples particles along a 3D line segment with isotropic radial scatter."""
    t = rng.random(count)[:, None]
    pts = p0[None, :] * (1.0 - t) + p1[None, :] * t
    pts += rng.normal(0.0, spread, size=(count, 3))
    return pts


def _sample_tube_3d(
    rng: np.random.Generator,
    p0: np.ndarray,
    p1: np.ndarray,
    r0: float,
    r1: float,
    count: int,
    wall_bias: float = 0.78,
) -> np.ndarray:
    """Samples particles along a tapered 3D cylinder (hollow wall + faint lumen)."""
    axis = p1 - p0
    if float(np.linalg.norm(axis)) < 1e-6:
        return np.repeat(p0[None, :], count, axis=0)
    _, u_vec, v_vec = _orthonormal_basis(axis)

    u = rng.random(count)
    theta = rng.uniform(0.0, 2.0 * math.pi, size=count)
    r_at_u = r0 * (1.0 - u) + r1 * u
    radial_factor = np.where(
        rng.random(count) < wall_bias,
        rng.normal(0.96, 0.10, size=count),
        rng.uniform(0.18, 0.85, size=count),
    )
    radial = np.clip(radial_factor, 0.06, 1.14) * r_at_u

    center = p0[None, :] + u[:, None] * axis[None, :]
    offset = (
        (np.cos(theta) * radial)[:, None] * u_vec[None, :]
        + (np.sin(theta) * radial)[:, None] * v_vec[None, :]
    )
    return center + offset


def _sample_sphere_3d(
    rng: np.random.Generator,
    center: np.ndarray,
    radius_sigma: float,
    count: int,
    wobble_lobes: int = 0,
    phase: float = 0.0,
) -> np.ndarray:
    """Samples an isotropic 3D volumetric sphere with optional organic pseudopod lobes."""
    phi = rng.uniform(0.0, 2.0 * math.pi, size=count)
    cos_t = rng.uniform(-1.0, 1.0, size=count)
    sin_t = np.sqrt(1.0 - cos_t ** 2)
    r = np.abs(rng.normal(0.0, radius_sigma, size=count))
    if wobble_lobes > 0:
        r = r * (1.0 + 0.24 * np.sin(wobble_lobes * phi + phase) * sin_t)
    dirs = np.column_stack([sin_t * np.cos(phi), sin_t * np.sin(phi), cos_t])
    return center[None, :] + r[:, None] * dirs


def _sample_hemisphere_dome_3d(
    rng: np.random.Generator,
    center: np.ndarray,
    outward_normal: np.ndarray,
    radius: float,
    count: int,
    min_dot: float = -0.22,
) -> np.ndarray:
    """Samples a hollow 3D open-mouth alveolar sac dome with subtle septal ribbing."""
    k, u_vec, v_vec = _orthonormal_basis(outward_normal)
    # Rejection-free uniform cap sampling along local axis k
    dot_k = rng.uniform(min_dot, 1.0, size=count)
    sin_a = np.sqrt(np.maximum(0.0, 1.0 - dot_k ** 2))
    phi = rng.uniform(0.0, 2.0 * math.pi, size=count)

    dirs = (
        dot_k[:, None] * k[None, :]
        + (sin_a * np.cos(phi))[:, None] * u_vec[None, :]
        + (sin_a * np.sin(phi))[:, None] * v_vec[None, :]
    )
    # Subtle alveolar wall thickness and honeycomb ripple
    rib = 1.0 + 0.032 * np.cos(6.0 * phi) * sin_a
    r = radius * rib * rng.normal(1.0, 0.028, size=count)
    return center[None, :] + r[:, None] * dirs


def _sample_torus_3d(
    rng: np.random.Generator,
    center: np.ndarray,
    axis_normal: np.ndarray,
    major_r: float,
    minor_r: float,
    count: int,
) -> np.ndarray:
    """Samples a 3D toroidal capillary loop wrapping around a curved surface."""
    k, u_vec, v_vec = _orthonormal_basis(axis_normal)
    theta = rng.uniform(0.0, 2.0 * math.pi, size=count)
    phi = rng.uniform(0.0, 2.0 * math.pi, size=count)
    radial_dir = np.cos(theta)[:, None] * u_vec[None, :] + np.sin(theta)[:, None] * v_vec[None, :]
    tube_r = minor_r * rng.normal(0.82, 0.22, size=count)
    offset = (
        (major_r + tube_r * np.cos(phi))[:, None] * radial_dir
        + (tube_r * np.sin(phi))[:, None] * k[None, :]
    )
    return center[None, :] + offset


# =============================================================================
# STATE 1: 3D Alveolar Micro-Acinus ("2d")
# =============================================================================
def generate_alveolar_2d(rng: np.random.Generator) -> Tuple[bytes, Dict[str, Any]]:
    """
    Synthesizes 3D Alveolar Micro-Acinus (40,000 particles, z spanning [0.22, 0.78]):
      - 7 clustered 3D hemispherical alveolar sacs arranged around a central vestibule
      - 3D toroidal microvascular capillary loops wrapping each dome
      - 3D respiratory bronchiole stalk bifurcating into the acinus
      - 3D EGFR-mutant Type II progenitor clusters & 3D IL-1beta macrophage spheres
    """
    pts_list: List[np.ndarray] = []
    col_list: List[np.ndarray] = []
    wgt_list: List[np.ndarray] = []
    str_list: List[np.ndarray] = []

    # 1. 3D Respiratory Bronchiole Stalk & Bifurcation Vestibule (5,400 pts)
    stalk_specs = [
        (np.array([0.20, 0.75, 0.28]), np.array([0.36, 0.62, 0.39]), 0.042, 0.033, 2100),
        (np.array([0.36, 0.62, 0.39]), np.array([0.50, 0.50, 0.48]), 0.033, 0.027, 1700),
        (np.array([0.50, 0.50, 0.48]), np.array([0.43, 0.45, 0.44]), 0.024, 0.019, 800),
        (np.array([0.50, 0.50, 0.48]), np.array([0.58, 0.46, 0.53]), 0.024, 0.019, 800),
    ]
    stalk_pts_all = []
    for p0, p1, r0, r1, cnt in stalk_specs:
        stalk_pts_all.append(_sample_tube_3d(rng, p0, p1, r0, r1, cnt, wall_bias=0.84))
    stalk_pts = np.vstack(stalk_pts_all)
    n_stalk = len(stalk_pts)
    pts_list.append(stalk_pts)
    # Mostly warm ivory scaffold (0) with sparse inhaled apricot PM2.5 specks (5)
    col_list.append(np.where(rng.random(n_stalk) < 0.88, 0, 5).astype(np.uint8))
    wgt_list.append(rng.integers(75, 145, size=n_stalk, dtype=np.uint8))
    str_list.append(np.full(n_stalk, 0, dtype=np.int32))

    # 2. 7 Clustered 3D Hemispherical Alveolar Sacs (18,400 pts, z in [0.22, 0.78])
    sacs = [
        {"center": np.array([0.38, 0.60, 0.58]), "normal": np.array([-0.36, 0.42, 0.83]), "r": 0.145},
        {"center": np.array([0.64, 0.62, 0.36]), "normal": np.array([0.42, 0.48, -0.77]), "r": 0.145},
        {"center": np.array([0.52, 0.50, 0.62]), "normal": np.array([0.04, 0.10, 0.99]), "r": 0.155},
        {"center": np.array([0.34, 0.40, 0.37]), "normal": np.array([-0.66, -0.22, -0.72]), "r": 0.140},
        {"center": np.array([0.70, 0.44, 0.57]), "normal": np.array([0.72, -0.14, 0.68]), "r": 0.145},
        {"center": np.array([0.43, 0.28, 0.56]), "normal": np.array([-0.32, -0.68, 0.66]), "r": 0.140},
        {"center": np.array([0.62, 0.30, 0.37]), "normal": np.array([0.38, -0.62, -0.68]), "r": 0.145},
    ]
    sac_total = 18400
    per_sac = sac_total // len(sacs)
    sac_pts_all = []
    sac_col_all = []
    for idx, sac in enumerate(sacs):
        cnt = per_sac if idx < len(sacs) - 1 else sac_total - per_sac * (len(sacs) - 1)
        pts_s = _sample_hemisphere_dome_3d(
            rng, sac["center"], sac["normal"], sac["r"], cnt, min_dot=-0.20
        )
        pts_s[:, 2] = np.clip(pts_s[:, 2], 0.22, 0.78)
        sac_pts_all.append(pts_s)
        # Warm ivory dome wall (0) + subtle misty sage Type II surfactant lining (4)
        sac_col_all.append(np.where(rng.random(cnt) < 0.80, 0, 4).astype(np.uint8))

    pts_list.append(np.vstack(sac_pts_all))
    col_list.append(np.concatenate(sac_col_all))
    wgt_list.append(rng.integers(70, 150, size=sac_total, dtype=np.uint8))
    str_list.append(np.full(sac_total, 1, dtype=np.int32))

    # 3. 3D Toroidal Capillary Loops Wrapping Each Dome (7,200 pts) — Mist Teal (2)
    cap_total = 7200
    cap_per_sac = cap_total // len(sacs)
    cap_pts_all = []
    for idx, sac in enumerate(sacs):
        cnt = cap_per_sac if idx < len(sacs) - 1 else cap_total - cap_per_sac * (len(sacs) - 1)
        c_half = cnt // 2
        n_vec = sac["normal"] / float(np.linalg.norm(sac["normal"]))
        _, u_vec, v_vec = _orthonormal_basis(n_vec)
        # Loop 1: equatorial capillary belt wrapping dome rim
        axis_a = n_vec * 0.85 + u_vec * 0.52
        # Loop 2: orthogonal meridian capillary loop arcing over dome crown
        axis_b = u_vec * 0.76 + v_vec * 0.65
        ring_a = _sample_torus_3d(rng, sac["center"], axis_a, sac["r"] * 1.01, 0.0082, c_half)
        ring_b = _sample_torus_3d(rng, sac["center"], axis_b, sac["r"] * 0.99, 0.0078, cnt - c_half)
        ring_both = np.vstack([ring_a, ring_b])
        ring_both[:, 2] = np.clip(ring_both[:, 2], 0.22, 0.78)
        cap_pts_all.append(ring_both)

    pts_list.append(np.vstack(cap_pts_all))
    col_list.append(np.full(cap_total, 2, dtype=np.uint8))
    wgt_list.append(rng.integers(125, 210, size=cap_total, dtype=np.uint8))
    str_list.append(np.full(cap_total, 2, dtype=np.int32))

    # 4. 3D EGFR-Mutant Type II Progenitor Clusters (4,400 pts) — Dusty Periwinkle (1) & Misty Sage (4)
    egfr_centers = [
        np.array([0.45, 0.56, 0.72]),  # Primary marked EGFR niche on central/upper front sac
        np.array([0.66, 0.58, 0.28]),
        np.array([0.31, 0.42, 0.30]),
        np.array([0.72, 0.43, 0.65]),
        np.array([0.45, 0.26, 0.64]),
    ]
    t2_total = 4400
    t2_per = t2_total // len(egfr_centers)
    t2_pts_all = []
    t2_col_all = []
    for idx, nc in enumerate(egfr_centers):
        cnt = t2_per if idx < len(egfr_centers) - 1 else t2_total - t2_per * (len(egfr_centers) - 1)
        sph = _sample_sphere_3d(rng, nc, radius_sigma=0.021, count=cnt)
        sph[:, 2] = np.clip(sph[:, 2], 0.22, 0.78)
        dist = np.linalg.norm(sph - nc[None, :], axis=1)
        t2_pts_all.append(sph)
        t2_col_all.append(np.where(dist < 0.023, 1, 4).astype(np.uint8))

    pts_list.append(np.vstack(t2_pts_all))
    col_list.append(np.concatenate(t2_col_all))
    wgt_list.append(rng.integers(155, 240, size=t2_total, dtype=np.uint8))
    str_list.append(np.full(t2_total, 3, dtype=np.int32))

    # 5. 3D IL-1beta Macrophage Spheres + Ambient PM2.5 Specks (4,600 pts) — Blush Rose (3) & Pale Apricot (5)
    mac_total = 4600
    pm_speck_cnt = 900
    mac_sphere_total = mac_total - pm_speck_cnt
    mac_centers = [
        np.array([0.56, 0.52, 0.74]),  # Primary marked IL-1beta macrophage sphere
        np.array([0.36, 0.59, 0.67]),
        np.array([0.62, 0.61, 0.26]),
        np.array([0.39, 0.37, 0.32]),
        np.array([0.68, 0.45, 0.64]),
        np.array([0.58, 0.30, 0.32]),
    ]
    mac_per = mac_sphere_total // len(mac_centers)
    mac_pts_all = []
    mac_col_all = []
    for idx, mc in enumerate(mac_centers):
        cnt = mac_per if idx < len(mac_centers) - 1 else mac_sphere_total - mac_per * (len(mac_centers) - 1)
        sph = _sample_sphere_3d(rng, mc, radius_sigma=0.022, count=cnt, wobble_lobes=5, phase=idx * 0.9)
        sph[:, 2] = np.clip(sph[:, 2], 0.22, 0.78)
        mac_pts_all.append(sph)
        mac_col_all.append(np.where(rng.random(cnt) < 0.78, 3, 5).astype(np.uint8))

    # Dispersed 3D PM2.5 micro-deposition specks drifting through the acinar airspaces
    pm_pts = np.column_stack([
        rng.normal(0.51, 0.14, size=pm_speck_cnt),
        rng.normal(0.47, 0.14, size=pm_speck_cnt),
        np.clip(rng.uniform(0.24, 0.76, size=pm_speck_cnt), 0.22, 0.78),
    ])
    mac_pts_all.append(pm_pts)
    mac_col_all.append(np.full(pm_speck_cnt, 5, dtype=np.uint8))

    pts_list.append(np.vstack(mac_pts_all))
    col_list.append(np.concatenate(mac_col_all))
    wgt_list.append(rng.integers(165, 250, size=mac_total, dtype=np.uint8))
    str_list.append(np.full(mac_total, 4, dtype=np.int32))

    xyz = np.vstack(pts_list)
    col = np.concatenate(col_list)
    wgt = np.concatenate(wgt_list)
    strata = np.concatenate(str_list)
    raw = _pack_and_stratify(rng, xyz, col, wgt, strata)

    meta = {
        "id": "2d",
        "file": "/data/pointcloud/alveolar2d.bin",
        "kind": "3d-acinus",
        "title": "3D Alveolar Micro-Acinus",
        "subtitle": "Clustered 3D Alveolar Sacs, Capillary Loops & IL-1β Macrophages",
        "caption": "Seven clustered 3D alveolar sacs fed by a respiratory bronchiole stalk, showing how inhaled PM2.5 recruits IL-1β macrophage spheres beside EGFR-mutant Type II cells.",
        "studentTakeaway": "Even without smoking, tiny PM2.5 particles reach delicate lung air sacs and signal immune cells to release IL-1β, waking up pre-existing EGFR mutations.",
        "researchSpec": "Hill & Swanton (Nature 2023, PMID:37020004): PM2.5 triggers macrophage influx and IL-1β signaling that promotes EGFR-mutant alveolar Type II progenitor expansion (15–20% global LCINS share, LoPiccolo 2024).",
        "scaleLabel": "180 μm 3D Alveolar Acinus",
        "scaleRatio": "7 Clustered Sacs · 40,000 pts",
        "palette": [
            {"color": NEUTRAL_IVORY, "name": "Alveolar Sac Walls", "detail": "Type I squamous dome membranes & respiratory bronchiole stalk"},
            {"color": ACCENT_COLORS[1], "name": "EGFR Type II Niche", "detail": "Pre-existing EGFR Exon 19del / L858R progenitor clusters"},
            {"color": ACCENT_COLORS[2], "name": "Toroidal Capillary Loops", "detail": "3D gas-exchange microvascular rings wrapping each dome"},
            {"color": ACCENT_COLORS[3], "name": "IL-1β Macrophages", "detail": "Inflammatory 3D macrophage spheres driving LCINS promotion"},
            {"color": ACCENT_COLORS[4], "name": "Surfactant Type II", "detail": "Healthy cuboidal Type II pneumocytes across alveolar domes"},
            {"color": ACCENT_COLORS[0], "name": "PM2.5 Micro-Deposits", "detail": "Ambient fine particulate & co-exposure specks in airspaces"},
        ],
        "marks": [
            {"label": "EGFR Type II Niche", "x": 0.45, "y": 0.56, "z": 0.72, "color": ACCENT_COLORS[1]},
            {"label": "IL-1β Macrophage Sphere", "x": 0.56, "y": 0.52, "z": 0.74, "color": ACCENT_COLORS[3]},
            {"label": "Toroidal Capillary Loop", "x": 0.70, "y": 0.44, "z": 0.69, "color": ACCENT_COLORS[2]},
            {"label": "Respiratory Bronchiole Stalk", "x": 0.28, "y": 0.69, "z": 0.34, "color": NEUTRAL_IVORY},
        ],
        "render": dict(DEFAULT_RENDER_META),
        "camera": {
            "rotX": 0.34,
            "rotY": -0.28,
            "zoom": 1.06,
            "swayYawDeg": 4.5,
            "swayPitchDeg": 2.0,
        },
    }
    return raw, meta


# =============================================================================
# STATE 2: 3D Volumetric Bronchial Airway Tree (G0-G23) ("3d")
# =============================================================================
def _inside_lung_lobe(p: np.ndarray, side: int) -> bool:
    """Checks whether 3D point p is comfortably inside right (-1) or left (+1) lung lobe."""
    cx = 0.32 if side < 0 else 0.68
    cy = 0.42
    cz = 0.50
    rx = 0.175 if side < 0 else 0.168
    ry = 0.31
    rz = 0.22
    dx = (p[0] - cx) / rx
    dy = (p[1] - cy) / ry
    dz = (p[2] - cz) / rz
    apex_taper = 1.0 - 0.38 * max(0.0, (p[1] - 0.45) / 0.30)
    val = (dx / max(0.45, apex_taper)) ** 2 + dy ** 2 + (dz / max(0.55, apex_taper)) ** 2
    if val > 1.0:
        return False
    if side > 0 and p[0] < 0.60 and p[1] < 0.43:
        notch = ((p[0] - 0.52) / 0.085) ** 2 + ((p[1] - 0.27) / 0.14) ** 2
        if notch < 0.85:
            return False
    return True


def generate_lung_3d(rng: np.random.Generator) -> Tuple[bytes, Dict[str, Any]]:
    """
    Synthesizes 3D Airway Volume (G0-G23) inside bilateral lung lobes:
      - G0-G4: Trachea, carina & lobar bronchi (#EAB68C proximal coil carbonyls)
      - G5-G11: Dichotomous conducting bronchioles (#EAE4D7 / #A9B8EE scaffold)
      - G12-G23: Terminal acinar clusters (#94D2D6 PM2.5 + #E6AEC0 radon alpha acini)
      - Bilateral pleural contour envelope receding quietly in ivory/periwinkle
    """
    pts_list: List[np.ndarray] = []
    col_list: List[np.ndarray] = []
    wgt_list: List[np.ndarray] = []
    str_list: List[np.ndarray] = []

    # 1. G0 Trachea + G1 Mainstem Bronchi + G2-G4 Lobar/Segmental (8,800 pts)
    g0_g4_segments: List[Tuple[np.ndarray, np.ndarray, float, float, int, int]] = []
    trachea_top = np.array([0.50, 0.91, 0.48])
    carina = np.array([0.50, 0.68, 0.50])
    g0_g4_segments.append((trachea_top, carina, 0.030, 0.026, 2200, 0))

    r_main = np.array([0.38, 0.59, 0.50])
    l_main = np.array([0.62, 0.58, 0.50])
    g0_g4_segments.append((carina, r_main, 0.023, 0.019, 1200, 1))
    g0_g4_segments.append((carina, l_main, 0.022, 0.018, 1200, 1))

    # G2-G4 Lobar & Segmental seeds with anterior/posterior 3D depth stratification
    lobar_targets = [
        (r_main, np.array([0.33, 0.67, 0.44]), 0.016, 0.012, -1),  # RUL posterior-apical
        (r_main, np.array([0.30, 0.50, 0.59]), 0.016, 0.012, -1),  # RML anterior
        (r_main, np.array([0.33, 0.36, 0.41]), 0.017, 0.013, -1),  # RLL posterior-basal
        (l_main, np.array([0.67, 0.66, 0.55]), 0.016, 0.012, +1),  # LUL anterior-apical
        (l_main, np.array([0.68, 0.39, 0.42]), 0.017, 0.013, +1),  # LLL posterior-basal
    ]

    for p0, p1, r0, r1, _side in lobar_targets:
        g0_g4_segments.append((p0, p1, r0, r1, 840, 2))

    # Dichotomous branches G5-G11 (10,200 pts) and terminal acini G12-G23 (14,000 pts)
    g5_g11_segments: List[Tuple[np.ndarray, np.ndarray, float, float]] = []
    acini_centers: List[Tuple[np.ndarray, int]] = []

    def expand_branch(
        start: np.ndarray,
        direction: np.ndarray,
        length: float,
        radius: float,
        depth: int,
        side: int,
    ) -> None:
        if depth > 4:
            acini_centers.append((start, side))
            return
        for branch_sign in (-1.0, 1.0):
            angle_xy = branch_sign * rng.uniform(0.36, 0.62)
            angle_z = rng.uniform(-0.58, 0.58) + (0.34 * branch_sign if depth % 2 else -0.28 * branch_sign)
            ca, sa = math.cos(angle_xy), math.sin(angle_xy)
            new_dir = np.array([
                direction[0] * ca - direction[1] * sa,
                direction[0] * sa + direction[1] * ca - 0.13,
                direction[2] * 0.65 + angle_z,
            ])
            nrm = float(np.linalg.norm(new_dir))
            if nrm < 1e-6:
                continue
            new_dir /= nrm

            step = length * rng.uniform(0.78, 0.95)
            end = start + new_dir * step
            if not _inside_lung_lobe(end, side):
                cx = 0.32 if side < 0 else 0.68
                inward = np.array([cx, 0.42, 0.50]) - end
                inward /= max(1e-6, float(np.linalg.norm(inward)))
                end = start + (new_dir * 0.55 + inward * 0.45) * (step * 0.72)

            r_next = radius * 0.80
            g5_g11_segments.append((start, end, radius, r_next))
            expand_branch(end, new_dir, step, r_next, depth + 1, side)

    for p0, p1, _r0, r1, side in lobar_targets:
        base_dir = p1 - p0
        base_dir /= np.linalg.norm(base_dir)
        expand_branch(p1, base_dir, 0.092, r1, depth=1, side=side)

    # Pack G0-G4 segments (8,800 pts) — Pale Apricot (#EAB68C, 5) proximal coil carbonyls
    g04_pts_all = []
    g04_col_all = []
    for p0, p1, r0, r1, cnt, gen_grp in g0_g4_segments:
        t_pts = _sample_tube_3d(rng, p0, p1, r0, r1, cnt, wall_bias=0.82)
        g04_pts_all.append(t_pts)
        # Primarily Pale Apricot (#EAB68C, 5) with ivory tracheal rings (0) in distal lobars
        prob_carbonyl = 0.86 if gen_grp <= 1 else 0.74
        g04_col_all.append(np.where(rng.random(cnt) < prob_carbonyl, 5, 0).astype(np.uint8))
    g04_pts = np.vstack(g04_pts_all)
    pts_list.append(g04_pts)
    col_list.append(np.concatenate(g04_col_all))
    wgt_list.append(rng.integers(155, 245, size=len(g04_pts), dtype=np.uint8))
    str_list.append(np.full(len(g04_pts), 0, dtype=np.int32))

    # Pack G5-G11 conducting bronchioles (10,200 pts) — Ivory (0), Dusty Periwinkle (1), Misty Sage cilia (4)
    g511_target = 10200
    per_b = max(30, g511_target // max(1, len(g5_g11_segments)))
    g511_all = []
    for p0, p1, r0, r1 in g5_g11_segments:
        g511_all.append(_sample_tube_3d(rng, p0, p1, r0, r1, per_b, wall_bias=0.80))
    g511_pts = np.vstack(g511_all)
    if len(g511_pts) > g511_target:
        g511_pts = g511_pts[:g511_target]
    elif len(g511_pts) < g511_target:
        pad = g511_target - len(g511_pts)
        idx = rng.integers(0, len(g511_pts), size=pad)
        g511_pts = np.vstack([g511_pts, g511_pts[idx] + rng.normal(0.0, 0.004, size=(pad, 3))])
    pts_list.append(g511_pts)
    r_col = rng.random(g511_target)
    col_g511 = np.where(r_col < 0.56, 0, np.where(r_col < 0.80, 1, 4)).astype(np.uint8)
    col_list.append(col_g511)
    wgt_list.append(rng.integers(105, 185, size=g511_target, dtype=np.uint8))
    str_list.append(np.full(g511_target, 1, dtype=np.int32))

    # Pack G12-G23 Terminal Acinar Clusters (14,000 pts) — Mist Teal PM2.5 (2) & Blush Rose Radon alpha (3)
    acini_target = 14000
    per_ac = max(60, acini_target // max(1, len(acini_centers)))
    ac_pts_all = []
    ac_col_all = []
    for idx, (ac_c, _side) in enumerate(acini_centers):
        sub_pts = []
        for b in range(3):
            b_cnt = per_ac // 3 if b < 2 else per_ac - 2 * (per_ac // 3)
            ang = b * 2.094 + idx * 0.5
            berry_c = ac_c + np.array([math.cos(ang) * 0.016, math.sin(ang) * 0.016, rng.uniform(-0.014, 0.014)])
            pts_b = _sample_sphere_3d(rng, berry_c, radius_sigma=0.014, count=b_cnt)
            sub_pts.append(pts_b)
        ac_pts_all.append(np.vstack(sub_pts))
        ac_col_all.append(np.where(rng.random(per_ac) < 0.58, 2, 3).astype(np.uint8))

    ac_pts = np.vstack(ac_pts_all)
    ac_col = np.concatenate(ac_col_all)
    if len(ac_pts) > acini_target:
        ac_pts = ac_pts[:acini_target]
        ac_col = ac_col[:acini_target]
    elif len(ac_pts) < acini_target:
        pad = acini_target - len(ac_pts)
        idx = rng.integers(0, len(ac_pts), size=pad)
        ac_pts = np.vstack([ac_pts, ac_pts[idx] + rng.normal(0.0, 0.005, size=(pad, 3))])
        ac_col = np.concatenate([ac_col, ac_col[idx]])
    pts_list.append(ac_pts)
    col_list.append(ac_col)
    wgt_list.append(rng.integers(140, 240, size=acini_target, dtype=np.uint8))
    str_list.append(np.full(acini_target, 2, dtype=np.int32))

    # 4. Bilateral Pleural Envelope Shell (7,000 pts) — Quiet Warm Ivory (0) & Dusty Periwinkle (1)
    shell_target = DESKTOP_COUNT - (len(g04_pts) + g511_target + acini_target)
    shell_pts = []
    for side in (-1, +1):
        cx = 0.32 if side < 0 else 0.68
        cy, cz = 0.42, 0.50
        rx, ry, rz = (0.180 if side < 0 else 0.174), 0.32, 0.225
        accepted = []
        while sum(len(a) for a in accepted) < shell_target // 2:
            batch = 4000
            phi = rng.uniform(0.0, 2.0 * math.pi, size=batch)
            cos_t = rng.uniform(-1.0, 1.0, size=batch)
            sin_t = np.sqrt(1.0 - cos_t ** 2)
            y_v = cy + ry * cos_t
            taper = np.maximum(0.45, 1.0 - 0.38 * np.maximum(0.0, (y_v - 0.45) / 0.30))
            x_v = cx + rx * taper * sin_t * np.cos(phi) + rng.normal(0.0, 0.003, size=batch)
            z_v = cz + rz * taper * sin_t * np.sin(phi) + rng.normal(0.0, 0.003, size=batch)
            pts_b = np.column_stack([x_v, y_v, z_v])
            if side > 0:
                notch_mask = ~(
                    (pts_b[:, 0] < 0.60)
                    & (pts_b[:, 1] < 0.43)
                    & (((pts_b[:, 0] - 0.52) / 0.085) ** 2 + ((pts_b[:, 1] - 0.27) / 0.14) ** 2 < 0.85)
                )
                pts_b = pts_b[notch_mask]
            accepted.append(pts_b)
        side_pts = np.vstack(accepted)[: shell_target // 2]
        shell_pts.append(side_pts)
    sh_arr = np.vstack(shell_pts)
    if len(sh_arr) < shell_target:
        pad = shell_target - len(sh_arr)
        sh_arr = np.vstack([sh_arr, sh_arr[:pad]])
    pts_list.append(sh_arr[:shell_target])
    col_list.append(np.where(rng.random(shell_target) < 0.62, 1, 0).astype(np.uint8))
    wgt_list.append(rng.integers(45, 90, size=shell_target, dtype=np.uint8))
    str_list.append(np.full(shell_target, 3, dtype=np.int32))

    xyz = np.vstack(pts_list)
    col = np.concatenate(col_list)
    wgt = np.concatenate(wgt_list)
    strata = np.concatenate(str_list)
    raw = _pack_and_stratify(rng, xyz, col, wgt, strata)

    meta = {
        "id": "3d",
        "file": "/data/pointcloud/lung3d.bin",
        "kind": "3d-volume",
        "title": "3D Airway Volume (G0–G23)",
        "subtitle": "Proximal Hot-Coil Carbonyls & Deep Acinar PM2.5 / Radon Deposition",
        "caption": "24-generation dichotomous airway volume contrasting proximal thermal aldehyde impaction at the carina (G0–G4) with deep acinar PM2.5 and radon alpha-decay clusters (G12–G23).",
        "studentTakeaway": "Overheated vape coils deposit irritating acrolein and formaldehyde along the upper airways, while ultrafine particles and radon alpha radiation penetrate deep into terminal air sacs.",
        "researchSpec": "Dichotomous G0–G23 airway deposition: G0–G4 thermal carbonyls (Sleiman 2016, PMID:27461870; Jensen 2015, PMID:25607446) vs G12–G23 sub-micron aerosol & radon Po-218/Po-214 alpha loci (Darby 2005, PMID:15613366).",
        "scaleLabel": "24-cm Bilateral Thoracic Volume",
        "scaleRatio": "G0–G23 Airway Tree · 40,000 pts",
        "palette": [
            {"color": NEUTRAL_IVORY, "name": "Bronchial Scaffold", "detail": "G5–G11 conducting airway walls & structural collagen frame"},
            {"color": ACCENT_COLORS[1], "name": "Pleural Envelope", "detail": "Bilateral thoracic boundary & conducting scaffold"},
            {"color": ACCENT_COLORS[2], "name": "G12–G23 PM2.5 Acini", "detail": "Terminal alveolar penetration of sub-micron aerosol"},
            {"color": ACCENT_COLORS[3], "name": "Radon α-Decay Acini", "detail": "G12–G23 terminal polonium-218/214 alpha hotspots"},
            {"color": ACCENT_COLORS[4], "name": "Ciliary Clearance Zone", "detail": "9.8 Hz mucociliary escalator along healthy bronchi"},
            {"color": ACCENT_COLORS[0], "name": "G0–G4 Coil Carbonyls", "detail": "Proximal acrolein (EPA RfC 0.02 μg/m³) & formaldehyde plume"},
        ],
        "marks": [
            {"label": "G0–G1 Carina (Thermal Carbonyls)", "x": 0.50, "y": 0.70, "z": 0.50, "color": ACCENT_COLORS[0]},
            {"label": "G2–G4 Lobar Coil Deposition", "x": 0.35, "y": 0.54, "z": 0.56, "color": ACCENT_COLORS[0]},
            {"label": "G5–G11 Ciliary Clearance Zone", "x": 0.67, "y": 0.55, "z": 0.52, "color": ACCENT_COLORS[4]},
            {"label": "G12–G23 Acini (PM2.5 + Radon α)", "x": 0.32, "y": 0.30, "z": 0.42, "color": ACCENT_COLORS[3]},
        ],
        "render": dict(DEFAULT_RENDER_META),
        "camera": {
            "rotX": 0.16,
            "rotY": -0.34,
            "zoom": 1.06,
            "swayYawDeg": 4.5,
            "swayPitchDeg": 2.0,
        },
    }
    return raw, meta


# =============================================================================
# STATE 3: 3D Canada Radon & Vaping Relief ("canada")
# =============================================================================
def _parse_svg_path_to_shapely(path_d: str) -> Any:
    """Parses multi-part SVG M/L/Z path_d into a clean Shapely Polygon/MultiPolygon."""
    parts = [p.strip() for p in re.split(r"[Zz]", path_d.strip()) if p.strip()]
    polys: List[Polygon] = []
    for part in parts:
        nums = [float(x) for x in re.findall(r"-?\d+(?:\.\d+)?", part)]
        coords = [(nums[i], nums[i + 1]) for i in range(0, len(nums) - 1, 2)]
        if len(coords) >= 3:
            poly = Polygon(coords)
            if not poly.is_valid:
                poly = poly.buffer(0)
            if not poly.is_empty:
                if isinstance(poly, Polygon):
                    polys.append(poly)
                elif isinstance(poly, MultiPolygon):
                    polys.extend(list(poly.geoms))
    if not polys:
        raise ValueError("Empty geometry parsed from SVG path_d")
    return unary_union(polys)


def _sample_coastline_xy(
    rng: np.random.Generator,
    geom: Any,
    count: int,
    jitter: float = 0.38,
) -> np.ndarray:
    """Samples points along exterior coastlines of a Polygon/MultiPolygon weighted by perimeter."""
    if count <= 0:
        return np.empty((0, 2), dtype=float)
    polys = list(geom.geoms) if isinstance(geom, MultiPolygon) else [geom]
    perims = np.array([p.exterior.length for p in polys], dtype=float)
    total_perim = float(perims.sum())
    if total_perim <= 0:
        return np.empty((0, 2), dtype=float)
    perims /= total_perim
    p_alloc = rng.multinomial(count, perims)
    pts: List[List[float]] = []
    for poly, k in zip(polys, p_alloc):
        if k <= 0:
            continue
        ext = poly.exterior
        dists = rng.uniform(0.0, ext.length, size=int(k))
        for d in dists:
            pt = ext.interpolate(float(d))
            pts.append([pt.x + float(rng.normal(0.0, jitter)), pt.y + float(rng.normal(0.0, jitter))])
    return np.array(pts, dtype=float)


def _sample_interior_xy(rng: np.random.Generator, geom: Any, count: int) -> np.ndarray:
    """Rejection-samples interior points inside a Shapely Polygon/MultiPolygon."""
    if count <= 0:
        return np.empty((0, 2), dtype=float)
    minx, miny, maxx, maxy = geom.bounds
    prep_geom = prep(geom)
    interior_pts: List[List[float]] = []
    batch = max(512, count * 3)
    while len(interior_pts) < count:
        xs = rng.uniform(minx, maxx, size=batch)
        ys = rng.uniform(miny, maxy, size=batch)
        for x, y in zip(xs, ys):
            if prep_geom.contains(Point(float(x), float(y))):
                interior_pts.append([float(x), float(y)])
                if len(interior_pts) >= count:
                    break
    return np.array(interior_pts[:count], dtype=float)


def _sample_hex_pillar_3d(
    rng: np.random.Generator,
    cx: float,
    cz: float,
    y_floor: float,
    y_top: float,
    radius: float,
    count: int,
    sides: int = 6,
) -> Tuple[np.ndarray, np.ndarray]:
    """
    Samples a crisp 3D hexagonal/cylindrical vertical data pillar rising straight up
    from (cx, y_floor, cz) to (cx, y_top, cz) with:
      - Faceted vertical pillar shaft (66% of particles)
      - Luminous dense top cap ring + bevel plateau (24% of particles)
      - Subtle circular base halo ring on the basemap plane (10% of particles)
    Returns (xyz, role_mask) where role_mask is 0=shaft, 1=cap, 2=halo.
    """
    n_cap = max(24, int(round(count * 0.24)))
    n_halo = max(16, int(round(count * 0.10)))
    n_shaft = count - n_cap - n_halo

    def _poly_ring_xz(cnt: int, rad: float, rad_jitter: float) -> np.ndarray:
        t = rng.uniform(0.0, float(sides), size=cnt)
        seg = np.floor(t).astype(int) % sides
        frac = t - np.floor(t)
        a0 = (seg / float(sides)) * 2.0 * math.pi + math.pi / 6.0
        a1 = ((seg + 1) / float(sides)) * 2.0 * math.pi + math.pi / 6.0
        px = (1.0 - frac) * np.cos(a0) + frac * np.cos(a1)
        pz = (1.0 - frac) * np.sin(a0) + frac * np.sin(a1)
        r_scale = rad * (1.0 + rng.normal(0.0, rad_jitter, size=cnt))
        return np.column_stack([cx + px * r_scale, cz + pz * r_scale])

    # Vertical shaft stratified cleanly along y_floor..y_top
    shaft_xz = _poly_ring_xz(n_shaft, radius, rad_jitter=0.045)
    shaft_y = y_floor + rng.random(n_shaft) * max(0.005, (y_top - y_floor))

    # Luminous dense cap ring + inner bevel disc at y_top
    n_cap_ring = int(round(n_cap * 0.68))
    n_cap_disc = n_cap - n_cap_ring
    cap_ring_xz = _poly_ring_xz(n_cap_ring, radius * 1.04, rad_jitter=0.03)
    ang_d = rng.uniform(0.0, 2.0 * math.pi, size=n_cap_disc)
    rad_d = radius * np.sqrt(rng.uniform(0.0, 0.92, size=n_cap_disc))
    cap_disc_xz = np.column_stack([cx + np.cos(ang_d) * rad_d, cz + np.sin(ang_d) * rad_d])
    cap_xz = np.vstack([cap_ring_xz, cap_disc_xz])
    cap_y = y_top + rng.normal(0.0, 0.0025, size=n_cap)

    # Subtle base halo ring around pillar foot on basemap
    ang_h = rng.uniform(0.0, 2.0 * math.pi, size=n_halo)
    rad_h = radius * rng.normal(1.38, 0.10, size=n_halo)
    halo_xz = np.column_stack([cx + np.cos(ang_h) * rad_h, cz + np.sin(ang_h) * rad_h])
    halo_y = y_floor + rng.normal(0.0, 0.0025, size=n_halo)

    xyz = np.vstack([
        np.column_stack([shaft_xz[:, 0], shaft_y, shaft_xz[:, 1]]),
        np.column_stack([cap_xz[:, 0], cap_y, cap_xz[:, 1]]),
        np.column_stack([halo_xz[:, 0], halo_y, halo_xz[:, 1]]),
    ])
    roles = np.concatenate([
        np.zeros(n_shaft, dtype=np.int32),
        np.ones(n_cap, dtype=np.int32),
        np.full(n_halo, 2, dtype=np.int32),
    ])
    return xyz, roles


def generate_canada_spatial(rng: np.random.Generator) -> Tuple[bytes, Dict[str, Any]]:
    """
    Synthesizes Canada Radon & Vaping Map from exact Albers-projected SVG polygons
    in web/data/canada_svg_provinces.json:
      - ~21,000 particles along crisp exterior coastlines, provincial borders, and
        subtle basemap terrain on a horizontal tabletop plane (y ~ 0.24..0.27,
        North at smaller z, South at larger z) in warm ivory / mist teal / sage.
      - ~19,000 particles as 13 crisp 3D hexagonal/cylindrical vertical data pillars
        rising straight up from each jurisdiction's centroid (y = 0.25..0.82)
        proportional to HC-RADON-2012 (>200 Bq/m³) & CTNS 2022 youth 15–19 vaping.
      - Topped with luminous pastel cap rings and subtle base halos (NU permafrost ring).
    """
    svg_path = os.path.join(WEB_DATA_DIR, "canada_svg_provinces.json")
    with open(svg_path, "r", encoding="utf-8") as f:
        provinces = json.load(f)

    assert len(provinces) == 13, f"Expected 13 jurisdictions, got {len(provinces)}"

    geoms: Dict[str, Any] = {}
    all_minx, all_miny = float("inf"), float("inf")
    all_maxx, all_maxy = float("-inf"), float("-inf")

    for p in provinces:
        code = p["code"]
        g = _parse_svg_path_to_shapely(p["path_d"])
        geoms[code] = g
        b = g.bounds
        all_minx = min(all_minx, b[0])
        all_miny = min(all_miny, b[1])
        all_maxx = max(all_maxx, b[2])
        all_maxy = max(all_maxy, b[3])

    width = all_maxx - all_minx
    height = all_maxy - all_miny
    scale = 0.86 / max(width, height)
    mid_x = 0.5 * (all_minx + all_maxx)
    mid_y = 0.5 * (all_miny + all_maxy)

    # Map lies horizontally in (x, z) plane: x = West->East, z = North (back)->South (front)
    def to_norm_xz(xy: np.ndarray) -> np.ndarray:
        if len(xy) == 0:
            return xy
        nx = 0.50 + (xy[:, 0] - mid_x) * scale
        nz = 0.50 + (xy[:, 1] - mid_y) * scale
        return np.column_stack([nx, nz])

    # ~21,000 basemap particles + ~19,000 pillar particles = 40,000 total
    base_alloc = {
        "BC": 2150,
        "AB": 1350,
        "SK": 1250,
        "MB": 1400,
        "ON": 2800,
        "QC": 3350,
        "NB": 580,
        "NS": 680,
        "PE": 240,
        "NL": 1650,
        "YT": 1350,
        "NT": 1950,
        "NU": 2250,
    }
    pillar_alloc = {
        "BC": 1300,
        "AB": 1300,
        "SK": 1600,
        "MB": 1750,
        "ON": 1350,
        "QC": 1450,
        "NB": 1850,
        "NS": 1550,
        "PE": 1250,
        "NL": 1650,
        "YT": 1750,
        "NT": 1250,
        "NU": 950,
    }
    assert sum(base_alloc.values()) == 21000, f"Basemap sum {sum(base_alloc.values())}"
    assert sum(pillar_alloc.values()) == 19000, f"Pillar sum {sum(pillar_alloc.values())}"
    assert sum(base_alloc.values()) + sum(pillar_alloc.values()) == DESKTOP_COUNT

    y_floor = 0.252

    def _pillar_y_top(p_row: Dict[str, Any]) -> float:
        code_r = p_row["code"]
        if code_r == "NU":
            # 0.0% radon permafrost & CTNS not sampled -> low permafrost ring
            return 0.268
        radon = float(p_row["radon_homes_above_200_bq_pct"] or 0.0)
        v15_19 = p_row["vaping_15_19_pct"]
        radon_norm = radon / 20.6
        if v15_19 is not None:
            vape_norm = float(v15_19) / 23.4
            # Radon-anchored height with secondary youth vaping lift so NB peaks highest
            score = 0.72 * radon_norm + 0.28 * vape_norm
        else:
            score = 0.86 * radon_norm
        # NB (20.6% radon, 13.6% vaping -> score ~0.883) maps cleanly to 0.76
        return min(0.76, max(0.30, 0.26 + 0.50 * (score / 0.883)))

    pts_list: List[np.ndarray] = []
    col_list: List[np.ndarray] = []
    wgt_list: List[np.ndarray] = []
    str_list: List[np.ndarray] = []

    norm_centroids: Dict[str, Tuple[float, float]] = {}
    y_tops: Dict[str, float] = {}

    # Subtle centroid offsets for dense Maritime cluster so NB, NS, PE pillars never collide
    maritime_nudges = {
        "NB": (0.0, 0.0),
        "NS": (0.014, 0.005),
        "PE": (0.002, -0.007),
    }

    for stratum_idx, p in enumerate(provinces):
        code = p["code"]
        g = geoms[code]
        b_cnt = base_alloc[code]
        p_cnt = pillar_alloc[code]
        radon = float(p["radon_homes_above_200_bq_pct"] or 0.0)
        v15_19 = p["vaping_15_19_pct"]  # None for YT, NT, NU

        # 1. Horizontal Basemap: 65% crisp coastline/borders + 35% subtle interior fill
        n_border = int(round(b_cnt * 0.65))
        n_fill = b_cnt - n_border
        border_xz = to_norm_xz(_sample_coastline_xy(rng, g, n_border, jitter=0.22))
        fill_xz = to_norm_xz(_sample_interior_xy(rng, g, n_fill))
        base_xz = np.vstack([border_xz, fill_xz])
        border_y = 0.258 + rng.normal(0.0, 0.0035, size=n_border)
        fill_y = 0.248 + rng.normal(0.0, 0.005, size=n_fill)
        base_y = np.concatenate([border_y, fill_y])
        base_xyz = np.column_stack([base_xz[:, 0], base_y, base_xz[:, 1]])

        # Quiet basemap colors: warm ivory borders, mist teal moderate terrain, sage CTNS-null territories
        if v15_19 is None:
            base_border_col = np.where(rng.random(n_border) < 0.72, 4, 0).astype(np.uint8)
            base_fill_col = np.full(n_fill, 4, dtype=np.uint8)
        elif code in ("QC", "AB", "SK", "MB", "NS", "NL", "PE", "NB"):
            base_border_col = np.where(rng.random(n_border) < 0.80, 0, 2).astype(np.uint8)
            base_fill_col = np.where(rng.random(n_fill) < 0.68, 2, 0).astype(np.uint8)
        else:
            base_border_col = np.full(n_border, 0, dtype=np.uint8)
            base_fill_col = np.where(rng.random(n_fill) < 0.82, 0, 2).astype(np.uint8)
        base_col = np.concatenate([base_border_col, base_fill_col])
        base_wgt = np.concatenate([
            rng.integers(105, 165, size=n_border, dtype=np.uint8),
            rng.integers(45, 92, size=n_fill, dtype=np.uint8),
        ])

        # 2. Rising 3D Vertical Pillar at jurisdiction centroid
        rep_poly = max(g.geoms, key=lambda gp: gp.area) if isinstance(g, MultiPolygon) else g
        rp = rep_poly.representative_point()
        nc = to_norm_xz(np.array([[rp.x, rp.y]]))[0]
        dx_n, dz_n = maritime_nudges.get(code, (0.0, 0.0))
        cx = float(nc[0]) + dx_n
        cz = float(nc[1]) + dz_n
        norm_centroids[code] = (cx, cz)

        y_top = _pillar_y_top(p)
        y_tops[code] = y_top

        if code in ("NB", "NS", "PE"):
            pillar_r = 0.0098
        elif code == "NU":
            pillar_r = 0.022
        else:
            pillar_r = 0.0145

        pillar_xyz, roles = _sample_hex_pillar_3d(
            rng, cx, cz, y_floor, y_top, radius=pillar_r, count=p_cnt, sides=6
        )

        # Pillar colors matching 6-slot palette:
        # 0 Ivory (#EAE4D7): Lower baseline (ON, BC) & quiet basemap coastlines
        # 1 Dusty Periwinkle (#A9B8EE): Peak Youth Vaping (NL 23.4%, NS 21.7%, PE 18.8%)
        # 2 Mist Teal (#94D2D6): Moderate Exposure (QC 8.2%/15.1%, AB 5.7%/13.1%)
        # 3 Blush Rose (#E6AEC0): Peak Radon >=19% (NB 20.6%, YT 19.6%, MB 19.4%)
        # 4 Misty Sage (#9FD5BE): Territories CTNS Null (NT 5.4%, NU 0.0% permafrost ring)
        # 5 Pale Apricot (#EAB68C): Elevated Radon 10-18% (SK 15.7%, NS 10.7%)
        if v15_19 is None:
            if radon >= 15.0:
                p_main_col = np.where(rng.random(p_cnt) < 0.78, 3, 4).astype(np.uint8)
                p_wgt_base = rng.integers(155, 235, size=p_cnt, dtype=np.uint8)
            else:
                p_main_col = np.full(p_cnt, 4, dtype=np.uint8)
                p_wgt_base = rng.integers(120 if code == "NU" else 140, 210, size=p_cnt, dtype=np.uint8)
        elif radon >= 19.0:
            p_main_col = np.where(rng.random(p_cnt) < 0.84, 3, 5).astype(np.uint8)
            p_wgt_base = rng.integers(170, 245, size=p_cnt, dtype=np.uint8)
        elif float(v15_19) >= 18.5:
            if radon >= 10.0:
                # NS: 21.7% youth vaping + 10.7% radon
                p_main_col = np.where(rng.random(p_cnt) < 0.60, 1, 5).astype(np.uint8)
            else:
                p_main_col = np.where(rng.random(p_cnt) < 0.86, 1, 2).astype(np.uint8)
            p_wgt_base = rng.integers(165, 240, size=p_cnt, dtype=np.uint8)
        elif radon >= 10.0:
            p_main_col = np.where(rng.random(p_cnt) < 0.82, 5, 0).astype(np.uint8)
            p_wgt_base = rng.integers(160, 235, size=p_cnt, dtype=np.uint8)
        elif code in ("QC", "AB"):
            p_main_col = np.where(rng.random(p_cnt) < 0.82, 2, 0).astype(np.uint8)
            p_wgt_base = rng.integers(140, 215, size=p_cnt, dtype=np.uint8)
        else:
            p_main_col = np.where(rng.random(p_cnt) < 0.75, 0, 2).astype(np.uint8)
            p_wgt_base = rng.integers(135, 205, size=p_cnt, dtype=np.uint8)

        # Luminous cap ring (role==1) and calm base halo (role==2)
        p_col = np.where(roles == 2, 0, p_main_col).astype(np.uint8)
        p_wgt = np.where(
            roles == 1,
            np.minimum(255, p_wgt_base.astype(np.int32) + 30),
            np.where(roles == 2, np.maximum(65, p_wgt_base.astype(np.int32) - 70), p_wgt_base),
        ).astype(np.uint8)

        pts_list.append(np.vstack([base_xyz, pillar_xyz]))
        col_list.append(np.concatenate([base_col, p_col]))
        wgt_list.append(np.concatenate([base_wgt, p_wgt]))
        str_list.append(np.full(b_cnt + p_cnt, stratum_idx, dtype=np.int32))

    xyz = np.vstack(pts_list)
    col = np.concatenate(col_list)
    wgt = np.concatenate(wgt_list)
    strata = np.concatenate(str_list)
    raw = _pack_and_stratify(rng, xyz, col, wgt, strata)

    meta = {
        "id": "canada",
        "file": "/data/pointcloud/canada.bin",
        "kind": "3d-pillars",
        "title": "Canada Radon & Vaping Map",
        "subtitle": "3D Canadian Coastline Basemap & 13 Rising Provincial Data Pillars",
        "caption": "Crisp Canadian coastline and provincial outline basemap with 13 rising hexagonal pillars comparing indoor radon (>200 Bq/m³) and youth 15–19 vaping prevalence.",
        "studentTakeaway": "Regional risk differs across Canada: indoor radon climbs highest in NB (20.6%), YT (19.6%), and MB (19.4%), while youth vaping peaks in NL (23.4%) and NS (21.7%).",
        "researchSpec": "HC-RADON-2012 Table 3 (Canada 6.9% >200 Bq/m³; NB 20.6%, YT 19.6%, MB 19.4%, NU 0.0% permafrost) paired with CTNS 2022 Table 6 (YT/NT/NU not sampled) and CCS 2023 Table 1.4 (QC omitted due to separate projection method).",
        "scaleLabel": "5,500 km 3D Albers Map",
        "scaleRatio": "13 Pillars + Coastline · 40,000 pts",
        "palette": [
            {"color": NEUTRAL_IVORY, "name": "Coastlines & Lower Baseline", "detail": "Canadian borders plus ON (4.6% radon / 10.7% 15–19) & BC (3.9% / 16.1%)"},
            {"color": ACCENT_COLORS[1], "name": "Peak Youth Vaping", "detail": "CTNS 2022 15–19 ≥18.5%: NL 23.4%, NS 21.7%, PE 18.8%"},
            {"color": ACCENT_COLORS[2], "name": "Moderate Exposure", "detail": "QC (8.2% radon / 15.1% 15–19; CCS omitted) & AB (5.7% / 13.1%)"},
            {"color": ACCENT_COLORS[3], "name": "Peak Radon (≥19%)", "detail": "HC-RADON-2012 >200 Bq/m³: NB 20.6%, YT 19.6%, MB 19.4%"},
            {"color": ACCENT_COLORS[4], "name": "Territories (CTNS Null)", "detail": "NT (5.4% radon) & NU (0.0% permafrost ring) — not sampled in CTNS"},
            {"color": ACCENT_COLORS[0], "name": "Elevated Radon (10–18%)", "detail": "SK (15.7% radon) & NS (10.7% radon + 78.4 ASIR)"},
        ],
        "marks": [
            {"label": "NB: 20.6% High Radon", "x": round(norm_centroids["NB"][0], 3), "y": round(y_tops["NB"] + 0.022, 3), "z": round(norm_centroids["NB"][1], 3), "color": ACCENT_COLORS[3]},
            {"label": "NL: 23.4% Youth Vaping", "x": round(norm_centroids["NL"][0], 3), "y": round(y_tops["NL"] + 0.022, 3), "z": round(norm_centroids["NL"][1], 3), "color": ACCENT_COLORS[1]},
            {"label": "MB: 19.4% High Radon", "x": round(norm_centroids["MB"][0], 3), "y": round(y_tops["MB"] + 0.022, 3), "z": round(norm_centroids["MB"][1], 3), "color": ACCENT_COLORS[3]},
            {"label": "YT/NT/NU: CTNS Not Sampled", "x": 0.505, "y": 0.305, "z": 0.335, "color": ACCENT_COLORS[4]},
        ],
        "render": dict(DEFAULT_RENDER_META),
        "camera": {
            "rotX": 0.54,
            "rotY": -0.06,
            "zoom": 1.0,
            "swayYawDeg": 4.5,
            "swayPitchDeg": 2.0,
        },
    }
    return raw, meta


# =============================================================================
# STATE 4: Healthy vs. Vaping Airway ("multiexposure")
# =============================================================================
def _sample_airway_ring_3d(
    rng: np.random.Generator,
    cx: float,
    cy: float,
    r_inner: float,
    r_outer: float,
    z_min: float,
    z_max: float,
    count: int,
    lobe_amp: float = 0.0,
    lobe_freq: int = 5,
    endcap_frac: float = 0.28,
) -> Tuple[np.ndarray, np.ndarray]:
    """
    Samples a thick-walled 3D cylindrical bronchial cross-section tube along z in [z_min, z_max],
    with crisp front/back cutaway rims and optional mucosal fold lobing.
    Returns (xyz, is_endcap).
    """
    n_cap = int(round(count * endcap_frac))
    n_body = count - n_cap
    n_front = n_cap // 2
    n_back = n_cap - n_front

    def _sample_annulus(cnt: int, z_vals: np.ndarray) -> np.ndarray:
        th = rng.uniform(0.0, 2.0 * math.pi, size=cnt)
        # Inner mucosal surface can fold inward while outer wall stays smooth
        r_in_eff = r_inner + lobe_amp * np.sin(lobe_freq * th + z_vals * 10.0)
        u = rng.random(cnt)
        # Slightly bias points toward inner & outer walls for crisp boundary definition
        r_frac = np.where(
            u < 0.22,
            rng.normal(0.06, 0.03, size=cnt),
            np.where(u > 0.78, rng.normal(0.94, 0.03, size=cnt), rng.uniform(0.08, 0.92, size=cnt)),
        )
        r_frac = np.clip(r_frac, 0.0, 1.0)
        rad = r_in_eff + r_frac * (r_outer - r_in_eff)
        return np.column_stack([cx + rad * np.cos(th), cy + rad * np.sin(th), z_vals])

    z_body = rng.uniform(z_min, z_max, size=n_body)
    z_front = z_max + rng.normal(0.0, 0.0025, size=n_front)
    z_back = z_min + rng.normal(0.0, 0.0025, size=n_back)

    xyz = np.vstack([
        _sample_annulus(n_body, z_body),
        _sample_annulus(n_front, z_front),
        _sample_annulus(n_back, z_back),
    ])
    is_endcap = np.concatenate([
        np.zeros(n_body, dtype=bool),
        np.ones(n_cap, dtype=bool),
    ])
    return xyz, is_endcap


def generate_multiexposure(rng: np.random.Generator) -> Tuple[bytes, Dict[str, Any]]:
    """
    Synthesizes Healthy vs. Vaping Airway (two side-by-side 3D Anatomical Airway
    Cross-Section Tubes, 20,000 particles each, extruded in depth z in [0.28, 0.72]):
      - Left 3D Tube (cx = 0.27, cy = 0.50 — Healthy Clean Airway):
          Wide-open cylindrical bronchial tube (outer r = 0.175, thin warm-ivory /
          periwinkle wall r = 0.148..0.175, tall synchronized 9.8 Hz misty-sage cilia
          crown r = 0.116..0.148, and completely open clear central airway lumen).
      - Right 3D Tube (cx = 0.73, cy = 0.50 — Vaping & Radon Airway):
          Visibly swollen, thickened, constricted blush-rose/apricot inflamed wall
          (outer r = 0.182, inner lumen narrowed down to r = 0.072), flattened stunted
          cilia (5.6 -> 3.1 Hz), dense pale-apricot aerosol droplets & coil metal specks
          clogging the narrowed lumen, and piercing soft-lavender radon alpha tracks.
    """
    z_min, z_max = 0.36, 0.64

    pts_list: List[np.ndarray] = []
    col_list: List[np.ndarray] = []
    wgt_list: List[np.ndarray] = []
    str_list: List[np.ndarray] = []

    # -------------------------------------------------------------------------
    # LEFT TUBE (20,000 pts): Healthy Clean Airway (cx = 0.27, cy = 0.50)
    # -------------------------------------------------------------------------
    lx, ly = 0.27, 0.50
    n_left_wall = 9600
    n_left_rings = 2200
    n_left_cilia = 8200  # Total = 20,000

    l_wall_xyz, l_wall_cap = _sample_airway_ring_3d(
        rng, lx, ly, r_inner=0.148, r_outer=0.175, z_min=z_min, z_max=z_max,
        count=n_left_wall, lobe_amp=0.0015, lobe_freq=8, endcap_frac=0.34,
    )
    # Outer periwinkle cartilage sheath bands + smooth warm ivory wall
    l_radial = np.hypot(l_wall_xyz[:, 0] - lx, l_wall_xyz[:, 1] - ly)
    l_wall_col = np.where(
        (l_radial > 0.165) | (l_wall_cap & (l_radial > 0.160)),
        1,  # Dusty Periwinkle outer support
        0,  # Warm Ivory healthy wall
    ).astype(np.uint8)
    l_wall_wgt = np.where(
        l_wall_cap,
        rng.integers(150, 220, size=n_left_wall),
        rng.integers(90, 155, size=n_left_wall),
    ).astype(np.uint8)

    # 4 crisp annular cartilage support bands around outer wall
    ring_zs = np.linspace(z_min + 0.03, z_max - 0.03, 4)
    per_ring = n_left_rings // 4
    l_ring_pts = []
    for idx_r, rz in enumerate(ring_zs):
        cnt_r = per_ring if idx_r < 3 else n_left_rings - 3 * per_ring
        th_r = rng.uniform(0.0, 2.0 * math.pi, size=cnt_r)
        rr = 0.174 + rng.normal(0.0, 0.0028, size=cnt_r)
        zr = rz + rng.normal(0.0, 0.0035, size=cnt_r)
        l_ring_pts.append(np.column_stack([lx + rr * np.cos(th_r), ly + rr * np.sin(th_r), zr]))
    l_rings_xyz = np.vstack(l_ring_pts)
    l_rings_col = np.full(n_left_rings, 1, dtype=np.uint8)
    l_rings_wgt = rng.integers(125, 185, size=n_left_rings, dtype=np.uint8)

    # Tall synchronized 9.8 Hz misty-sage cilia crown (r = 0.120..0.148) in 48 radial tufts
    n_tufts = 48
    tuft_idx = rng.integers(0, n_tufts, size=n_left_cilia)
    tuft_theta = (tuft_idx / float(n_tufts)) * 2.0 * math.pi + rng.normal(0.0, 0.018, size=n_left_cilia)
    z_cil = rng.uniform(z_min + 0.004, z_max - 0.004, size=n_left_cilia)
    # Metachronal 9.8 Hz synchronized ciliary wave tipping gracefully
    wave_tip = 0.120 + 0.006 * np.sin(6.0 * tuft_theta + z_cil * 14.0)
    t_rad = rng.random(n_left_cilia)
    r_cil = 0.148 - t_rad * (0.148 - wave_tip)
    bend = 0.030 * (t_rad ** 1.6) * np.cos(6.0 * tuft_theta + z_cil * 14.0)
    th_eff = tuft_theta + bend
    l_cilia_xyz = np.column_stack([lx + r_cil * np.cos(th_eff), ly + r_cil * np.sin(th_eff), z_cil])
    l_cilia_col = np.where(t_rad > 0.15, 4, 0).astype(np.uint8)  # Luminous Misty Sage crown
    l_cilia_wgt = np.where(
        (z_cil > z_max - 0.035) | (z_cil < z_min + 0.035),
        rng.integers(160, 230, size=n_left_cilia),
        rng.integers(110, 175, size=n_left_cilia),
    ).astype(np.uint8)

    # Sub-stratify Left Tube into wall (0) and cilia (1) for mobile prefix
    pts_list.extend([l_wall_xyz, l_rings_xyz, l_cilia_xyz])
    col_list.extend([l_wall_col, l_rings_col, l_cilia_col])
    wgt_list.extend([l_wall_wgt, l_rings_wgt, l_cilia_wgt])
    str_list.extend([
        np.full(n_left_wall + n_left_rings, 0, dtype=np.int32),
        np.full(n_left_cilia, 1, dtype=np.int32),
    ])

    # -------------------------------------------------------------------------
    # RIGHT TUBE (20,000 pts): Vaping & Radon Airway (cx = 0.73, cy = 0.50)
    # -------------------------------------------------------------------------
    rx, ry = 0.73, 0.50
    n_right_wall = 10400
    n_right_cilia = 1600
    n_right_aerosol = 4800
    n_right_alpha = 3200  # Total = 20,000

    # Visibly swollen, thickened, constricted blush-rose/apricot wall (r = 0.072..0.182)
    r_wall_xyz, r_wall_cap = _sample_airway_ring_3d(
        rng, rx, ry, r_inner=0.072, r_outer=0.182, z_min=z_min, z_max=z_max,
        count=n_right_wall, lobe_amp=0.008, lobe_freq=5, endcap_frac=0.36,
    )
    r_radial = np.hypot(r_wall_xyz[:, 0] - rx, r_wall_xyz[:, 1] - ry)
    # Swollen Blush Rose (3) mucosa + subtle Pale Apricot (5) inflamed submucosa streaks
    r_wall_col = np.where(
        (r_radial < 0.095) & (rng.random(n_right_wall) < 0.25),
        5,
        np.where((r_radial > 0.172) & (rng.random(n_right_wall) < 0.22), 0, 3),
    ).astype(np.uint8)
    r_wall_wgt = np.where(
        r_wall_cap,
        rng.integers(155, 225, size=n_right_wall),
        rng.integers(90, 155, size=n_right_wall),
    ).astype(np.uint8)

    # Flattened, patchy stunted cilia (5.6 -> 3.1 Hz) lining constricted inner edge
    th_sc = rng.uniform(0.0, 2.0 * math.pi, size=n_right_cilia)
    z_sc = rng.uniform(z_min + 0.01, z_max - 0.01, size=n_right_cilia)
    r_base_sc = 0.072 + 0.008 * np.sin(5.0 * th_sc + z_sc * 10.0)
    r_sc = r_base_sc - rng.uniform(0.001, 0.009, size=n_right_cilia)
    r_cilia_xyz = np.column_stack([rx + r_sc * np.cos(th_sc), ry + r_sc * np.sin(th_sc), z_sc])
    r_cilia_col = np.where(rng.random(n_right_cilia) < 0.55, 4, 3).astype(np.uint8)
    r_cilia_wgt = rng.integers(90, 155, size=n_right_cilia, dtype=np.uint8)

    # Dense pale-apricot aerosol droplets & coil metal specks clogging the narrowed center lumen
    n_droplets = 9
    drop_pts_all = []
    n_drop_clusters = int(round(n_right_aerosol * 0.78))
    n_metal_specks = n_right_aerosol - n_drop_clusters
    per_drop = n_drop_clusters // n_droplets
    for d_i in range(n_droplets):
        cnt_d = per_drop if d_i < n_droplets - 1 else n_drop_clusters - per_drop * (n_droplets - 1)
        ang_d = d_i * 2.15 + rng.uniform(-0.25, 0.25)
        rad_d = 0.012 + (d_i % 3) * 0.012
        dc = np.array([
            rx + rad_d * math.cos(ang_d),
            ry + rad_d * math.sin(ang_d),
            z_min + 0.04 + (d_i / float(max(1, n_droplets - 1))) * (z_max - z_min - 0.08),
        ])
        drop_pts_all.append(_sample_sphere_3d(rng, dc, radius_sigma=0.0105, count=cnt_d))

    # Fine dispersed aerosol haze & leached coil heavy-metal specks filling narrowed lumen
    th_m = rng.uniform(0.0, 2.0 * math.pi, size=n_metal_specks)
    rad_m = 0.058 * np.sqrt(rng.random(n_metal_specks))
    z_m = rng.uniform(z_min + 0.01, z_max - 0.01, size=n_metal_specks)
    drop_pts_all.append(np.column_stack([rx + rad_m * np.cos(th_m), ry + rad_m * np.sin(th_m), z_m]))
    r_aerosol_xyz = np.vstack(drop_pts_all)
    r_aerosol_col = np.full(n_right_aerosol, 5, dtype=np.uint8)  # Pale Apricot (#EAB68C)
    r_aerosol_wgt = rng.integers(185, 255, size=n_right_aerosol, dtype=np.uint8)

    # Piercing soft-lavender (#C7B7EA, slot 2) linear radon alpha-radiation tracks crossing the wall
    # Positioned near front cutaway face so linear tracks stand out crisply against blush-rose
    n_tracks = 8
    per_tr = n_right_alpha // n_tracks
    alpha_pts_all = []
    for t_i in range(n_tracks):
        cnt_t = per_tr if t_i < n_tracks - 1 else n_right_alpha - per_tr * (n_tracks - 1)
        ang_in = (t_i / float(n_tracks)) * 2.0 * math.pi + 0.28
        ang_out = ang_in + rng.uniform(-0.38, 0.38)
        z_a = z_max - 0.005 - (t_i % 2) * 0.025
        z_b = max(z_min + 0.04, z_a - rng.uniform(0.015, 0.055))
        p_start = np.array([rx + 0.196 * math.cos(ang_in), ry + 0.196 * math.sin(ang_in), z_a])
        p_end = np.array([rx + 0.030 * math.cos(ang_out), ry + 0.030 * math.sin(ang_out), z_b])
        alpha_pts_all.append(_sample_segment_3d(rng, p_start, p_end, cnt_t, spread=0.0020))
    r_alpha_xyz = np.vstack(alpha_pts_all)
    r_alpha_col = np.full(n_right_alpha, 2, dtype=np.uint8)  # Soft Lavender (#C7B7EA)
    r_alpha_wgt = rng.integers(220, 255, size=n_right_alpha, dtype=np.uint8)

    pts_list.extend([r_wall_xyz, r_cilia_xyz, r_aerosol_xyz, r_alpha_xyz])
    col_list.extend([r_wall_col, r_cilia_col, r_aerosol_col, r_alpha_col])
    wgt_list.extend([r_wall_wgt, r_cilia_wgt, r_aerosol_wgt, r_alpha_wgt])
    str_list.extend([
        np.full(n_right_wall + n_right_cilia, 2, dtype=np.int32),
        np.full(n_right_aerosol + n_right_alpha, 3, dtype=np.int32),
    ])

    xyz = np.vstack(pts_list)
    col = np.concatenate(col_list)
    wgt = np.concatenate(wgt_list)
    strata = np.concatenate(str_list)
    raw = _pack_and_stratify(rng, xyz, col, wgt, strata)

    meta = {
        "id": "multiexposure",
        "file": "/data/pointcloud/multiexposure.bin",
        "kind": "3d-airway-compare",
        "title": "Healthy vs. Vaping Airway",
        "subtitle": "Wide-Open 9.8 Hz Clean Bronchus vs. Constricted Vaping & Radon Airway",
        "caption": "Side-by-side 3D bronchial cross-section tubes comparing a healthy wide-open 9.8 Hz ciliated airway (left) against a swollen vaping and radon airway (right) clogged with trapped aerosol and pierced by alpha tracks.",
        "studentTakeaway": "Healthy lungs keep airways wide open and sweep dust upward at 9.8 Hz. Vaping swells the airway wall, blunts cilia down to 3.1–5.6 Hz, traps hot-coil aerosol inside, and compounds radon alpha injury.",
        "researchSpec": "Comparative bronchial dosimetry: 9.8 Hz healthy clearance vs. 5.6 Hz PG/VG slowing (Durra 2025, PMID:40604837), 831 DMRs / 535 CpGs (Tommasi 2025, PMID:39133188; Herzog 2024, PMID:38503267), acrolein EPA RfC 0.02 μg/m³, and Dual-User LECR 146.1/100k.",
        "scaleLabel": "Side-by-Side 3D Bronchial Tubes",
        "scaleRatio": "20,000 pts / Tube · 40,000 pts",
        "palette": [
            {"color": NEUTRAL_IVORY, "name": "Healthy Bronchial Wall", "detail": "Thin smooth outer airway wall (r = 0.148–0.175)"},
            {"color": ACCENT_COLORS[1], "name": "Peribronchial Support", "detail": "Intact outer cartilage rings & structural bronchial sheath"},
            {"color": ACCENT_COLORS[5], "name": "Radon α-Radiation Tracks", "detail": "Linear Po-218/Po-214 alpha recoil tracks piercing airway wall"},
            {"color": ACCENT_COLORS[3], "name": "Swollen Inflamed Wall", "detail": "Thickened constricted wall narrowing airway lumen to r = 0.072"},
            {"color": ACCENT_COLORS[4], "name": "9.8 Hz Ciliary Crown", "detail": "Tall synchronized clearance cilia vs. stunted 3.1–5.6 Hz stubs"},
            {"color": ACCENT_COLORS[0], "name": "Trapped Vape Aerosol & Metals", "detail": "Dense carbonyl droplets & coil metal specks clogging lumen"},
        ],
        "marks": [
            {"label": "Healthy Open Wall & 9.8 Hz Cilia", "x": 0.27, "y": 0.66, "z": 0.64, "color": ACCENT_COLORS[4]},
            {"label": "Clear Open Airway Lumen", "x": 0.27, "y": 0.54, "z": 0.50, "color": ACCENT_COLORS[1]},
            {"label": "Swollen Constricted Airway Wall", "x": 0.73, "y": 0.67, "z": 0.64, "color": ACCENT_COLORS[3]},
            {"label": "Trapped Vape Aerosol & Radon α", "x": 0.73, "y": 0.50, "z": 0.56, "color": ACCENT_COLORS[5]},
        ],
        "render": dict(DEFAULT_RENDER_META),
        "camera": {
            "rotX": 0.36,
            "rotY": 0.0,
            "zoom": 1.02,
            "swayYawDeg": 4.5,
            "swayPitchDeg": 2.0,
        },
    }
    return raw, meta


def main() -> None:
    os.makedirs(OUT_DIR, exist_ok=True)
    logger.info("Generating 4 deterministic 40,000-particle 3D volumetric pointcloud states...")

    generators = [
        ("2d", "alveolar2d.bin", 202601, generate_alveolar_2d),
        ("3d", "lung3d.bin", 202602, generate_lung_3d),
        ("canada", "canada.bin", 202603, generate_canada_spatial),
        ("multiexposure", "multiexposure.bin", 202604, generate_multiexposure),
    ]

    states_manifest: Dict[str, Any] = {}
    for key, filename, seed, fn in generators:
        rng = np.random.default_rng(seed)
        raw_bytes, meta = fn(rng)
        out_path = os.path.join(OUT_DIR, filename)
        with open(out_path, "wb") as f:
            f.write(raw_bytes)
        actual_size = os.path.getsize(out_path)
        assert actual_size == EXPECTED_BYTES, f"{filename}: expected {EXPECTED_BYTES} bytes, got {actual_size}"
        arr = np.frombuffer(raw_bytes, dtype=DTYPE_HHHBB)
        std_z = float(np.std(arr["z"] / 65535.0))
        assert std_z > 0.05, f"{filename}: std(z)={std_z:.4f} <= 0.05"
        states_manifest[key] = meta
        logger.info(
            "Saved %s (%d bytes, std(z)=%.4f, %d marks).",
            out_path,
            actual_size,
            std_z,
            len(meta["marks"]),
        )

    manifest = {
        "version": 1,
        "desktopCount": DESKTOP_COUNT,
        "phoneCount": MOBILE_COUNT,
        "format": "HHHBB",
        "coordinateConvention": "Normalized 0..1 mapped to uint16 0..65535 (+y up, z centered at 32768); uint8 colorIndex 0..5; uint8 weight 0..255",
        "states": states_manifest,
    }
    manifest_path = os.path.join(OUT_DIR, "manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False, allow_nan=False)
    logger.info("Saved %s (%d states).", manifest_path, len(states_manifest))


if __name__ == "__main__":
    main()
