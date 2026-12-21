import type { JSX } from "react";
import type { PlantingStatus } from "../types/api";

// Simple line icons for the planting stage: 24px, 2px stroke, currentColor.
// Decorative only — every stake also carries its status as a word.

const svgProps = {
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

function Seed() {
  return (
    <svg {...svgProps}>
      <ellipse cx="12" cy="14" rx="5" ry="6.5" />
      <path d="M12 7.5C12 5 13.5 3.5 16 3.5c0 2.5-1.5 4-4 4z" />
    </svg>
  );
}

function Sprout() {
  return (
    <svg {...svgProps}>
      <path d="M12 21v-9" />
      <path d="M12 12c0-3.5 2.5-6 6-6 0 3.5-2.5 6-6 6z" />
      <path d="M12 15c0-3-2-5-5-5 0 3 2 5 5 5z" />
    </svg>
  );
}

function Leaf() {
  return (
    <svg {...svgProps}>
      <path d="M4 20C4 10.5 10.5 4 20 4c0 9.5-6.5 16-16 16z" />
      <path d="M4 20c3-6 7-10 12-12" />
    </svg>
  );
}

function Fruit() {
  return (
    <svg {...svgProps}>
      <circle cx="12" cy="14.5" r="6" />
      <path d="M12 8.5V5" />
      <path d="M12 5c2.5 0 4-1.5 4-4-2.5 0-4 1.5-4 4z" />
    </svg>
  );
}

function FailedSeed() {
  return (
    <svg {...svgProps}>
      <ellipse cx="12" cy="13" rx="5" ry="6.5" />
      <path d="M8.5 9.5l7 7" />
      <path d="M15.5 9.5l-7 7" />
    </svg>
  );
}

const icons: Record<PlantingStatus, () => JSX.Element> = {
  planted: Seed,
  growing: Sprout,
  harvesting: Fruit,
  finished: Leaf,
  failed: FailedSeed,
};

export function StageIcon({ status }: { status: PlantingStatus }) {
  const Icon = icons[status];
  return <Icon />;
}
