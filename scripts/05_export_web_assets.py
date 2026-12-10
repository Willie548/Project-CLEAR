#!/usr/bin/env python3
"""
CLEAR: Canadian Landscape of E-cigarette Awareness & Research
Script 05: Export Web Assets & Interactive Data Payloads
Author: Willie Wu

Description:
    Exports all verified JSON contracts consumed by the Vantage UI, Three.js
    Volumetric Lung Recon, and 4-layer Canadian Albers GIS map:
    - web/data/headline_metrics.json
    - web/data/national_trends.json
    - web/data/provincial_data.json
    - web/data/flavour_preferences.json
    - web/data/smokers_vs_neversmokers.json
    - web/data/misinformation_recon_missions.json
    - web/data/verified_literature.json
    - web/js/clear-data-bundle.js
    Also mirrors reports/ and data/metadata/ into web/ cleanly.
"""

import json
import logging
import math
import numbers
import os
import re
import shutil
from typing import Any, Dict, List, Tuple

import pandas as pd
from shapely.geometry import MultiPolygon, Polygon
from shapely.ops import unary_union

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] (05_export_web) %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("CLEAR_ExportWeb")

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DATA_PROC_DIR = os.path.join(BASE_DIR, "data", "processed")
META_DIR = os.path.join(BASE_DIR, "data", "metadata")
WEB_DATA_DIR = os.path.join(BASE_DIR, "web", "data")
WEB_JS_DIR = os.path.join(BASE_DIR, "web", "js")
PUBLIC_DATA_DIR = os.path.join(BASE_DIR, "public", "data")
PUBLIC_REPORTS_DIR = os.path.join(BASE_DIR, "public", "reports")
SRC_DATA_DIR = os.path.join(BASE_DIR, "src", "data")

os.makedirs(WEB_DATA_DIR, exist_ok=True)
os.makedirs(PUBLIC_DATA_DIR, exist_ok=True)
os.makedirs(PUBLIC_REPORTS_DIR, exist_ok=True)
os.makedirs(SRC_DATA_DIR, exist_ok=True)


def _sanitize_json_value(val: Any) -> Any:
    """Recursively replaces NaN / Inf / pd.NA with None so JSON stays strictly valid."""
    if val is None or isinstance(val, bool):
        return val
    if isinstance(val, numbers.Integral):
        return int(val)
    if isinstance(val, numbers.Real):
        fval = float(val)
        if math.isnan(fval) or math.isinf(fval):
            return None
        return fval
    if isinstance(val, dict):
        return {k: _sanitize_json_value(v) for k, v in val.items()}
    if isinstance(val, (list, tuple)):
        return [_sanitize_json_value(v) for v in val]
    try:
        if pd.isna(val):
            return None
    except (TypeError, ValueError):
        pass
    return val


def _clean_record(rec: Dict[str, Any]) -> Dict[str, Any]:
    """Replaces float('nan') / float('inf') with None so JSON output is strictly valid."""
    return _sanitize_json_value(rec)


def _clean_list(vals: List[Any]) -> List[Any]:
    return _sanitize_json_value(vals)


def export_national_trends() -> None:
    """Exports verified CTNS 2019-2022 national trends across 15-19, 20-24, 25+."""
    df_long = pd.read_csv(os.path.join(DATA_PROC_DIR, "ctns_longitudinal_national.csv"))
    years = [int(y) for y in sorted(df_long["year"].unique().tolist())]
    cohorts = ["15-19", "20-24", "25+"]

    series_data = {}
    for cohort in cohorts:
        cdf = df_long[df_long["age_cohort"] == cohort].sort_values("year")
        series_data[cohort] = {
            "vaping_prevalence": _clean_list(cdf["vaping_prevalence_pct"].tolist()),
            "daily_vaping": _clean_list(cdf["daily_vaping_pct"].tolist()),
            "ever_vaped": _clean_list(cdf["ever_vaped_pct"].tolist()),
            "combustible_smoking": _clean_list(cdf["combustible_smoking_pct"].tolist()),
            "ci_lower": _clean_list(cdf["ci_lower_pct"].tolist()),
            "ci_upper": _clean_list(cdf["ci_upper_pct"].tolist()),
        }

    payload = {
        "source": "Statistics Canada / Health Canada CTNS (2019-2022 Official Cycles Only)",
        "years": years,
        "cohorts": cohorts,
        "series": series_data,
    }
    out_file = os.path.join(WEB_DATA_DIR, "national_trends.json")
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, allow_nan=False)
    logger.info("Saved national_trends.json (%d cycles).", len(years))


def export_provincial_data() -> None:
    """Exports 13-jurisdiction cross-sectional records with strict nulls."""
    df_prov = pd.read_csv(os.path.join(DATA_PROC_DIR, "ctns_provincial_cross_section.csv"))
    records = [_clean_record(r) for r in df_prov.to_dict(orient="records")]
    for r in records:
        if r.get("flavour_ban_year") is not None:
            r["flavour_ban_year"] = int(r["flavour_ban_year"])
        if r.get("min_legal_age") is not None:
            r["min_legal_age"] = int(r["min_legal_age"])

    out_file = os.path.join(WEB_DATA_DIR, "provincial_data.json")
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(records, f, indent=2, allow_nan=False)
    logger.info("Saved provincial_data.json (%d jurisdictions).", len(records))


def export_flavour_preferences() -> None:
    """Exports exact CTNS 2022 Table 9 flavour preferences."""
    df_flav = pd.read_csv(os.path.join(DATA_PROC_DIR, "youth_flavour_preferences.csv"))
    records = [_clean_record(r) for r in df_flav.to_dict(orient="records")]
    out_file = os.path.join(WEB_DATA_DIR, "flavour_preferences.json")
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(records, f, indent=2, allow_nan=False)
    logger.info("Saved flavour_preferences.json (%d categories).", len(records))


