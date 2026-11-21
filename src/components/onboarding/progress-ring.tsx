"use client";

import { motion, useReducedMotion } from "framer-motion";

export function ProgressRing({ value, label }: { value: number; label: string }) {
  const reduce = useReducedMotion();
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative size-14 shrink-0" role="img" aria-label={label}>
      <svg viewBox="0 0 56 56" className="size-14 -rotate-90">
        <circle cx="28" cy="28" r={radius} fill="none" strokeWidth="5" className="stroke-border" />
        <motion.circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          className="stroke-primary"
          strokeDasharray={circumference}
          initial={false}
          animate={{ strokeDashoffset: circumference * (1 - value / 100) }}
          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 90, damping: 18 }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-xs font-bold">
        {Math.round(value)}%
      </span>
    </div>
  );
}
