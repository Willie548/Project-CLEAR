"use client";

import React from "react";

interface LetterSpec {
  accentColor: string;
  accentRows: Set<string>;
  rows: string[];
}

const GLYPHS: LetterSpec[] = [
  {
    accentColor: "#EAB68C", // Pale Apricot
    accentRows: new Set(["0,2", "1,4", "5,4"]),
    rows: [
      ".###.",
      "#...#",
      "#....",
      "#....",
      "#....",
      "#...#",
      ".###.",
    ],
  },
  {
    accentColor: "#A9B8EE", // Dusty Periwinkle
    accentRows: new Set(["6,0", "6,3", "6,4"]),
    rows: [
      "#....",
      "#....",
      "#....",
      "#....",
      "#....",
      "#....",
      "#####",
    ],
  },
  {
    accentColor: "#94D2D6", // Mist Teal
    accentRows: new Set(["0,4", "3,2", "3,3"]),
    rows: [
      "#####",
      "#....",
      "#....",
      "####.",
      "#....",
      "#....",
      "#####",
    ],
  },
  {
    accentColor: "#E6AEC0", // Blush Rose
    accentRows: new Set(["0,2", "3,2", "6,4"]),
    rows: [
      ".###.",
      "#...#",
      "#...#",
      "#####",
      "#...#",
      "#...#",
      "#...#",
    ],
  },
  {
    accentColor: "#9FD5BE", // Misty Sage
    accentRows: new Set(["0,3", "4,2", "6,4"]),
    rows: [
      "####.",
      "#...#",
      "#...#",
      "####.",
      "#.#..",
      "#..#.",
      "#...#",
    ],
  },
];

const PITCH = 4.4;
const LETTER_STEP = 6.6 * PITCH; // 5 columns + 1.6 column gap

interface ClearWordmarkProps {
  className?: string;
}

/**
 * Dotted SVG wordmark spelling CLEAR in charcoal ink (#15181E)
 * with harmonized Nature pastel accent dots.
 */
export function ClearWordmark({ className = "h-6 w-auto" }: ClearWordmarkProps) {
  const totalWidth = (GLYPHS.length - 1) * LETTER_STEP + 4 * PITCH;
  const totalHeight = 6 * PITCH;

  return (
    <svg
      viewBox={`-4.5 -4.5 ${totalWidth + 9} ${totalHeight + 9}`}
      className={className}
      role="img"
      aria-label="CLEAR"
      fill="none"
    >
      {GLYPHS.map((glyph, letterIdx) => {
        const offsetX = letterIdx * LETTER_STEP;
        return glyph.rows.map((row, rIdx) =>
          Array.from(row).map((ch, cIdx) => {
            if (ch !== "#") return null;
            const isAccent = glyph.accentRows.has(`${rIdx},${cIdx}`);
            const cx = offsetX + cIdx * PITCH;
            const cy = rIdx * PITCH;
            return (
              <g key={`${letterIdx}-${rIdx}-${cIdx}`}>
                {isAccent && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={2.5}
                    fill={glyph.accentColor}
                    fillOpacity={0.42}
                  />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isAccent ? 1.72 : 1.5}
                  fill={isAccent ? glyph.accentColor : "#15181E"}
                  stroke={isAccent ? "rgba(21, 24, 30, 0.22)" : "none"}
                  strokeWidth={isAccent ? 0.35 : 0}
                />
              </g>
            );
          })
        );
      })}
    </svg>
  );
}
