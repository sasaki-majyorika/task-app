"use client";

import { useMemo } from "react";
import type { Project, Task } from "@/lib/types";

interface Props {
  tasks: Task[];
  projects: Project[];
}

/** 進捗ダッシュボード(要件 §4 下部タブ「進捗」)。 */
export function Progress({ tasks, projects }: Props) {
  const stats = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter((t) => t.status === "完了").length;
    const inProgress = tasks.filter((t) => t.status === "進行中").length;
    const pending = tasks.filter((t) => t.status === "未着手").length;
    const rate = total ? Math.round((done / total) * 100) : 0;
    return { total, done, inProgress, pending, rate };
  }, [tasks]);

  const perProject = useMemo(() => {
    return projects.map((p) => {
      const ts = tasks.filter((t) => t.projectId === p.id);
      const done = ts.filter((t) => t.status === "完了").length;
      return { project: p, total: ts.length, done };
    });
  }, [projects, tasks]);

  const unassigned = tasks.filter((t) => !t.projectId).length;

  return (
    <div className="flex flex-1 flex-col px-4 pt-4">
      <h2 className="mb-3 text-lg font-bold">進捗</h2>

      <div className="mb-4 rounded-2xl border border-[#232838] bg-[#0d0f17] p-4">
        <div className="mb-2 flex items-end justify-between">
          <span className="text-sm text-white/50">全体の完了率</span>
          <span className="text-3xl font-bold text-[#22c55e]">{stats.rate}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-[#232838]">
          <div
            className="h-full bg-gradient-to-r from-[#38bdf8] to-[#22c55e] transition-all"
            style={{ width: `${stats.rate}%` }}
          />
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2 text-center">
          {[
            { label: "全体", value: stats.total },
            { label: "完了", value: stats.done },
            { label: "進行中", value: stats.inProgress },
            { label: "未着手", value: stats.pending },
          ].map((s) => (
            <div key={s.label}>
              <p className="text-xl font-bold">{s.value}</p>
              <p className="text-xs text-white/40">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      <h3 className="mb-2 text-sm font-semibold text-white/70">プロジェクト別</h3>
      {perProject.length === 0 && unassigned === 0 ? (
        <p className="text-center text-sm text-white/40">データがありません。</p>
      ) : (
        <ul className="space-y-2">
          {perProject.map(({ project, total, done }) => (
            <li key={project.id} className="rounded-xl border border-[#232838] bg-[#0d0f17] p-3">
              <div className="mb-1 flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: project.color }} />
                <span className="flex-1 truncate text-sm">{project.name}</span>
                <span className="text-xs text-white/40">{done}/{total}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[#232838]">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${total ? Math.round((done / total) * 100) : 0}%`,
                    background: project.color,
                  }}
                />
              </div>
            </li>
          ))}
          {unassigned > 0 && (
            <li className="rounded-xl border border-[#232838] bg-[#0d0f17] p-3 text-sm text-white/50">
              プロジェクト未割り当て: {unassigned} 件
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
