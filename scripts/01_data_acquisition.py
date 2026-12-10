#!/usr/bin/env python3
"""
CLEAR: Canadian Landscape of E-cigarette Awareness & Research
Script 01: Data Acquisition, Ingestion, and Harmonization
Author: Willie Wu

Description:
    Ingests, harmonizes, and validates verified Canadian public health surveillance
    datasets and inhalation toxicology benchmarks:
    - Statistics Canada / Health Canada CTNS (official cycles 2019, 2020, 2021, 2022 only).
    - CTNS 2022 Table 6 provincial past-30-day vaping (10 provinces; territories null).
    - Health Canada Cross-Canada Survey of Radon Concentrations in Homes (Table 3, 13 jurisdictions).
    - Canadian Cancer Statistics 2023 (Table 1.4) provincial lung cancer ASIR (QC & territories null).
    - Provincial/territorial flavour restriction laws and minimum legal purchase ages.
    - Peer-reviewed e-cigarette aerosol toxicant yields (Goniewicz 2014, Sleiman 2016, Olmedo 2018)
      paired with separated U.S. EPA IRIS / CalEPA OEHHA non-cancer RfC and cancer IUR benchmarks.
"""

import json
import logging
import os
from typing import Any, Dict, List

import numpy as np
import pandas as pd

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] (01_data_acquisition) %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("CLEAR_Acquisition")

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DATA_RAW_DIR = os.path.join(BASE_DIR, "data", "raw")
DATA_PROC_DIR = os.path.join(BASE_DIR, "data", "processed")
META_DIR = os.path.join(BASE_DIR, "data", "metadata")

os.makedirs(DATA_RAW_DIR, exist_ok=True)
os.makedirs(DATA_PROC_DIR, exist_ok=True)


