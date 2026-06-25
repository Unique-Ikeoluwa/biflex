"use client";

import { getRiskTier } from "@/types";
import { riskColor, riskLabel, formatApr } from "@/lib/utils";

interface ScoreGaugeProps {
  score: number;
  apr?:  number; // bps
  size?: "sm" | "md" | "lg";
}

export function ScoreGauge({ score, apr, size = "md" }: ScoreGaugeProps) {
  const tier   = getRiskTier(score);
  const color  = tier === "low" ? "#10b981" : tier === "medium" ? "#f59e0b" : "#f43f5e";

  const r      = size === "sm" ? 40 : size === "md" ? 54 : 68;
  const stroke = size === "sm" ? 7  : size === "md" ? 9   : 11;
  const cx     = r + stroke;
  const cy     = r + stroke;
  const svgSize = (r + stroke) * 2;

  // Draw only 240° of the circle (from 150° to 390°)
  const circumference = 2 * Math.PI * r;
  const arc           = (circumference * 240) / 360;
  const progress      = (score / 100) * arc;

  const startAngle = 150 * (Math.PI / 180);
  const x1 = cx + r * Math.cos(startAngle);
  const y1 = cy + r * Math.sin(startAngle);

  const fontSize = size === "sm" ? "text-xl" : size === "md" ? "text-3xl" : "text-4xl";
  const labelSize = size === "sm" ? "text-[10px]" : "text-xs";

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: svgSize, height: svgSize }}>
        <svg width={svgSize} height={svgSize} className="-rotate-[150deg]">
          {/* Background track */}
          <circle
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={stroke}
            strokeDasharray={`${arc} ${circumference}`}
            strokeLinecap="round"
          />
          {/* Progress arc */}
          <circle
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeDasharray={`${progress} ${circumference}`}
            strokeLinecap="round"
            style={{ transition: "stroke-dasharray 0.6s ease, stroke 0.4s ease" }}
          />
        </svg>
        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`${fontSize} font-bold text-white leading-none`}>{score}</span>
          <span className={`${labelSize} text-gray-500 mt-0.5`}>/ 100</span>
        </div>
      </div>

      <div className="text-center">
        <div className={`text-sm font-semibold ${riskColor(tier)}`}>
          {riskLabel(tier)}
        </div>
        {apr !== undefined && (
          <div className="text-xs text-gray-500 mt-0.5">
            APR: <span className="text-white font-medium">{(apr / 100).toFixed(2)}%</span>
          </div>
        )}
      </div>
    </div>
  );
}
