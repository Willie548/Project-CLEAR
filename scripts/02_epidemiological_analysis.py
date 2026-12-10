#!/usr/bin/env python3
"""
CLEAR: Canadian Landscape of E-cigarette Awareness & Research
Script 02: Epidemiological & Demographic Statistical Analysis
Author: Willie Wu

Description:
    Conducts statistical analysis on verified StatCan CTNS (2019-2022) and
    Health Canada / Canadian Cancer Statistics cross-sectional data:
    - OLS linear regression, Kendall's tau, and 2019-2022 CAGR across cohorts (15-19, 20-24, 25+).
    - Odds Ratios (OR) for young adults (20-24) vs adults (25+) across 2019-2022.
    - Provincial 15+ vaping, Health Canada Radon (>200 Bq/m3), and CCS 2023 ASIR summaries.
"""

import json
import logging
import os
from typing import Any, Dict, Tuple

import numpy as np
import pandas as pd
from scipy import stats

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] (02_epidemiology) %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("CLEAR_Epidemiology")

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DATA_PROC_DIR = os.path.join(BASE_DIR, "data", "processed")


def load_datasets() -> Tuple[pd.DataFrame, pd.DataFrame]:
    long_path = os.path.join(DATA_PROC_DIR, "ctns_longitudinal_national.csv")
    prov_path = os.path.join(DATA_PROC_DIR, "ctns_provincial_cross_section.csv")
    if not os.path.exists(long_path) or not os.path.exists(prov_path):
        raise FileNotFoundError("Prerequisite datasets missing. Run 01_data_acquisition.py first.")
    df_long = pd.read_csv(long_path)
    df_prov = pd.read_csv(prov_path)
    logger.info("Loaded longitudinal (%d rows) and provincial (%d rows).", len(df_long), len(df_prov))
    return df_long, df_prov


def calculate_cohort_trends(df_long: pd.DataFrame) -> pd.DataFrame:
    """Computes OLS slope, R-squared, p-value, Kendall's tau, and CAGR (2019-2022)."""
    logger.info("Calculating CTNS 2019-2022 cohort trend statistics...")
    trend_records = []

    for cohort in df_long["age_cohort"].unique():
        cdf = df_long[df_long["age_cohort"] == cohort].sort_values("year")
        x = cdf["year"].values.astype(float)
        y = cdf["vaping_prevalence_pct"].values.astype(float)

        slope, _, r_value, p_value, _ = stats.linregress(x, y)
        tau, _ = stats.kendalltau(x, y)

        baseline_2019 = float(y[0])
        latest_2022 = float(y[-1])
        abs_change = latest_2022 - baseline_2019
        rel_change_pct = (abs_change / baseline_2019) * 100.0
        n_years = len(x) - 1
        cagr_pct = ((latest_2022 / baseline_2019) ** (1.0 / n_years) - 1.0) * 100.0

        daily_2022 = cdf.iloc[-1]["daily_vaping_pct"]
        daily_share_2022 = (float(daily_2022) / latest_2022) * 100.0 if pd.notnull(daily_2022) else None

        trend_records.append({
            "age_cohort": cohort,
            "baseline_2019_pct": baseline_2019,
            "latest_2022_pct": latest_2022,
            "abs_change_pct": round(abs_change, 2),
            "rel_change_pct": round(rel_change_pct, 2),
            "cagr_pct": round(cagr_pct, 2),
            "annual_slope_pct_per_year": round(float(slope), 3),
            "r_squared": round(float(r_value ** 2), 4),
            "p_value": round(float(p_value), 5),
            "statistically_significant": bool(p_value < 0.05),
            "kendall_tau": round(float(tau), 3),
            "daily_vaping_2022_pct": float(daily_2022) if pd.notnull(daily_2022) else None,
            "daily_share_of_past30d_2022_pct": round(daily_share_2022, 1) if daily_share_2022 is not None else None,
        })

    trend_df = pd.DataFrame(trend_records)
    out_csv = os.path.join(DATA_PROC_DIR, "epidemiological_trend_statistics.csv")
    trend_df.to_csv(out_csv, index=False)
    logger.info("Saved trend statistics to %s", out_csv)
    return trend_df