V4_LITERATURE_ADDITIONS: List[Dict[str, Any]] = [
    {
        "key": "hammond_2025_jamanetwopen",
        "pmid": "40072439",
        "doi": "10.1001/jamanetworkopen.2024.62544",
        "openalex_id": "https://openalex.org/W4408345187",
        "authors": ["Hammond D", "Reid JL", "Goniewicz ML", "McNeill A"],
        "year": 2025,
        "journal": "JAMA Network Open",
        "title": "Nicotine Exposure From Smoking Tobacco and Vaping Among Adolescents.",
        "pubmed_url": "https://pubmed.ncbi.nlm.nih.gov/40072439/",
        "doi_url": "https://doi.org/10.1001/jamanetworkopen.2024.62544",
        "topic": "Youth Nicotine Salt Exposure (TNE-2)",
        "verified_findings": (
            "Youth aged 16-19 in Canada, England, and the US (n=364): exclusive vapers had urinary TNE-2 "
            "(3.10 nmol/mg creatinine) comparable to exclusive smokers (3.78), dual users 6.07 vs. non-use 0.19 (P<.001); "
            "nicotine salt products yielded 10.78 vs. 2.72 nmol/mg for non-salt (4.0x, P=.03), and <=20 mg/mL (5.13) matched >20 mg/mL (4.35)."
        ),
    },
    {
        "key": "christen_2024_ntr",
        "pmid": "38597729",
        "doi": "10.1093/ntr/ntae074",
        "openalex_id": "https://openalex.org/W4394661103",
        "authors": ["Christen SE", "Hermann L", "Bekka E", "Benowitz NL", "Liakoni E", "et al."],
        "year": 2024,
        "journal": "Nicotine & Tobacco Research",
        "title": "Pharmacokinetics and Pharmacodynamics of Inhaled Nicotine Salt and Free-Base Using an E-cigarette: A Randomized Crossover Study.",
        "pubmed_url": "https://pubmed.ncbi.nlm.nih.gov/38597729/",
        "doi_url": "https://doi.org/10.1093/ntr/ntae074",
        "topic": "Nicotine Salt Pharmacokinetics & Sensory Buffering",
        "verified_findings": (
            "Double-blind crossover (n=20): peak serum nicotine Cmax hit 5.4 ng/mL for 20 mg/mL nicotine salt "
            "vs. 3.0 ng/mL for 20 mg/mL free-base (1.8x higher) and 12.0 ng/mL for 40 mg/mL salt in 2.0-2.5 min, "
            "with reduced upper-airway irritation."
        ),
    },
    {
        "key": "durra_2025_respres",
        "pmid": "40604837",
        "doi": "10.1186/s12931-025-03302-w",
        "openalex_id": "https://openalex.org/W4411947449",
        "authors": ["Durra A", "Cherry C", "Luo C", "Hou E", "et al."],
        "year": 2025,
        "journal": "Respiratory Research",
        "title": "Unflavored electronic cigarette exposure induces alterations in airway ciliary structure and function.",
        "pubmed_url": "https://pubmed.ncbi.nlm.nih.gov/40604837/",
        "doi_url": "https://doi.org/10.1186/s12931-025-03302-w",
        "topic": "Unflavored E-Cigarette Mucociliary Dysfunction",
        "verified_findings": (
            "Primary human airway epithelial ALI cultures exposed to unflavored PG:VG (30:70) + nicotine "
            "show reduced ciliary beat frequency, TEM ciliary ultrastructural defects, and Rho GTPase cytoskeletal remodeling."
        ),
    },
    {
        "key": "herzog_2024_cancerres",
        "pmid": "38503267",
        "doi": "10.1158/0008-5472.CAN-23-2957",
        "openalex_id": "https://openalex.org/W4392935043",
        "authors": ["Herzog C", "Jones A", "Evans I", "et al."],
        "year": 2024,
        "journal": "Cancer Research",
        "title": "Cigarette Smoking and E-cigarette Use Induce Shared DNA Methylation Changes Linked to Carcinogenesis.",
        "pubmed_url": "https://pubmed.ncbi.nlm.nih.gov/38503267/",
        "doi_url": "https://doi.org/10.1158/0008-5472.CAN-23-2957",
        "topic": "Shared E-Cigarette & Smoking DNA Methylation",
        "verified_findings": (
            "Across >3,500 human samples, 535 smoking-related CpG loci (NOTCH1/RUNX3/growth signaling, "
            "predictive of lung cancer in epithelial samples up to 22 years pre-diagnosis) are hypermethylated "
            "in e-cigarette users with limited smoking history."
        ),
    },
    {
        "key": "tommasi_2025_ajrcmb",
        "pmid": "39133188",
        "doi": "10.1165/rcmb.2024-0207OC",
        "openalex_id": "https://openalex.org/W4401512551",
        "authors": ["Tommasi S", "Brocchieri L", "Tornaletti S", "Besaratinia A"],
        "year": 2025,
        "journal": "American Journal of Respiratory Cell and Molecular Biology",
        "title": "Epigenomic Dysregulation in Youth Vapers: Implications for Disease Risk Assessment.",
        "pubmed_url": "https://pubmed.ncbi.nlm.nih.gov/39133188/",
        "doi_url": "https://doi.org/10.1165/rcmb.2024-0207OC",
        "topic": "Youth Vaper Epigenomic Dysregulation",
        "verified_findings": (
            "Healthy young vapers exhibit 831 oral epithelial differentially methylated regions (DMRs) "
            "overlapping smoker cancer pathways, including shared promoter hypermethylation of tumor-suppressor HIC1."
        ),
    },
    {
        "key": "soneji_2017_jamapeds",
        "pmid": "28654986",
        "doi": "10.1001/jamapediatrics.2017.1488",
        "openalex_id": "https://openalex.org/W2698106459",
        "authors": ["Soneji S", "Barrington-Trimis JL", "Wills TA", "Leventhal AM", "Unger JB"],
        "year": 2017,
        "journal": "JAMA Pediatrics",
        "title": "Association Between Initial Use of e-Cigarettes and Subsequent Cigarette Smoking Among Adolescents and Young Adults: A Systematic Review and Meta-analysis.",
        "pubmed_url": "https://pubmed.ncbi.nlm.nih.gov/28654986/",
        "doi_url": "https://doi.org/10.1001/jamapediatrics.2017.1488",
        "topic": "Youth Vaping-to-Smoking Transition Meta-Analysis",
        "verified_findings": (
            "Across 17,389 youths (9 cohorts), baseline ever-vaping increased subsequent cigarette smoking initiation "
            "(30.4% vs 7.9%, aOR = 3.62, 95% CI: 2.42-5.41) and past-30-day smoking (aOR = 4.28, 95% CI: 2.52-7.27)."
        ),
    },
    {
        "key": "burghele_2021_scitotenv",
        "pmid": "32892081",
        "doi": "10.1016/j.scitotenv.2020.141858",
        "openalex_id": "https://openalex.org/W3053255042",
        "authors": ["Burghele BD", "Botos M", "Beldean-Galea S", "Cucos A", "Catalina T"],
        "year": 2021,
        "journal": "Science of the Total Environment",
        "title": "Comprehensive survey on radon mitigation and indoor air quality in energy efficient buildings from Romania.",
        "pubmed_url": "https://pubmed.ncbi.nlm.nih.gov/32892081/",
        "doi_url": "https://doi.org/10.1016/j.scitotenv.2020.141858",
        "topic": "Sub-Slab Depressurization Radon Mitigation",
        "verified_findings": "Confirmed active sub-slab depressurization (SSDS) achieves 61%-95% indoor radon reduction.",
    },
    {
        "key": "brossard_2012_healthphys",
        "pmid": "22469999",
        "doi": "10.1097/HP.0b013e3182464d84",
        "openalex_id": "https://openalex.org/W2334056277",
        "authors": ["Brossard M", "Brascoupe M", "Ottawa CB", "Falcomer R", "Ottawa W"],
        "year": 2012,
        "journal": "Health Physics",
        "title": "Residential radon mitigations at Kitigan Zibi Anishinabeg: comparison of above ground level (RIM JOIST) and above roof line discharge of radon mitigation SUB-SLAB depressurization systems.",
        "pubmed_url": "https://pubmed.ncbi.nlm.nih.gov/22469999/",
        "doi_url": "https://doi.org/10.1097/HP.0b013e3182464d84",
        "topic": "Canadian Cold-Climate Radon Mitigation (SSDS)",
        "verified_findings": "Canadian residential SSDS installations reduced indoor radon below Health Canada acceptable levels in cold-climate homes.",
    },
]


def expand_verified_literature_registry() -> Dict[str, Any]:
    """
    Ensures data/metadata/verified_literature.json includes all 19 NCBI-verified
    PubMed papers and 4 official surveillance sources without losing existing fields.
    """
    lit_path = os.path.join(META_DIR, "verified_literature.json")
    if not os.path.exists(lit_path):
        raise FileNotFoundError(f"Verified literature registry not found at {lit_path}")
    with open(lit_path, "r", encoding="utf-8") as f:
        registry = json.load(f)

    papers = list(registry.get("papers", []))
    existing_keys = {p.get("key") for p in papers}
    existing_pmids = {str(p.get("pmid")) for p in papers}

    for rec in V4_LITERATURE_ADDITIONS:
        if rec["key"] not in existing_keys and str(rec["pmid"]) not in existing_pmids:
            papers.append(rec)
            existing_keys.add(rec["key"])
            existing_pmids.add(str(rec["pmid"]))

    for paper in papers:
        pmid = str(paper["pmid"])
        doi = str(paper["doi"])
        assert paper.get("pubmed_url") == f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/", (
            f"Invalid pubmed_url for {paper.get('key')}"
        )
        assert paper.get("doi_url") == f"https://doi.org/{doi}", (
            f"Invalid doi_url for {paper.get('key')}"
        )

    registry["papers"] = papers
    with open(lit_path, "w", encoding="utf-8") as f:
        json.dump(registry, f, indent=2)
    logger.info(
        "Verified literature registry updated: %d papers, %d surveillance sources.",
        len(papers),
        len(registry.get("surveillance_sources", [])),
    )
    return registry


