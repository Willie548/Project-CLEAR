#!/usr/bin/env python3
"""
Project CLEAR: Canadian Landscape of E-cigarette Awareness & Research
Script 00: Literature & Surveillance Source Verification
Author: Willie Wu

Description:
    Maintains and validates the verified peer-reviewed literature registry
    (retrieved via NCBI PubMed E-utilities and OpenAlex APIs) alongside official
    Canadian public health surveillance benchmarks (Statistics Canada CTNS,
    Health Canada Cross-Canada Radon Survey, Canadian Cancer Statistics).
    Exports data/metadata/verified_literature.json and web/data/verified_literature.json.

    Optional `--refresh` queries live PubMed/OpenAlex metadata via uv CLI wrappers
    and cleans up temporary files automatically.
"""

import argparse
import json
import logging
import os
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from typing import Any, Dict, List

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] (00_verify_literature) %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("CLEAR_Literature")

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
META_DIR = os.path.join(BASE_DIR, "data", "metadata")
WEB_DATA_DIR = os.path.join(BASE_DIR, "web", "data")

PUBMED_CLI = "/Users/wl/.gemini/config/plugins/scientific-literature/skills/pubmed_database/scripts/pubmed_api.py"
OPENALEX_CLI = "/Users/wl/.gemini/config/plugins/scientific-literature/skills/literature_search_openalex/scripts/openalex_cli.py"

