import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { CLEAR_AUTHOR } from "@/data/clear-verified-data";
import { withBasePath } from "@/lib/base-path";
import { CLEAR_GITHUB_URL, GitHubMark } from "./GitHubMark";

export function Footer() {
  return (
    <footer className="border-t border-[#15181E]/10 bg-[#F8F6F1] py-10 px-4 sm:px-8 text-[#111318]">
      <div className="max-w-[1440px] mx-auto lg:pr-20">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="font-serif text-xl font-bold text-[#111318]">
              Project CLEAR (Canadian Landscape of E-cigarette Awareness &amp; Research) ·{" "}
              {CLEAR_AUTHOR}
            </div>
            <p className="text-[14.5px] font-semibold text-[#242933]">
              MSc in Interdisciplinary Oncology at UBC and BC Cancer Research Institute
            </p>
          </div>

          <a
            href="https://www.glocalfoundation.ca/programs/canconnect-microgrants/"
            target="_blank"
            rel="noopener noreferrer"
            className="morpho-glass btn-tactile flex flex-wrap sm:flex-nowrap items-center gap-3.5 rounded-2xl px-4 sm:px-5 py-3 text-left"
          >
            <Image
              src={withBasePath("/images/glocal-logo.png")}
              alt="GLOCAL Foundation of Canada"
              width={1600}
              height={375}
              className="h-7 sm:h-8 w-auto object-contain shrink-0"
            />
            <span
              className="hidden sm:block h-8 w-px bg-[#15181E]/12 shrink-0"
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <div className="text-[13.5px] sm:text-[14px] font-semibold text-[#111318]">
                Supported by GLOCAL CANConnect Micro-grant Program (2026–27)
              </div>
              <div className="inline-flex items-center gap-1 font-mono text-[11.5px] font-medium text-[#242933]">
                <span>glocalfoundation.ca/programs/canconnect-microgrants</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </div>
            </div>
          </a>
        </div>

        <div className="mt-7 pt-6 border-t border-[#15181E]/10 flex flex-wrap items-center justify-between gap-4">
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[13px] font-semibold text-[#242933]"
          >
            <a href="#top" className="hover:text-[#111318] transition-colors">
              Overview
            </a>
            <a href="#simulator" className="hover:text-[#111318] transition-colors">
              Airway Dynamics
            </a>
            <a href="#workspace" className="hover:text-[#111318] transition-colors">
              Exposure Atlas
            </a>
            <a href="#extend" className="hover:text-[#111318] transition-colors">
              Analysis Methods
            </a>
            <a href="#policy" className="hover:text-[#111318] transition-colors">
              Civic Policy
            </a>
            <a href="#cite" className="hover:text-[#111318] transition-colors">
              Literature
            </a>
          </nav>

          <a
            href={CLEAR_GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open Project CLEAR GitHub repository (Willie548/Project-Clear)"
            className="morpho-glass-pill btn-tactile inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono text-[12.5px] font-semibold text-[#111318]"
          >
            <GitHubMark className="h-4 w-4 text-[#111318] shrink-0" />
            <span>Willie548/Project-Clear</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#111318]/70 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
