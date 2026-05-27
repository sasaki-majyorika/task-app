"use client";

import { useState } from "react";
import type {
  Task,
  TaskInput,
  TaskPriority,
  TaskImportance,
  TaskStatus,
} from "@/lib/types";

const PRIORITIES: TaskPriority[] = ["高", "中", "低"];
const IMPORTANCES: TaskImportance[] = ["超重要", "重要", "通常"];
const STATUSES: TaskStatus[] = ["未着手", "進行中", "完了", "延期", "中止"];

/** Date を <input type="datetime-local"> 用の文字列に変換 (ローカルタイム)。 */
function toLocalInput(date: Date): string {
  const tzOffset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - tzOffset).toISOString().slice(0, 16);
}

interface Props {
  /** 既存タスク編集時に渡す。新規作成時は undefined。 */
  task?: Task;
  /** 新規作成時の初期値(AI提案を「編集して採用」する場合などに使う)。 */
  initial?: Partial<TaskInput>;
  onSubmit: (input: TaskInput) => Promise<void>;
  onClose: () => void;
}

export function TaskForm({ task, initial, onSubmit, onClose }: Props) {
  const now = new Date();
  const inOneHour = new Date(now.getTime() + 60 * 60 * 1000);

  const [title, setTitle] = useState(task?.title ?? initial?.title ?? "");
  const [description, setDescription] = useState(
    task?.description ?? initial?.description ?? ""
  );
  const [startTime, setStartTime] = useState(
    toLocalInput(task ? task.startTime.toDate() : (initial?.startTime ?? now))
  );
  const [deadline, setDeadline] = useState(
    toLocalInput(task ? task.deadline.toDate() : (initial?.deadline ?? inOneHour))
  );
  const [estimatedMinutes, setEstimatedMinutes] = useState(
    task?.estimatedMinutes ?? initial?.estimatedMinutes ?? 60
  );
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? "未着手");
  const [priority, setPriority] = useState<TaskPriority>(
    task?.priority ?? initial?.priority ?? "中"
  );
  const [importance, setImportance] = useState<TaskImportance>(
    task?.importance ?? initial?.importance ?? "通常"
  );
  const [isBuffer, setIsBuffer] = useState(task?.isBuffer ?? initial?.isBuffer ?? false);
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setErr("タスク名を入力してください。");
      return;
    }
    const start = new Date(startTime);
    const end = new Date(deadline);
    if (end <= start) {
      setErr("締切は開始時刻より後にしてください。");
      return;
    }
    setSubmitting(true);
    setErr(null);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        projectId: task?.projectId ?? initial?.projectId ?? "",
        startTime: start,
        deadline: end,
        estimatedMinutes: Number(estimatedMinutes) || 0,
        status,
        priority,
        importance,
        isBuffer,
      });
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "保存に失敗しました。");
      setSubmitting(false);
    }
  }

  const field = "w-full rounded-lg bg-[#141826] border border-[#232838] px-3 py-2 text-sm text-white/90 focus:border-[#38bdf8] focus:outline-none";
  const label = "mb-1 block text-xs font-medium text-white/50";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-[#232838] bg-[#0d0f17] p-5 sm:rounded-2xl"
      >
        <h2 className="mb-4 text-lg font-bold">
          {task ? "タスクを編集" : "タスクを追加"}
        </h2>

        <div className="space-y-4">
          <div>
            <label className={label}>タスク名 *</label>
            <input
              className={field}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例: 企画書を仕上げる"
              autoFocus
            />
          </div>

          <div>
            <label className={label}>説明</label>
            <textarea
              className={field}
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={label}>開始</label>
              <input
                type="datetime-local"
                className={field}
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div>
              <label className={label}>締切 *</label>
              <input
                type="datetime-local"
                className={field}
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={label}>予定(分)</label>
              <input
                type="number"
                min={0}
                className={field}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
              />
            </div>
            <div>
              <label className={label}>優先度</label>
              <select
                className={field}
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={label}>重要度</label>
              <select
                className={field}
                value={importance}
                onChange={(e) => setImportance(e.target.value as TaskImportance)}
              >
                {IMPORTANCES.map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {task && (
            <div>
              <label className={label}>ステータス</label>
              <select
                className={field}
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          )}

          <label className="flex items-center gap-2 text-sm text-white/70">
            <input
              type="checkbox"
              checked={isBuffer}
              onChange={(e) => setIsBuffer(e.target.checked)}
              className="h-4 w-4 accent-[#a855f7]"
            />
            バッファータスクとして扱う
          </label>

          {err && <p className="text-sm text-[#f43f5e]">{err}</p>}
        </div>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-[#232838] py-2.5 text-sm text-white/70 hover:bg-[#141826]"
          >
            キャンセル
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 rounded-lg bg-gradient-to-r from-[#38bdf8] to-[#a855f7] py-2.5 text-sm font-bold text-black disabled:opacity-50"
          >
            {submitting ? "保存中…" : task ? "更新" : "追加"}
          </button>
        </div>
      </form>
    </div>
  );
}
