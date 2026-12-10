#!/usr/bin/env python3
"""
CLEAR: Canadian Landscape of E-cigarette Awareness & Research
Script 04: Toxicology & Pulmonary Oncogenesis Risk Modeling
Author: Willie Wu

Description:
    Models e-cigarette aerosol and combustible smoke inhalation dosimetry with
    strictly separated regulatory risk endpoints:
    (a) Non-Cancer Respiratory Hazard Index (HI = sum C_i / RfC_i), highlighting
        Acrolein (IARC Group 2A, Monograph 128, 2021) via U.S. EPA IRIS RfC = 0.02 ug/m3.
    (b) Lifetime Excess Cancer Risk (LECR = sum C_i * IUR_i) summed ONLY over
        compounds with published U.S. EPA IRIS or CalEPA OEHHA cancer IURs.
    Also builds the 5-stage pulmonary oncogenesis pathway schema (incorporating
    Hill & Swanton Nature 2023 PM2.5 IL-1beta macrophage promotion) and interactive
    dosimetry scaling parameters grounded in Sleiman et al. (2016).
"""

import json
import logging
import math
import os
from typing import Any, Dict, List, Optional

import pandas as pd

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] (04_toxicology) %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("CLEAR_Toxicology")

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DATA_PROC_DIR = os.path.join(BASE_DIR, "data", "processed")
WEB_DATA_DIR = os.path.join(BASE_DIR, "web", "data")


def _opt_float(val: Any) -> Optional[float]:
    if val is None or (isinstance(val, float) and math.isnan(val)) or pd.isna(val):
        return None
    return float(val)


def load_toxicology_biomarkers() -> pd.DataFrame:
    tox_path = os.path.join(DATA_PROC_DIR, "toxicology_biomarkers.csv")
    if not os.path.exists(tox_path):
        raise FileNotFoundError(f"Toxicology biomarkers dataset missing at {tox_path}")
    return pd.read_csv(tox_path)


def calculate_separated_inhalation_risk(df_tox: pd.DataFrame) -> Dict[str, Any]:
    """
    Computes strictly separated (a) Non-Cancer Respiratory Hazard Index (HI) and
    (b) Lifetime Excess Cancer Risk (LECR) across 4 exposure cohorts assuming
    standard EPA reference tidal volume = 20.0 m3/day and 10 puffs/cigarette.
    """
    logger.info("Computing separated Non-Cancer HI and Cancer LECR dosimetry...")
    tidal_volume_m3_day = 20.0
    puffs_per_cig = 10.0

    scenarios = {
        "pod_moderate": {
            "label": "Exclusive Pod Vaper (Moderate: 150 puffs/day, 10W)",
            "vape_puffs": 150,
            "vape_mode": "standard",
            "cigs": 0,
        },
        "sub_ohm_heavy": {
            "label": "Exclusive Sub-Ohm Vaper (Heavy: 400 puffs/day, 25W)",
            "vape_puffs": 400,
            "vape_mode": "high_power",
            "cigs": 0,
        },
        "combustible_smoker": {
            "label": "Combustible Cigarette Smoker (15 cigarettes/day)",
            "vape_puffs": 0,
            "vape_mode": "standard",
            "cigs": 15,
        },
        "dual_user": {
            "label": "Dual-User (250 high-power puffs + 10 cigarettes/day)",
            "vape_puffs": 250,
            "vape_mode": "high_power",
            "cigs": 10,
        },
    }

    scenario_results: Dict[str, Any] = {}

    for key, params in scenarios.items():
        total_lecr = 0.0
        total_hi = 0.0
        acrolein_hq = 0.0
        total_daily_ug = 0.0
        breakdown = []

        for _, row in df_tox.iterrows():
            analyte = str(row["analyte"])
            rfc = _opt_float(row["non_cancer_rfc_ug_m3"])
            iur = _opt_float(row["cancer_iur_per_ug_m3"])

            ug_vape = (
                float(row["e_cig_high_power_ug_per_puff"])
                if params["vape_mode"] == "high_power"
                else float(row["e_cig_standard_ug_per_puff"])
            )
            ug_cig = float(row["cigarette_smoke_ug_per_puff"])

            daily_ug = params["vape_puffs"] * ug_vape + (params["cigs"] * puffs_per_cig) * ug_cig
            total_daily_ug += daily_ug
            equiv_conc = daily_ug / tidal_volume_m3_day

            hq = (equiv_conc / rfc) if (rfc is not None and rfc > 0) else None
            lecr = (equiv_conc * iur) if (iur is not None and iur > 0) else None

            if hq is not None:
                total_hi += hq
                if analyte == "Acrolein":
                    acrolein_hq = hq
            if lecr is not None:
                total_lecr += lecr

            breakdown.append({
                "analyte": analyte,
                "daily_intake_ug": round(daily_ug, 4),
                "equivalent_airborne_conc_ug_m3": round(equiv_conc, 4),
                "non_cancer_hq": round(hq, 2) if hq is not None else None,
                "lifetime_excess_cancer_risk": float(f"{lecr:.4e}") if lecr is not None else None,
            })

        scenario_results[key] = {
            "scenario_key": key,
            "scenario_name": params["label"],
            "vape_puffs_per_day": params["vape_puffs"],
            "combustible_cigs_per_day": params["cigs"],
            "total_toxicant_intake_ug_day": round(total_daily_ug, 2),
            "acrolein_hazard_quotient": round(acrolein_hq, 1),
            "non_cancer_respiratory_hazard_index": round(total_hi, 1),
            "total_lifetime_excess_cancer_risk": float(f"{total_lecr:.4e}"),
            "cancer_risk_per_100k_population": round(total_lecr * 100000.0, 1),
            "chemical_breakdown": breakdown,
        }

    return scenario_results


