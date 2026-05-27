import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";
import { createProject, pickColor } from "./projects";
import { createTask } from "./tasks";
import type {
  Project,
  Task,
  Template,
  ProjectTemplate,
  TaskTemplate,
} from "./types";

const COLLECTION = "templates";

function requireDb() {
  if (!db) {
    throw new Error(
      "Firestore が初期化されていません。.env.local に Firebase 設定を記入してください。"
    );
  }
  return db;
}

/** templates コレクションを購読する(初期データなし)。 */
export function subscribeTemplates(
  onChange: (templates: Template[]) => void,
  onError: (err: Error) => void
): () => void {
  if (!db) {
    onChange([]);
    return () => {};
  }
  const q = query(collection(db, COLLECTION), orderBy("createdAt", "desc"));
  return onSnapshot(
    q,
    (snap) => onChange(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Template)),
    (err) => onError(err)
  );
}

export async function createTemplate(input: {
  name: string;
  description?: string;
  projects: ProjectTemplate[];
  tasks: TaskTemplate[];
  isAIGenerated?: boolean;
}): Promise<string> {
  const database = requireDb();
  const ref = await addDoc(collection(database, COLLECTION), {
    name: input.name,
    description: input.description ?? "",
    projects: input.projects,
    tasks: input.tasks,
    isAIGenerated: input.isAIGenerated ?? false,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function deleteTemplate(id: string): Promise<void> {
  const database = requireDb();
  await deleteDoc(doc(database, COLLECTION, id));
}

/** 現在のプロジェクト・タスクからテンプレートを切り出す。 */
export function snapshotToTemplate(
  projects: Project[],
  tasks: Task[]
): { projects: ProjectTemplate[]; tasks: TaskTemplate[] } {
  return {
    projects: projects.map((p) => ({
      name: p.name,
      description: p.description,
      color: p.color,
    })),
    tasks: tasks.map((t) => ({
      title: t.title,
      description: t.description,
      estimatedMinutes: t.estimatedMinutes,
      priority: t.priority,
      importance: t.importance,
    })),
  };
}

/**
 * テンプレートを複製して実データを生成する。
 * プロジェクトを作成し、タスクはそのプロジェクトに割り当てる。
 * 締切は「今から estimatedMinutes 後」を目安に置く(後でユーザーが調整)。
 */
export async function applyTemplate(tpl: Template): Promise<void> {
  let projectId = "";
  for (let i = 0; i < tpl.projects.length; i++) {
    const p = tpl.projects[i];
    const id = await createProject({
      name: p.name,
      description: p.description,
      color: p.color || pickColor(i),
    });
    if (!projectId) projectId = id; // 最初のプロジェクトにタスクを紐づける
  }
  const now = Date.now();
  for (const t of tpl.tasks) {
    const minutes = t.estimatedMinutes || 60;
    await createTask({
      title: t.title,
      description: t.description ?? "",
      projectId,
      startTime: new Date(now),
      deadline: new Date(now + minutes * 60 * 1000),
      estimatedMinutes: minutes,
      status: "未着手",
      priority: t.priority,
      importance: t.importance ?? "通常",
      isBuffer: false,
    });
  }
}
