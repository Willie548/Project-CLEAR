#!/usr/bin/env python3
"""
CLEAR: Canadian Landscape of E-cigarette Awareness & Research
Master Analytical Pipeline Orchestrator
Author: Willie Wu

Usage:
    python3 scripts/run_pipeline.py
"""

import logging
import os
import subprocess
import sys
import time

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] (run_pipeline) %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("CLEAR_MasterPipeline")

SCRIPTS = [
    ("00_verify_literature.py", "Literature & Surveillance Source Verification"),
    ("01_data_acquisition.py", "Data Acquisition & Harmonization"),
    ("02_epidemiological_analysis.py", "Epidemiological & Demographic Analysis"),
    ("03_gis_spatial_mapping.py", "GIS Spatial Mapping & 4-Layer Choropleth"),
    ("04_toxicology_and_oncogenesis.py", "Separated Toxicology & Pulmonary Oncogenesis"),
    ("05_export_web_assets.py", "Export Web Payloads, Public Mirrors & TypeScript Contracts"),
    ("06_generate_pointcloud_states.py", "Synthesize 4x 40,000-Particle Pointcloud States & Manifest"),
]


def run_pipeline() -> None:
    """Executes all Project CLEAR pipeline steps sequentially."""
    base_dir = os.path.dirname(os.path.abspath(__file__))
    start_total = time.time()

    print("\n" + "=" * 72)
    print("  CLEAR: CANADIAN LANDSCAPE OF E-CIGARETTE AWARENESS & RESEARCH")
    print("  Author: Willie Wu | Reproducible Epidemiology, GIS & Toxicology")
    print("=" * 72 + "\n")

    for filename, description in SCRIPTS:
        script_path = os.path.join(base_dir, filename)
        logger.info("Executing: %s - %s", filename, description)
        t0 = time.time()
        proc = subprocess.run([sys.executable, script_path], capture_output=True, text=True)
        elapsed = time.time() - t0
        if proc.returncode != 0:
            logger.error("FATAL: %s failed with code %d", filename, proc.returncode)
            print(proc.stdout)
            print(proc.stderr)
            sys.exit(proc.returncode)
        logger.info("COMPLETED: %s in %.2f seconds.", filename, elapsed)

    total_elapsed = time.time() - start_total
    logger.info("CLEAR pipeline completed successfully in %.2f seconds.", total_elapsed)


if __name__ == "__main__":
    run_pipeline()