def load_provenance_ledger() -> Dict[str, Any]:
    """Load verified data sources ledger for provenance tracking."""
    ledger_path = os.path.join(META_DIR, "data_sources_ledger.json")
    if not os.path.exists(ledger_path):
        raise FileNotFoundError(f"Provenance ledger not found at {ledger_path}")
    with open(ledger_path, "r", encoding="utf-8") as f:
        ledger = json.load(f)
    logger.info("Loaded provenance ledger (%d sources).", len(ledger.get("provenance_ledger", [])))
    return ledger


def build_longitudinal_national_dataset() -> pd.DataFrame:
    """
    Constructs the verified longitudinal national dataset across official StatCan CTNS
    cycles ONLY (2019, 2020, 2021, 2022) for cohorts 15-19, 20-24, and 25+.
    """
    logger.info("Constructing verified CTNS longitudinal national dataset (2019-2022)...")

    records = [
        # 2019 CTNS Cycle
        {"year": 2019, "age_cohort": "15-19", "vaping_prevalence_pct": 15.1, "daily_vaping_pct": None, "ever_vaped_pct": None, "combustible_smoking_pct": 4.6, "ci_lower_pct": 13.0, "ci_upper_pct": 17.5},
        {"year": 2019, "age_cohort": "20-24", "vaping_prevalence_pct": 15.2, "daily_vaping_pct": None, "ever_vaped_pct": None, "combustible_smoking_pct": 13.3, "ci_lower_pct": None, "ci_upper_pct": None},
        {"year": 2019, "age_cohort": "25+",   "vaping_prevalence_pct": 2.9,  "daily_vaping_pct": None, "ever_vaped_pct": None, "combustible_smoking_pct": 13.0, "ci_lower_pct": None, "ci_upper_pct": None},

        # 2020 CTNS Cycle
        {"year": 2020, "age_cohort": "15-19", "vaping_prevalence_pct": 14.4, "daily_vaping_pct": None, "ever_vaped_pct": None, "combustible_smoking_pct": 3.0,  "ci_lower_pct": 12.4, "ci_upper_pct": 16.8},
        {"year": 2020, "age_cohort": "20-24", "vaping_prevalence_pct": 13.0, "daily_vaping_pct": None, "ever_vaped_pct": None, "combustible_smoking_pct": 8.0,  "ci_lower_pct": None, "ci_upper_pct": None},
        {"year": 2020, "age_cohort": "25+",   "vaping_prevalence_pct": 3.2,  "daily_vaping_pct": None, "ever_vaped_pct": None, "combustible_smoking_pct": 11.0, "ci_lower_pct": None, "ci_upper_pct": None},

        # 2021 CTNS Cycle (Federal 20 mg/mL nicotine cap enacted July 2021)
        {"year": 2021, "age_cohort": "15-19", "vaping_prevalence_pct": 12.9, "daily_vaping_pct": None, "ever_vaped_pct": None, "combustible_smoking_pct": 3.3,  "ci_lower_pct": 11.1, "ci_upper_pct": 14.4},
        {"year": 2021, "age_cohort": "20-24", "vaping_prevalence_pct": 17.2, "daily_vaping_pct": 9.0,  "ever_vaped_pct": None, "combustible_smoking_pct": 9.8,  "ci_lower_pct": 15.5, "ci_upper_pct": 18.9},
        {"year": 2021, "age_cohort": "25+",   "vaping_prevalence_pct": 3.6,  "daily_vaping_pct": None, "ever_vaped_pct": None, "combustible_smoking_pct": 10.8, "ci_lower_pct": 3.0,  "ci_upper_pct": 4.2},

        # 2022 CTNS Cycle (Latest official CTNS release; Tables 1, 5, 7)
        {"year": 2022, "age_cohort": "15-19", "vaping_prevalence_pct": 13.6, "daily_vaping_pct": 6.5,  "ever_vaped_pct": 30.0, "combustible_smoking_pct": 4.2,  "ci_lower_pct": 12.2, "ci_upper_pct": 15.0},
        {"year": 2022, "age_cohort": "20-24", "vaping_prevalence_pct": 19.7, "daily_vaping_pct": 10.1, "ever_vaped_pct": 47.5, "combustible_smoking_pct": 7.7,  "ci_lower_pct": 17.9, "ci_upper_pct": 21.5},
        {"year": 2022, "age_cohort": "25+",   "vaping_prevalence_pct": 3.9,  "daily_vaping_pct": 2.0,  "ever_vaped_pct": 14.7, "combustible_smoking_pct": 11.7, "ci_lower_pct": 3.4,  "ci_upper_pct": 4.5},
    ]

    df = pd.DataFrame(records)
    out_csv = os.path.join(DATA_PROC_DIR, "ctns_longitudinal_national.csv")
    df.to_csv(out_csv, index=False)
    logger.info("Saved %d verified CTNS longitudinal records to %s", len(df), out_csv)
    return df