def compute_odds_ratios(df_long: pd.DataFrame) -> Dict[str, Any]:
    """Computes Odds Ratios (OR) for Young Adults (20-24) and Youth (15-19) vs Adults (25+)."""
    logger.info("Computing generational Odds Ratios (20-24 and 15-19 vs 25+)...")
    results: Dict[str, Any] = {}

    for year in sorted(df_long["year"].unique()):
        ydf = df_long[df_long["year"] == year]
        p_15_19 = float(ydf[ydf["age_cohort"] == "15-19"].iloc[0]["vaping_prevalence_pct"]) / 100.0
        p_20_24 = float(ydf[ydf["age_cohort"] == "20-24"].iloc[0]["vaping_prevalence_pct"]) / 100.0
        p_25_plus = float(ydf[ydf["age_cohort"] == "25+"].iloc[0]["vaping_prevalence_pct"]) / 100.0

        or_ya = (p_20_24 / (1.0 - p_20_24)) / (p_25_plus / (1.0 - p_25_plus))
        or_youth = (p_15_19 / (1.0 - p_15_19)) / (p_25_plus / (1.0 - p_25_plus))

        results[str(int(year))] = {
            "year": int(year),
            "youth_15_19_pct": round(p_15_19 * 100.0, 1),
            "young_adult_20_24_pct": round(p_20_24 * 100.0, 1),
            "adults_25_plus_pct": round(p_25_plus * 100.0, 1),
            "odds_ratio_20_24_vs_25_plus": round(or_ya, 2),
            "odds_ratio_15_19_vs_25_plus": round(or_youth, 2),
            "prevalence_ratio_20_24_vs_25_plus": round(p_20_24 / p_25_plus, 2),
        }

    return results


