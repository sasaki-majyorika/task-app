"use client";

export type TabKey = "focus" | "timeline" | "list" | "progress" | "settings";

const TABS: { key: TabKey; label: string; icon: string }[] = [
  { key: "focus", label: "集中", icon: "🎯" },
  { key: "timeline", label: "タイムライン", icon: "🕒" },
  { key: "list", label: "一覧", icon: "📋" },
  { key: "progress", label: "進捗", icon: "📈" },
  { key: "settings", label: "設定", icon: "⚙️" },
];

interface Props {
  active: TabKey;
  onChange: (key: TabKey) => void;
}

export function BottomTabs({ active, onChange }: Props) {
  return (
    <nav className="sticky bottom-0 z-40 grid grid-cols-5 border-t border-[#232838] bg-[#0d0f17]/95 backdrop-blur">
      {TABS.map((t) => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className={`flex flex-col items-center gap-0.5 py-2.5 text-[10px] ${
            active === t.key ? "text-[#38bdf8]" : "text-white/40"
          }`}
        >
          <span className="text-lg leading-none">{t.icon}</span>
          {t.label}
        </button>
      ))}
    </nav>
  );
}