def export_smokers_vs_neversmokers() -> None:
    """Exports 4 comparative thoracic exposure and oncogenesis profiles."""
    payload = {
        "project": "CLEAR",
        "author": "Willie Wu",
        "profiles": [
            {
                "id": "never_smoker_lcins",
                "label": "Never-Smoker (LCINS)",
                "subtitle": "Environmental & Actionable RTK Adenocarcinoma",
                "population_share_or_prevalence": "15-20% of global lung cancer diagnoses (LoPiccolo et al. 2024)",
                "primary_exposures": "Residential radon (6.9% Canadian homes >200 Bq/m3; NB 20.6%), ambient PM2.5, secondhand smoke",
                "histology_or_pathology": "Predominantly lung adenocarcinoma in peripheral alveolar type II cells",
                "driver_mutations": [
                    {"gene": "EGFR (Exon 19del / L858R)", "pct_share": 48.0, "note": "Actionable tyrosine kinase driver enriched in LCINS"},
                    {"gene": "TP53", "pct_share": 31.0, "note": "Secondary tumor suppressor loss"},
                    {"gene": "ALK / ROS1 / RET Fusions", "pct_share": 14.0, "note": "Targetable chromosomal rearrangements"},
                    {"gene": "KRAS", "pct_share": 7.0, "note": "Uncommon relative to tobacco-associated adenocarcinoma"},
                ],
                "mechanisms": [
                    "PM2.5 triggers macrophage influx and IL-1beta release, awakening pre-existing EGFR-mutant alveolar type II cells (Hill & Swanton, Nature 2023).",
                    "Residential radon alpha-particle decay elevates lung cancer risk by 8.4% per 100 Bq/m3 (Darby et al., BMJ 2005; Health Canada Radon Survey).",
                ],
                "myth": "Only cigarette smokers develop lung cancer.",
                "reality": "15-20% of lung cancers occur in people who have never smoked, driven by radon, PM2.5 IL-1beta tumor promotion, and EGFR/ALK/ROS1 alterations.",
                "citations": [
                    {"label": "LoPiccolo et al., Nat Rev Clin Oncol 2024", "pmid": "38195910", "url": "https://pubmed.ncbi.nlm.nih.gov/38195910/"},
                    {"label": "Hill & Swanton, Nature 2023", "pmid": "37020004", "url": "https://pubmed.ncbi.nlm.nih.gov/37020004/"},
                    {"label": "Darby et al., BMJ 2005", "pmid": "15613366", "url": "https://pubmed.ncbi.nlm.nih.gov/15613366/"},
                ],
            },
            {
                "id": "youth_exclusive_vaper",
                "label": "Youth Exclusive Vaper",
                "subtitle": "Nicotine-Salt & Thermal Carbonyl Airway Stress",
                "population_share_or_prevalence": "13.6% past-30-day in 15-19 (6.5% daily); 19.7% in 20-24 (10.1% daily, 47.5% ever) in CTNS 2022",
                "primary_exposures": "Protonated nicotine salts, acrolein, formaldehyde, acetaldehyde, diacetyl, coil-leached Ni/Cr/Pb",
                "histology_or_pathology": "Mucociliary dynein arrest, basal cell DNA damage, bronchiolar inflammation",
                "driver_mutations": [
                    {"gene": "8-OHdG & O6-mG DNA Adducts", "pct_share": 68.0, "note": "Experimental airway DNA adduct & repair suppression signal (Tang 2019)"},
                    {"gene": "Ciliary Stasis / Acrolein HQ", "pct_share": 85.0, "note": "Non-cancer EPA IRIS RfC = 0.02 ug/m3 exceedance index"},
                    {"gene": "EGFR / MAPK Stress Signaling", "pct_share": 42.0, "note": "Epithelial oxidative activation without established human cohort latency"},
                    {"gene": "KRAS / TP53 Clonal Burden", "pct_share": 12.0, "note": "Long-term human LC latency unestablished; mouse adenocarcinoma shown in Tang 2019"},
                ],
                "mechanisms": [
                    "Glycerol dehydration and PG oxidation above 200 C generate acrolein (IARC Group 2A; EPA RfC 0.02 ug/m3) and formaldehyde (Sleiman et al. 2016).",
                    "57% of daily user aerosols exceed the ATSDR chronic MRL for nickel due to metallic coil leaching (Olmedo et al. 2018); mice exposed chronically develop lung adenocarcinoma (Tang et al. 2019).",
                ],
                "myth": "E-cigarette vapour is harmless water vapour and fruit flavouring.",
                "reality": "63.1% of 15-19 vapers use fruit flavours, yet heated aerosols deliver IARC Group 1/2A aldehydes and coil-leached metals with non-cancer Acrolein HQ far above EPA IRIS RfC.",
                "citations": [
                    {"label": "Sleiman et al., ES&T 2016", "pmid": "27461870", "url": "https://pubmed.ncbi.nlm.nih.gov/27461870/"},
                    {"label": "Olmedo et al., EHP 2018", "pmid": "29467105", "url": "https://pubmed.ncbi.nlm.nih.gov/29467105/"},
                    {"label": "Tang et al., PNAS 2019", "pmid": "31591243", "url": "https://pubmed.ncbi.nlm.nih.gov/31591243/"},
                ],
            },
            {
                "id": "dual_user",
                "label": "Dual-User",
                "subtitle": "Concurrent Combustible Smoke & High-Wattage Aerosol",
                "population_share_or_prevalence": "33.5% of all past-30-day vapers (24.0% in 15-19, 24.3% in 20-24) also smoke cigarettes (CTNS 2022 Table 12)",
                "primary_exposures": "Combustion PAHs + TSNAs (NNK/NNN) + high-power carbonyls + coil-leached Ni/Cd/Pb",
                "histology_or_pathology": "Combined bronchial squamous metaplasia, impaired DNA repair, and alveolar macrophage activation",
                "driver_mutations": [
                    {"gene": "TP53", "pct_share": 72.0, "note": "Additive combustion & aldehyde DNA crosslink mutagenesis"},
                    {"gene": "KRAS (Codon 12/13)", "pct_share": 34.0, "note": "NNK O6-methylguanine G->A / G->T transversions"},
                    {"gene": "EGFR", "pct_share": 9.0, "note": "Lower share than never-smoker LCINS"},
                    {"gene": "ALK / ROS1 / RET Fusions", "pct_share": 2.0, "note": "Rare in heavy tobacco-exposed cohorts"},
                ],
                "mechanisms": [
                    "Combines full combustible TSNA/PAH carcinogenic dose with e-cigarette acrolein-driven ciliary paralysis, trapping smoke particulates longer in bronchioles.",
                    "Produces the highest cumulative Non-Cancer Respiratory Hazard Index and Lifetime Excess Cancer Risk in CLEAR dosimetry.",
                ],
                "myth": "Switching partway to vaping while still smoking cuts cancer risk in half.",
                "reality": "Dual-use preserves combustible TSNA/PAH exposure while adding thermal acrolein and leached coil metals, yielding the highest combined toxicant load.",
                "citations": [
                    {"label": "Goniewicz et al., Tob Control 2014", "pmid": "23467656", "url": "https://pubmed.ncbi.nlm.nih.gov/23467656/"},
                    {"label": "IARC Vol 128 Acrolein, Lancet Oncol 2021", "pmid": "33248467", "url": "https://pubmed.ncbi.nlm.nih.gov/33248467/"},
                ],
            },
            {
                "id": "combustible_smoker",
                "label": "Combustible Smoker",
                "subtitle": "High-Mutational-Burden Tobacco Carcinogenesis",
                "population_share_or_prevalence": "10.9% current smoking in Canadians 15+ (7.7% in 20-24, 4.2% in 15-19; CTNS 2022 Table 1)",
                "primary_exposures": "Mainstream tobacco smoke (>70 IARC carcinogens: NNK, NNN, BaP, 1,3-butadiene, Cd, Polonium-210)",
                "histology_or_pathology": "Squamous cell carcinoma, small-cell lung cancer, and smoking-associated adenocarcinoma",
                "driver_mutations": [
                    {"gene": "TP53", "pct_share": 75.0, "note": "Dominant tobacco-signature tumor suppressor inactivation"},
                    {"gene": "KRAS (G12C / G12V)", "pct_share": 32.0, "note": "Classic smoking-associated oncogene mutation"},
                    {"gene": "EGFR", "pct_share": 7.0, "note": "Markedly less common than in LCINS"},
                    {"gene": "ALK / ROS1 / RET Fusions", "pct_share": 1.0, "note": "Rare compared to never-smokers"},
                ],
                "mechanisms": [
                    "Direct DNA adduct formation (BPDE, O6-methylguanine) produces a 10x higher somatic tumor mutational burden than never-smoker lung cancer.",
                    "Drives the majority of Canada's projected 32,100 lung cancer diagnoses and 20,700 deaths in 2024 (Brenner et al., CMAJ 2024).",
                ],
                "myth": "All lung cancers share the same genetics and respond identically to therapy.",
                "reality": "Smoker lung cancers carry high mutational burden dominated by TP53/KRAS, whereas never-smoker LCINS is enriched for actionable EGFR/ALK/ROS1 drivers.",
                "citations": [
                    {"label": "Brenner et al., CMAJ 2024", "pmid": "38740416", "url": "https://pubmed.ncbi.nlm.nih.gov/38740416/"},
                    {"label": "LoPiccolo et al., Nat Rev Clin Oncol 2024", "pmid": "38195910", "url": "https://pubmed.ncbi.nlm.nih.gov/38195910/"},
                ],
            },
        ],
    }
    out_file = os.path.join(WEB_DATA_DIR, "smokers_vs_neversmokers.json")
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, allow_nan=False)
    logger.info("Saved smokers_vs_neversmokers.json (4 profiles).")


