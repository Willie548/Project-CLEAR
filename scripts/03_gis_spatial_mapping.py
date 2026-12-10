#!/usr/bin/env python3
"""
CLEAR: Canadian Landscape of E-cigarette Awareness & Research
Script 03: GIS Spatial Mapping & Regional Disparity Analysis
Author: Willie Wu

Description:
    Harmonizes Statistics Canada provincial/territorial boundaries with verified
    CTNS 2022 Table 6 vaping prevalence (10 provinces; territories null),
    Health Canada Cross-Canada Radon Survey (Table 3, >200 Bq/m3),
    Canadian Cancer Statistics 2023 (Table 1.4 ASIR), and provincial flavour/age laws.
    Exports enriched GeoJSON, updates web/data/canada_svg_provinces.json (preserving
    exact Albers path_d geometries), and renders a Vantage-themed Plotly choropleth HTML.
"""

import json
import logging
import math
import os
from typing import Any, Dict, Optional

import pandas as pd
import plotly.graph_objects as go

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] (03_gis_mapping) %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("CLEAR_GIS")

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DATA_GEO_DIR = os.path.join(BASE_DIR, "data", "geojson")
DATA_PROC_DIR = os.path.join(BASE_DIR, "data", "processed")
WEB_DATA_DIR = os.path.join(BASE_DIR, "web", "data")

os.makedirs(WEB_DATA_DIR, exist_ok=True)


def _opt_float(val: Any) -> Optional[float]:
    if val is None or (isinstance(val, float) and math.isnan(val)) or pd.isna(val):
        return None
    return float(val)


def _opt_int(val: Any) -> Optional[int]:
    if val is None or (isinstance(val, float) and math.isnan(val)) or pd.isna(val):
        return None
    return int(val)


def load_raw_geojson() -> Dict[str, Any]:
    geojson_path = os.path.join(DATA_GEO_DIR, "canada_provinces.geojson")
    if not os.path.exists(geojson_path):
        raise FileNotFoundError(f"GeoJSON not found at {geojson_path}")
    with open(geojson_path, "r", encoding="utf-8") as f:
        geo = json.load(f)
    logger.info("Loaded Canada GeoJSON (%d features).", len(geo.get("features", [])))
    return geo


def load_provincial_data() -> pd.DataFrame:
    csv_path = os.path.join(DATA_PROC_DIR, "ctns_provincial_cross_section.csv")
    if not os.path.exists(csv_path):
        raise FileNotFoundError(f"Provincial CSV missing at {csv_path}")
    return pd.read_csv(csv_path)


def enrich_geojson(geo: Dict[str, Any], df_prov: pd.DataFrame) -> Dict[str, Any]:
    """Enriches GeoJSON properties with verified multi-layer indicators (strict JSON nulls)."""
    name_alias = {"Yukon Territory": "Yukon", "Yukon": "Yukon"}
    prov_lookup = {row["province_name"]: row.to_dict() for _, row in df_prov.iterrows()}

    matched = 0
    for feature in geo.get("features", []):
        raw_name = feature.get("properties", {}).get("name", "")
        clean_name = name_alias.get(raw_name, raw_name)
        if clean_name not in prov_lookup:
            logger.warning("Unmatched GeoJSON feature: %s", raw_name)
            continue

        pdata = prov_lookup[clean_name]
        feature["properties"].update({
            "province_name": str(pdata["province_name"]),
            "province_code": str(pdata["province_code"]),
            "vaping_15plus_pct": _opt_float(pdata["vaping_15plus_pct"]),
            "vaping_15plus_ci_low": _opt_float(pdata["vaping_15plus_ci_low"]),
            "vaping_15plus_ci_high": _opt_float(pdata["vaping_15plus_ci_high"]),
            "vaping_15_19_pct": _opt_float(pdata["vaping_15_19_pct"]),
            "vaping_20_24_pct": _opt_float(pdata["vaping_20_24_pct"]),
            "vaping_25plus_pct": _opt_float(pdata["vaping_25plus_pct"]),
            "survey_note": str(pdata["survey_note"]),
            "radon_homes_above_200_bq_pct": _opt_float(pdata["radon_homes_above_200_bq_pct"]),
            "lung_cancer_asir_per_100k": _opt_float(pdata["lung_cancer_asir_per_100k"]),
            "lung_cancer_asir_male_per_100k": _opt_float(pdata["lung_cancer_asir_male_per_100k"]),
            "lung_cancer_asir_female_per_100k": _opt_float(pdata["lung_cancer_asir_female_per_100k"]),
            "lung_cancer_asir_note": str(pdata["lung_cancer_asir_note"]),
            "flavour_ban_type": str(pdata["flavour_ban_type"]),
            "flavour_ban_enacted": bool(pdata["flavour_ban_enacted"]),
            "is_comprehensive_flavour_ban": bool(pdata["is_comprehensive_flavour_ban"]),
            "flavour_ban_scope": str(pdata["flavour_ban_scope"]),
            "flavour_ban_year": _opt_int(pdata["flavour_ban_year"]),
            "min_legal_age": int(pdata["min_legal_age"]),
            "notes": str(pdata["notes"]),
        })
        matched += 1

    logger.info("Matched %d / %d GeoJSON features.", matched, len(geo.get("features", [])))
    return geo


