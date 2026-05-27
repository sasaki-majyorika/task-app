"use client";

import { useEffect, useRef, useState } from "react";
import { Projects } from "./Projects";
import { Templates } from "./Templates";
import { useTemplates } from "@/hooks/useTemplates";
import {
  loadSettings,
  saveSettings,
  type AppSettings,
} from "@/lib/settings";
import { buildExport, importData, downloadJson, type ExportFile } from "@/lib/data-io";
import { deleteTask } from "@/lib/tasks";
import { deleteProject } from "@/lib/projects";
import { deleteTemplate } from "@/lib/templates";
import { setOnboardingCompleted } from "@/lib/onboarding";
import type { AIKind } from "@/lib/ai-types";
import type { Project, Task } from "@/lib/types";

interface Props {
  tasks: Task[];
  projects: Project[];
  aiAvailable: boolean;
  openChat: (kind: AIKind, autoStart?: string) => void;
  onRelaunchOnboarding: () => void;
}

type View = "main" | "projects" | "templates";

export function Settings({
  tasks,
  projects,
  aiAvailable,
  openChat,
  onRelaunchOnboarding,
}: Props) {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [view, setView] = useState<View>("main");
  const [msg, setMsg] = useState<string | null>(null);
  const { templates } = useTemplates();
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSettings(loadSettings());
  }, []);

  function update(patch: Partial<AppSettings>) {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
  }

  function handleExport() {
    downloadJson(
      `taskos-export-${new Date().toISOString().slice(0, 10)}.json`,
      buildExport(projects, tasks, templates)
    );
    setMsg("エクスポートしました。");
  }

  async function handleImportFile(file: File) {
    setMsg(null);
    try {
      const text = await file.text();
      const data = JSON.parse(text) as ExportFile;
      await importData(data);
      setMsg("インポートが完了しました。");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "インポートに失敗しました。");
    }
  }

  async function resetAll() {
    if (!confirm("全てのタスク・プロジェクト・テンプレートを削除します。元に戻せません。続行しますか?")) return;
    if (!confirm("本当に全削除してよろしいですか?")) return;
    setMsg("削除中…");
    try {
      for (const t of tasks) await deleteTask(t.id);
      for (const p of projects) await deleteProject(p.id);
      for (const tpl of templates) await deleteTemplate(tpl.id);
      setMsg("全データを削除しました。");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "削除に失敗しました。");
    }
  }

  async function requestNotifications() {
    if (typeof Notification === "undefined") {
      setMsg("この環境では通知に対応していません。");
      return;
    }
    const perm = await Notification.requestPermission();
    update({ notificationsEnabled: perm === "granted" });
    setMsg(perm === "granted" ? "通知を有効にしました。" : "通知は許可されませんでした。");
  }

  function relaunchOnboarding() {
    setOnboardingCompleted(false);
    onRelaunchOnboarding();
  }

  function reflect() {
    const done = tasks.filter((t) => t.status === "完了").map((t) => t.title);
    const pending = tasks
      .filter((t) => t.status !== "完了" && t.status !== "中止")
      .map((t) => t.title);
    openChat(
      "chat",
      `今日の振り返りをしたい。完了: ${done.join("、") || "なし"} / 未完了: ${pending.join("、") || "なし"}。要約と明日の提案をして。`
    );
  }

  if (view === "projects") {
    return (
      <SubScreen title="プロジェクト管理" onBack={() => setView("main")}>
        <Projects
          aiEnabled={aiAvailable && settings.aiEnabled}
          onAskAI={() => openChat("project_proposal", "新しいプロジェクトを提案して。")}
        />
      </SubScreen>
    );
  }
  if (view === "templates") {
    return (
      <SubScreen title="テンプレート" onBack={() => setView("main")}>
        <Templates
          projects={projects}
          tasks={tasks}
          aiEnabled={aiAvailable && settings.aiEnabled}
          onAskAI={() =>
            openChat("project_proposal", "再利用できるテンプレート向けに、プロジェクトとタスクの雛形を提案して。")
          }
        />
      </SubScreen>
    );
  }

  const row = "flex items-center justify-between py-2";
  const num =
    "w-20 rounded-lg bg-[#141826] border border-[#232838] px-2 py-1 text-right text-sm focus:border-[#38bdf8] focus:outline-none";

  return (
    <div className="flex flex-1 flex-col overflow-y-auto px-4 pt-4 pb-4">
      <h2 className="mb-3 text-lg font-bold">設定</h2>

      <Section title="短距離走サイクル">
        <div className={row}>
          <span className="text-sm">バッファー比率</span>
          <div className="flex items-center gap-1">
            <input
              type="number"
              min={0}
              max={90}
              className={num}
              value={Math.round(settings.bufferRatio * 100)}
              onChange={(e) => update({ bufferRatio: Number(e.target.value) / 100 })}
            />
            <span className="text-sm text-white/40">%</span>
          </div>
        </div>
        <div className={row}>
          <span className="text-sm">集中(分)</span>
          <input
            type="number"
            min={1}
            className={num}
            value={settings.focusMinutes}
            onChange={(e) => update({ focusMinutes: Number(e.target.value) })}
          />
        </div>
        <div className={row}>
          <span className="text-sm">休憩(分)</span>
          <input
            type="number"
            min={1}
            className={num}
            value={settings.breakMinutes}
            onChange={(e) => update({ breakMinutes: Number(e.target.value) })}
          />
        </div>
      </Section>

      <Section title="通知">
        <Toggle
          label="通知を有効にする"
          checked={settings.notificationsEnabled}
          onChange={(v) => (v ? requestNotifications() : update({ notificationsEnabled: false }))}
        />
        <Toggle
          label="アラーム音(限界時)"
          checked={settings.notificationSound}
          onChange={(v) => update({ notificationSound: v })}
        />
      </Section>

      <Section title="AI連携">
        {aiAvailable ? (
          <Toggle
            label="AI機能を使う"
            checked={settings.aiEnabled}
            onChange={(v) => update({ aiEnabled: v })}
          />
        ) : (
          <p className="py-2 text-sm text-white/40">
            サーバに ANTHROPIC_API_KEY が未設定です。設定すると有効になります。
          </p>
        )}
        {aiAvailable && settings.aiEnabled && (
          <button
            onClick={reflect}
            className="mt-1 w-full rounded-lg border border-[#232838] py-2 text-sm text-white/80"
          >
            🤖 今日の振り返りをする
          </button>
        )}
      </Section>

      <Section title="管理">
        <NavButton label="プロジェクト管理" onClick={() => setView("projects")} />
        <NavButton label="テンプレート" onClick={() => setView("templates")} />
        <NavButton label="オンボーディングを再起動" onClick={relaunchOnboarding} />
      </Section>

      <Section title="データ">
        <button onClick={handleExport} className="w-full rounded-lg border border-[#232838] py-2 text-sm text-white/80">
          エクスポート(JSON)
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          className="mt-2 w-full rounded-lg border border-[#232838] py-2 text-sm text-white/80"
        >
          インポート(JSON)
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleImportFile(f);
            e.target.value = "";
          }}
        />
        <button
          onClick={resetAll}
          className="mt-2 w-full rounded-lg border border-[#f43f5e]/40 py-2 text-sm text-[#f43f5e]"
        >
          データ全削除(リセット)
        </button>
      </Section>

      {msg && <p className="mt-3 text-sm text-[#38bdf8]">{msg}</p>}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-5">
      <h3 className="mb-1 text-xs font-semibold uppercase tracking-widest text-white/40">
        {title}
      </h3>
      <div className="rounded-xl border border-[#232838] bg-[#0d0f17] px-3 py-1">
        {children}
      </div>
    </div>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between py-2">
      <span className="text-sm">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-5 w-5 accent-[#38bdf8]"
      />
    </label>
  );
}

function NavButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center justify-between py-2.5 text-sm"
    >
      <span>{label}</span>
      <span className="text-white/30">›</span>
    </button>
  );
}

function SubScreen({
  title,
  onBack,
  children,
}: {
  title: string;
  onBack: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-center gap-2 border-b border-[#232838] px-4 py-3">
        <button onClick={onBack} className="text-sm text-[#38bdf8]">
          ‹ 設定
        </button>
        <span className="text-sm font-bold">{title}</span>
      </div>
      <div className="flex flex-1 flex-col overflow-y-auto">{children}</div>
    </div>
  );
}
