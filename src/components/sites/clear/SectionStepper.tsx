"use client";

import React, { useEffect, useState } from "react";

interface StepSection {
  id: string;
  label: string;
  accent: string;
}

const STEP_SECTIONS: StepSection[] = [
  { id: "top", label: "Overview", accent: "#EAB68C" },
  { id: "simulator", label: "Airway Dynamics", accent: "#A9B8EE" },
  { id: "workspace", label: "Exposure Atlas", accent: "#94D2D6" },
  { id: "extend", label: "Analysis Methods", accent: "#9FD5BE" },
  { id: "policy", label: "Civic Policy", accent: "#C7B7EA" },
  { id: "cite", label: "Literature", accent: "#E6AEC0" },
];

/**
 * Crisp light-ground right-gutter .sx section stepper tracking scroll position
 * across all six CLEAR sections via IntersectionObserver.
 */
export function SectionStepper() {
  const [activeId, setActiveId] = useState<string>("top");

  useEffect(() => {
    const ratios = new Map<string, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          ratios.set(entry.target.id, entry.intersectionRatio);
        }
        let bestId = activeId;
        let bestRatio = -1;
        for (const sec of STEP_SECTIONS) {
          const r = ratios.get(sec.id) ?? 0;
          if (r > bestRatio) {
            bestRatio = r;
            bestId = sec.id;
          }
        }
        if (bestRatio > 0) {
          setActiveId(bestId);
        }
      },
      {
        threshold: [0.1, 0.25, 0.45, 0.65],
        rootMargin: "-15% 0px -15% 0px",
      }
    );

    for (const sec of STEP_SECTIONS) {
      const el = document.getElementById(sec.id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const jumpTo = (id: string) => {
    setActiveId(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <aside
      aria-label="Section progress stepper"
      className="sx right-3 hidden lg:flex flex-col items-end gap-2.5 pointer-events-auto"
    >
      <div className="morpho-glass-pill flex flex-col items-center gap-3.5 rounded-full px-2.5 py-4">
        {STEP_SECTIONS.map((sec) => {
          const isActive = activeId === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => jumpTo(sec.id)}
              aria-label={`Jump to ${sec.label}`}
              aria-current={isActive ? "step" : undefined}
              className="group relative flex items-center justify-center p-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111318]/40 rounded-full"
            >
              <span className="morpho-glass-dark pointer-events-none absolute right-11 rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-[#F8F6F1] opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all whitespace-nowrap">
                {sec.label}
              </span>
              <span
                className="block rounded-full transition-all duration-300"
                style={{
                  width: isActive ? 14 : 10,
                  height: isActive ? 26 : 10,
                  backgroundColor: isActive ? sec.accent : "rgba(17, 19, 24, 0.24)",
                  border: isActive
                    ? "1.5px solid rgba(17, 19, 24, 0.36)"
                    : "1px solid rgba(17, 19, 24, 0.14)",
                  boxShadow: isActive ? `0 0 12px ${sec.accent}99` : "none",
                }}
              />
            </button>
          );
        })}
      </div>
    </aside>
  );
}