def export_misinformation_recon_missions() -> None:
    """Exports 6 3D anatomical Myth-Scanner Recon missions for LungRecon3D."""
    missions = [
        {
            "id": 1,
            "slug": "harmless-water-vapour",
            "title": "Carina Thermal Carbonyl Plume",
            "anatomical_zone": "Tracheal Carina Bifurcation",
            "target_3d": [0.0, 0.45, 0.05],
            "exposure_mode": "pod_nic_salt",
            "camera_preset": "carina",
            "myth": "E-cigarette aerosol is just harmless water vapour.",
            "fact": "Heating PG/VG solvents above 200 C pyrosynthesizes formaldehyde (IARC Group 1) and acrolein (IARC Group 2A), tripling total aldehydes from 53 to 165 ug/puff at 4.8 V.",
            "measured_figure": "165",
            "measured_unit": "ug/puff",
            "measured_label": "Total aldehydes at 4.8 V (Sleiman 2016)",
            "citations": ["PMID:27461870", "PMID:23467656"],
        },
        {
            "id": 2,
            "slug": "food-grade-flavours",
            "title": "Right Upper Lobe Flavour Impaction",
            "anatomical_zone": "Right Upper Lobe Bronchus",
            "target_3d": [-0.52, 0.55, 0.08],
            "exposure_mode": "sub_ohm_carbonyl",
            "camera_preset": "organ",
            "myth": "Food-grade fruit and candy flavours are safe to inhale.",
            "fact": "Ingestion safety does not imply inhalation safety: 63.1% of 15-19 Canadian vapers choose fruit flavours (CTNS 2022), while heated diketones like diacetyl trigger irreversible bronchiolitis obliterans.",
            "measured_figure": "63.1",
            "measured_unit": "%",
            "measured_label": "Youth (15-19) most-used fruit flavour (CTNS 2022)",
            "citations": ["PMID:27461870"],
        },
        {
            "id": 3,
            "slug": "acrolein-ciliary-stasis",
            "title": "Left Terminal Bronchiole Ciliary Arrest",
            "anatomical_zone": "Left Lower Lobe Terminal Bronchiole",
            "target_3d": [0.58, -0.35, 0.12],
            "exposure_mode": "sub_ohm_carbonyl",
            "camera_preset": "alveoli",
            "myth": "Acrolein only causes minor temporary throat irritation.",
            "fact": "IARC Monograph 128 classifies acrolein as Group 2A; EPA IRIS sets its chronic inhalation RfC at 0.02 ug/m3 because it alkylates ciliary dynein and stalls mucociliary clearance.",
            "measured_figure": "0.02",
            "measured_unit": "ug/m3",
            "measured_label": "U.S. EPA IRIS Acrolein non-cancer RfC",
            "citations": ["PMID:33248467", "PMID:27461870"],
        },
        {
            "id": 4,
            "slug": "never-smoker-immunity",
            "title": "Right Alveolar Niche LCINS Promotion",
            "anatomical_zone": "Right Middle/Lower Alveolar Parenchyma",
            "target_3d": [-0.65, -0.25, 0.10],
            "exposure_mode": "radon_pm25",
            "camera_preset": "alveoli",
            "myth": "People who have never smoked cannot get lung cancer.",
            "fact": "15-20% of lung cancers occur in never-smokers (LCINS), promoted by residential radon (20.6% of NB homes >200 Bq/m3) and PM2.5 macrophage IL-1beta activation of pre-existing EGFR clones.",
            "measured_figure": "15-20",
            "measured_unit": "%",
            "measured_label": "Global lung cancer share in never-smokers",
            "citations": ["PMID:38195910", "PMID:37020004", "PMID:15613366"],
        },
        {
            "id": 5,
            "slug": "metal-free-aerosol",
            "title": "Left Upper Lobe Metallic Coil Aerosol",
            "anatomical_zone": "Left Upper Lobe Segmental Bronchi",
            "target_3d": [0.54, 0.48, -0.05],
            "exposure_mode": "pod_nic_salt",
            "camera_preset": "organ",
            "myth": "Vaping eliminates the toxic heavy metals found in tobacco smoke.",
            "fact": "Metallic heating coils leach nickel, chromium, and lead directly into e-liquid and aerosol; 57% of daily-user aerosols in Olmedo et al. (2018) exceeded the ATSDR chronic MRL for nickel.",
            "measured_figure": "57",
            "measured_unit": "%",
            "measured_label": "User aerosols exceeding ATSDR Ni MRL (Olmedo 2018)",
            "citations": ["PMID:29467105", "PMID:23467656"],
        },
        {
            "id": 6,
            "slug": "dual-use-halves-risk",
            "title": "Bilateral Basal Dual-Use Synergy",
            "anatomical_zone": "Right Basal Alveolar Sacs",
            "target_3d": [-0.45, -0.70, 0.15],
            "exposure_mode": "dual_use",
            "camera_preset": "alveoli",
            "myth": "Dual-using a vape with fewer cigarettes cuts lung risk in half.",
            "fact": "33.5% of Canadian vapers also smoke (CTNS 2022). Dual-use combines combustible TSNAs (NNK/NNN) with acrolein ciliary paralysis and leached metals, yielding peak combined HI and LECR.",
            "measured_figure": "33.5",
            "measured_unit": "%",
            "measured_label": "Past-30-day vapers reporting current smoking (CTNS 2022)",
            "citations": ["PMID:31591243", "PMID:23467656"],
        },
    ]
    out_file = os.path.join(WEB_DATA_DIR, "misinformation_recon_missions.json")
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(missions, f, indent=2, allow_nan=False)
    logger.info("Saved misinformation_recon_missions.json (6 targets).")


