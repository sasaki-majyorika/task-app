"use client";

import { formatCountdown } from "@/lib/danger";
import type { DangerState } from "@/lib/types";

const COLOR_MAP: Record<DangerState["color"], string> = {
  blue: "#38bdf8",
  yellow: "#facc15",
  red: "#f43f5e",
};

interface Props {
  danger: DangerState;
  size?: number;
}

/**
 * 円形ゲージ + 巨大カウントダウン。
 * 残り割合に応じてリングが減り、色と点滅が危険度に追従する。
 */
export function CountdownGauge({ danger, size = 280 }: Props) {
  const stroke = 14;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const color = COLOR_MAP[danger.color];
  const dash = circumference * danger.remainingRatio;

  return (
    <div
      className={`relative inline-flex items-center justify-center ${
        danger.blink ? "animate-danger-blink" : ""
      }`}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#232838"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          style={{
            transition: "stroke-dasharray 0.9s linear, stroke 0.6s ease",
            filter: `drop-shadow(0 0 8px ${color})`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className="font-mono text-5xl font-bold tabular-nums tracking-tight"
          style={{ color }}
        >
          {formatCountdown(danger.remainingMs)}
        </span>
        <span className="mt-1 text-sm text-white/50">
          残り {Math.round(danger.remainingRatio * 100)}%
        </span>
      </div>
    </div>
  );
}