def build_provincial_cross_section_dataset() -> pd.DataFrame:
    """
    Constructs the verified 13-jurisdiction Canadian cross-sectional dataset:
    - StatCan CTNS 2022 Table 6 past-30-day vaping (15+ and 95% CIs, 10 provinces; territories null).
    - Health Canada Cross-Canada Survey of Radon Concentrations in Homes (Table 3, >200 Bq/m3).
    - Canadian Cancer Statistics 2023 Table 1.4 lung & bronchus cancer ASIR per 100k (9 provinces; QC & territories null).
    - Verified provincial/territorial flavour ban laws and minimum legal purchase ages.
    """
    logger.info("Constructing verified 13-jurisdiction provincial/territorial dataset...")

    provincial_records = [
        {
            "province_code": "BC",
            "province_name": "British Columbia",
            "vaping_15plus_pct": 4.7,
            "vaping_15plus_ci_low": 3.6,
            "vaping_15plus_ci_high": 5.8,
            "vaping_15_19_pct": 16.1,
            "vaping_20_24_pct": 19.6,
            "vaping_25plus_pct": 2.6,
            "survey_note": "CTNS 2022 Table 6",
            "radon_homes_above_200_bq_pct": 3.9,
            "lung_cancer_asir_per_100k": 55.2,
            "lung_cancer_asir_male_per_100k": 53.6,
            "lung_cancer_asir_female_per_100k": 56.8,
            "lung_cancer_asir_note": "CCS 2023 Table 1.4 (Males & Females, 2011 std pop; sex-weighted via Table S1.7)",
            "flavour_ban_type": "specialty_only",
            "flavour_ban_enacted": True,
            "is_comprehensive_flavour_ban": False,
            "flavour_ban_scope": "Non-tobacco flavours restricted to age-restricted specialty vape shops",
            "flavour_ban_year": 2020,
            "min_legal_age": 19,
            "notes": "Lowest provincial 15+ vaping (4.7%) and lowest lung cancer ASIR (55.2/100k; M 53.6 / F 56.8) in CCS 2023 Table 1.4.",
        },
        {
            "province_code": "AB",
            "province_name": "Alberta",
            "vaping_15plus_pct": 5.5,
            "vaping_15plus_ci_low": 4.1,
            "vaping_15plus_ci_high": 6.9,
            "vaping_15_19_pct": 13.1,
            "vaping_20_24_pct": 19.4,
            "vaping_25plus_pct": 3.6,
            "survey_note": "CTNS 2022 Table 6",
            "radon_homes_above_200_bq_pct": 5.7,
            "lung_cancer_asir_per_100k": 58.0,
            "lung_cancer_asir_male_per_100k": 55.7,
            "lung_cancer_asir_female_per_100k": 60.3,
            "lung_cancer_asir_note": "CCS 2023 Table 1.4 (Males & Females, 2011 std pop; sex-weighted via Table S1.7)",
            "flavour_ban_type": "none",
            "flavour_ban_enacted": False,
            "is_comprehensive_flavour_ban": False,
            "flavour_ban_scope": "No provincial flavour ban (federal 20 mg/mL nicotine cap applies)",
            "flavour_ban_year": None,
            "min_legal_age": 18,
            "notes": "Legal purchase age 18; no provincial flavour restriction.",
        },
        {
            "province_code": "SK",
            "province_name": "Saskatchewan",
            "vaping_15plus_pct": 5.7,
            "vaping_15plus_ci_low": 3.8,
            "vaping_15plus_ci_high": 7.5,
            "vaping_15_19_pct": 15.7,
            "vaping_20_24_pct": 21.7,
            "vaping_25plus_pct": 3.3,
            "survey_note": "CTNS 2022 Table 6",
            "radon_homes_above_200_bq_pct": 15.7,
            "lung_cancer_asir_per_100k": 63.3,
            "lung_cancer_asir_male_per_100k": 58.9,
            "lung_cancer_asir_female_per_100k": 67.8,
            "lung_cancer_asir_note": "CCS 2023 Table 1.4 (Males & Females, 2011 std pop; sex-weighted via Table S1.7)",
            "flavour_ban_type": "specialty_only",
            "flavour_ban_enacted": True,
            "is_comprehensive_flavour_ban": False,
            "flavour_ban_scope": "Flavours beyond tobacco/mint/menthol restricted to adult-only vape stores",
            "flavour_ban_year": 2021,
            "min_legal_age": 19,
            "notes": "Legal age raised from 18 to 19 in Feb 2024; 15.7% of homes exceed 200 Bq/m3 radon.",
        },
        {
            "province_code": "MB",
            "province_name": "Manitoba",
            "vaping_15plus_pct": 7.8,
            "vaping_15plus_ci_low": 5.6,
            "vaping_15plus_ci_high": 10.0,
            "vaping_15_19_pct": 17.9,
            "vaping_20_24_pct": 22.1,
            "vaping_25plus_pct": 5.5,
            "survey_note": "CTNS 2022 Table 6",
            "radon_homes_above_200_bq_pct": 19.4,
            "lung_cancer_asir_per_100k": 61.2,
            "lung_cancer_asir_male_per_100k": 61.6,
            "lung_cancer_asir_female_per_100k": 60.8,
            "lung_cancer_asir_note": "CCS 2023 Table 1.4 (Males & Females, 2011 std pop; sex-weighted via Table S1.7)",
            "flavour_ban_type": "none",
            "flavour_ban_enacted": False,
            "is_comprehensive_flavour_ban": False,
            "flavour_ban_scope": "No provincial flavour ban",
            "flavour_ban_year": None,
            "min_legal_age": 18,
            "notes": "Highest CTNS 2022 provincial 15+ vaping (7.8%) and third-highest radon exceedance (19.4%).",
        },
        {
            "province_code": "ON",
            "province_name": "Ontario",
            "vaping_15plus_pct": 5.7,
            "vaping_15plus_ci_low": 4.7,
            "vaping_15plus_ci_high": 6.7,
            "vaping_15_19_pct": 10.7,
            "vaping_20_24_pct": 19.1,
            "vaping_25plus_pct": 4.0,
            "survey_note": "CTNS 2022 Table 6",
            "radon_homes_above_200_bq_pct": 4.6,
            "lung_cancer_asir_per_100k": 57.4,
            "lung_cancer_asir_male_per_100k": 59.8,
            "lung_cancer_asir_female_per_100k": 55.0,
            "lung_cancer_asir_note": "CCS 2023 Table 1.4 (Males & Females, 2011 std pop; sex-weighted via Table S1.7)",
            "flavour_ban_type": "specialty_only",
            "flavour_ban_enacted": True,
            "is_comprehensive_flavour_ban": False,
            "flavour_ban_scope": "Flavoured products restricted to specialty vape stores; tobacco/mint/menthol in convenience stores",
            "flavour_ban_year": 2020,
            "min_legal_age": 19,
            "notes": "Lowest 15-19 vaping prevalence in CTNS 2022 (10.7% [8.2, 13.2]).",
        },
        {
            "province_code": "QC",
            "province_name": "Quebec",
            "vaping_15plus_pct": 6.3,
            "vaping_15plus_ci_low": 5.1,
            "vaping_15plus_ci_high": 7.5,
            "vaping_15_19_pct": 15.1,
            "vaping_20_24_pct": 20.9,
            "vaping_25plus_pct": 4.6,
            "survey_note": "CTNS 2022 Table 6",
            "radon_homes_above_200_bq_pct": 8.2,
            "lung_cancer_asir_per_100k": None,
            "lung_cancer_asir_male_per_100k": None,
            "lung_cancer_asir_female_per_100k": None,
            "lung_cancer_asir_note": "Excluded from CCS 2023 Table 1.4 (Quebec uses a separate projection method)",
            "flavour_ban_type": "comprehensive",
            "flavour_ban_enacted": True,
            "is_comprehensive_flavour_ban": True,
            "flavour_ban_scope": "Comprehensive ban on all non-tobacco flavours (Oct 2023) plus ban on online sales",
            "flavour_ban_year": 2023,
            "min_legal_age": 18,
            "notes": "Comprehensive flavour ban enacted Oct 2023; legal age 18; CCS 2023 Table 1.4 excludes QC due to distinct projection method.",
        },
        {
            "province_code": "NB",
            "province_name": "New Brunswick",
            "vaping_15plus_pct": 5.7,
            "vaping_15plus_ci_low": 3.6,
            "vaping_15plus_ci_high": 7.8,
            "vaping_15_19_pct": 13.6,
            "vaping_20_24_pct": 14.4,
            "vaping_25plus_pct": 4.5,
            "survey_note": "CTNS 2022 Table 6",
            "radon_homes_above_200_bq_pct": 20.6,
            "lung_cancer_asir_per_100k": 74.0,
            "lung_cancer_asir_male_per_100k": 80.2,
            "lung_cancer_asir_female_per_100k": 67.9,
            "lung_cancer_asir_note": "CCS 2023 Table 1.4 (Males & Females, 2011 std pop; sex-weighted via Table S1.7)",
            "flavour_ban_type": "comprehensive",
            "flavour_ban_enacted": True,
            "is_comprehensive_flavour_ban": True,
            "flavour_ban_scope": "Comprehensive ban on all non-tobacco flavours across all retailers",
            "flavour_ban_year": 2021,
            "min_legal_age": 19,
            "notes": "Highest residential radon exceedance in Canada (20.6% homes >200 Bq/m3).",
        },
        {
            "province_code": "NS",
            "province_name": "Nova Scotia",
            "vaping_15plus_pct": 5.9,
            "vaping_15plus_ci_low": 4.2,
            "vaping_15plus_ci_high": 7.5,
            "vaping_15_19_pct": 21.7,
            "vaping_20_24_pct": 22.9,
            "vaping_25plus_pct": 3.4,
            "survey_note": "CTNS 2022 Table 6",
            "radon_homes_above_200_bq_pct": 10.7,
            "lung_cancer_asir_per_100k": 78.4,
            "lung_cancer_asir_male_per_100k": 81.7,
            "lung_cancer_asir_female_per_100k": 75.4,
            "lung_cancer_asir_note": "CCS 2023 Table 1.4 (Males & Females, 2011 std pop; sex-weighted via Table S1.7)",
            "flavour_ban_type": "comprehensive",
            "flavour_ban_enacted": True,
            "is_comprehensive_flavour_ban": True,
            "flavour_ban_scope": "Comprehensive ban on all non-tobacco flavours in all retail channels",
            "flavour_ban_year": 2020,
            "min_legal_age": 19,
            "notes": "Highest provincial lung cancer ASIR in CCS 2023 Table 1.4 (78.4/100k; M 81.7 / F 75.4).",
        },
        {
            "province_code": "PE",
            "province_name": "Prince Edward Island",
            "vaping_15plus_pct": 6.2,
            "vaping_15plus_ci_low": 3.9,
            "vaping_15plus_ci_high": 8.6,
            "vaping_15_19_pct": 18.8,
            "vaping_20_24_pct": None,
            "vaping_25plus_pct": 4.3,
            "survey_note": "CTNS 2022 Table 6 (20-24 cell suppressed for quality)",
            "radon_homes_above_200_bq_pct": 3.5,
            "lung_cancer_asir_per_100k": 72.4,
            "lung_cancer_asir_male_per_100k": 80.8,
            "lung_cancer_asir_female_per_100k": 64.4,
            "lung_cancer_asir_note": "CCS 2023 Table 1.4 (Males & Females, 2011 std pop; sex-weighted via Table S1.7)",
            "flavour_ban_type": "comprehensive",
            "flavour_ban_enacted": True,
            "is_comprehensive_flavour_ban": True,
            "flavour_ban_scope": "Comprehensive ban on non-tobacco flavours; specialty retail & age 21",
            "flavour_ban_year": 2021,
            "min_legal_age": 21,
            "notes": "Highest minimum purchase age in Canada (21) with comprehensive flavour ban.",
        },
        {
            "province_code": "NL",
            "province_name": "Newfoundland and Labrador",
            "vaping_15plus_pct": 6.8,
            "vaping_15plus_ci_low": 4.8,
            "vaping_15plus_ci_high": 8.8,
            "vaping_15_19_pct": 23.4,
            "vaping_20_24_pct": 19.1,
            "vaping_25plus_pct": 4.7,
            "survey_note": "CTNS 2022 Table 6",
            "radon_homes_above_200_bq_pct": 5.1,
            "lung_cancer_asir_per_100k": 72.7,
            "lung_cancer_asir_male_per_100k": 72.7,
            "lung_cancer_asir_female_per_100k": 72.8,
            "lung_cancer_asir_note": "CCS 2023 Table 1.4 (Males & Females, 2011 std pop; sex-weighted via Table S1.7)",
            "flavour_ban_type": "none",
            "flavour_ban_enacted": False,
            "is_comprehensive_flavour_ban": False,
            "flavour_ban_scope": "No provincial flavour ban",
            "flavour_ban_year": None,
            "min_legal_age": 19,
            "notes": "Highest 15-19 vaping in CTNS 2022 (23.4%); third-highest lung cancer ASIR (72.7/100k; M 72.7 / F 72.8) behind NS (78.4) and NB (74.0).",
        },
        {
            "province_code": "YT",
            "province_name": "Yukon",
            "vaping_15plus_pct": None,
            "vaping_15plus_ci_low": None,
            "vaping_15plus_ci_high": None,
            "vaping_15_19_pct": None,
            "vaping_20_24_pct": None,
            "vaping_25plus_pct": None,
            "survey_note": "Not sampled in CTNS (10-province scope)",
            "radon_homes_above_200_bq_pct": 19.6,
            "lung_cancer_asir_per_100k": None,
            "lung_cancer_asir_male_per_100k": None,
            "lung_cancer_asir_female_per_100k": None,
            "lung_cancer_asir_note": "Excluded from CCS 2023 Table 1.4 (small territorial counts)",
            "flavour_ban_type": "none",
            "flavour_ban_enacted": False,
            "is_comprehensive_flavour_ban": False,
            "flavour_ban_scope": "No territorial flavour restriction",
            "flavour_ban_year": None,
            "min_legal_age": 19,
            "notes": "Not sampled in CTNS; second-highest radon exceedance in Canada (19.6% homes >200 Bq/m3).",
        },
        {
            "province_code": "NT",
            "province_name": "Northwest Territories",
            "vaping_15plus_pct": None,
            "vaping_15plus_ci_low": None,
            "vaping_15plus_ci_high": None,
            "vaping_15_19_pct": None,
            "vaping_20_24_pct": None,
            "vaping_25plus_pct": None,
            "survey_note": "Not sampled in CTNS (10-province scope)",
            "radon_homes_above_200_bq_pct": 5.4,
            "lung_cancer_asir_per_100k": None,
            "lung_cancer_asir_male_per_100k": None,
            "lung_cancer_asir_female_per_100k": None,
            "lung_cancer_asir_note": "Excluded from CCS 2023 Table 1.4 (small territorial counts)",
            "flavour_ban_type": "comprehensive",
            "flavour_ban_enacted": True,
            "is_comprehensive_flavour_ban": True,
            "flavour_ban_scope": "Comprehensive non-tobacco flavour ban under Tobacco and Vapour Products Control Act",
            "flavour_ban_year": 2022,
            "min_legal_age": 19,
            "notes": "Not sampled in CTNS; territorial flavour ban enacted in 2022.",
        },
        {
            "province_code": "NU",
            "province_name": "Nunavut",
            "vaping_15plus_pct": None,
            "vaping_15plus_ci_low": None,
            "vaping_15plus_ci_high": None,
            "vaping_15_19_pct": None,
            "vaping_20_24_pct": None,
            "vaping_25plus_pct": None,
            "survey_note": "Not sampled in CTNS (10-province scope)",
            "radon_homes_above_200_bq_pct": 0.0,
            "lung_cancer_asir_per_100k": None,
            "lung_cancer_asir_male_per_100k": None,
            "lung_cancer_asir_female_per_100k": None,
            "lung_cancer_asir_note": "Excluded from CCS 2023 Table 1.4 (small territorial counts)",
            "flavour_ban_type": "comprehensive",
            "flavour_ban_enacted": True,
            "is_comprehensive_flavour_ban": True,
            "flavour_ban_scope": "Comprehensive non-tobacco flavour ban under Nunavut Tobacco and Vapour Products Act",
            "flavour_ban_year": 2021,
            "min_legal_age": 19,
            "notes": "Not sampled in CTNS; permafrost reduces soil radon entry (0.0% >200 Bq/m3 in HC Table 3).",
        },
    ]

    df = pd.DataFrame(provincial_records)
    out_csv = os.path.join(DATA_PROC_DIR, "ctns_provincial_cross_section.csv")
    df.to_csv(out_csv, index=False)
    logger.info("Saved %d jurisdiction records to %s", len(df), out_csv)
    return df


