"use client";

import { useEffect, useRef, useState } from "react";
import { CountdownGauge } from "./CountdownGauge";
import { dangerForTask, formatCountdown } from "@/lib/danger";
import { notify } from "@/lib/notifications";
import type { DangerState, Task } from "@/lib/types";
import { useNow } from "@/hooks/useNow";

const LEVEL_BADGE: Record<DangerState["level"], string> = {
  余裕: "bg-[#38bdf8]/15 text-[#38bdf8] border-[#38bdf8]/40",
  注意: "bg-[#facc15]/15 text-[#facc15] border-[#facc15]/40",
  危険: "bg-[#f43f5e]/15 text-[#f43f5e] border-[#f43f5e]/40",
  限界: "bg-[#f43f5e]/25 text-[#f43f5e] border-[#f43f5e]/60",
};

const IMPORTANCE_BADGE: Record<string, string> = {
  超重要: "bg-[#a855f7]/20 text-[#a855f7]",
  重要: "bg-[#38bdf8]/20 text-[#38bdf8]",
  通常: "bg-white/10 text-white/60",
};

// 追い込みモードの発動しきい値: 締切30分前(要件 §4-5)。
const RUSH_THRESHOLD_MS = 30 * 60 * 1000;

interface Props {
  task: Task;
  onComplete: (task: Task) => void;
  onExtend: (task: Task) => void;
  onNext: () => void;
  onMoveToBuffer: (task: Task) => void;
  hasNext: boolean;
}

export function FocusMode({
  task,
  onComplete,
  onExtend,
  onNext,
  onMoveToBuffer,
  hasNext,
}: Props) {
  const now = useNow(1000);
  const danger = dangerForTask(task, now);
  const [silenced, setSilenced] = useState(false);
  const notifiedRef = useRef<string | null>(null);

  const rush = danger.remainingMs > 0 && danger.remainingMs <= RUSH_THRESHOLD_MS;

  // 追い込みモードに突入した瞬間に1度だけ通知。
  useEffect(() => {
    if (rush && !silenced && notifiedRef.current !== task.id) {
      notifiedRef.current = task.id;
      notify("🔥 追い込みモード", `「${task.title}」ラストスパート!`);
    }
    if (!rush) notifiedRef.current = null;
  }, [rush, silenced, task.id, task.title]);

  const deadlineStr = task.deadline
    .toDate()
    .toLocaleString("ja-JP", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });

  const progress = danger.remainingRatio;

  if (rush) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-gradient-to-b from-[#3b0a14] to-[#05060a] px-6 text-center">
        <p className="mb-2 text-sm font-bold uppercase tracking-widest text-[#f43f5e]">
          追い込みモード 🔥
        </p>
        <h1 className="mb-1 text-2xl font-bold">ラストスパート!</h1>
        <p className="mb-6 max-w-xs text-sm text-white/60">{task.title}</p>

        <span
          className={`font-mono text-6xl font-bold tabular-nums text-[#f43f5e] ${
            danger.blink ? "animate-danger-blink" : ""
          }`}
        >
          {formatCountdown(danger.remainingMs)}
        </span>

        <div className="my-6 h-2 w-full max-w-xs overflow-hidden rounded-full bg-[#232838]">
          <div
            className="h-full bg-[#f43f5e] transition-all"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>

        <p className="mb-6 text-sm font-medium text-white/80">
          諦めるな。あと少しで終わる。
        </p>

        <div className="grid w-full max-w-xs gap-3">
          <button
            onClick={() => onComplete(task)}
            className="rounded-xl bg-gradient-to-r from-[#22c55e] to-[#38bdf8] py-3.5 font-bold text-black"
          >
            ✓ 完了した
          </button>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setSilenced((s) => !s)}
              className="rounded-xl border border-[#f43f5e]/40 py-3 text-sm text-white/80"
            >
              {silenced ? "通知を再開" : "集中する(通知停止)"}
            </button>
            <button
              onClick={() => onExtend(task)}
              className="rounded-xl border border-[#232838] py-3 text-sm text-white/80"
            >
              延長 +10分
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center px-5 pt-4">
      <div className="mb-3 flex items-center gap-2">
        <span className="text-xs font-medium uppercase tracking-widest text-white/40">
          今やること
        </span>
        {task.importance && (
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-bold ${
              IMPORTANCE_BADGE[task.importance] ?? IMPORTANCE_BADGE["通常"]
            }`}
          >
            {task.importance}
          </span>
        )}
        {task.isBuffer && (
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-white/50">
            バッファ
          </span>
        )}
      </div>

      <h1 className="mb-1 text-center text-2xl font-bold leading-tight">{task.title}</h1>
      {task.description && (
        <p className="mb-5 max-w-sm text-center text-sm text-white/50">{task.description}</p>
      )}

      <div className="my-4">
        <CountdownGauge danger={danger} />
      </div>

      <div className="mb-6 flex flex-col items-center gap-1">
        <span className={`rounded-full border px-3 py-1 text-sm font-bold ${LEVEL_BADGE[danger.level]}`}>
          {danger.level}
        </span>
        <span className="text-xs text-white/40">締切 {deadlineStr}</span>
      </div>

      <div className="grid w-full max-w-sm grid-cols-2 gap-3">
        <button
          onClick={() => onComplete(task)}
          className="col-span-2 rounded-xl bg-gradient-to-r from-[#22c55e] to-[#38bdf8] py-3.5 font-bold text-black"
        >
          ✓ 完了した
        </button>
        <button
          onClick={() => onExtend(task)}
          className="rounded-xl border border-[#232838] py-3 text-sm text-white/80 hover:bg-[#141826]"
        >
          延長 +10分
        </button>
        <button
          onClick={onNext}
          disabled={!hasNext}
          className="rounded-xl border border-[#232838] py-3 text-sm text-white/80 hover:bg-[#141826] disabled:opacity-30"
        >
          次のタスクへ →
        </button>
        {!task.isBuffer && (
          <button
            onClick={() => onMoveToBuffer(task)}
            className="col-span-2 rounded-xl py-2 text-xs text-white/40 hover:text-white/70"
          >
            このタスクをバッファへ移動
          </button>
        )}
      </div>
    </div>
  );
}
