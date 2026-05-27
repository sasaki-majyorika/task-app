"use client";

import { dangerForTask, formatCountdown } from "@/lib/danger";
import type { DangerState, Task } from "@/lib/types";
import { useNow } from "@/hooks/useNow";

const DOT: Record<DangerState["color"], string> = {
  blue: "bg-[#38bdf8]",
  yellow: "bg-[#facc15]",
  red: "bg-[#f43f5e]",
};

const STATUS_STYLE: Record<string, string> = {
  完了: "line-through text-white/30",
  中止: "line-through text-white/30",
};

interface Props {
  tasks: Task[];
  onSelect: (task: Task) => void;
  onDelete: (task: Task) => void;
  onAdd: () => void;
}

export function TaskList({ tasks, onSelect, onDelete, onAdd }: Props) {
  const now = useNow(1000);

  return (
    <div className="flex flex-1 flex-col px-4 pt-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold">タスク一覧</h2>
        <button
          onClick={onAdd}
          className="rounded-lg bg-gradient-to-r from-[#38bdf8] to-[#a855f7] px-4 py-1.5 text-sm font-bold text-black"
        >
          ＋ 追加
        </button>
      </div>

      <ul className="space-y-2">
        {tasks.map((task) => {
          const danger = dangerForTask(task, now);
          const done = task.status === "完了" || task.status === "中止";
          return (
            <li
              key={task.id}
              className="flex items-center gap-3 rounded-xl border border-[#232838] bg-[#0d0f17] px-3 py-3"
            >
              <span
                className={`h-2.5 w-2.5 shrink-0 rounded-full ${DOT[danger.color]} ${
                  danger.blink ? "animate-danger-blink" : ""
                }`}
              />
              <button
                onClick={() => onSelect(task)}
                className="min-w-0 flex-1 text-left"
              >
                <p
                  className={`truncate text-sm font-medium ${STATUS_STYLE[task.status] ?? "text-white/90"}`}
                >
                  {task.title}
                </p>
                <p className="mt-0.5 text-xs text-white/40">
                  {task.status} · {task.priority} ·{" "}
                  {done ? "—" : `残り ${formatCountdown(danger.remainingMs)}`}
                </p>
              </button>
              <button
                onClick={() => onDelete(task)}
                className="shrink-0 px-2 text-white/30 hover:text-[#f43f5e]"
                aria-label="削除"
              >
                ✕
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