def update_canada_svg_provinces(df_prov: pd.DataFrame) -> None:
    """Updates web/data/canada_svg_provinces.json while strictly preserving existing path_d."""
    svg_path = os.path.join(WEB_DATA_DIR, "canada_svg_provinces.json")
    if not os.path.exists(svg_path):
        raise FileNotFoundError(f"Expected {svg_path} with pre-projected Albers path_d geometries")

    with open(svg_path, "r", encoding="utf-8") as f:
        existing = json.load(f)

    path_by_code = {item["code"]: item["path_d"] for item in existing}
    updated = []
    for _, row in df_prov.iterrows():
        code = str(row["province_code"])
        if code not in path_by_code:
            raise KeyError(f"Missing path_d for jurisdiction code {code}")
        updated.append({
            "code": code,
            "name": str(row["province_name"]),
            "vaping_15plus_pct": _opt_float(row["vaping_15plus_pct"]),
            "vaping_15plus_ci_low": _opt_float(row["vaping_15plus_ci_low"]),
            "vaping_15plus_ci_high": _opt_float(row["vaping_15plus_ci_high"]),
            "vaping_15_19_pct": _opt_float(row["vaping_15_19_pct"]),
            "vaping_20_24_pct": _opt_float(row["vaping_20_24_pct"]),
            "vaping_25plus_pct": _opt_float(row["vaping_25plus_pct"]),
            "survey_note": str(row["survey_note"]),
            "radon_homes_above_200_bq_pct": _opt_float(row["radon_homes_above_200_bq_pct"]),
            "lung_cancer_asir_per_100k": _opt_float(row["lung_cancer_asir_per_100k"]),
            "lung_cancer_asir_male_per_100k": _opt_float(row["lung_cancer_asir_male_per_100k"]),
            "lung_cancer_asir_female_per_100k": _opt_float(row["lung_cancer_asir_female_per_100k"]),
            "lung_cancer_asir_note": str(row["lung_cancer_asir_note"]),
            "flavour_ban_type": str(row["flavour_ban_type"]),
            "flavour_ban_enacted": bool(row["flavour_ban_enacted"]),
            "is_comprehensive_flavour_ban": bool(row["is_comprehensive_flavour_ban"]),
            "flavour_ban_scope": str(row["flavour_ban_scope"]),
            "flavour_ban_year": _opt_int(row["flavour_ban_year"]),
            "min_legal_age": int(row["min_legal_age"]),
            "notes": str(row["notes"]),
            "path_d": path_by_code[code],
        })

    with open(svg_path, "w", encoding="utf-8") as f:
        json.dump(updated, f)
    logger.info("Updated %s (%d jurisdictions; path_d preserved).", svg_path, len(updated))