def build_toxicology_biomarkers_dataset() -> pd.DataFrame:
    """
    Constructs toxicological aerosol yields (ug/puff) grounded in Goniewicz et al. (2014, PMID 23467656),
    Sleiman et al. (2016, PMID 27461870), Jensen et al. (2015, PMID 25607446), and Olmedo et al. (2018, PMID 29467105),
    with strictly separated non-cancer RfC (HQ) and cancer IUR (LECR) toxicological parameters.
    Acrolein is IARC Group 2A (Monograph 128, PMID 33248467) and evaluated via EPA IRIS RfC = 0.02 ug/m3 ONLY.
    """
    logger.info("Constructing verified toxicological biomarkers dataset...")

    tox_records = [
        {
            "analyte": "Formaldehyde",
            "chemical_formula": "CH2O",
            "analyte_class": "Volatile Carbonyl",
            "e_cig_standard_ug_per_puff": 0.15,
            "e_cig_high_power_ug_per_puff": 3.50,
            "cigarette_smoke_ug_per_puff": 2.68,
            "iarc_carcinogen_group": "Group 1",
            "non_cancer_rfc_ug_m3": 7.0,
            "rfc_agency": "U.S. EPA IRIS (2024 RfC = 7.0 ug/m3)",
            "cancer_iur_per_ug_m3": 1.1e-5,
            "iur_agency": "U.S. EPA IRIS (2024 Final IUR = 1.1e-5 per ug/m3, ADAF-adjusted NPC)",
            "target_biological_pathway": "DNA-protein crosslinks, nasopharyngeal/bronchial dysplasia, TP53 damage",
            "citation_pmids": "23467656,27461870,25607446",
        },
        {
            "analyte": "Acrolein",
            "chemical_formula": "C3H4O",
            "analyte_class": "Unsaturated Aldehyde",
            "e_cig_standard_ug_per_puff": 0.08,
            "e_cig_high_power_ug_per_puff": 1.45,
            "cigarette_smoke_ug_per_puff": 3.22,
            "iarc_carcinogen_group": "Group 2A (Monograph 128, 2021)",
            "non_cancer_rfc_ug_m3": 0.02,
            "rfc_agency": "U.S. EPA IRIS RfC = 0.02 ug/m3",
            "cancer_iur_per_ug_m3": None,
            "iur_agency": "No EPA IRIS cancer IUR (evaluated via non-cancer HQ = C/RfC)",
            "target_biological_pathway": "Mucociliary dynein alkylation, ciliary stasis, airway epithelial lesions, GSH depletion",
            "citation_pmids": "33248467,27461870,23467656",
        },
        {
            "analyte": "Acetaldehyde",
            "chemical_formula": "C2H4O",
            "analyte_class": "Volatile Carbonyl",
            "e_cig_standard_ug_per_puff": 0.05,
            "e_cig_high_power_ug_per_puff": 2.10,
            "cigarette_smoke_ug_per_puff": 9.60,
            "iarc_carcinogen_group": "Group 2B",
            "non_cancer_rfc_ug_m3": 9.0,
            "rfc_agency": "U.S. EPA IRIS RfC = 9.0 ug/m3",
            "cancer_iur_per_ug_m3": 2.2e-6,
            "iur_agency": "U.S. EPA IRIS (2.2e-6 per ug/m3)",
            "target_biological_pathway": "N2-ethylidene-dG DNA adducts, olfactory & respiratory epithelial degeneration",
            "citation_pmids": "23467656,27461870",
        },
        {
            "analyte": "NNK",
            "chemical_formula": "C10H15N3O2",
            "analyte_class": "Tobacco-Specific Nitrosamine (TSNA)",
            "e_cig_standard_ug_per_puff": 0.00010,
            "e_cig_high_power_ug_per_puff": 0.00030,
            "cigarette_smoke_ug_per_puff": 0.0061,
            "iarc_carcinogen_group": "Group 1",
            "non_cancer_rfc_ug_m3": None,
            "rfc_agency": "No non-cancer RfC",
            "cancer_iur_per_ug_m3": 0.014,
            "iur_agency": "CalEPA OEHHA (CPF 49 [mg/kg-d]^-1 * 20 m3/d / 70,000 = 1.4e-2 [ug/m3]^-1; Prop 65 NSRL 0.014 ug/day)",
            "target_biological_pathway": "CYP2A6 activation to O6-methylguanine adducts, G->A KRAS codon 12/13 transversions",
            "citation_pmids": "23467656,31591243",
        },
        {
            "analyte": "NNN",
            "chemical_formula": "C9H11N3O",
            "analyte_class": "Tobacco-Specific Nitrosamine (TSNA)",
            "e_cig_standard_ug_per_puff": 0.00002,
            "e_cig_high_power_ug_per_puff": 0.00006,
            "cigarette_smoke_ug_per_puff": 0.0098,
            "iarc_carcinogen_group": "Group 1",
            "non_cancer_rfc_ug_m3": None,
            "rfc_agency": "No non-cancer RfC",
            "cancer_iur_per_ug_m3": 4.0e-4,
            "iur_agency": "CalEPA OEHHA (4.0e-4 per ug/m3; NSRL 0.5 ug/day)",
            "target_biological_pathway": "Upper aerodigestive and bronchial epithelial DNA pyridyloxobutylation",
            "citation_pmids": "23467656",
        },
        {
            "analyte": "Cadmium (Cd)",
            "chemical_formula": "Cd",
            "analyte_class": "Heavy Metal (Coil & solder trace)",
            "e_cig_standard_ug_per_puff": 0.0008,
            "e_cig_high_power_ug_per_puff": 0.0020,
            "cigarette_smoke_ug_per_puff": 0.0080,
            "iarc_carcinogen_group": "Group 1",
            "non_cancer_rfc_ug_m3": 0.02,
            "rfc_agency": "CalEPA OEHHA Chronic REL = 0.02 ug/m3",
            "cancer_iur_per_ug_m3": 1.8e-3,
            "iur_agency": "U.S. EPA IRIS (1.8e-3 per ug/m3)",
            "target_biological_pathway": "Inhibits DNA mismatch repair, oxidative stress, persistent parenchymal retention",
            "citation_pmids": "23467656,29467105",
        },
        {
            "analyte": "Nickel (Ni)",
            "chemical_formula": "Ni",
            "analyte_class": "Heavy Metal (Nichrome coil leaching)",
            "e_cig_standard_ug_per_puff": 0.0013,
            "e_cig_high_power_ug_per_puff": 0.0150,
            "cigarette_smoke_ug_per_puff": 0.0050,
            "iarc_carcinogen_group": "Group 1",
            "non_cancer_rfc_ug_m3": 0.09,
            "rfc_agency": "ATSDR Chronic Inhalation MRL = 0.09 ug/m3 (Olmedo 2018)",
            "cancer_iur_per_ug_m3": 2.4e-4,
            "iur_agency": "U.S. EPA IRIS (2.4e-4 per ug/m3, refinery dust)",
            "target_biological_pathway": "Histone demethylase inhibition (H3K9me3), epigenetic silencing, HIF-1alpha activation",
            "citation_pmids": "29467105,23467656",
        },
        {
            "analyte": "Lead (Pb)",
            "chemical_formula": "Pb",
            "analyte_class": "Heavy Metal (Solder & alloy leaching)",
            "e_cig_standard_ug_per_puff": 0.0010,
            "e_cig_high_power_ug_per_puff": 0.0050,
            "cigarette_smoke_ug_per_puff": 0.0120,
            "iarc_carcinogen_group": "Group 2A",
            "non_cancer_rfc_ug_m3": None,
            "rfc_agency": "U.S. EPA NAAQS 0.15 ug/m3 (blood-lead endpoint; no IRIS RfC)",
            "cancer_iur_per_ug_m3": 1.2e-5,
            "iur_agency": "CalEPA OEHHA (1.2e-5 per ug/m3)",
            "target_biological_pathway": "Zinc-finger displacement, ROS generation, chromosomal aberration",
            "citation_pmids": "29467105,23467656",
        },
        {
            "analyte": "Diacetyl (2,3-Butanedione)",
            "chemical_formula": "C4H6O2",
            "analyte_class": "Flavouring Diketone",
            "e_cig_standard_ug_per_puff": 0.10,
            "e_cig_high_power_ug_per_puff": 0.85,
            "cigarette_smoke_ug_per_puff": 0.0,
            "iarc_carcinogen_group": "Not classified (Respiratory toxicant)",
            "non_cancer_rfc_ug_m3": 17.6,
            "rfc_agency": "NIOSH REL TWA = 5 ppb (~17.6 ug/m3)",
            "cancer_iur_per_ug_m3": None,
            "iur_agency": "No cancer IUR (non-cancer bronchiolitis obliterans endpoint)",
            "target_biological_pathway": "Bronchiolar epithelial necrosis and obliterative fibrosis ('popcorn lung')",
            "citation_pmids": "27461870",
        },
    ]

    df = pd.DataFrame(tox_records)
    out_csv = os.path.join(DATA_PROC_DIR, "toxicology_biomarkers.csv")
    df.to_csv(out_csv, index=False)
    logger.info("Saved %d verified toxicological records to %s", len(df), out_csv)
    return df


