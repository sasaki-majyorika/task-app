"use client";

import { AIChat } from "./AIChat";
import type { TaskInput } from "@/lib/types";

interface Props {
  onComplete: () => void;
  onSkip: () => void;
  onEditTask: (initial: Partial<TaskInput>) => void;
}

/** 初回起動のAI対話オンボーディング(要件 §4-1)。 */
export function Onboarding({ onComplete, onSkip, onEditTask }: Props) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="border-b border-[#232838] px-5 py-4">
        <p className="text-xs uppercase tracking-widest text-[#a855f7]">
          はじめまして
        </p>
        <h1 className="mt-1 text-xl font-bold">何を追い込む?</h1>
        <p className="mt-1 text-xs text-white/50">
          AIと話しながら、最初のプロジェクトとタスクを作りましょう。
        </p>
      </header>

      <div className="flex-1 overflow-hidden">
        <AIChat
          kind="onboarding"
          onEditTask={onEditTask}
          autoStartMessage="オンボーディングを始めます。最初の質問をお願いします。"
        />
      </div>

      <footer className="flex gap-3 border-t border-[#232838] p-3">
        <button
          onClick={onSkip}
          className="flex-1 rounded-lg border border-[#232838] py-2.5 text-sm text-white/60"
        >
          スキップ
        </button>
        <button
          onClick={onComplete}
          className="flex-1 rounded-lg bg-gradient-to-r from-[#38bdf8] to-[#a855f7] py-2.5 text-sm font-bold text-black"
        >
          集中モードへ →
        </button>
      </footer>
    </div>
  );
}