def build_oncogenic_pathways_model() -> List[Dict[str, Any]]:
    """5-stage inhalation toxicology and pulmonary oncogenesis pathway schema."""
    return [
        {
            "step_number": 1,
            "pathway_name": "Thermal Solvent Pyrolysis & Oxidative Stress",
            "primary_agents": "Acrolein, Formaldehyde, Acetaldehyde, Reactive Oxygen Species (ROS)",
            "cellular_target": "Bronchial epithelial glutathione (GSH) & mitochondrial membranes",
            "molecular_mechanism": (
                "Coil heating (>200 C; Sleiman et al. 2016) dehydrates glycerol to acrolein and oxidizes "
                "propylene glycol to formaldehyde/acetaldehyde, depleting intracellular GSH and generating 8-OHdG DNA lesions."
            ),
            "clinical_hallmark": "Acute airway oxidative stress and surfactant disruption.",
            "citations": ["PMID:27461870", "PMID:23467656"],
        },
        {
            "step_number": 2,
            "pathway_name": "Acrolein-Mediated Ciliary Paralysis",
            "primary_agents": "Acrolein (IARC Group 2A; EPA IRIS RfC = 0.02 ug/m3), Diacetyl",
            "cellular_target": "Pseudostratified ciliated columnar epithelium & terminal bronchioles",
            "molecular_mechanism": (
                "Acrolein forms Michael adducts on axonemal dynein cysteines, arresting mucociliary clearance; "
                "at non-cancer concentrations orders of magnitude above EPA IRIS RfC (0.02 ug/m3), inhaled toxicants stagnate distally."
            ),
            "clinical_hallmark": "Ciliary stasis, MUC5AC hypersecretion, and bronchiolar micro-scarring.",
            "citations": ["PMID:33248467", "PMID:27461870"],
        },
        {
            "step_number": 3,
            "pathway_name": "Direct DNA Alkylation & Adduct Mutagenesis",
            "primary_agents": "NNK, NNN, Formaldehyde (2024 IUR 1.1e-5), Acetaldehyde (IUR 2.2e-6)",
            "cellular_target": "Bronchial basal stem cells & alveolar type II progenitors",
            "molecular_mechanism": (
                "Nitrosation products and carbonyls generate O6-methylguanine and DNA-protein crosslinks while impairing "
                "nucleotide/base-excision repair (Tang et al. PNAS 2019), yielding KRAS/TP53 smoking-associated mutational signatures."
            ),
            "clinical_hallmark": "Clonal DNA mutagenesis and genomic instability.",
            "citations": ["PMID:31591243", "PMID:25607446"],
        },
        {
            "step_number": 4,
            "pathway_name": "PM2.5 & Macrophage IL-1beta Tumor Promotion",
            "primary_agents": "Fine Particulate Matter (PM2.5 <=2.5 um), Radon Alpha Particles",
            "cellular_target": "Pre-existing EGFR-mutant alveolar type II cells & resident macrophages",
            "molecular_mechanism": (
                "In never-smokers harboring pre-existing EGFR driver mutations (present in ~18% of normal lung tissue), "
                "airborne PM2.5 triggers macrophage influx and IL-1beta release, reprogramming alveolar type II cells into a "
                "progenitor-like tumor-initiating state without adding new driver mutations (Hill & Swanton, Nature 2023)."
            ),
            "clinical_hallmark": "Non-mutagenic tumor promotion driving LCINS (EGFR/ALK/ROS1 adenocarcinoma).",
            "citations": ["PMID:37020004", "PMID:38195910", "PMID:15613366"],
        },
        {
            "step_number": 5,
            "pathway_name": "Metal-Driven Epigenetic Silencing & EMT",
            "primary_agents": "Nickel (IUR 2.4e-4), Cadmium (IUR 1.8e-3), Lead (IUR 1.2e-5)",
            "cellular_target": "Histone demethylases & airway basement membrane",
            "molecular_mechanism": (
                "Coil-leached metals (Olmedo et al. 2018; 57% of aerosols exceed ATSDR Ni MRL) inhibit Fe2+-dependent "
                "histone demethylases, driving H3K9me3 silencing and HIF-1alpha/VEGF angiogenesis."
            ),
            "clinical_hallmark": "Loss of cell-cycle checkpoints and pre-invasive epithelial-mesenchymal transition.",
            "citations": ["PMID:29467105", "PMID:23467656"],
        },
    ]


