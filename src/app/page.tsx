"use client";

import { useEffect, useMemo, useState } from "react";
import { BottomTabs, type TabKey } from "@/components/BottomTabs";
import { FocusMode } from "@/components/FocusMode";
import { TaskList } from "@/components/TaskList";
import { TaskForm } from "@/components/TaskForm";
import { TaskDetail } from "@/components/TaskDetail";
import { Timeline } from "@/components/Timeline";
import { Progress } from "@/components/Progress";
import { Settings } from "@/components/Settings";
import { EmptyState } from "@/components/EmptyState";
import { AIChat } from "@/components/AIChat";
import { Onboarding } from "@/components/Onboarding";
import { useTasks } from "@/hooks/useTasks";
import { useProjects } from "@/hooks/useProjects";
import { createTask, updateTask, deleteTask } from "@/lib/tasks";
import { isFirebaseConfigured } from "@/lib/firebase";
import { checkAIEnabled } from "@/lib/ai-client";
import { loadSettings } from "@/lib/settings";
import { isOnboardingCompleted, setOnboardingCompleted } from "@/lib/onboarding";
import type { AIKind } from "@/lib/ai-types";
import type { Task, TaskInput } from "@/lib/types";

export default function Home() {
  const { tasks, loading, error } = useTasks();
  const { projects } = useProjects();
  const [tab, setTab] = useState<TabKey>("focus");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | undefined>(undefined);
  const [formInitial, setFormInitial] = useState<Partial<TaskInput> | undefined>(undefined);
  const [detailTask, setDetailTask] = useState<Task | null>(null);
  const [focusIndex, setFocusIndex] = useState(0);
  const [chatConfig, setChatConfig] = useState<{ kind: AIKind; autoStart?: string } | null>(null);

  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [aiSettingOn, setAiSettingOn] = useState(true);
  const [onboardingDone, setOnboardingDone] = useState(true);
  const [forceOnboarding, setForceOnboarding] = useState(false);

  useEffect(() => {
    setOnboardingDone(isOnboardingCompleted());
    setAiSettingOn(loadSettings().aiEnabled);
    checkAIEnabled().then(setAiAvailable);
    const onSettings = () => setAiSettingOn(loadSettings().aiEnabled);
    window.addEventListener("taskos:settings", onSettings);
    return () => window.removeEventListener("taskos:settings", onSettings);
  }, []);

  const aiEnabled = aiAvailable === true && aiSettingOn;

  // 詳細モーダルが開いている間、最新のタスクデータに追従させる。
  const liveDetailTask = useMemo(
    () => (detailTask ? tasks.find((t) => t.id === detailTask.id) ?? null : null),
    [detailTask, tasks]
  );

  const activeTasks = useMemo(
    () => tasks.filter((t) => t.status !== "完了" && t.status !== "中止"),
    [tasks]
  );
  const currentTask = activeTasks[Math.min(focusIndex, activeTasks.length - 1)];

  const showOnboarding =
    forceOnboarding ||
    (aiEnabled && !onboardingDone && !loading && tasks.length === 0);

  function openChat(kind: AIKind, autoStart?: string) {
    setChatConfig({ kind, autoStart });
  }

  function openAdd() {
    setEditing(undefined);
    setFormInitial(undefined);
    setFormOpen(true);
  }
  function openEditFull(task: Task) {
    setDetailTask(null);
    setEditing(task);
    setFormInitial(undefined);
    setFormOpen(true);
  }
  function openPrefilled(initial: Partial<TaskInput>) {
    setEditing(undefined);
    setFormInitial(initial);
    setFormOpen(true);
    setChatConfig(null);
  }

  async function handleSubmit(input: TaskInput) {
    if (editing) await updateTask(editing.id, input);
    else await createTask(input);
  }

  async function handleDelete(task: Task) {
    if (!confirm(`「${task.title}」を削除しますか?`)) return;
    await deleteTask(task.id);
    setDetailTask(null);
  }

  async function handleComplete(task: Task) {
    await updateTask(task.id, { status: "完了" });
    setFocusIndex(0);
  }
  async function handleExtend(task: Task) {
    await updateTask(task.id, {
      deadline: new Date(task.deadline.toMillis() + 10 * 60 * 1000),
    });
  }
  async function handleMoveToBuffer(task: Task) {
    await updateTask(task.id, { isBuffer: true });
  }
  function handleNext() {
    setFocusIndex((i) => (i + 1) % Math.max(1, activeTasks.length));
  }

  function completeOnboarding() {
    setOnboardingCompleted(true);
    setOnboardingDone(true);
    setForceOnboarding(false);
  }
  function decompose(task: Task) {
    setDetailTask(null);
    openChat(
      "task_decomposition",
      `次のタスクをサブタスクに分解して提案して: 「${task.title}」${task.description ? ` — ${task.description}` : ""}`
    );
  }

  if (showOnboarding) {
    return (
      <Onboarding
        onComplete={completeOnboarding}
        onSkip={completeOnboarding}
        onEditTask={openPrefilled}
      />
    );
  }

  return (
    <div className="relative mx-auto flex min-h-dvh max-w-md flex-col">
      {!isFirebaseConfigured && (
        <div className="bg-[#facc15]/15 px-4 py-2 text-center text-xs text-[#facc15]">
          Firebase 未設定です。<code>.env.local</code> に設定するとデータが保存されます。
        </div>
      )}
      {error && (
        <div className="bg-[#f43f5e]/15 px-4 py-2 text-center text-xs text-[#f43f5e]">{error}</div>
      )}

      <main className="flex flex-1 flex-col pb-2">
        {loading ? (
          <div className="flex flex-1 items-center justify-center text-white/40">読み込み中…</div>
        ) : tab === "focus" ? (
          activeTasks.length === 0 ? (
            <EmptyState onAdd={openAdd} aiEnabled={aiEnabled} onAskAI={() => openChat("chat")} />
          ) : (
            <FocusMode
              key={currentTask.id}
              task={currentTask}
              onComplete={handleComplete}
              onExtend={handleExtend}
              onNext={handleNext}
              onMoveToBuffer={handleMoveToBuffer}
              hasNext={activeTasks.length > 1}
            />
          )
        ) : tab === "timeline" ? (
          <Timeline
            tasks={tasks}
            onSelect={setDetailTask}
            onAdd={openAdd}
            onAskAI={() => openChat("chat")}
            aiEnabled={aiEnabled}
          />
        ) : tab === "list" ? (
          tasks.length === 0 ? (
            <EmptyState onAdd={openAdd} aiEnabled={aiEnabled} onAskAI={() => openChat("chat")} />
          ) : (
            <TaskList tasks={tasks} onSelect={setDetailTask} onDelete={handleDelete} onAdd={openAdd} />
          )
        ) : tab === "progress" ? (
          <Progress tasks={tasks} projects={projects} />
        ) : (
          <Settings
            tasks={tasks}
            projects={projects}
            aiAvailable={aiAvailable === true}
            openChat={openChat}
            onRelaunchOnboarding={() => setForceOnboarding(true)}
          />
        )}
      </main>

      {aiEnabled && (tab === "focus" || tab === "list") && (
        <button
          onClick={() => openChat("chat")}
          className="absolute bottom-20 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#38bdf8] to-[#a855f7] text-2xl shadow-lg shadow-[#a855f7]/30"
          aria-label="AIに相談"
        >
          🤖
        </button>
      )}

      <BottomTabs active={tab} onChange={setTab} />

      {formOpen && (
        <TaskForm task={editing} initial={formInitial} onSubmit={handleSubmit} onClose={() => setFormOpen(false)} />
      )}

      {liveDetailTask && (
        <TaskDetail
          task={liveDetailTask}
          onClose={() => setDetailTask(null)}
          onEditFull={openEditFull}
          onDelete={handleDelete}
          onDecompose={decompose}
        />
      )}

      {chatConfig && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center sm:p-4"
          onClick={() => setChatConfig(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-[85dvh] w-full max-w-md flex-col rounded-t-2xl border border-[#232838] bg-[#05060a] sm:h-[80dvh] sm:rounded-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#232838] px-4 py-3">
              <span className="text-sm font-bold">🤖 AIに相談</span>
              <button
                onClick={() => setChatConfig(null)}
                className="text-white/40 hover:text-white/80"
                aria-label="閉じる"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <AIChat
                kind={chatConfig.kind}
                autoStartMessage={chatConfig.autoStart}
                onEditTask={openPrefilled}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
