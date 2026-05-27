"use client";

interface Props {
  onAdd: () => void;
  aiEnabled: boolean;
  onAskAI: () => void;
}

/** タスク 0 個のときの表示(要件 §4-2)。 */
export function EmptyState({ onAdd, aiEnabled, onAskAI }: Props) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
      <div className="mb-6 text-6xl">🎯</div>
      <h2 className="mb-2 text-xl font-bold">タスクがありません</h2>
      <p className="mb-8 max-w-xs text-sm text-white/50">
        追い込みたいことを 1 つ追加して、ラストスパートを始めましょう。
      </p>
      {aiEnabled && (
        <button
          onClick={onAskAI}
          className="mb-3 rounded-xl bg-gradient-to-r from-[#38bdf8] to-[#a855f7] px-8 py-3 font-bold text-black"
        >
          🤖 AIと対話して作る
        </button>
      )}
      <button
        onClick={onAdd}
        className={
          aiEnabled
            ? "rounded-xl border border-[#232838] px-8 py-3 text-sm text-white/80"
            : "rounded-xl bg-gradient-to-r from-[#38bdf8] to-[#a855f7] px-8 py-3 font-bold text-black"
        }
      >
        ＋ タスクを手動で追加
      </button>
    </div>
  );
}