def export_headline_metrics() -> None:
    """Exports verified KPI summary for Hero Stage telemetry and metadata."""
    with open(os.path.join(DATA_PROC_DIR, "summary_epidemiology.json"), "r", encoding="utf-8") as f:
        epi = json.load(f)
    with open(os.path.join(DATA_PROC_DIR, "toxicology_mechanisms.json"), "r", encoding="utf-8") as f:
        tox = json.load(f)

    or_2022 = epi["odds_ratios_vs_adults_25_plus"]["2022"]
    scenarios = tox["comparative_risk_scenarios"]

    headline = {
        "project": "CLEAR",
        "full_title": "Canadian Landscape of E-cigarette Awareness & Research",
        "author": "Willie Wu",
        "ctns_cycles": [2019, 2020, 2021, 2022],
        "ctns_2022_young_adult_vaping_pct": 19.7,
        "ctns_2022_young_adult_ci": [17.9, 21.5],
        "ctns_2022_youth_15_19_vaping_pct": 13.6,
        "ctns_2022_youth_15_19_ci": [12.2, 15.0],
        "ctns_2022_adults_25plus_vaping_pct": 3.9,
        "ctns_2022_young_adult_ever_vaped_pct": 47.5,
        "ctns_2022_young_adult_daily_pct": 10.1,
        "ctns_2022_youth_daily_pct": 6.5,
        "ctns_2022_fruit_flavour_overall_pct": 53.4,
        "ctns_2022_fruit_flavour_15_19_pct": 63.1,
        "ctns_2022_odds_ratio_20_24_vs_25plus": or_2022["odds_ratio_20_24_vs_25_plus"],
        "lcins_share_pct": "15-20",
        "cmaj_2024_lung_cancer_cases": 32100,
        "cmaj_2024_lung_cancer_asir": 63.8,
        "cmaj_2024_lung_cancer_deaths": 20700,
        "ccs_2023_canada_excl_qc_lung_asir": 58.9,
        "ccs_2023_canada_excl_qc_lung_asir_male": 60.1,
        "ccs_2023_canada_excl_qc_lung_asir_female": 58.4,
        "canada_radon_homes_above_200_bq_pct": 6.9,
        "radon_peak_province": "New Brunswick (20.6%)",
        "sub_ohm_acrolein_hq": scenarios["sub_ohm_heavy"]["acrolein_hazard_quotient"],
        "sub_ohm_non_cancer_hi": scenarios["sub_ohm_heavy"]["non_cancer_respiratory_hazard_index"],
        "sub_ohm_lecr_per_100k": scenarios["sub_ohm_heavy"]["cancer_risk_per_100k_population"],
        "dual_user_lecr_per_100k": scenarios["dual_user"]["cancer_risk_per_100k_population"],
    }
    out_file = os.path.join(WEB_DATA_DIR, "headline_metrics.json")
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(headline, f, indent=2, allow_nan=False)
    logger.info("Saved headline_metrics.json (Author: Willie Wu).")


