"use client";

import { useState } from "react";
import { Timestamp } from "firebase/firestore";
import { dangerForTask, formatCountdown } from "@/lib/danger";
import {
  updateTask,
  setSubtasks,
  setMemo,
  newSubtask,
} from "@/lib/tasks";
import { useNow } from "@/hooks/useNow";
import type {
  DangerState,
  Subtask,
  Task,
  TaskPriority,
  TaskStatus,
} from "@/lib/types";

const STATUSES: TaskStatus[] = ["未着手", "進行中", "完了", "延期", "中止"];
const PRIORITIES: TaskPriority[] = ["高", "中", "低"];

const LEVEL_BADGE: Record<DangerState["level"], string> = {
  余裕: "bg-[#38bdf8]/15 text-[#38bdf8]",
  注意: "bg-[#facc15]/15 text-[#facc15]",
  危険: "bg-[#f43f5e]/15 text-[#f43f5e]",
  限界: "bg-[#f43f5e]/25 text-[#f43f5e]",
};

interface Props {
  task: Task;
  onClose: () => void;
  onEditFull: (task: Task) => void;
  onDelete: (task: Task) => void;
  onDecompose: (task: Task) => void;
}

export function TaskDetail({ task, onClose, onEditFull, onDelete, onDecompose }: Props) {
  const now = useNow(1000);
  const danger = dangerForTask(task, now);
  const [newSub, setNewSub] = useState("");
  const [memo, setMemoLocal] = useState(task.memo ?? "");

  const subtasks = task.subtasks ?? [];
  const doneCount = subtasks.filter((s) => s.isCompleted).length;
  const progress = subtasks.length ? doneCount / subtasks.length : 0;

  async function toggleSub(sub: Subtask) {
    const next = subtasks.map((s) =>
      s.id === sub.id
        ? {
            ...s,
            isCompleted: !s.isCompleted,
            completedAt: !s.isCompleted ? Timestamp.now() : null,
          }
        : s
    );
    await setSubtasks(task.id, next);
  }

  async function addSub() {
    const t = newSub.trim();
    if (!t) return;
    await setSubtasks(task.id, [...subtasks, newSubtask(t)]);
    setNewSub("");
  }

  async function removeSub(id: string) {
    await setSubtasks(task.id, subtasks.filter((s) => s.id !== id));
  }

  const field =
    "rounded-lg bg-[#141826] border border-[#232838] px-2 py-1.5 text-sm focus:border-[#38bdf8] focus:outline-none";

  const start = task.startTime.toDate();
  const end = task.deadline.toDate();
  const fmt = (d: Date) =>
    d.toLocaleString("ja-JP", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-[#232838] bg-[#0d0f17] p-5 sm:rounded-2xl"
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 className="text-lg font-bold leading-tight">{task.title}</h2>
          <button onClick={onClose} className="shrink-0 text-white/40 hover:text-white/80">
            ✕
          </button>
        </div>

        {/* カウントダウン + 危険度 */}
        <div className="mb-4 flex items-center gap-3 rounded-xl border border-[#232838] bg-[#05060a] px-4 py-3">
          <span
            className={`font-mono text-2xl font-bold tabular-nums`}
            style={{ color: danger.color === "blue" ? "#38bdf8" : danger.color === "yellow" ? "#facc15" : "#f43f5e" }}
          >
            {formatCountdown(danger.remainingMs)}
          </span>
          <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${LEVEL_BADGE[danger.level]}`}>
            {danger.level}
          </span>
          <span className="ml-auto text-xs text-white/40">{fmt(start)} → {fmt(end)}</span>
        </div>

        {/* ステータス・優先度 */}
        <div className="mb-4 grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs text-white/50">ステータス</span>
            <select
              className={field}
              value={task.status}
              onChange={(e) => updateTask(task.id, { status: e.target.value as TaskStatus })}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-white/50">優先度</span>
            <select
              className={field}
              value={task.priority}
              onChange={(e) => updateTask(task.id, { priority: e.target.value as TaskPriority })}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </label>
        </div>

        {task.description && (
          <p className="mb-4 text-sm text-white/60">{task.description}</p>
        )}

        {/* サブタスク + 進捗 */}
        <div className="mb-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-semibold">サブタスク</span>
            <span className="text-xs text-white/40">{doneCount}/{subtasks.length}</span>
          </div>
          <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-[#232838]">
            <div
              className="h-full bg-gradient-to-r from-[#38bdf8] to-[#22c55e] transition-all"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
          <ul className="space-y-1">
            {subtasks.map((s) => (
              <li key={s.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={s.isCompleted}
                  onChange={() => toggleSub(s)}
                  className="h-4 w-4 accent-[#22c55e]"
                />
                <span className={`flex-1 text-sm ${s.isCompleted ? "text-white/30 line-through" : ""}`}>
                  {s.title}
                </span>
                <button
                  onClick={() => removeSub(s.id)}
                  className="text-white/30 hover:text-[#f43f5e]"
                  aria-label="サブタスク削除"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex gap-2">
            <input
              value={newSub}
              onChange={(e) => setNewSub(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addSub()}
              placeholder="サブタスクを追加"
              className={`flex-1 ${field}`}
            />
            <button onClick={addSub} className="rounded-lg bg-[#232838] px-3 text-sm">
              ＋
            </button>
          </div>
        </div>

        {/* メモ */}
        <div className="mb-4">
          <span className="mb-1 block text-sm font-semibold">メモ</span>
          <textarea
            rows={3}
            value={memo}
            onChange={(e) => setMemoLocal(e.target.value)}
            onBlur={() => memo !== (task.memo ?? "") && setMemo(task.id, memo)}
            placeholder="自由記述…"
            className={`w-full ${field}`}
          />
        </div>

        {/* アクション */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => onDecompose(task)}
            className="col-span-2 rounded-lg bg-gradient-to-r from-[#38bdf8] to-[#a855f7] py-2.5 text-sm font-bold text-black"
          >
            🤖 AIに分解してもらう
          </button>
          <button
            onClick={() => onEditFull(task)}
            className="rounded-lg border border-[#232838] py-2 text-sm text-white/80"
          >
            時間・詳細を編集
          </button>
          <button
            onClick={() => updateTask(task.id, { status: "延期" })}
            className="rounded-lg border border-[#232838] py-2 text-sm text-white/80"
          >
            一時停止(延期)
          </button>
          {!task.isBuffer && (
            <button
              onClick={() => updateTask(task.id, { isBuffer: true })}
              className="rounded-lg border border-[#232838] py-2 text-sm text-white/80"
            >
              バッファへ移動
            </button>
          )}
          <button
            onClick={() => onDelete(task)}
            className="rounded-lg border border-[#f43f5e]/40 py-2 text-sm text-[#f43f5e]"
          >
            削除
          </button>
        </div>
      </div>
    </div>
  );
}