def build_youth_flavour_preferences_dataset() -> pd.DataFrame:
    """
    Constructs the exact CTNS 2022 Table 9 flavour preference distribution across
    overall (15+), youth (15-19), young adults (20-24), and adults (25+).
    Suppressed StatCan cells (#) are stored strictly as None/null.
    """
    logger.info("Constructing CTNS 2022 Table 9 flavour preferences dataset...")

    flavour_records = [
        {"flavour_category": "Fruit",            "overall_15plus_pct": 53.4, "age_15_19_pct": 63.1, "age_20_24_pct": 59.6, "age_25_plus_pct": 48.1},
        {"flavour_category": "Mint or Menthol",  "overall_15plus_pct": 15.5, "age_15_19_pct": 10.3, "age_20_24_pct": 20.9, "age_25_plus_pct": 14.6},
        {"flavour_category": "Tobacco",          "overall_15plus_pct": 8.2,  "age_15_19_pct": None, "age_20_24_pct": 3.2,  "age_25_plus_pct": 12.2},
        {"flavour_category": "No usual flavour", "overall_15plus_pct": 8.2,  "age_15_19_pct": 12.8, "age_20_24_pct": 8.6,  "age_25_plus_pct": 6.8},
        {"flavour_category": "Other",            "overall_15plus_pct": 5.6,  "age_15_19_pct": 3.4,  "age_20_24_pct": 3.2,  "age_25_plus_pct": 7.2},
        {"flavour_category": "Candy",            "overall_15plus_pct": 4.6,  "age_15_19_pct": 7.2,  "age_20_24_pct": 2.7,  "age_25_plus_pct": None},
        {"flavour_category": "Flavourless",      "overall_15plus_pct": 2.9,  "age_15_19_pct": None, "age_20_24_pct": None, "age_25_plus_pct": 4.0},
        {"flavour_category": "Dessert",          "overall_15plus_pct": 1.7,  "age_15_19_pct": None, "age_20_24_pct": None, "age_25_plus_pct": None},
    ]

    df = pd.DataFrame(flavour_records)
    out_csv = os.path.join(DATA_PROC_DIR, "youth_flavour_preferences.csv")
    df.to_csv(out_csv, index=False)
    logger.info("Saved %d CTNS 2022 Table 9 flavour categories to %s", len(df), out_csv)
    return df


def main() -> None:
    logger.info("Starting Step 01: Data Acquisition & Harmonization (CLEAR)")
    load_provenance_ledger()
    lit_registry = expand_verified_literature_registry()
    df_long = build_longitudinal_national_dataset()
    df_prov = build_provincial_cross_section_dataset()
    df_tox = build_toxicology_biomarkers_dataset()
    df_flav = build_youth_flavour_preferences_dataset()

    assert len(lit_registry.get("papers", [])) == 19, "Verified literature registry must contain 19 PubMed papers"
    assert len(lit_registry.get("surveillance_sources", [])) == 4, "Surveillance sources must contain 4 records"
    assert len(df_long) == 12, "CTNS 2019-2022 x 3 cohorts must have 12 rows"
    assert sorted(df_long["year"].unique().tolist()) == [2019, 2020, 2021, 2022]
    assert len(df_prov) == 13, "Provincial dataset must contain all 13 jurisdictions"
    assert len(df_tox) == 9, "Toxicology dataset must contain 9 analytes"
    assert len(df_flav) == 8, "CTNS 2022 Table 9 has 8 flavour categories"
    logger.info("Step 01 completed with exit code 0.")


if __name__ == "__main__":
    main()
