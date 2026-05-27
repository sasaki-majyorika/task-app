"use client";

import { useState } from "react";
import { useTemplates } from "@/hooks/useTemplates";
import {
  createTemplate,
  deleteTemplate,
  applyTemplate,
  snapshotToTemplate,
} from "@/lib/templates";
import type { Project, Task, Template } from "@/lib/types";

interface Props {
  projects: Project[];
  tasks: Task[];
  onAskAI: () => void;
  aiEnabled: boolean;
}

/** テンプレート管理(要件 §4-7)。初期テンプレートは同梱しない。 */
export function Templates({ projects, tasks, onAskAI, aiEnabled }: Props) {
  const { templates, error } = useTemplates();
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  async function saveCurrent() {
    if (!name.trim()) {
      setMsg("テンプレート名を入力してください。");
      return;
    }
    if (projects.length === 0 && tasks.length === 0) {
      setMsg("保存できる内容がありません(プロジェクト/タスクが空です)。");
      return;
    }
    setSaving(true);
    setMsg(null);
    try {
      const snap = snapshotToTemplate(projects, tasks);
      await createTemplate({ name: name.trim(), ...snap });
      setName("");
      setMsg("現在の状態をテンプレートに保存しました。");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "保存に失敗しました。");
    } finally {
      setSaving(false);
    }
  }

  async function apply(tpl: Template) {
    if (!confirm(`「${tpl.name}」を読み込み、プロジェクト${tpl.projects.length}件・タスク${tpl.tasks.length}件を複製しますか?`)) return;
    try {
      await applyTemplate(tpl);
      setMsg(`「${tpl.name}」を複製しました。`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "読み込みに失敗しました。");
    }
  }

  async function handleDelete(tpl: Template) {
    if (!confirm(`テンプレート「${tpl.name}」を削除しますか?`)) return;
    await deleteTemplate(tpl.id);
  }

  const field =
    "flex-1 rounded-lg bg-[#141826] border border-[#232838] px-3 py-2 text-sm focus:border-[#38bdf8] focus:outline-none";

  return (
    <div className="flex flex-1 flex-col px-4 pt-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold">テンプレート</h2>
        {aiEnabled && (
          <button
            onClick={onAskAI}
            className="rounded-lg border border-[#232838] px-3 py-1.5 text-sm text-white/70"
          >
            🤖 AIに作らせる
          </button>
        )}
      </div>

      {/* 現在の状態を保存 */}
      <div className="mb-4 rounded-xl border border-[#232838] bg-[#0d0f17] p-3">
        <p className="mb-2 text-xs text-white/50">
          いまのプロジェクト{projects.length}件・タスク{tasks.length}件をテンプレート化
        </p>
        <div className="flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="テンプレート名"
            className={field}
          />
          <button
            onClick={saveCurrent}
            disabled={saving}
            className="rounded-lg bg-gradient-to-r from-[#38bdf8] to-[#a855f7] px-4 text-sm font-bold text-black disabled:opacity-50"
          >
            保存
          </button>
        </div>
      </div>

      {msg && <p className="mb-2 text-sm text-[#38bdf8]">{msg}</p>}
      {error && <p className="mb-2 text-sm text-[#f43f5e]">{error}</p>}

      {templates.length === 0 ? (
        <p className="mt-6 text-center text-sm text-white/40">
          保存済みテンプレートはありません。
        </p>
      ) : (
        <ul className="space-y-2">
          {templates.map((tpl) => (
            <li key={tpl.id} className="rounded-xl border border-[#232838] bg-[#0d0f17] p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {tpl.name}
                    {tpl.isAIGenerated && (
                      <span className="ml-2 text-[10px] text-[#a855f7]">AI生成</span>
                    )}
                  </p>
                  <p className="text-xs text-white/40">
                    プロジェクト{tpl.projects.length} / タスク{tpl.tasks.length}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    onClick={() => apply(tpl)}
                    className="rounded-lg bg-[#38bdf8] px-3 py-1 text-xs font-bold text-black"
                  >
                    読み込む
                  </button>
                  <button
                    onClick={() => handleDelete(tpl)}
                    className="px-2 text-white/30 hover:text-[#f43f5e]"
                    aria-label="削除"
                  >
                    ✕
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