def export_verified_literature() -> None:
    """Exports verified PubMed literature (19 papers) and 4 surveillance sources to web/data/."""
    src_file = os.path.join(META_DIR, "verified_literature.json")
    if not os.path.exists(src_file):
        raise FileNotFoundError(f"Verified literature metadata not found at {src_file}")

    with open(src_file, "r", encoding="utf-8") as f:
        payload = _sanitize_json_value(json.load(f))

    papers = payload.get("papers", [])
    sources = payload.get("surveillance_sources", [])
    assert len(papers) == 19, f"Expected 19 verified papers, found {len(papers)}"
    assert len(sources) == 4, f"Expected 4 surveillance sources, found {len(sources)}"

    for paper in papers:
        pmid = str(paper["pmid"])
        doi = str(paper["doi"])
        assert paper.get("pubmed_url") == f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/", (
            f"Invalid pubmed_url for {paper.get('key')}"
        )
        assert paper.get("doi_url") == f"https://doi.org/{doi}", (
            f"Invalid doi_url for {paper.get('key')}"
        )

    out_file = os.path.join(WEB_DATA_DIR, "verified_literature.json")
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, allow_nan=False)
    logger.info(
        "Saved verified_literature.json (%d papers, %d surveillance sources).",
        len(papers),
        len(sources),
    )


def export_clear_data_bundle() -> None:
    """Generates web/js/clear-data-bundle.js only if legacy web/js directory is active."""
    if not os.path.isdir(WEB_JS_DIR):
        logger.info("Skipping web/js/clear-data-bundle.js (archived to legacy-vanilla/).")
        return

    bundle_sources = {
        "canada_svg_provinces": os.path.join(WEB_DATA_DIR, "canada_svg_provinces.json"),
        "provincial_data": os.path.join(WEB_DATA_DIR, "provincial_data.json"),
        "national_trends": os.path.join(WEB_DATA_DIR, "national_trends.json"),
        "flavour_preferences": os.path.join(WEB_DATA_DIR, "flavour_preferences.json"),
        "toxicology_mechanisms": os.path.join(WEB_DATA_DIR, "toxicology_mechanisms.json"),
        "oncology_profiles": os.path.join(WEB_DATA_DIR, "smokers_vs_neversmokers.json"),
        "misinformation_recon_missions": os.path.join(WEB_DATA_DIR, "misinformation_recon_missions.json"),
        "verified_literature": os.path.join(WEB_DATA_DIR, "verified_literature.json"),
    }

    bundle: Dict[str, Any] = {}
    for key, src_path in bundle_sources.items():
        if not os.path.exists(src_path):
            raise FileNotFoundError(f"Required bundle source missing: {src_path}")
        with open(src_path, "r", encoding="utf-8") as f:
            bundle[key] = _sanitize_json_value(json.load(f))

    assert len(bundle["canada_svg_provinces"]) == 13, "Expected 13 SVG provinces"
    assert len(bundle["provincial_data"]) == 13, "Expected 13 provincial records"
    lit = bundle["verified_literature"]
    assert len(lit.get("papers", [])) == 19, "Expected 19 verified PMIDs in bundle"
    assert len(lit.get("surveillance_sources", [])) == 4, "Expected 4 surveillance sources in bundle"
    assert lit.get("author") == "Willie Wu", "Expected Author: Willie Wu in verified_literature"
    assert bundle["oncology_profiles"].get("author") == "Willie Wu", "Expected Author: Willie Wu in oncology_profiles"

    serialized = json.dumps(bundle, allow_nan=False, separators=(",", ":"))
    js_content = (
        "/**\n"
        " * CLEAR: Canadian Landscape of E-cigarette Awareness & Research\n"
        " * Offline Data Bundle (auto-generated by scripts/05_export_web_assets.py)\n"
        " * Author: Willie Wu\n"
        " */\n"
        "(function () {\n"
        '  "use strict";\n'
        f"  var bundle = {serialized};\n"
        '  if (typeof window !== "undefined") {\n'
        "    window.CLEAR_DATA_BUNDLE = bundle;\n"
        "  }\n"
        '  if (typeof globalThis !== "undefined") {\n'
        "    globalThis.CLEAR_DATA_BUNDLE = bundle;\n"
        "  }\n"
        "})();\n"
    )

    out_file = os.path.join(WEB_JS_DIR, "clear-data-bundle.js")
    with open(out_file, "w", encoding="utf-8") as f:
        f.write(js_content)
    logger.info(
        "Saved web/js/clear-data-bundle.js (%d keys, %d bytes).",
        len(bundle),
        os.path.getsize(out_file),
    )


