import { createProject } from "./projects";
import { createTask, setSubtasks, setMemo } from "./tasks";
import { createTemplate } from "./templates";
import type { Project, Task, Template } from "./types";

const VERSION = 1;

interface ExportProject {
  ref: string;
  name: string;
  description?: string;
  color: string;
  isActive: boolean;
}

interface ExportTask {
  projectRef: string;
  title: string;
  description?: string;
  startTime: string; // ISO
  deadline: string; // ISO
  estimatedMinutes: number;
  status: Task["status"];
  priority: Task["priority"];
  importance?: Task["importance"];
  subtasks: Task["subtasks"];
  memo?: string;
  isBuffer: boolean;
}

export interface ExportFile {
  version: number;
  exportedAt: string;
  projects: ExportProject[];
  tasks: ExportTask[];
  templates: Pick<
    Template,
    "name" | "description" | "projects" | "tasks" | "isAIGenerated"
  >[];
}

/** 現在のデータを移植可能な JSON オブジェクトに変換する。 */
export function buildExport(
  projects: Project[],
  tasks: Task[],
  templates: Template[]
): ExportFile {
  return {
    version: VERSION,
    exportedAt: new Date().toISOString(),
    projects: projects.map((p) => ({
      ref: p.id,
      name: p.name,
      description: p.description,
      color: p.color,
      isActive: p.isActive,
    })),
    tasks: tasks.map((t) => ({
      projectRef: t.projectId,
      title: t.title,
      description: t.description,
      startTime: t.startTime.toDate().toISOString(),
      deadline: t.deadline.toDate().toISOString(),
      estimatedMinutes: t.estimatedMinutes,
      status: t.status,
      priority: t.priority,
      importance: t.importance,
      subtasks: t.subtasks ?? [],
      memo: t.memo,
      isBuffer: t.isBuffer,
    })),
    templates: templates.map((tpl) => ({
      name: tpl.name,
      description: tpl.description,
      projects: tpl.projects,
      tasks: tpl.tasks,
      isAIGenerated: tpl.isAIGenerated,
    })),
  };
}

/**
 * エクスポートJSONを読み込み、新規ドキュメントとして取り込む。
 * 既存データは消さず追記する(プロジェクト参照は新IDへ張り替え)。
 */
export async function importData(data: ExportFile): Promise<void> {
  if (!data || typeof data !== "object" || !Array.isArray(data.tasks)) {
    throw new Error("インポートファイルの形式が正しくありません。");
  }

  const idMap = new Map<string, string>();
  for (const p of data.projects ?? []) {
    const newId = await createProject({
      name: p.name,
      description: p.description,
      color: p.color,
    });
    idMap.set(p.ref, newId);
  }

  for (const t of data.tasks) {
    const id = await createTask({
      title: t.title,
      description: t.description ?? "",
      projectId: idMap.get(t.projectRef) ?? "",
      startTime: new Date(t.startTime),
      deadline: new Date(t.deadline),
      estimatedMinutes: t.estimatedMinutes,
      status: t.status,
      priority: t.priority,
      importance: t.importance,
      isBuffer: t.isBuffer,
    });
    if (t.subtasks && t.subtasks.length) await setSubtasks(id, t.subtasks);
    if (t.memo) await setMemo(id, t.memo);
  }

  for (const tpl of data.templates ?? []) {
    await createTemplate({
      name: tpl.name,
      description: tpl.description,
      projects: tpl.projects,
      tasks: tpl.tasks,
      isAIGenerated: tpl.isAIGenerated,
    });
  }
}

/** ブラウザでJSONファイルをダウンロードさせる。 */
export function downloadJson(filename: string, obj: unknown): void {
  const blob = new Blob([JSON.stringify(obj, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
