"use client";

import { useMemo } from "react";
import { dangerForTask, formatCountdown } from "@/lib/danger";
import { useNow } from "@/hooks/useNow";
import type { DangerState, Task } from "@/lib/types";

const DOT: Record<DangerState["color"], string> = {
  blue: "bg-[#38bdf8]",
  yellow: "bg-[#facc15]",
  red: "bg-[#f43f5e]",
};

interface Props {
  tasks: Task[];
  onSelect: (task: Task) => void;
  onAdd: () => void;
  onAskAI: () => void;
  aiEnabled: boolean;
}

/** 1日の時間軸に沿ってタスクを縦に並べる(要件 §4-3)。 */
export function Timeline({ tasks, onSelect, onAdd, onAskAI, aiEnabled }: Props) {
  const now = useNow(1000);

  // 開始時刻順に並べる(完了/中止は末尾)。
  const ordered = useMemo(() => {
    return [...tasks].sort((a, b) => {
      const aDone = a.status === "完了" || a.status === "中止";
      const bDone = b.status === "完了" || b.status === "中止";
      if (aDone !== bDone) return aDone ? 1 : -1;
      return a.startTime.toMillis() - b.startTime.toMillis();
    });
  }, [tasks]);

  const fmtTime = (t: Task) =>
    t.startTime.toDate().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="flex flex-1 flex-col px-4 pt-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold">タイムライン</h2>
        <div className="flex gap-2">
          {aiEnabled && (
            <button
              onClick={onAskAI}
              className="rounded-lg border border-[#232838] px-3 py-1.5 text-sm text-white/70"
            >
              🤖 相談
            </button>
          )}
          <button
            onClick={onAdd}
            className="rounded-lg bg-gradient-to-r from-[#38bdf8] to-[#a855f7] px-4 py-1.5 text-sm font-bold text-black"
          >
            ＋ 追加
          </button>
        </div>
      </div>

      {ordered.length === 0 ? (
        <p className="mt-10 text-center text-sm text-white/40">
          まだタスクがありません。
        </p>
      ) : (
        <ol className="relative ml-3 border-l border-[#232838]">
          {ordered.map((task) => {
            const danger = dangerForTask(task, now);
            const inProgress = task.status === "進行中";
            const done = task.status === "完了" || task.status === "中止";
            return (
              <li key={task.id} className="relative mb-3 pl-5">
                <span
                  className={`absolute -left-[6.5px] top-3 h-3 w-3 rounded-full ring-2 ring-[#05060a] ${DOT[danger.color]} ${
                    danger.blink ? "animate-danger-blink" : ""
                  }`}
                />
                <button
                  onClick={() => onSelect(task)}
                  className={`w-full rounded-xl border px-3 py-2.5 text-left ${
                    inProgress
                      ? "border-[#38bdf8]/60 bg-[#38bdf8]/10"
                      : "border-[#232838] bg-[#0d0f17]"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-white/40">{fmtTime(task)}</span>
                    {inProgress && (
                      <span className="rounded-full bg-[#38bdf8] px-1.5 py-0.5 text-[10px] font-bold text-black">
                        進行中
                      </span>
                    )}
                    {task.isBuffer && (
                      <span className="text-[10px] text-white/40">バッファ</span>
                    )}
                  </div>
                  <p className={`mt-0.5 text-sm font-medium ${done ? "text-white/30 line-through" : ""}`}>
                    {task.title}
                  </p>
                  <p className="mt-0.5 text-xs text-white/40">
                    {done ? task.status : `残り ${formatCountdown(danger.remainingMs)} · ${danger.level}`}
                  </p>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
