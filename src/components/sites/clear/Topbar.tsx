"use client";

import React from "react";
import { CLEAR_AUTHOR } from "@/data/clear-verified-data";
import { ClearWordmark } from "./ClearWordmark";

export interface TopbarNavItem {
  id: string;
  label: string;
}

const NAV_ITEMS: TopbarNavItem[] = [
  { id: "top", label: "Overview" },
  { id: "simulator", label: "Airway Dynamics" },
  { id: "workspace", label: "Exposure Atlas" },
  { id: "extend", label: "Analysis Methods" },
  { id: "policy", label: "Civic Policy" },
  { id: "cite", label: "Literature" },
];

/**
 * Apple VisionOS Morphoglass top navigation bar with charcoal CLEAR wordmark,
 * Author: Willie Wu pill, section links, and UBC & BC Cancer Research Institute badge.
 */
export function Topbar() {
  const handleJump = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <header className="fixed top-0 inset-x-0 z-40 morpho-glass !border-x-0 !border-t-0">
      <div className="mx-auto max-w-[1440px] flex items-center justify-between gap-2 sm:gap-4 px-4 sm:px-6 py-2.5">
        {/* Brand & Author Pill */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
          <a
            href="#top"
            onClick={(e) => handleJump(e, "top")}
            className="flex items-center gap-2 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111318]/30 rounded-lg"
            aria-label="CLEAR Home"
          >
            <ClearWordmark className="h-5 sm:h-5.5 w-auto" />
          </a>

          <span className="hidden xl:inline-flex morpho-glass-pill items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-semibold text-[#1E232C] whitespace-nowrap">
            <span
              className="h-2 w-2 rounded-full bg-[#9FD5BE] ring-1 ring-[#111318]/15"
              aria-hidden="true"
            />
            <span>{CLEAR_AUTHOR}</span>
          </span>
        </div>

        {/* Section Jump Links */}
        <nav
          aria-label="Primary sections"
          className="hidden lg:flex morpho-glass-pill items-center gap-0.5 xl:gap-1 rounded-full px-1.5 py-1"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => handleJump(e, item.id)}
              className="rounded-full px-2.5 xl:px-3 py-1 text-[12.5px] xl:text-[13.5px] font-semibold text-[#1E232C] hover:text-[#111318] hover:bg-white/90 hover:-translate-y-[0.5px] hover:shadow-[0_4px_12px_-2px_rgba(17,19,24,0.14)] active:translate-y-[0.5px] transition-all whitespace-nowrap"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Institutional Affiliation Badge */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="sm:hidden morpho-glass-pill inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold text-[#111318] whitespace-nowrap">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#94D2D6]"
              aria-hidden="true"
            />
            <span>{CLEAR_AUTHOR} · UBC &amp; BC Cancer</span>
          </span>
          <span className="hidden sm:inline-flex morpho-glass-pill items-center gap-1.5 rounded-full px-3 xl:px-3.5 py-1 text-[12px] xl:text-[12.5px] font-semibold text-[#111318] whitespace-nowrap">
            <span
              className="h-2 w-2 rounded-full bg-[#94D2D6] ring-1 ring-[#111318]/15"
              aria-hidden="true"
            />
            <span className="xl:hidden">UBC &amp; BC Cancer</span>
            <span className="hidden xl:inline">UBC &amp; BC Cancer Research Institute</span>
          </span>
        </div>
      </div>
    </header>
  );
}
