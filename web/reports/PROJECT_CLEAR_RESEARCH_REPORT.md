# Project CLEAR: Canadian Landscape of E-cigarette Awareness & Research
## Verified Epidemiological Surveillance, Environmental Radon & GIS Mapping, Separated Inhalation Toxicology, and Never-Smoker vs. Smoker Pulmonary Oncology

**Author**: Willie Wu · MSc in Interdisciplinary Oncology at UBC and BC Cancer Research Institute  
**Grant Support**: [Supported by GLOCAL CANConnect Micro-grant Program (2026–27)](https://www.glocalfoundation.ca/programs/canconnect-microgrants/)  
**Version**: 12.0.0 (December 2026)  
**Data Sources**: Statistics Canada / Health Canada CTNS (2019–2022), Health Canada Cross-Canada Radon Survey (Table 3), Canadian Cancer Statistics 2023 (Table 1.4), Brenner et al. CMAJ 2024, U.S. EPA IRIS, CalEPA OEHHA, WHO IARC Monographs  

---

## Executive Summary

**CLEAR (Canadian Landscape of E-cigarette Awareness & Research)** synthesizes official Canadian nicotine surveillance, residential radon mapping, national lung cancer projections, and separated inhalation toxicology into a transparent, reproducible Python data pipeline and interactive web platform.

Across the four official cycles of the **Canadian Tobacco and Nicotine Survey (CTNS: 2019, 2020, 2021, 2022)**, past-30-day vaping prevalence diverged sharply by age:
- **Young Adults (20–24)**: rose from **15.2%** (2019) to **19.7%** (95% CI: 17.9%–21.5%) in 2022, with **47.5%** having ever vaped and **10.1%** vaping daily (OR = **6.05** vs. adults 25+).
- **Youth (15–19)**: **13.6%** (95% CI: 12.2%–15.0%) past-30-day vaping in 2022, with **6.5%** vaping daily and **63.1%** reporting fruit as their most-used flavour.
- **Adults (25+)**: remained low at **3.9%** (95% CI: 3.4%–4.5%) in 2022, with **2.0%** daily vaping.

Simultaneously, lung cancer remains Canada's leading cause of cancer diagnosis and death, with **32,100** new cases (ASIR **63.8** per 100,000) and **20,700** deaths projected for 2024 ([Brenner et al., CMAJ 2024](https://pubmed.ncbi.nlm.nih.gov/38740416/)). Crucially, **15%–20%** of lung cancers globally occur in people who have never smoked (LCINS), driven by environmental carcinogens such as residential radon (**6.9%** of Canadian homes >200 Bq/m3; peaking at **20.6%** in New Brunswick) and ambient PM2.5 macrophage IL-1beta tumor promotion on pre-existing *EGFR*-mutant alveolar cells ([Hill & Swanton, Nature 2023](https://pubmed.ncbi.nlm.nih.gov/37020004/)).

---

## 1. Official CTNS Surveillance Trends (2019–2022)

Statistics Canada conducted CTNS across Canada's 10 provinces for four official annual cycles (`2019`, `2020`, `2021`, `2022`). No post-2022 CTNS cycles exist; CLEAR strictly reports observed survey data without fabricated projections.

| Cohort | 2019 Past-30-Day (%) | 2020 Past-30-Day (%) | 2021 Past-30-Day (%) | 2022 Past-30-Day (%) [95% CI] | 2022 Daily (%) | 2022 Ever Vaped (%) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Youth (15–19)** | 15.1% | 14.4% | 12.9% | **13.6%** [12.2–15.0] | 6.5% | 30.0% |
| **Young Adults (20–24)** | 15.2% | 13.0% | 17.2% | **19.7%** [17.9–21.5] | 10.1% | 47.5% |
| **Adults (25+)** | 2.9% | 3.2% | 3.6% | **3.9%** [3.4–4.5] | 2.0% | 14.7% |

### 1.1 Flavour Preferences (CTNS 2022 Table 9)
Among past-30-day vapers in 2022, **Fruit** dominated across all age groups (**53.4%** overall; **63.1%** in 15–19; **59.6%** in 20–24; **48.1%** in 25+), followed by **Mint or Menthol** (**15.5%** overall; **20.9%** in 20–24; **10.3%** in 15–19) and **Tobacco** (**8.2%** overall; **12.2%** in 25+; **3.2%** in 20–24; suppressed for 15–19 due to small sample size).

### 1.2 Nicotine-Salt Pharmacokinetics, Youth Exposure & Smoking Transition
- **Youth Urinary Nicotine Biomarkers**: Across youth aged 16–19 in Canada, England, and the US (`n = 364`), exclusive vapers exhibited urinary TNE-2 (**3.10 nmol/mg creatinine**) comparable to exclusive smokers (**3.78**), while dual users reached **6.07** vs. **0.19** in non-users (`P < .001`); nicotine salt products yielded **10.78** vs. **2.72 nmol/mg** for non-salt (`4.0x`, `P = .03`), and `<=20 mg/mL` (**5.13**) matched `>20 mg/mL` (**4.35**) ([Hammond et al., JAMA Netw Open 2025](https://pubmed.ncbi.nlm.nih.gov/40072439/)).
- **Nicotine Salt Pharmacokinetics & Sensory Buffering**: In a double-blind randomized crossover study (`n = 20`), peak serum nicotine $C_{\max}$ reached **5.4 ng/mL** for `20 mg/mL` nicotine salt vs. **3.0 ng/mL** for `20 mg/mL` free-base (**1.8x** higher) and **12.0 ng/mL** for `40 mg/mL` salt within **2.0–2.5 min**, with reduced upper-airway irritation ([Christen et al., Nicotine Tob Res 2024](https://pubmed.ncbi.nlm.nih.gov/38597729/)).
- **Smoking Initiation Transition**: Across **17,389** youths (9 cohorts), baseline ever-vaping increased subsequent cigarette smoking initiation (**30.4%** vs. **7.9%**, aOR = **3.62**, 95% CI: 2.42–5.41) and past-30-day smoking (aOR = **4.28**, 95% CI: 2.52–7.27) ([Soneji et al., JAMA Pediatr 2017](https://pubmed.ncbi.nlm.nih.gov/28654986/)).

---

## 2. Never-Smoker vs. Smoker Pulmonary Oncology

Lung cancer is not solely a combustible tobacco disease. CLEAR contrasts four thoracic exposure profiles grounded in peer-reviewed molecular oncology:

1. **Never-Smoker Lung Adenocarcinoma (LCINS, 15%–20% share)**:
   - Predominantly peripheral lung adenocarcinoma enriched for actionable receptor tyrosine kinase drivers (*EGFR* exon 19 deletions / L858R, *ALK*, *ROS1*, *RET* fusions) and lower somatic tumor mutational burden ([LoPiccolo et al., Nat Rev Clin Oncol 2024](https://pubmed.ncbi.nlm.nih.gov/38195910/); [Torok et al., 2011](https://pubmed.ncbi.nlm.nih.gov/21992731/)).
   - **PM2.5 Macrophage Promotion**: Ultrafine particulate matter ($\le 2.5\ \mu\text{m}$) recruits pulmonary macrophages that secrete **IL-1beta**, driving *EGFR*-mutant alveolar type II cells into a progenitor-like tumor state without inducing new driver mutations ([Hill & Swanton, Nature 2023](https://pubmed.ncbi.nlm.nih.gov/37020004/)).
   - **Residential Radon**: Radioactive radon decay in indoor air increases lung cancer risk by **8.4%** (95% CI: 3.0%–15.8%) per 100 Bq/m3 measured radon ([Darby et al., BMJ 2005](https://pubmed.ncbi.nlm.nih.gov/15613366/)).
2. **Youth Exclusive Vaper**:
   - Chronic aerosol exposure delivers thermal carbonyls ([Sleiman et al., 2016](https://pubmed.ncbi.nlm.nih.gov/27461870/); [Goniewicz et al., 2014](https://pubmed.ncbi.nlm.nih.gov/23467656/)) and coil-leached metals ([Olmedo et al., 2018](https://pubmed.ncbi.nlm.nih.gov/29467105/)). In experimental mouse models, chronic e-cigarette smoke induced DNA adducts, suppressed DNA repair, and caused lung adenocarcinoma ([Tang et al., PNAS 2019](https://pubmed.ncbi.nlm.nih.gov/31591243/)).
   - **Unflavored Mucociliary Injury**: Primary human airway epithelial ALI cultures exposed to unflavored PG:VG (30:70) + nicotine showed reduced ciliary beat frequency, TEM ciliary ultrastructural defects, and Rho GTPase cytoskeletal remodeling ([Durra et al., Respir Res 2025](https://pubmed.ncbi.nlm.nih.gov/40604837/)).
   - **Shared Carcinogenic Epigenomic Dysregulation**: Across **>3,500** human samples, **535** smoking-related CpG loci (*NOTCH1*/*RUNX3*/growth signaling, predictive of lung cancer up to **22 years** pre-diagnosis) were hypermethylated in e-cigarette users with limited smoking history ([Herzog et al., Cancer Res 2024](https://pubmed.ncbi.nlm.nih.gov/38503267/)). Healthy young vapers also exhibit **831** oral epithelial differentially methylated regions (DMRs) overlapping smoker cancer pathways, including shared promoter hypermethylation of tumor-suppressor *HIC1* ([Tommasi et al., Am J Respir Cell Mol Biol 2025](https://pubmed.ncbi.nlm.nih.gov/39133188/)).
3. **Dual-User (Vape + Cigarettes)**:
   - **33.5%** of Canadian past-30-day vapers in 2022 also currently smoked cigarettes (CTNS 2022 Table 12), combining combustion TSNAs/PAHs with acrolein-induced mucociliary paralysis.
4. **Combustible Cigarette Smoker**:
   - High somatic mutational burden dominated by *TP53* (~75%) and *KRAS* (~32%) tobacco-signature mutations, driving the majority of Canada's **32,100** projected lung cancer diagnoses in 2024.

---

## 3. Canadian 4-Layer Geospatial Landscape (13 Jurisdictions)

CTNS covers Canada's **10 provinces only** (`YT`, `NT`, `NU` are `null` with note `"Not sampled in CTNS (10-province scope)"`). Canadian Cancer Statistics 2023 Table 1.4 (p. 29; `2023_source_file.xlsx`) reports projected lung & bronchus cancer ASIR by sex for **9 provinces** (sex-weighted via Table S1.7; Canada excl. QC benchmark = **58.9**/100k overall, **60.1** Males, **58.4** Females; `QC` is `null` due to a separate projection method; territories are `null` due to small counts). Health Canada's Cross-Canada Radon Survey (Table 3) covers **all 13 jurisdictions**.

| Code | Jurisdiction | CTNS 2022 Vaping 15+ [95% CI] | Radon >200 Bq/m3 (%) | CCS 2023 Lung ASIR (/100k) [M / F] | Flavour Policy | Min Age |
| :---: | :--- | :---: | :---: | :---: | :--- | :---: |
| **BC** | British Columbia | 4.7% [3.6–5.8] | 3.9% | 55.2 [53.6 / 56.8] | Specialty-only (2020) | 19 |
| **AB** | Alberta | 5.5% [4.1–6.9] | 5.7% | 58.0 [55.7 / 60.3] | None | 18 |
| **SK** | Saskatchewan | 5.7% [3.8–7.5] | 15.7% | 63.3 [58.9 / 67.8] | Specialty-only (2021) | 19 |
| **MB** | Manitoba | 7.8% [5.6–10.0] | 19.4% | 61.2 [61.6 / 60.8] | None | 18 |
| **ON** | Ontario | 5.7% [4.7–6.7] | 4.6% | 57.4 [59.8 / 55.0] | Specialty-only (2020) | 19 |
| **QC** | Quebec | 6.3% [5.1–7.5] | 8.2% | *null* (separate method) | Comprehensive (2023) | 18 |
| **NB** | New Brunswick | 5.7% [3.6–7.8] | **20.6%** | 74.0 [80.2 / 67.9] | Comprehensive (2021) | 19 |
| **NS** | Nova Scotia | 5.9% [4.2–7.5] | 10.7% | **78.4** [81.7 / 75.4] | Comprehensive (2020) | 19 |
| **PE** | Prince Edward Island | 6.2% [3.9–8.6] | 3.5% | 72.4 [80.8 / 64.4] | Comprehensive (2021) | **21** |
| **NL** | Newfoundland & Labrador | 6.8% [4.8–8.8] | 5.1% | 72.7 [72.7 / 72.8] | None | 19 |
| **YT** | Yukon | *Not sampled* | 19.6% | *null* (small counts) | None | 19 |
| **NT** | Northwest Territories | *Not sampled* | 5.4% | *null* (small counts) | Comprehensive (2022) | 19 |
| **NU** | Nunavut | *Not sampled* | 0.0% | *null* (small counts) | Comprehensive (2021) | 19 |

### 3.1 Evidence-Based Residential Radon Mitigation (SSDS)
- Active sub-slab depressurization (SSDS) achieves **61%–95%** indoor radon reduction ([Burghele et al., Sci Total Environ 2021](https://pubmed.ncbi.nlm.nih.gov/32892081/)).
- Canadian cold-climate residential SSDS installations at Kitigan Zibi Anishinabeg reduced indoor radon below Health Canada acceptable levels ([Brossard et al., Health Phys 2012](https://pubmed.ncbi.nlm.nih.gov/22469999/)).

---

## 4. Separated Inhalation Toxicology Methodology

CLEAR strictly separates **Non-Cancer Respiratory Hazard** from **Lifetime Excess Cancer Risk (LECR)**:

- **Acrolein Classification & Endpoint Separation**: IARC Monograph 128 ([Lancet Oncol 2021](https://pubmed.ncbi.nlm.nih.gov/33248467/)) classifies acrolein as **Group 2A**. U.S. EPA IRIS evaluates chronic inhalation via a **non-cancer Reference Concentration (RfC) = 0.02 ug/m3** (nasal/respiratory lesions) rather than a cancer Inhalation Unit Risk (IUR).
- **Non-Cancer Respiratory Hazard Index**: $\text{HI} = \sum_i (C_i / \text{RfC}_i)$, where $C_i = \text{Daily Intake}_i / 20.0\ \text{m}^3/\text{day}$.
- **Lifetime Excess Cancer Risk**: $\text{LECR} = \sum_i (C_i \cdot \text{IUR}_i)$ summed strictly over analytes with published EPA IRIS or CalEPA OEHHA cancer unit risk factors: Formaldehyde (2024 EPA IRIS Final IUR `1.1e-5`), Acetaldehyde (`2.2e-6`), Cadmium (`1.8e-3`), Nickel (`2.4e-4`), Lead (`1.2e-5`), NNN (`4.0e-4`), and NNK (`1.4e-2` from CalEPA Prop 65 NSRL 0.014 ug/day).

| Exposure Scenario | Acrolein Non-Cancer HQ | Total Non-Cancer HI | Cancer LECR (per 100,000) |
| :--- | :---: | :---: | :---: |
| **Exclusive Pod Vaper (150 puffs/day, 10W)** | 30.0 | 30.7 | 3.7 |
| **Exclusive Sub-Ohm Vaper (400 puffs/day, 25W)** | 1,450.0 | 1,471.0 | 109.2 |
| **Combustible Smoker (15 cigarettes/day)** | 1,207.5 | 1,221.8 | 116.7 |
| **Dual-User (250 high-power puffs + 10 cigs/day)** | 1,711.2 | 1,733.9 | 146.1 |

*Methodological Note*: Smoke LECR reflects the 9 modeled carbonyl, TSNA, and metal analytes and excludes PAHs/polonium-210 present in whole tobacco smoke.

---

## 5. Verified Peer-Reviewed Literature & Attribution Notices

Literature metadata was retrieved and verified using NCBI PubMed E-utilities and OpenAlex. Users must consult the terms at [https://pubmed.ncbi.nlm.nih.gov/disclaimer/](https://pubmed.ncbi.nlm.nih.gov/disclaimer/), [https://www.ncbi.nlm.nih.gov/home/about/policies/](https://www.ncbi.nlm.nih.gov/home/about/policies/), and [https://help.openalex.org/](https://help.openalex.org/) and check individual paper licenses.

- Brenner DR et al. *CMAJ* 2024 — [PMID: 38740416](https://pubmed.ncbi.nlm.nih.gov/38740416/) | DOI: `10.1503/cmaj.240095`
- Hill W, Swanton C et al. *Nature* 2023 — [PMID: 37020004](https://pubmed.ncbi.nlm.nih.gov/37020004/) | DOI: `10.1038/s41586-023-05874-3`
- LoPiccolo J et al. *Nat Rev Clin Oncol* 2024 — [PMID: 38195910](https://pubmed.ncbi.nlm.nih.gov/38195910/) | DOI: `10.1038/s41571-023-00844-0`
- Torok S et al. *Future Oncol* 2011 — [PMID: 21992731](https://pubmed.ncbi.nlm.nih.gov/21992731/) | DOI: `10.2217/fon.11.100`
- Darby S et al. *BMJ* 2005 — [PMID: 15613366](https://pubmed.ncbi.nlm.nih.gov/15613366/) | DOI: `10.1136/bmj.38308.477650.63`
- Tang MS et al. *PNAS* 2019 — [PMID: 31591243](https://pubmed.ncbi.nlm.nih.gov/31591243/) | DOI: `10.1073/pnas.1911321116`
- Sleiman M et al. *Environ Sci Technol* 2016 — [PMID: 27461870](https://pubmed.ncbi.nlm.nih.gov/27461870/) | DOI: `10.1021/acs.est.6b01741`
- Olmedo P et al. *Environ Health Perspect* 2018 — [PMID: 29467105](https://pubmed.ncbi.nlm.nih.gov/29467105/) | DOI: `10.1289/EHP2175`
- Goniewicz ML et al. *Tob Control* 2014 — [PMID: 23467656](https://pubmed.ncbi.nlm.nih.gov/23467656/) | DOI: `10.1136/tobaccocontrol-2012-050859`
- Jensen RP et al. *N Engl J Med* 2015 — [PMID: 25607446](https://pubmed.ncbi.nlm.nih.gov/25607446/) | DOI: `10.1056/NEJMc1413069`
- IARC Monographs Vol. 128 Group. *Lancet Oncol* 2021 — [PMID: 33248467](https://pubmed.ncbi.nlm.nih.gov/33248467/) | DOI: `10.1016/S1470-2045(20)30727-0`
- Hammond D et al. *JAMA Netw Open* 2025 — [PMID: 40072439](https://pubmed.ncbi.nlm.nih.gov/40072439/) | DOI: `10.1001/jamanetworkopen.2024.62544`
- Christen SE et al. *Nicotine Tob Res* 2024 — [PMID: 38597729](https://pubmed.ncbi.nlm.nih.gov/38597729/) | DOI: `10.1093/ntr/ntae074`
- Durra A et al. *Respir Res* 2025 — [PMID: 40604837](https://pubmed.ncbi.nlm.nih.gov/40604837/) | DOI: `10.1186/s12931-025-03302-w`
- Herzog C et al. *Cancer Res* 2024 — [PMID: 38503267](https://pubmed.ncbi.nlm.nih.gov/38503267/) | DOI: `10.1158/0008-5472.CAN-23-2957`
- Tommasi S et al. *Am J Respir Cell Mol Biol* 2025 — [PMID: 39133188](https://pubmed.ncbi.nlm.nih.gov/39133188/) | DOI: `10.1165/rcmb.2024-0207OC`
- Soneji S et al. *JAMA Pediatr* 2017 — [PMID: 28654986](https://pubmed.ncbi.nlm.nih.gov/28654986/) | DOI: `10.1001/jamapediatrics.2017.1488`
- Burghele BD et al. *Sci Total Environ* 2021 — [PMID: 32892081](https://pubmed.ncbi.nlm.nih.gov/32892081/) | DOI: `10.1016/j.scitotenv.2020.141858`
- Brossard M et al. *Health Phys* 2012 — [PMID: 22469999](https://pubmed.ncbi.nlm.nih.gov/22469999/) | DOI: `10.1097/HP.0b013e3182464d84`