def _compute_province_label_xy(path_d: str) -> Tuple[float, float]:
    """Computes guaranteed interior label coordinates (labelX, labelY) from SVG path_d."""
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
    geom = unary_union(polys)
    target = max(geom.geoms, key=lambda g: g.area) if isinstance(geom, MultiPolygon) else geom
    pt = target.representative_point()
    return round(float(pt.x), 1), round(float(pt.y), 1)


def export_typescript_verified_data() -> None:
    """Exports strictly typed src/data/clear-verified-data.ts for Next.js 16 components."""
    def _load(name: str) -> Any:
        with open(os.path.join(WEB_DATA_DIR, name), "r", encoding="utf-8") as f:
            return _sanitize_json_value(json.load(f))

    svg_provs = _load("canada_svg_provinces.json")
    prov_rows = _load("provincial_data.json")
    national_trends = _load("national_trends.json")
    flavour_prefs = _load("flavour_preferences.json")
    tox_data = _load("toxicology_mechanisms.json")
    oncology_data = _load("smokers_vs_neversmokers.json")
    myth_missions = _load("misinformation_recon_missions.json")
    verified_lit = _load("verified_literature.json")
    headline_metrics = _load("headline_metrics.json")

    svg_by_code = {item["code"]: item for item in svg_provs}
    provincial_enriched: List[Dict[str, Any]] = []
    for row in prov_rows:
        code = row["province_code"]
        svg_item = svg_by_code[code]
        path_d = svg_item["path_d"]
        lx, ly = _compute_province_label_xy(path_d)
        provincial_enriched.append({
            "code": code,
            "name": row["province_name"],
            "vaping_15plus_pct": row["vaping_15plus_pct"],
            "vaping_15plus_ci_low": row["vaping_15plus_ci_low"],
            "vaping_15plus_ci_high": row["vaping_15plus_ci_high"],
            "vaping_15_19_pct": row["vaping_15_19_pct"],
            "vaping_20_24_pct": row["vaping_20_24_pct"],
            "vaping_25plus_pct": row["vaping_25plus_pct"],
            "survey_note": row["survey_note"],
            "radon_homes_above_200_bq_pct": row["radon_homes_above_200_bq_pct"],
            "lung_cancer_asir_per_100k": row["lung_cancer_asir_per_100k"],
            "lung_cancer_asir_male_per_100k": row["lung_cancer_asir_male_per_100k"],
            "lung_cancer_asir_female_per_100k": row["lung_cancer_asir_female_per_100k"],
            "lung_cancer_asir_note": row["lung_cancer_asir_note"],
            "flavour_ban_type": row["flavour_ban_type"],
            "flavour_ban_enacted": bool(row["flavour_ban_enacted"]),
            "is_comprehensive_flavour_ban": bool(row["is_comprehensive_flavour_ban"]),
            "flavour_ban_scope": row["flavour_ban_scope"],
            "flavour_ban_year": row["flavour_ban_year"],
            "min_legal_age": int(row["min_legal_age"]),
            "notes": row["notes"],
            "pathD": path_d,
            "labelX": lx,
            "labelY": ly,
        })

    papers = verified_lit["papers"]
    sources = verified_lit["surveillance_sources"]
    attributions = verified_lit["attribution_notices"]
    analytes = tox_data["analytes"]
    dosimetry_params = tox_data["dosimetry_params"]
    risk_scenarios = tox_data["comparative_risk_scenarios"]
    profiles = oncology_data["profiles"]

    assert len(papers) == 19, f"Expected 19 verified papers, got {len(papers)}"
    assert len(sources) == 4, f"Expected 4 surveillance sources, got {len(sources)}"
    assert len(provincial_enriched) == 13, f"Expected 13 jurisdictions, got {len(provincial_enriched)}"
    assert len(myth_missions) == 6, f"Expected 6 myth missions, got {len(myth_missions)}"

    def _ts_json(obj: Any) -> str:
        return json.dumps(obj, indent=2, ensure_ascii=False, allow_nan=False)

    ts_lines = [
        "/**",
        " * CLEAR: Canadian Landscape of E-cigarette Awareness & Research",
        " * Strictly Typed Verified Scientific Data Module",
        " * Auto-generated by scripts/05_export_web_assets.py — DO NOT EDIT MANUALLY",
        " * Author: Willie Wu",
        " */",
        "",
        'export const CLEAR_AUTHOR = "Willie Wu" as const;',
        "",
        "export interface AttributionNotices {",
        "  pubmed_ncbi: string;",
        "  openalex: string;",
        "}",
        "",
        "export interface VerifiedPaper {",
        "  key: string;",
        "  pmid: string;",
        "  doi: string;",
        "  openalex_id: string | null;",
        "  authors: string[];",
        "  year: number;",
        "  journal: string;",
        "  title: string;",
        "  pubmed_url: string;",
        "  doi_url: string;",
        "  topic: string;",
        "  verified_findings: string;",
        "}",
        "",
        "export interface SurveillanceSourceLink {",
        "  label: string;",
        "  url: string;",
        "}",
        "",
        "export interface SurveillanceSource {",
        "  source_id: string;",
        "  title: string;",
        "  publisher: string;",
        "  url: string;",
        "  scope: string;",
        "  source_links: SurveillanceSourceLink[];",
        "}",
        "",
        "export interface ProvincialDatum {",
        "  code: string;",
        "  name: string;",
        "  vaping_15plus_pct: number | null;",
        "  vaping_15plus_ci_low: number | null;",
        "  vaping_15plus_ci_high: number | null;",
        "  vaping_15_19_pct: number | null;",
        "  vaping_20_24_pct: number | null;",
        "  vaping_25plus_pct: number | null;",
        "  survey_note: string;",
        "  radon_homes_above_200_bq_pct: number;",
        "  lung_cancer_asir_per_100k: number | null;",
        "  lung_cancer_asir_male_per_100k: number | null;",
        "  lung_cancer_asir_female_per_100k: number | null;",
        "  lung_cancer_asir_note: string;",
        '  flavour_ban_type: "comprehensive" | "specialty_only" | "none" | string;',
        "  flavour_ban_enacted: boolean;",
        "  is_comprehensive_flavour_ban: boolean;",
        "  flavour_ban_scope: string;",
        "  flavour_ban_year: number | null;",
        "  min_legal_age: number;",
        "  notes: string;",
        "  pathD: string;",
        "  labelX: number;",
        "  labelY: number;",
        "}",
        "",
        "export interface CohortTrendSeries {",
        "  vaping_prevalence: (number | null)[];",
        "  daily_vaping: (number | null)[];",
        "  ever_vaped: (number | null)[];",
        "  combustible_smoking: (number | null)[];",
        "  ci_lower: (number | null)[];",
        "  ci_upper: (number | null)[];",
        "}",
        "",
        "export interface NationalTrends {",
        "  source: string;",
        "  years: number[];",
        "  cohorts: string[];",
        '  series: Record<"15-19" | "20-24" | "25+" | string, CohortTrendSeries>;',
        "}",
        "",
        "export interface FlavourPreference {",
        "  flavour_category: string;",
        "  overall_15plus_pct: number;",
        "  age_15_19_pct: number | null;",
        "  age_20_24_pct: number | null;",
        "  age_25_plus_pct: number | null;",
        "}",
        "",
        "export interface ToxicologyAnalyte {",
        "  analyte: string;",
        "  chemical_formula: string;",
        "  analyte_class: string;",
        "  iarc_carcinogen_group: string;",
        "  e_cig_standard_ug_per_puff: number;",
        "  e_cig_high_power_ug_per_puff: number;",
        "  cigarette_smoke_ug_per_puff: number;",
        "  non_cancer_rfc_ug_m3: number | null;",
        "  rfc_agency: string;",
        "  cancer_iur_per_ug_m3: number | null;",
        "  iur_agency: string;",
        "  target_biological_pathway: string;",
        "  citation_pmids: string[];",
        "}",
        "",
        "export interface ToxicologyDosimetryParams {",
        "  tidal_volume_m3_day: number;",
        "  puffs_per_cigarette: number;",
        "  wattage_min: number;",
        "  wattage_max: number;",
        "  wattage_reference_standard: number;",
        "  wattage_reference_high: number;",
        "  puffs_min: number;",
        "  puffs_max: number;",
        "  cigs_min: number;",
        "  cigs_max: number;",
        "  methodology_note: string;",
        "}",
        "",
        "export interface ScenarioBreakdownItem {",
        "  analyte: string;",
        "  daily_intake_ug: number;",
        "  equivalent_airborne_conc_ug_m3: number;",
        "  non_cancer_hq: number | null;",
        "  lifetime_excess_cancer_risk: number | null;",
        "}",
        "",
        "export interface RiskScenario {",
        "  scenario_key: string;",
        "  scenario_name: string;",
        "  vape_puffs_per_day: number;",
        "  combustible_cigs_per_day: number;",
        "  total_toxicant_intake_ug_day: number;",
        "  acrolein_hazard_quotient: number;",
        "  non_cancer_respiratory_hazard_index: number;",
        "  total_lifetime_excess_cancer_risk: number;",
        "  cancer_risk_per_100k_population: number;",
        "  chemical_breakdown: ScenarioBreakdownItem[];",
        "}",
        "",
        "export interface DriverMutationItem {",
        "  gene: string;",
        "  pct_share: number;",
        "  note: string;",
        "}",
        "",
        "export interface ProfileCitation {",
        "  label: string;",
        "  pmid: string;",
        "  url: string;",
        "}",
        "",
        "export interface OncologyProfile {",
        "  id: string;",
        "  label: string;",
        "  subtitle: string;",
        "  population_share_or_prevalence: string;",
        "  primary_exposures: string;",
        "  histology_or_pathology: string;",
        "  driver_mutations: DriverMutationItem[];",
        "  mechanisms: string[];",
        "  myth: string;",
        "  reality: string;",
        "  citations: ProfileCitation[];",
        "}",
        "",
        "export interface MythMission {",
        "  id: number;",
        "  slug: string;",
        "  title: string;",
        "  anatomical_zone: string;",
        "  target_3d: [number, number, number];",
        "  exposure_mode: string;",
        "  camera_preset: string;",
        "  myth: string;",
        "  fact: string;",
        "  measured_figure: string;",
        "  measured_unit: string;",
        "  measured_label: string;",
        "  citations: string[];",
        "}",
        "",
        "export interface HeadlineMetrics {",
        "  project: string;",
        "  full_title: string;",
        "  author: string;",
        "  ctns_cycles: number[];",
        "  ctns_2022_young_adult_vaping_pct: number;",
        "  ctns_2022_young_adult_ci: [number, number];",
        "  ctns_2022_youth_15_19_vaping_pct: number;",
        "  ctns_2022_youth_15_19_ci: [number, number];",
        "  ctns_2022_adults_25plus_vaping_pct: number;",
        "  ctns_2022_young_adult_ever_vaped_pct: number;",
        "  ctns_2022_young_adult_daily_pct: number;",
        "  ctns_2022_youth_daily_pct: number;",
        "  ctns_2022_fruit_flavour_overall_pct: number;",
        "  ctns_2022_fruit_flavour_15_19_pct: number;",
        "  ctns_2022_odds_ratio_20_24_vs_25plus: number;",
        "  lcins_share_pct: string;",
        "  cmaj_2024_lung_cancer_cases: number;",
        "  cmaj_2024_lung_cancer_asir: number;",
        "  cmaj_2024_lung_cancer_deaths: number;",
        "  ccs_2023_canada_excl_qc_lung_asir: number;",
        "  ccs_2023_canada_excl_qc_lung_asir_male: number;",
        "  ccs_2023_canada_excl_qc_lung_asir_female: number;",
        "  canada_radon_homes_above_200_bq_pct: number;",
        "  radon_peak_province: string;",
        "  sub_ohm_acrolein_hq: number;",
        "  sub_ohm_non_cancer_hi: number;",
        "  sub_ohm_lecr_per_100k: number;",
        "  dual_user_lecr_per_100k: number;",
        "}",
        "",
        f"export const ATTRIBUTION_NOTICES: AttributionNotices = {_ts_json(attributions)};",
        "",
        f"export const VERIFIED_PAPERS: VerifiedPaper[] = {_ts_json(papers)};",
        "",
        f"export const SURVEILLANCE_SOURCES: SurveillanceSource[] = {_ts_json(sources)};",
        "",
        f"export const PROVINCIAL_DATA: ProvincialDatum[] = {_ts_json(provincial_enriched)};",
        "",
        f"export const NATIONAL_TRENDS: NationalTrends = {_ts_json(national_trends)};",
        "",
        f"export const FLAVOUR_PREFERENCES: FlavourPreference[] = {_ts_json(flavour_prefs)};",
        "",
        f"export const TOXICOLOGY_ANALYTES: ToxicologyAnalyte[] = {_ts_json(analytes)};",
        "",
        f"export const TOXICOLOGY_DOSIMETRY_PARAMS: ToxicologyDosimetryParams = {_ts_json(dosimetry_params)};",
        "",
        f"export const COMPARATIVE_RISK_SCENARIOS: Record<string, RiskScenario> = {_ts_json(risk_scenarios)};",
        "",
        f"export const ONCOLOGY_PROFILES: OncologyProfile[] = {_ts_json(profiles)};",
        "",
        f"export const MYTH_MISSIONS: MythMission[] = {_ts_json(myth_missions)};",
        "",
        f"export const HEADLINE_METRICS: HeadlineMetrics = {_ts_json(headline_metrics)};",
        "",
    ]

    ts_out = os.path.join(SRC_DATA_DIR, "clear-verified-data.ts")
    with open(ts_out, "w", encoding="utf-8") as f:
        f.write("\n".join(ts_lines))
    logger.info("Saved %s (%d bytes).", ts_out, os.path.getsize(ts_out))