def export_analytes_records(df_tox: pd.DataFrame) -> List[Dict[str, Any]]:
    records = []
    for _, row in df_tox.iterrows():
        records.append({
            "analyte": str(row["analyte"]),
            "chemical_formula": str(row["chemical_formula"]),
            "analyte_class": str(row["analyte_class"]),
            "iarc_carcinogen_group": str(row["iarc_carcinogen_group"]),
            "e_cig_standard_ug_per_puff": float(row["e_cig_standard_ug_per_puff"]),
            "e_cig_high_power_ug_per_puff": float(row["e_cig_high_power_ug_per_puff"]),
            "cigarette_smoke_ug_per_puff": float(row["cigarette_smoke_ug_per_puff"]),
            "non_cancer_rfc_ug_m3": _opt_float(row["non_cancer_rfc_ug_m3"]),
            "rfc_agency": str(row["rfc_agency"]),
            "cancer_iur_per_ug_m3": _opt_float(row["cancer_iur_per_ug_m3"]),
            "iur_agency": str(row["iur_agency"]),
            "target_biological_pathway": str(row["target_biological_pathway"]),
            "citation_pmids": [p.strip() for p in str(row["citation_pmids"]).split(",")],
        })
    return records


def main() -> None:
    logger.info("Starting Step 04: Separated Toxicology & Oncogenesis Modeling")
    df_tox = load_toxicology_biomarkers()
    scenarios = calculate_separated_inhalation_risk(df_tox)
    pathways = build_oncogenic_pathways_model()
    analytes = export_analytes_records(df_tox)

    # Verify Acrolein strictly has NO cancer IUR and HAS RfC = 0.02
    acrolein = next(a for a in analytes if a["analyte"] == "Acrolein")
    assert acrolein["cancer_iur_per_ug_m3"] is None, "Acrolein must NOT have a cancer IUR"
    assert acrolein["non_cancer_rfc_ug_m3"] == 0.02, "Acrolein RfC must be 0.02 ug/m3"

    records_for_csv = [
        {
            "scenario_key": s["scenario_key"],
            "exposure_scenario": s["scenario_name"],
            "vape_puffs_per_day": s["vape_puffs_per_day"],
            "cigs_per_day": s["combustible_cigs_per_day"],
            "total_toxicant_intake_ug_day": s["total_toxicant_intake_ug_day"],
            "acrolein_hazard_quotient": s["acrolein_hazard_quotient"],
            "non_cancer_respiratory_hazard_index": s["non_cancer_respiratory_hazard_index"],
            "total_lifetime_excess_cancer_risk": s["total_lifetime_excess_cancer_risk"],
            "lecr_cases_per_100k": s["cancer_risk_per_100k_population"],
        }
        for s in scenarios.values()
    ]
    df_risk = pd.DataFrame(records_for_csv)
    df_risk.to_csv(os.path.join(DATA_PROC_DIR, "comparative_oncology_risk.csv"), index=False)

    dosimetry_params = {
        "tidal_volume_m3_day": 20.0,
        "puffs_per_cigarette": 10.0,
        "wattage_min": 8,
        "wattage_max": 45,
        "wattage_reference_standard": 10,
        "wattage_reference_high": 25,
        "puffs_min": 0,
        "puffs_max": 600,
        "cigs_min": 0,
        "cigs_max": 30,
        "methodology_note": (
            "Non-cancer Hazard Quotient (HQ = C / RfC) and Hazard Index (HI = sum HQ) are computed separately from "
            "Lifetime Excess Cancer Risk (LECR = sum C_i * IUR_i). Acrolein contributes strictly to Non-Cancer HI via EPA IRIS RfC = 0.02 ug/m3."
        ),
    }

    payload = {
        "metadata": {
            "step": "04_toxicology_and_oncogenesis",
            "project": "CLEAR",
            "author": "Willie Wu",
            "frameworks": [
                "U.S. EPA IRIS (Acrolein RfC 0.02 ug/m3; Formaldehyde, Acetaldehyde, Cd, Ni IURs)",
                "CalEPA OEHHA (Lead, NNN, NNK cancer potency)",
                "IARC Monographs (Vol. 128 Acrolein Group 2A)",
            ],
        },
        "analytes": analytes,
        "dosimetry_params": dosimetry_params,
        "comparative_risk_scenarios": scenarios,
        "molecular_oncogenesis_pathways": pathways,
    }

    for out_path in [
        os.path.join(DATA_PROC_DIR, "toxicology_mechanisms.json"),
        os.path.join(WEB_DATA_DIR, "toxicology_mechanisms.json"),
    ]:
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2)
        logger.info("Exported toxicology payload to %s", out_path)

    logger.info("Step 04 completed with exit code 0.")


if __name__ == "__main__":
    main()