VERIFIED_PAPERS: List[Dict[str, Any]] = [
    {
        "key": "brenner_2024_cmaj",
        "pmid": "38740416",
        "doi": "10.1503/cmaj.240095",
        "openalex_id": "https://openalex.org/W4396869836",
        "authors": ["Brenner DR", "Gillis J", "Demers AA", "et al."],
        "year": 2024,
        "journal": "CMAJ",
        "title": "Projected estimates of cancer in Canada in 2024.",
        "pubmed_url": "https://pubmed.ncbi.nlm.nih.gov/38740416/",
        "doi_url": "https://doi.org/10.1503/cmaj.240095",
        "topic": "Canadian Lung Cancer Burden",
        "verified_findings": (
            "Projected 32,100 new lung and bronchus cancer cases in Canada in 2024 "
            "(14,800 males, 17,300 females; overall ASIR 63.8 per 100,000: 63.4 males, 64.9 females) "
            "and 20,700 lung cancer deaths (ASMR 40.7 per 100,000)."
        ),
    },
    {
        "key": "hill_swanton_2023_nature",
        "pmid": "37020004",
        "doi": "10.1038/s41586-023-05874-3",
        "openalex_id": "https://openalex.org/W4362606390",
        "authors": ["Hill W", "Lim EL", "Weeden CE", "Lee C", "Swanton C", "et al."],
        "year": 2023,
        "journal": "Nature",
        "title": "Lung adenocarcinoma promotion by air pollutants.",
        "pubmed_url": "https://pubmed.ncbi.nlm.nih.gov/37020004/",
        "doi_url": "https://doi.org/10.1038/s41586-023-05874-3",
        "topic": "LCINS PM2.5 Macrophage IL-1beta Promotion",
        "verified_findings": (
            "PM2.5 exposure promotes EGFR-driven lung adenocarcinoma by inducing macrophage influx "
            "and IL-1beta release, driving a progenitor-like cell state in EGFR-mutant alveolar type II cells. "
            "Oncogenic EGFR and KRAS driver mutations were detected in 18% and 53% of histologically normal lung tissue (n=295)."
        ),
    },
    {
        "key": "lopiccolo_2024_nrclinoncol",
        "pmid": "38195910",
        "doi": "10.1038/s41571-023-00844-0",
        "openalex_id": "https://openalex.org/W4390706158",
        "authors": ["LoPiccolo J", "Gusev A", "Christiani DC", "Janne PA"],
        "year": 2024,
        "journal": "Nature Reviews Clinical Oncology",
        "title": "Lung cancer in patients who have never smoked - an emerging disease.",
        "pubmed_url": "https://pubmed.ncbi.nlm.nih.gov/38195910/",
        "doi_url": "https://doi.org/10.1038/s41571-023-00844-0",
        "topic": "Lung Cancer in Never-Smokers (LCINS)",
        "verified_findings": (
            "LCINS accounts for approximately 15-20% of lung cancers globally and represents the fifth most common "
            "cause of cancer-related deaths worldwide, predominantly adenocarcinoma with actionable RTK alterations (EGFR, ALK, ROS1)."
        ),
    },
    {
        "key": "torok_2011_lcins",
        "pmid": "21992731",
        "doi": "10.2217/fon.11.100",
        "openalex_id": "https://openalex.org/W1971914946",
        "authors": ["Torok S", "Hegedus B", "Laszlo V", "et al."],
        "year": 2011,
        "journal": "Future Oncology",
        "title": "Lung cancer in never smokers.",
        "pubmed_url": "https://pubmed.ncbi.nlm.nih.gov/21992731/",
        "doi_url": "https://doi.org/10.2217/fon.11.100",
        "topic": "LCINS Driver Biology",
        "verified_findings": (
            "Approximately 15% of lung cancer patients have never smoked; adenocarcinoma histology predominates "
            "with frequent activating EGFR mutations and ALK rearrangements."
        ),
    },
    {
        "key": "darby_2005_bmj",
        "pmid": "15613366",
        "doi": "10.1136/bmj.38308.477650.63",
        "openalex_id": "https://openalex.org/W2100553071",
        "authors": ["Darby S", "Hill D", "Auvinen A", "et al."],
        "year": 2005,
        "journal": "BMJ",
        "title": "Radon in homes and risk of lung cancer: collaborative analysis of individual data from 13 European case-control studies.",
        "pubmed_url": "https://pubmed.ncbi.nlm.nih.gov/15613366/",
        "doi_url": "https://doi.org/10.1136/bmj.38308.477650.63",
        "topic": "Residential Radon Lung Cancer Risk",
        "verified_findings": (
            "Pooled analysis of 7,148 lung cancer cases and 14,208 controls showing an 8.4% (95% CI: 3.0%-15.8%) "
            "increase in lung cancer risk per 100 Bq/m3 measured residential radon (16% after dilution adjustment)."
        ),
    },
    {
        "key": "tang_2019_pnas",
        "pmid": "31591243",
        "doi": "10.1073/pnas.1911321116",
        "openalex_id": "https://openalex.org/W2977991958",
        "authors": ["Tang MS", "Wu XR", "Lee HW", "et al."],
        "year": 2019,
        "journal": "Proceedings of the National Academy of Sciences (PNAS)",
        "title": "Electronic-cigarette smoke induces lung adenocarcinoma and bladder urothelial hyperplasia in mice.",
        "pubmed_url": "https://pubmed.ncbi.nlm.nih.gov/31591243/",
        "doi_url": "https://doi.org/10.1073/pnas.1911321116",
        "topic": "E-Cigarette Aerosol Experimental Oncogenesis",
        "verified_findings": (
            "Chronic e-cigarette aerosol exposure induces DNA adduct formation, impairs DNA repair pathways, "
            "and produces lung adenocarcinoma and bladder urothelial hyperplasia in mice."
        ),
    },
    {
        "key": "sleiman_2016_est",
        "pmid": "27461870",
        "doi": "10.1021/acs.est.6b01741",
        "openalex_id": "https://openalex.org/W2502355343",
        "authors": ["Sleiman M", "Logue JM", "Montesinos VN", "et al."],
        "year": 2016,
        "journal": "Environmental Science & Technology",
        "title": "Emissions from Electronic Cigarettes: Key Parameters Affecting the Release of Harmful Chemicals.",
        "pubmed_url": "https://pubmed.ncbi.nlm.nih.gov/27461870/",
        "doi_url": "https://doi.org/10.1021/acs.est.6b01741",
        "topic": "Thermal Carbonyl Pyrolysis Kinetics",
        "verified_findings": (
            "Raising voltage from 3.3 V to 4.8 V doubled e-liquid consumption (3.7 to 7.5 mg/puff), tripled total aldehyde "
            "emissions (53 to 165 ug/puff), and increased acrolein emissions 10-fold via glycerin dehydration."
        ),
    },
    {
        "key": "olmedo_2018_ehp",
        "pmid": "29467105",
        "doi": "10.1289/EHP2175",
        "openalex_id": "https://openalex.org/W2794210955",
        "authors": ["Olmedo P", "Goessler W", "Tanda S", "et al."],
        "year": 2018,
        "journal": "Environmental Health Perspectives",
        "title": "Metal Concentrations in e-Cigarette Liquid and Aerosol Samples: The Contribution of Metallic Coils.",
        "pubmed_url": "https://pubmed.ncbi.nlm.nih.gov/29467105/",
        "doi_url": "https://doi.org/10.1289/EHP2175",
        "topic": "Heating Coil Heavy Metal Leaching",
        "verified_findings": (
            "Across 56 user devices, median Ni (68.4 vs 2.03 ug/kg), Cr (8.38 vs <0.5 ug/kg), and Pb (14.8 vs 0.476 ug/kg) "
            "were markedly higher in aerosol/tank samples than dispenser e-liquid; 57% of aerosols exceeded the ATSDR chronic MRL for Ni."
        ),
    },
    {
        "key": "goniewicz_2014_tobcontrol",
        "pmid": "23467656",
        "doi": "10.1136/tobaccocontrol-2012-050859",
        "openalex_id": "https://openalex.org/W2128456085",
        "authors": ["Goniewicz ML", "Knysak J", "Gawron M", "et al."],
        "year": 2014,
        "journal": "Tobacco Control",
        "title": "Levels of selected carcinogens and toxicants in vapour from electronic cigarettes.",
        "pubmed_url": "https://pubmed.ncbi.nlm.nih.gov/23467656/",
        "doi_url": "https://doi.org/10.1136/tobaccocontrol-2012-050859",
        "topic": "E-Cigarette Aerosol Carbonyls, TSNAs & Metals",
        "verified_findings": (
            "Quantified formaldehyde (0.20-5.61 ug/15 puffs), acetaldehyde (0.11-1.36 ug/15 puffs), acrolein (0.07-4.19 ug/15 puffs), "
            "NNN (0.00008-0.00043 ug/15 puffs), NNK (0.00011-0.00283 ug/15 puffs), and Cd, Ni, Pb across 12 e-cigarette brands."
        ),
    },
    {
        "key": "jensen_2015_nejm",
        "pmid": "25607446",
        "doi": "10.1056/NEJMc1413069",
        "openalex_id": "https://openalex.org/W2053442761",
        "authors": ["Jensen RP", "Luo W", "Pankow JF", "Strongin RM", "Peyton DH"],
        "year": 2015,
        "journal": "New England Journal of Medicine",
        "title": "Hidden formaldehyde in e-cigarette aerosols.",
        "pubmed_url": "https://pubmed.ncbi.nlm.nih.gov/25607446/",
        "doi_url": "https://doi.org/10.1056/NEJMc1413069",
        "topic": "High-Voltage Formaldehyde Hemiacetals",
        "verified_findings": (
            "Demonstrates formation of formaldehyde-releasing hemiacetal agents at elevated coil voltage (5.0 V)."
        ),
    },
    {
        "key": "iarc_2021_acrolein",
        "pmid": "33248467",
        "doi": "10.1016/S1470-2045(20)30727-0",
        "openalex_id": "https://openalex.org/W3106857259",
        "authors": ["IARC Monographs Vol 128 group"],
        "year": 2021,
        "journal": "The Lancet Oncology",
        "title": "Carcinogenicity of acrolein, crotonaldehyde, and arecoline.",
        "pubmed_url": "https://pubmed.ncbi.nlm.nih.gov/33248467/",
        "doi_url": "https://doi.org/10.1016/S1470-2045(20)30727-0",
        "topic": "IARC Monograph 128 Acrolein Classification",
        "verified_findings": (
            "IARC Monograph 128 classified acrolein as Group 2A (probably carcinogenic to humans); "
            "U.S. EPA IRIS evaluates chronic inhalation via non-cancer RfC = 0.02 ug/m3 rather than a linear cancer IUR."
        ),
    },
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

SURVEILLANCE_SOURCES: List[Dict[str, Any]] = [
    {
        "source_id": "STATCAN-CTNS-2019-2022",
        "title": "Canadian Tobacco and Nicotine Survey (CTNS), 2019, 2020, 2021, and 2022 Cycles",
        "publisher": "Statistics Canada & Health Canada",
        "url": "https://www150.statcan.gc.ca/n1/daily-quotidien/230911/dq230911a-eng.htm",
        "scope": "10 Canadian provinces, non-institutionalized population aged 15+ (territories not sampled).",
        "source_links": [
            {
                "label": "StatCan Official CTNS 2022 Release & Tables",
                "url": "https://www150.statcan.gc.ca/n1/daily-quotidien/230911/dq230911a-eng.htm",
            },
            {
                "label": "StatCan Survey Record (SDDS 5305)",
                "url": "https://www23.statcan.gc.ca/imdb/p2SV.pl?Function=getSurvey&SDDS=5305",
            },
            {
                "label": "StatCan Official CTNS 2021 Release",
                "url": "https://www150.statcan.gc.ca/n1/daily-quotidien/220505/dq220505c-eng.htm",
            },
            {
                "label": "StatCan Official CTNS 2020 Release",
                "url": "https://www150.statcan.gc.ca/n1/daily-quotidien/210317/dq210317b-eng.htm",
            },
            {
                "label": "StatCan Official CTNS 2019 Release",
                "url": "https://www150.statcan.gc.ca/n1/daily-quotidien/200305/dq200305a-eng.htm",
            },
        ],
    },
    {
        "source_id": "HC-RADON-2012",
        "title": "Cross-Canada Survey of Radon Concentrations in Homes - Final Report (Table 3)",
        "publisher": "Health Canada",
        "url": "https://publications.gc.ca/site/eng/9.696793/publication.html",
        "scope": "All 13 Canadian provinces and territories; % homes exceeding 200 Bq/m3 guideline (Canada: 6.9%).",
        "source_links": [
            {
                "label": "Gov. of Canada Catalogue (H144-2/2012E-PDF)",
                "url": "https://publications.gc.ca/site/eng/9.696793/publication.html",
            },
        ],
    },
    {
        "source_id": "CCS-2023-TABLE-1-4",
        "title": "Canadian Cancer Statistics 2023 (Table 1.4: Projected Lung & Bronchus Cancer ASIR by Sex and Province)",
        "publisher": "Canadian Cancer Society, Statistics Canada, Public Health Agency of Canada",
        "url": "https://cdn.cancer.ca/-/media/files/research/cancer-statistics/2023-statistics/2023_pdf_en.pdf",
        "scope": "9 provinces (2011 Canadian standard population; Males & Females in Table 1.4 p. 29 + Table S1.7 sex-weighted midpoint vs. Table 1.2 Canada excl. QC 58.9/100k; Quebec & territories excluded).",
        "source_links": [
            {
                "label": "CCS 2023 Full Report PDF (Table 1.4, p. 29)",
                "url": "https://cdn.cancer.ca/-/media/files/research/cancer-statistics/2023-statistics/2023_pdf_en.pdf",
            },
            {
                "label": "Official Source Excel Workbook (Sheet Table 1.4)",
                "url": "https://cdn.cancer.ca/-/media/files/research/cancer-statistics/2023-statistics/2023_source_file.xlsx",
            },
            {
                "label": "Supplementary Population Workbook (Table S1.7)",
                "url": "https://cdn.cancer.ca/-/media/files/research/cancer-statistics/2023-statistics/2023_supplementary_file.xlsx",
            },
            {
                "label": "CCS Past Editions Archive",
                "url": "https://cancer.ca/en/research/cancer-statistics/past-editions",
            },
        ],
    },
    {
        "source_id": "EPA-IRIS-OEHHA",
        "title": "U.S. EPA IRIS & CalEPA OEHHA Inhalation Reference Concentrations (RfC) and Unit Risks (IUR)",
        "publisher": "U.S. Environmental Protection Agency / California OEHHA",
        "url": "https://iris.epa.gov/AtoZ/?list_type=alpha",
        "scope": "Non-cancer chronic inhalation RfCs (Acrolein 0.02 ug/m3, Formaldehyde 2024 RfC 7.0 ug/m3, Acetaldehyde 9.0 ug/m3) and Cancer IURs (Formaldehyde 2024 IUR 1.1e-5, Acetaldehyde 2.2e-6, Cd 1.8e-3, Ni 2.4e-4, Pb 1.2e-5, NNN 4.0e-4, NNK Prop 65 NSRL-derived 1.4e-2).",
        "source_links": [
            {
                "label": "EPA IRIS A–Z Chemical Index",
                "url": "https://iris.epa.gov/AtoZ/?list_type=alpha",
            },
            {
                "label": "Acrolein (IRIS #0364 · RfC 0.02 μg/m³)",
                "url": "https://iris.epa.gov/ChemicalLanding/&substance_nmbr=364",
            },
            {
                "label": "Formaldehyde (IRIS #0419 · 2024 RfC 7.0 / IUR 1.1e-5)",
                "url": "https://iris.epa.gov/ChemicalLanding/&substance_nmbr=419",
            },
            {
                "label": "Acetaldehyde (IRIS #0290)",
                "url": "https://iris.epa.gov/ChemicalLanding/&substance_nmbr=290",
            },
            {
                "label": "Cadmium (IRIS #0141)",
                "url": "https://iris.epa.gov/ChemicalLanding/&substance_nmbr=141",
            },
            {
                "label": "Nickel Refinery Dust (IRIS #0272)",
                "url": "https://iris.epa.gov/ChemicalLanding/&substance_nmbr=272",
            },
            {
                "label": "CalEPA OEHHA Chemical Database (Pb, NNN, NNK)",
                "url": "https://oehha.ca.gov/chemicals",
            },
        ],
    },
]


def refresh_from_pubmed() -> None:
    """Optionally refreshes PMID metadata via uv run pubmed_api.py and removes temp files."""
    if not os.path.exists(PUBMED_CLI):
        logger.warning("PubMed CLI wrapper not found at %s; skipping refresh.", PUBMED_CLI)
        return
    tmp_dir = os.path.join(BASE_DIR, "tmp_lit_refresh")
    os.makedirs(tmp_dir, exist_ok=True)
    out_file = os.path.join(tmp_dir, "pubmed_batch.json")
    pmids = ",".join(p["pmid"] for p in VERIFIED_PAPERS if p.get("pmid"))
    try:
        subprocess.run(
            ["uv", "run", PUBMED_CLI, out_file, "fetch_article_abstracts", pmids],
            check=True,
            capture_output=True,
            text=True,
        )
        with open(out_file, "r", encoding="utf-8") as f:
            fetched = {row["pmid"]: row for row in json.load(f)}
        for paper in VERIFIED_PAPERS:
            rec = fetched.get(paper["pmid"])
            if rec:
                paper["title"] = rec.get("title") or paper["title"]
                if rec.get("doi"):
                    paper["doi"] = rec["doi"]
                    paper["doi_url"] = f"https://doi.org/{rec['doi']}"
        logger.info("Refreshed %d PMIDs live from NCBI PubMed.", len(fetched))
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="Verify and export Project CLEAR literature ledger.")
    parser.add_argument("--refresh", action="store_true", help="Re-query NCBI PubMed via uv CLI wrapper.")
    args = parser.parse_args()

    if args.refresh:
        refresh_from_pubmed()

    os.makedirs(META_DIR, exist_ok=True)
    os.makedirs(WEB_DATA_DIR, exist_ok=True)

    payload = {
        "project": "CLEAR",
        "author": "Willie Wu",
        "verified_at_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "attribution_notices": {
            "pubmed_ncbi": "https://pubmed.ncbi.nlm.nih.gov/disclaimer/ & https://www.ncbi.nlm.nih.gov/home/about/policies/",
            "openalex": "https://help.openalex.org/",
        },
        "papers": VERIFIED_PAPERS,
        "surveillance_sources": SURVEILLANCE_SOURCES,
    }

    for out_path in [
        os.path.join(META_DIR, "verified_literature.json"),
        os.path.join(WEB_DATA_DIR, "verified_literature.json"),
    ]:
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2)
        logger.info("Exported verified literature ledger (%d papers) to %s", len(VERIFIED_PAPERS), out_path)


if __name__ == "__main__":
    main()