def mirror_documentation_assets() -> None:
    """Mirrors verified JSONs, reports/, and data/metadata/ into web/ and public/ cleanly."""
    # 1. Mirror reports/ -> web/reports/ and public/reports/
    reports_src = os.path.join(BASE_DIR, "reports")
    for reports_dst in (os.path.join(BASE_DIR, "web", "reports"), PUBLIC_REPORTS_DIR):
        os.makedirs(reports_dst, exist_ok=True)
        for existing in os.listdir(reports_dst):
            if not os.path.exists(os.path.join(reports_src, existing)):
                os.remove(os.path.join(reports_dst, existing))
        for item in os.listdir(reports_src):
            s = os.path.join(reports_src, item)
            d = os.path.join(reports_dst, item)
            if os.path.isfile(s):
                shutil.copy2(s, d)

    # 2. Mirror data/metadata/ -> web/data/metadata/ and public/data/metadata/
    meta_src = os.path.join(BASE_DIR, "data", "metadata")
    for meta_dst in (os.path.join(WEB_DATA_DIR, "metadata"), os.path.join(PUBLIC_DATA_DIR, "metadata")):
        os.makedirs(meta_dst, exist_ok=True)
        for item in os.listdir(meta_src):
            s = os.path.join(meta_src, item)
            d = os.path.join(meta_dst, item)
            if os.path.isfile(s):
                shutil.copy2(s, d)

    # 3. Mirror web/data/*.json (and geojson/html) -> public/data/ (preserving public/data/pointcloud/)
    for item in os.listdir(WEB_DATA_DIR):
        s = os.path.join(WEB_DATA_DIR, item)
        d = os.path.join(PUBLIC_DATA_DIR, item)
        if os.path.isfile(s):
            shutil.copy2(s, d)

    logger.info("Mirrored JSONs, reports/, and data/metadata/ into web/ and public/.")


def main() -> None:
    logger.info("Starting Step 05: Export Web Assets & Contracts")
    export_national_trends()
    export_provincial_data()
    export_flavour_preferences()
    export_smokers_vs_neversmokers()
    export_misinformation_recon_missions()
    export_headline_metrics()
    export_verified_literature()
    export_clear_data_bundle()
    export_typescript_verified_data()
    mirror_documentation_assets()
    logger.info("Step 05 completed with exit code 0.")


if __name__ == "__main__":
    main()