def render_interactive_choropleth(geo: Dict[str, Any], df_prov: pd.DataFrame) -> None:
    """Renders standalone Vantage dark steel/lime Plotly choropleth to web/data/canada_choropleth.html."""
    logger.info("Rendering Vantage-themed Plotly choropleth HTML...")

    hover_texts = []
    z_vals = []
    for _, row in df_prov.iterrows():
        radon = _opt_float(row["radon_homes_above_200_bq_pct"])
        asir = _opt_float(row["lung_cancer_asir_per_100k"])
        asir_m = _opt_float(row["lung_cancer_asir_male_per_100k"])
        asir_f = _opt_float(row["lung_cancer_asir_female_per_100k"])
        vape = _opt_float(row["vaping_15plus_pct"])
        vape_str = (
            f"{vape:.1f}% [95% CI: {row['vaping_15plus_ci_low']:.1f}-{row['vaping_15plus_ci_high']:.1f}]"
            if vape is not None
            else str(row["survey_note"])
        )
        asir_str = (
            f"{asir:.1f} / 100k (M: {asir_m:.1f} / F: {asir_f:.1f})"
            if asir is not None and asir_m is not None and asir_f is not None
            else (f"{asir:.1f} / 100k" if asir is not None else str(row["lung_cancer_asir_note"]))
        )
        radon_str = f"{radon:.1f}% homes >200 Bq/m3" if radon is not None else "N/A"
        z_vals.append(radon if radon is not None else 0.0)

        hover_texts.append(
            f"<b>{row['province_name']} ({row['province_code']})</b><br>"
            f"Radon (>200 Bq/m3): <b>{radon_str}</b><br>"
            f"CTNS 2022 Vaping (15+): <b>{vape_str}</b><br>"
            f"Lung Cancer ASIR (CCS 2023): <b>{asir_str}</b><br>"
            f"Flavour Policy: <b>{row['flavour_ban_type']}</b> | Legal Age: <b>{int(row['min_legal_age'])}</b>"
        )

    fig = go.Figure(
        go.Choropleth(
            geojson=geo,
            featureidkey="properties.province_name",
            locations=df_prov["province_name"],
            z=z_vals,
            text=hover_texts,
            hoverinfo="text",
            colorscale=[
                [0.0, "#151922"],
                [0.25, "#263042"],
                [0.5, "#44536e"],
                [0.75, "#7c9456"],
                [1.0, "#baf73c"],
            ],
            colorbar=dict(
                title=dict(
                    text="Homes >200 Bq/m3 (%)",
                    font=dict(family="Geologica, system-ui, sans-serif", size=12, color="#e6eaf2"),
                ),
                ticksuffix="%",
                len=0.68,
                thickness=14,
                tickfont=dict(family="Geologica, system-ui, sans-serif", size=11, color="#9ba4b5"),
            ),
            marker_line_color="rgba(230, 234, 242, 0.25)",
            marker_line_width=1.0,
        )
    )

    fig.update_geos(
        fitbounds="locations",
        visible=False,
        projection_type="conic equal area",
        bgcolor="rgba(0,0,0,0)",
    )

    fig.update_layout(
        title=dict(
            text="CLEAR Canadian Environmental Radon, Vaping & Lung Cancer Radar | Author: Willie Wu",
            font=dict(family="Geologica, system-ui, sans-serif", size=16, color="#e6eaf2"),
            x=0.03,
            y=0.95,
        ),
        paper_bgcolor="#0c0e13",
        plot_bgcolor="#0c0e13",
        margin=dict(l=10, r=10, t=54, b=28),
        height=620,
        annotations=[
            dict(
                text="Sources: Health Canada Cross-Canada Radon Survey (Table 3), StatCan CTNS 2022 (Table 6), CCS 2023 (Table 1.4). Author: Willie Wu.",
                x=0.03,
                y=0.01,
                xref="paper",
                yref="paper",
                showarrow=False,
                font=dict(family="Geologica, system-ui, sans-serif", size=11, color="#8e97a8"),
            )
        ],
    )

    out_html = os.path.join(WEB_DATA_DIR, "canada_choropleth.html")
    fig.write_html(out_html, include_plotlyjs="cdn", config={"displayModeBar": False, "responsive": True})
    logger.info("Saved Vantage choropleth HTML to %s", out_html)


def main() -> None:
    logger.info("Starting Step 03: GIS Spatial Mapping")
    geo = load_raw_geojson()
    df_prov = load_provincial_data()
    enriched_geo = enrich_geojson(geo, df_prov)

    out_proc_geo = os.path.join(DATA_PROC_DIR, "canada_provinces_vaping_stats.geojson")
    with open(out_proc_geo, "w", encoding="utf-8") as f:
        json.dump(enriched_geo, f, indent=2)

    out_web_geo = os.path.join(WEB_DATA_DIR, "canada_provinces_vaping_stats.geojson")
    with open(out_web_geo, "w", encoding="utf-8") as f:
        json.dump(enriched_geo, f)

    update_canada_svg_provinces(df_prov)
    render_interactive_choropleth(enriched_geo, df_prov)
    logger.info("Step 03 completed with exit code 0.")


if __name__ == "__main__":
    main()
