"use client";

import { useEffect, useRef, useState } from "react";
import { streamAI } from "@/lib/ai-client";
import { createTask } from "@/lib/tasks";
import { createProject, pickColor } from "@/lib/projects";
import type {
  AIKind,
  ChatMessage,
  ProjectProposal,
  TaskProposal,
} from "@/lib/ai-types";
import type { TaskInput } from "@/lib/types";

let uid = 0;
const nextId = () => `${Date.now()}-${uid++}`;

type ProjectCard = ProjectProposal & { _id: string };
type TaskCard = TaskProposal & { _id: string };

interface Props {
  kind: AIKind;
  /** 「編集して採用」時に呼ばれる。親が TaskForm を初期値付きで開く。 */
  onEditTask: (initial: Partial<TaskInput>) => void;
  /** マウント時に自動送信する最初のユーザー発話(オンボーディング用)。 */
  autoStartMessage?: string;
  /** 何かを採用したときに通知(オンボーディングの進捗判定など)。 */
  onAdopted?: () => void;
}

export function AIChat({ kind, onEditTask, autoStartMessage, onAdopted }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streaming, setStreaming] = useState("");
  const [projectCards, setProjectCards] = useState<ProjectCard[]>([]);
  const [taskCards, setTaskCards] = useState<TaskCard[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // タスク採用時に割り当てるプロジェクト(直近で採用したものを使う)。
  const adoptedProjectId = useRef<string>("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef(false);

  async function runTurn(history: ChatMessage[]) {
    setBusy(true);
    setError(null);
    setStreaming("");
    let acc = "";
    await streamAI(kind, history, {
      onText: (delta) => {
        acc += delta;
        setStreaming(acc);
      },
      onProposals: (p) => {
        setProjectCards((prev) => [
          ...prev,
          ...p.projects.map((x) => ({ ...x, _id: nextId() })),
        ]);
        setTaskCards((prev) => [
          ...prev,
          ...p.tasks.map((x) => ({ ...x, _id: nextId() })),
        ]);
      },
      onError: (msg) => setError(msg),
      onDone: () => {
        if (acc.trim()) {
          setMessages((prev) => [...prev, { role: "assistant", content: acc }]);
        }
        setStreaming("");
        setBusy(false);
      },
    });
    // onDone が来ずに終わった場合の保険。
    setBusy(false);
  }

  function submit(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    const userMsg: ChatMessage = { role: "user", content: trimmed };
    const history = [...messages, userMsg];
    setMessages(history);
    setInput("");
    void runTurn(history);
  }

  // オンボーディング: マウント時に最初の質問を引き出す。
  useEffect(() => {
    if (autoStartMessage && !startedRef.current) {
      startedRef.current = true;
      const userMsg: ChatMessage = { role: "user", content: autoStartMessage };
      setMessages([userMsg]);
      void runTurn([userMsg]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, streaming, projectCards, taskCards]);

  async function adoptProject(card: ProjectCard) {
    try {
      const id = await createProject({
        name: card.name,
        description: card.description,
        color: card.color || pickColor(projectCards.length),
      });
      adoptedProjectId.current = id;
      setProjectCards((prev) => prev.filter((c) => c._id !== card._id));
      onAdopted?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : "採用に失敗しました。");
    }
  }

  function taskInputFromCard(card: TaskCard): TaskInput {
    const start = new Date();
    const hours = card.deadlineInHours ?? 1;
    return {
      title: card.title,
      description: card.description ?? "",
      projectId: adoptedProjectId.current,
      startTime: start,
      deadline: new Date(start.getTime() + hours * 3600 * 1000),
      estimatedMinutes: card.estimatedMinutes ?? 60,
      status: "未着手",
      priority: card.priority ?? "中",
      importance: card.importance ?? "通常",
      isBuffer: false,
    };
  }

  async function adoptTask(card: TaskCard) {
    try {
      await createTask(taskInputFromCard(card), { isAIGenerated: true });
      setTaskCards((prev) => prev.filter((c) => c._id !== card._id));
      onAdopted?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : "採用に失敗しました。");
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {messages.length === 0 && !streaming && !busy && (
          <p className="mt-8 text-center text-sm text-white/40">
            🤖 状況を教えてください。タスクやプロジェクトを一緒に組み立てます。
          </p>
        )}

        {messages.map((m, i) => (
          <Bubble key={i} role={m.role} text={m.content} />
        ))}
        {streaming && <Bubble role="assistant" text={streaming} />}
        {busy && !streaming && (
          <p className="text-xs text-white/30">考え中…</p>
        )}

        {(projectCards.length > 0 || taskCards.length > 0) && (
          <div className="space-y-2 pt-1">
            {projectCards.map((c) => (
              <div
                key={c._id}
                className="rounded-xl border border-[#a855f7]/40 bg-[#a855f7]/10 p-3"
              >
                <div className="mb-1 flex items-center gap-2">
                  <span className="text-xs font-bold text-[#a855f7]">プロジェクト案</span>
                </div>
                <p className="text-sm font-semibold">{c.name}</p>
                {c.description && (
                  <p className="mt-0.5 text-xs text-white/50">{c.description}</p>
                )}
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => adoptProject(c)}
                    className="rounded-lg bg-[#a855f7] px-3 py-1 text-xs font-bold text-black"
                  >
                    採用
                  </button>
                  <button
                    onClick={() =>
                      setProjectCards((prev) => prev.filter((x) => x._id !== c._id))
                    }
                    className="rounded-lg border border-[#232838] px-3 py-1 text-xs text-white/60"
                  >
                    却下
                  </button>
                </div>
              </div>
            ))}

            {taskCards.map((c) => (
              <div
                key={c._id}
                className="rounded-xl border border-[#38bdf8]/40 bg-[#38bdf8]/10 p-3"
              >
                <div className="mb-1 flex items-center gap-2">
                  <span className="text-xs font-bold text-[#38bdf8]">タスク案</span>
                  {c.estimatedMinutes && (
                    <span className="text-xs text-white/40">約{c.estimatedMinutes}分</span>
                  )}
                </div>
                <p className="text-sm font-semibold">{c.title}</p>
                {c.description && (
                  <p className="mt-0.5 text-xs text-white/50">{c.description}</p>
                )}
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    onClick={() => adoptTask(c)}
                    className="rounded-lg bg-[#38bdf8] px-3 py-1 text-xs font-bold text-black"
                  >
                    採用
                  </button>
                  <button
                    onClick={() => {
                      onEditTask(taskInputFromCard(c));
                      setTaskCards((prev) => prev.filter((x) => x._id !== c._id));
                    }}
                    className="rounded-lg border border-[#38bdf8]/40 px-3 py-1 text-xs text-[#38bdf8]"
                  >
                    編集して採用
                  </button>
                  <button
                    onClick={() =>
                      setTaskCards((prev) => prev.filter((x) => x._id !== c._id))
                    }
                    className="rounded-lg border border-[#232838] px-3 py-1 text-xs text-white/60"
                  >
                    却下
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {error && <p className="text-sm text-[#f43f5e]">{error}</p>}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(input);
        }}
        className="flex gap-2 border-t border-[#232838] p-3"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="メッセージを入力…"
          className="flex-1 rounded-lg border border-[#232838] bg-[#141826] px-3 py-2 text-sm focus:border-[#38bdf8] focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="rounded-lg bg-gradient-to-r from-[#38bdf8] to-[#a855f7] px-4 py-2 text-sm font-bold text-black disabled:opacity-40"
        >
          送信
        </button>
      </form>
    </div>
  );
}

function Bubble({ role, text }: { role: "user" | "assistant"; text: string }) {
  const isUser = role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${
          isUser
            ? "bg-[#38bdf8] text-black"
            : "border border-[#232838] bg-[#0d0f17] text-white/90"
        }`}
      >
        {text}
      </div>
    </div>
  );
}
