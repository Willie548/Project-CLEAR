# Project CLEAR: Data Dictionary & Codebook
**Project Title**: Project CLEAR (Canadian Landscape of E-cigarette Awareness & Research)  
**Author**: Willie Wu · MSc in Interdisciplinary Oncology at UBC and BC Cancer Research Institute  
**Grant Support**: [Supported by GLOCAL CANConnect Micro-grant Program (2026–27)](https://www.glocalfoundation.ca/programs/canconnect-microgrants/)  
**Version**: 12.0.0 (December 2026)  

---

## 1. Demographic & Survey Cohort Variables

| Variable Name | Description | Source | Data Type | Permissible Values / Coding |
| :--- | :--- | :--- | :--- | :--- |
| `survey_year` | Official CTNS survey cycle year | StatCan CTNS | Integer | `2019`, `2020`, `2021`, `2022` |
| `province_code`| Standard 2-letter Canadian provincial / territorial abbreviation | StatCan SGC | String | `BC`, `AB`, `SK`, `MB`, `ON`, `QC`, `NB`, `NS`, `PE`, `NL`, `YT`, `NT`, `NU` |
| `province_name`| Full jurisdiction name | StatCan SGC | String | e.g., `Ontario`, `British Columbia`, `Quebec` |
| `age_group`    | Standardized analytical age cohort | CTNS | Categorical | `15-19` (Youth), `20-24` (Young Adults), `25+` (Adults 25 and older) |

---

## 2. E-Cigarette, Tobacco & Environmental Indicators

| Variable Name | Description | Source | Unit | Epidemiological Meaning |
| :--- | :--- | :--- | :--- | :--- |
| `vaping_15plus_pct` | Past-30-day e-cigarette use rate (15+) | CTNS 2022 Table 6 | Percentage (%) | `null` for `YT`, `NT`, `NU` (Not sampled in CTNS 10-province scope). |
| `vaping_prevalence_pct` | Past-30-day e-cigarette use rate by age | CTNS 2019-2022 | Percentage (%) | Active past-30-day vaping across official CTNS cycles. |
| `daily_vaping_pct` | Daily e-cigarette use rate | CTNS 2022 Table 7 | Percentage (%) | `6.5%` (15-19), `10.1%` (20-24), `2.0%` (25+). |
| `radon_homes_above_200_bq_pct` | Homes exceeding 200 Bq/m3 radon guideline | Health Canada Radon Survey Table 3 | Percentage (%) | Leading environmental cause of lung cancer in never-smokers (Canada: `6.9%`). |
| `lung_cancer_asir_per_100k` | Age-standardized lung & bronchus cancer incidence rate (sex-weighted via Table S1.7) | CCS 2023 Table 1.4 | Per 100,000 | `null` for `QC` (separate projection method) and territories (small counts). Canada excl. QC = `58.9`/100k. |
| `lung_cancer_asir_male_per_100k` | Male age-standardized lung & bronchus cancer incidence rate | CCS 2023 Table 1.4 | Per 100,000 | `null` for `QC` and territories. Canada excl. QC Males = `60.1`/100k. |
| `lung_cancer_asir_female_per_100k` | Female age-standardized lung & bronchus cancer incidence rate | CCS 2023 Table 1.4 | Per 100,000 | `null` for `QC` and territories. Canada excl. QC Females = `58.4`/100k. |

---

## 3. Separated Toxicological & Oncogenic Risk Metrics

| Variable Name | Endpoint Type | Agency / Source | Reference Value | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `non_cancer_rfc_ug_m3` | Non-cancer respiratory hazard ($HQ = C / \text{RfC}$) | U.S. EPA IRIS / ATSDR / NIOSH | Acrolein `0.02`, Formaldehyde `7.0`, Acetaldehyde `9.0`, Ni `0.09`, Cd `0.02`, Diacetyl `17.6` ug/m3 | Acrolein is IARC Group 2A (Monograph 128) and evaluated via EPA IRIS non-cancer RfC = 0.02 ug/m3 (no cancer IUR). |
| `cancer_iur_per_ug_m3` | Lifetime Excess Cancer Risk ($LECR = \sum C_i \cdot \text{IUR}_i$) | U.S. EPA IRIS / CalEPA OEHHA | Formaldehyde `1.1e-5` (2024 Final IUR), Acetaldehyde `2.2e-6`, Cd `1.8e-3`, Ni `2.4e-4`, Pb `1.2e-5`, NNN `4.0e-4`, NNK `1.4e-2` (ug/m3)^-1 | Summed strictly over compounds with published inhalation cancer unit risk factors. |

---

## 4. Policy & Regulatory Landscape Indicators

| Variable Name | Description | Source | Permissible Values |
| :--- | :--- | :--- | :--- |
| `flavour_ban_type` | Provincial/territorial flavour policy classification | Provincial Legislation | `comprehensive` (`QC, NB, NS, PE, NT, NU`), `specialty_only` (`BC, ON, SK`), `none` (`AB, MB, NL, YT`) |
| `min_legal_age` | Minimum legal purchase age for vaping products | Provincial Legislation | `18` (`AB, MB, QC`), `19` (`BC, SK, NB, NS, NL, ON, YT, NT, NU`), `21` (`PE`) |