def summarize_provincial_disparities(df_prov: pd.DataFrame) -> Dict[str, Any]:
    """Summarizes 10-province CTNS 2022 rates, 13-jurisdiction radon, and CCS 2023 ASIR."""
    logger.info("Summarizing provincial and territorial disparities...")

    sampled = df_prov[df_prov["vaping_15plus_pct"].notnull()].copy()
    radon_df = df_prov[df_prov["radon_homes_above_200_bq_pct"].notnull()].copy()
    asir_df = df_prov[df_prov["lung_cancer_asir_per_100k"].notnull()].copy()

    min_vape = sampled.loc[sampled["vaping_15plus_pct"].idxmin()]
    max_vape = sampled.loc[sampled["vaping_15plus_pct"].idxmax()]
    max_radon = radon_df.loc[radon_df["radon_homes_above_200_bq_pct"].idxmax()]
    max_asir = asir_df.loc[asir_df["lung_cancer_asir_per_100k"].idxmax()]
    min_asir = asir_df.loc[asir_df["lung_cancer_asir_per_100k"].idxmin()]
    max_asir_m = asir_df.loc[asir_df["lung_cancer_asir_male_per_100k"].idxmax()]
    min_asir_m = asir_df.loc[asir_df["lung_cancer_asir_male_per_100k"].idxmin()]
    max_asir_f = asir_df.loc[asir_df["lung_cancer_asir_female_per_100k"].idxmax()]
    min_asir_f = asir_df.loc[asir_df["lung_cancer_asir_female_per_100k"].idxmin()]

    comprehensive_cnt = int((df_prov["flavour_ban_type"] == "comprehensive").sum())
    specialty_cnt = int((df_prov["flavour_ban_type"] == "specialty_only").sum())
    none_cnt = int((df_prov["flavour_ban_type"] == "none").sum())

    ccs_2023_baseline = {
        "combined_per_100k": 58.9,
        "male_per_100k": 60.1,
        "female_per_100k": 58.4,
        "source": "CCS 2023 Table 1.2 (excl. QC)",
    }

    return {
        "ctns_sampled_provinces_count": int(len(sampled)),
        "ctns_territories_excluded": ["YT", "NT", "NU"],
        "ctns_2022_canada_15plus_pct": 5.8,
        "provincial_15plus_vaping_min": {"code": min_vape["province_code"], "name": min_vape["province_name"], "pct": float(min_vape["vaping_15plus_pct"])},
        "provincial_15plus_vaping_max": {"code": max_vape["province_code"], "name": max_vape["province_name"], "pct": float(max_vape["vaping_15plus_pct"])},
        "radon_canada_homes_above_200_bq_pct": 6.9,
        "radon_peak_jurisdiction": {"code": max_radon["province_code"], "name": max_radon["province_name"], "pct": float(max_radon["radon_homes_above_200_bq_pct"])},
        "ccs_2023_canada_excl_qc_baseline": ccs_2023_baseline,
        "asir_range_ccs_2023": {
            "min": {
                "code": min_asir["province_code"],
                "name": min_asir["province_name"],
                "asir": float(min_asir["lung_cancer_asir_per_100k"]),
                "male_asir": float(min_asir["lung_cancer_asir_male_per_100k"]),
                "female_asir": float(min_asir["lung_cancer_asir_female_per_100k"]),
            },
            "max": {
                "code": max_asir["province_code"],
                "name": max_asir["province_name"],
                "asir": float(max_asir["lung_cancer_asir_per_100k"]),
                "male_asir": float(max_asir["lung_cancer_asir_male_per_100k"]),
                "female_asir": float(max_asir["lung_cancer_asir_female_per_100k"]),
            },
            "male_min": {
                "code": min_asir_m["province_code"],
                "name": min_asir_m["province_name"],
                "asir": float(min_asir_m["lung_cancer_asir_male_per_100k"]),
            },
            "male_max": {
                "code": max_asir_m["province_code"],
                "name": max_asir_m["province_name"],
                "asir": float(max_asir_m["lung_cancer_asir_male_per_100k"]),
            },
            "female_min": {
                "code": min_asir_f["province_code"],
                "name": min_asir_f["province_name"],
                "asir": float(min_asir_f["lung_cancer_asir_female_per_100k"]),
            },
            "female_max": {
                "code": max_asir_f["province_code"],
                "name": max_asir_f["province_name"],
                "asir": float(max_asir_f["lung_cancer_asir_female_per_100k"]),
            },
            "canada_excl_qc_baseline": ccs_2023_baseline,
        },
        "flavour_policy_counts": {
            "comprehensive": comprehensive_cnt,
            "specialty_only": specialty_cnt,
            "none": none_cnt,
        },
    }


def main() -> None:
    logger.info("Starting Step 02: Epidemiological Statistical Analysis")
    df_long, df_prov = load_datasets()
    trend_df = calculate_cohort_trends(df_long)
    or_dict = compute_odds_ratios(df_long)
    prov_summary = summarize_provincial_disparities(df_prov)

    summary_output = {
        "metadata": {
            "pipeline_step": "02_epidemiological_analysis",
            "project": "CLEAR",
            "author": "Willie Wu",
            "ctns_cycles": [2019, 2020, 2021, 2022],
        },
        "cohort_trends": trend_df.to_dict(orient="records"),
        "odds_ratios_vs_adults_25_plus": or_dict,
        "provincial_disparity_summary": prov_summary,
    }

    out_json = os.path.join(DATA_PROC_DIR, "summary_epidemiology.json")
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(summary_output, f, indent=2)

    logger.info("Saved epidemiological summary to %s", out_json)
    logger.info("Step 02 completed with exit code 0.")


if __name__ == "__main__":
    main()
