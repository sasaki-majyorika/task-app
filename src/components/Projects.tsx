"use client";

import { useState } from "react";
import { useProjects } from "@/hooks/useProjects";
import {
  createProject,
  updateProject,
  deleteProject,
  pickColor,
} from "@/lib/projects";
import type { Project } from "@/lib/types";

const PALETTE = ["#38bdf8", "#a855f7", "#facc15", "#f43f5e", "#22c55e", "#fb923c"];

interface Props {
  onAskAI: () => void;
  aiEnabled: boolean;
}

/** プロジェクト管理(要件 §4-6)。空の状態でも表示。 */
export function Projects({ onAskAI, aiEnabled }: Props) {
  const { projects, error } = useProjects();
  const [editing, setEditing] = useState<Project | "new" | null>(null);

  async function handleDelete(p: Project) {
    if (!confirm(`プロジェクト「${p.name}」を削除しますか?(タスクは残ります)`)) return;
    await deleteProject(p.id);
  }

  return (
    <div className="flex flex-1 flex-col px-4 pt-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold">プロジェクト</h2>
        <div className="flex gap-2">
          {aiEnabled && (
            <button
              onClick={onAskAI}
              className="rounded-lg border border-[#232838] px-3 py-1.5 text-sm text-white/70"
            >
              🤖 提案
            </button>
          )}
          <button
            onClick={() => setEditing("new")}
            className="rounded-lg bg-gradient-to-r from-[#38bdf8] to-[#a855f7] px-4 py-1.5 text-sm font-bold text-black"
          >
            ＋ 追加
          </button>
        </div>
      </div>

      {error && <p className="mb-2 text-sm text-[#f43f5e]">{error}</p>}

      {projects.length === 0 ? (
        <p className="mt-8 text-center text-sm text-white/40">
          プロジェクトはまだありません。
        </p>
      ) : (
        <ul className="space-y-2">
          {projects.map((p) => (
            <li
              key={p.id}
              className="flex items-center gap-3 rounded-xl border border-[#232838] bg-[#0d0f17] px-3 py-3"
            >
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: p.color }} />
              <button onClick={() => setEditing(p)} className="min-w-0 flex-1 text-left">
                <p className={`truncate text-sm font-medium ${p.isActive ? "" : "text-white/40"}`}>
                  {p.name}
                  {!p.isActive && <span className="ml-2 text-xs">(休止)</span>}
                </p>
                {p.description && (
                  <p className="truncate text-xs text-white/40">{p.description}</p>
                )}
              </button>
              <button
                onClick={() => handleDelete(p)}
                className="shrink-0 px-2 text-white/30 hover:text-[#f43f5e]"
                aria-label="削除"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <ProjectForm
          project={editing === "new" ? undefined : editing}
          defaultColor={pickColor(projects.length)}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function ProjectForm({
  project,
  defaultColor,
  onClose,
}: {
  project?: Project;
  defaultColor: string;
  onClose: () => void;
}) {
  const [name, setName] = useState(project?.name ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [color, setColor] = useState(project?.color ?? defaultColor);
  const [isActive, setIsActive] = useState(project?.isActive ?? true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setErr("名前を入力してください。");
      return;
    }
    setBusy(true);
    try {
      if (project) {
        await updateProject(project.id, { name: name.trim(), description, color, isActive });
      } else {
        await createProject({ name: name.trim(), description, color });
      }
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "保存に失敗しました。");
      setBusy(false);
    }
  }

  const field =
    "w-full rounded-lg bg-[#141826] border border-[#232838] px-3 py-2 text-sm focus:border-[#38bdf8] focus:outline-none";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center sm:p-4" onClick={onClose}>
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        className="w-full max-w-md rounded-t-2xl border border-[#232838] bg-[#0d0f17] p-5 sm:rounded-2xl"
      >
        <h3 className="mb-4 text-lg font-bold">
          {project ? "プロジェクトを編集" : "プロジェクトを追加"}
        </h3>
        <div className="space-y-3">
          <input
            className={field}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="プロジェクト名"
            autoFocus
          />
          <textarea
            className={field}
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="説明(任意)"
          />
          <div className="flex items-center gap-2">
            {PALETTE.map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => setColor(c)}
                className={`h-7 w-7 rounded-full ${color === c ? "ring-2 ring-white" : ""}`}
                style={{ background: c }}
                aria-label={`色 ${c}`}
              />
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm text-white/70">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-[#38bdf8]"
            />
            アクティブ
          </label>
          {err && <p className="text-sm text-[#f43f5e]">{err}</p>}
        </div>
        <div className="mt-5 flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 rounded-lg border border-[#232838] py-2.5 text-sm text-white/70">
            キャンセル
          </button>
          <button type="submit" disabled={busy} className="flex-1 rounded-lg bg-gradient-to-r from-[#38bdf8] to-[#a855f7] py-2.5 text-sm font-bold text-black disabled:opacity-50">
            {busy ? "保存中…" : project ? "更新" : "追加"}
          </button>
        </div>
      </form>
    </div>
  );
}
