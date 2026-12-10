# Project CLEAR: Canadian Landscape of E-cigarette Awareness & Research (v12)

**Author**: Willie Wu · MSc in Interdisciplinary Oncology at UBC and BC Cancer Research Institute  
**Grant Support**: [Supported by GLOCAL CANConnect Micro-grant Program (2026–27)](https://www.glocalfoundation.ca/programs/canconnect-microgrants/)  
**License**: [MIT License](LICENSE) (Code) | ODbL (Synthesized Data)  
**Live Observatory**: [https://willie548.github.io/Project-CLEAR/](https://willie548.github.io/Project-CLEAR/)  
**GitHub Repository**: [https://github.com/Willie548/Project-CLEAR](https://github.com/Willie548/Project-CLEAR)

Project CLEAR is an open-source epidemiological, geospatial, and inhalation toxicology research platform examining youth and young-adult vaping in Canada alongside environmental lung cancer drivers in never-smokers (LCINS).

## Verified Key Findings

- **CTNS Surveillance Cycles (2019–2022)**: Young-adult (20–24) past-30-day vaping rose from **15.2%** (2019) to **19.7%** (95% CI: **17.9%–21.5%**) in 2022, with **47.5%** ever vaping, **10.1%** daily use, and **OR = 6.05** relative to adults 25+ (**3.9%**). Youth (15–19) past-30-day vaping was **13.6%** (95% CI: **12.2%–15.0%**) in 2022, with **6.5%** daily use and **63.1%** fruit flavour preference (**53.4%** overall across 15+). Territories (`YT`, `NT`, `NU`) are recorded as `null` because they were not sampled in CTNS.
- **Canadian Lung Cancer Burden & Provincial ASIRs**: [Brenner et al. (CMAJ 2024)](https://pubmed.ncbi.nlm.nih.gov/38740416/) project **32,100** new lung cancer cases (ASIR **63.8**/100k) and **20,700** deaths in Canada. Canadian Cancer Statistics (CCS) 2023 Table 1.4 provides sex-stratified provincial lung and bronchus ASIRs across nine provinces (2011 standard population, sex-weighted via Table S1.7, spanning **55.2**/100k in BC [M **53.6** / F **56.8**] to **78.4**/100k in NS [M **81.7** / F **75.4**]; Quebec and the three territories omitted) compared against the CCS 2023 Table 1.2 Canada excl.-QC baseline of **58.9**/100k (M **60.1** / F **58.4**).
- **Residential Radon & Never-Smoker Oncogenesis**: Globally, **15%–20%** of lung cancers occur in people who have never smoked, driven by indoor radon decay and ambient PM2.5 macrophage IL-1β promotion of pre-existing *EGFR*-mutant cells ([Hill & Swanton, Nature 2023](https://pubmed.ncbi.nlm.nih.gov/37020004/)). In Health Canada's Cross-Canada Survey of Radon Concentrations in Homes (HC-RADON-2012, Table 3), **6.9%** of Canadian homes exceeded 200 Bq/m³, peaking at **20.6%** in New Brunswick (`NB`).
- **Separated Inhalation Toxicology**: Acrolein (IARC Group 2A, [Monograph 128](https://pubmed.ncbi.nlm.nih.gov/33248467/)) is evaluated strictly for non-cancer respiratory hazard using the U.S. EPA IRIS chronic **RfC = 0.02 μg/m³** (Hazard Quotient). Lifetime Excess Cancer Risk (LECR) is modeled separately across analytes with published U.S. EPA IRIS and CalEPA OEHHA Inhalation Unit Risks—including the U.S. EPA IRIS August 2024 Formaldehyde **IUR = 1.1e-5 per μg/m³**—yielding modeled LECRs of **3.7** (Exclusive Pod Moderate), **109.2** (Sub-Ohm Heavy), **116.7** (Combustible Smoker), and **146.1** (Dual-User) per 100k population.

## Interactive Research Sections

1. **Overview (`#top`)**: Editorial hero paired with a six-panel WebGL2 3D pointcloud and evidence deck covering the 3D Alveolar Acinus, 3D Airway Volume, Canada Radon & Vaping Map, Healthy vs. Vaping Airway comparison, interactive Myth-Scanner, and Research Index.
2. **Airway Dynamics (`#simulator`)**: Real-time bronchial cilia beat-frequency simulator (`9.8 Hz` Clean Air, `5.6 Hz` Vape Aerosol, `3.1 Hz` Dual Exposure) synced to a nicotine-salt pharmacokinetics curve (`Free-base 20 mg/mL`, `Salt 20 mg/mL [CA Cap]`, and `Salt 40–50 mg/mL`).
3. **Exposure Atlas (`#workspace`)**: Three-tab workspace featuring an interactive Canadian provincial choropleth and inspector (CTNS 2022 vaping, HC-RADON-2012 Table 3, and CCS 2023 Table 1.4 sex-stratified ASIR vs. the `58.9`/100k excl.-QC baseline), 1,000-student cohort waffle matrix, *EGFR*/IL-1β and Two-Hit Radon epigenetic trajectory simulator, and coil wattage (`10W`–`80W`) / flavour dosimetry explorer.
4. **Analysis Methods (`#extend`)**: Four-stage data provenance schematic, deterministic `00`–`06` Python module reference, 12-item Common Questions drawer, and an interactive 3D healing airway cross-section synced to ciliary recovery and radon mitigation trajectories.
5. **Civic Policy (`#policy`)**: Multi-level Canadian policy tracker spanning Federal (`TVPA` & `SOR/2021-123` 20 mg/mL cap), Provincial/Territorial (13-jurisdiction flavour ban and legal-age matrix), and Municipal/School levers, alongside structured civic dialogue prompts and a provincial brief generator.
6. **Literature & Datasets (`#cite`)**: Searchable bibliography of 19 peer-reviewed PubMed studies (with PubMed, DOI, and OpenAlex links), four primary surveillance and regulatory source cards with verified direct links, and NCBI PubMed / OpenAlex attribution notices.

## Reproducible Pipeline & Local Development

### 1. Python Analytical & Pointcloud Pipeline

```bash
pip install -r requirements.txt
python3 scripts/run_pipeline.py
```

`requirements.txt` installs the five scientific dependencies used by `scripts/00`–`06` (`numpy`, `pandas`, `scipy`, `plotly`, `shapely`). Running `scripts/run_pipeline.py` executes:

1. `00_verify_literature.py` — Verifies the 19-PMID PubMed/OpenAlex bibliography and official surveillance source links.
2. `01_data_acquisition.py` — Harmonizes CTNS 2019–2022, CTNS 2022 provincial tables, HC-RADON-2012 Table 3, CCS 2023 Table 1.4 ASIRs, and EPA IRIS / OEHHA inhalation benchmarks.
3. `02_epidemiological_analysis.py` — Computes cohort trends, CAGRs, odds ratios, and provincial disparity summaries.
4. `03_gis_spatial_mapping.py` — Enriches provincial GeoJSON, updates `canada_svg_provinces.json` (preserving SVG geometry), and renders `canada_choropleth.html`.
5. `04_toxicology_and_oncogenesis.py` — Computes separated non-cancer Hazard Indices and cancer LECR estimates across exposure regimes.
6. `05_export_web_assets.py` — Exports verified JSON payloads to `web/data/` and `public/data/` and generates `src/data/clear-verified-data.ts`.
7. `06_generate_pointcloud_states.py` — Generates four 40,000-particle 3D binary pointclouds (`alveolar2d.bin`, `lung3d.bin`, `canada.bin`, `multiexposure.bin`) and `public/data/pointcloud/manifest.json`.

### 2. Next.js Static Export & Verification

```bash
npm ci
npm run check   # Runs ESLint, tsc --noEmit, and static export build to out/
npm run dev     # Starts local Next.js development server
```

## GitHub Pages Deployment

Static deployment is automated in [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) on pushes to `main` or `master` and on manual `workflow_dispatch`:

1. Installs Python 3.12 dependencies (`requirements.txt`) and runs `python3 scripts/run_pipeline.py`.
2. Installs Node.js 24 dependencies (`npm ci`) and determines `NEXT_PUBLIC_BASE_PATH`:
   - Uses `vars.CUSTOM_BASE_PATH` if set;
   - Uses `""` (root path) when the repository name ends in `.github.io`;
   - Otherwise sets `"/<repository-name>"` for project-subpath hosting.
3. Runs `npm run check` (`next.config.ts` applies `basePath` and `assetPrefix` when `NEXT_PUBLIC_BASE_PATH` is non-empty alongside `output: "export"` and `images: { unoptimized: true }`), adds `out/.nojekyll`, and deploys `./out` via `actions/upload-pages-artifact@v3` and `actions/deploy-pages@v4`.

## Literature & API Attribution

- NCBI PubMed E-utilities & PMC BioC: [https://pubmed.ncbi.nlm.nih.gov/disclaimer/](https://pubmed.ncbi.nlm.nih.gov/disclaimer/) | [https://www.ncbi.nlm.nih.gov/home/about/policies/](https://www.ncbi.nlm.nih.gov/home/about/policies/)
- OpenAlex Scholarly Database: [https://help.openalex.org/](https://help.openalex.org/)
