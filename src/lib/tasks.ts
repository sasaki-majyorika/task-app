import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  Timestamp,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";
import type { Task, TaskInput, Subtask } from "./types";

const COLLECTION = "tasks";

function requireDb() {
  if (!db) {
    throw new Error(
      "Firestore が初期化されていません。.env.local に Firebase 設定を記入してください。"
    );
  }
  return db;
}

/**
 * tasks コレクションを deadline 昇順で購読する。
 * 初期データは投入しない (空の状態で起動する)。
 */
export function subscribeTasks(
  onChange: (tasks: Task[]) => void,
  onError: (err: Error) => void
): () => void {
  if (!db) {
    // 未設定なら空配列を返してアプリは起動させる。
    onChange([]);
    return () => {};
  }
  const q = query(collection(db, COLLECTION), orderBy("deadline", "asc"));
  return onSnapshot(
    q,
    (snap) => {
      const tasks = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Task);
      onChange(tasks);
    },
    (err) => onError(err)
  );
}

export async function createTask(
  input: TaskInput,
  opts: { isAIGenerated?: boolean } = {}
): Promise<string> {
  const database = requireDb();
  const ref = await addDoc(collection(database, COLLECTION), {
    title: input.title,
    description: input.description ?? "",
    projectId: input.projectId,
    startTime: Timestamp.fromDate(input.startTime),
    deadline: Timestamp.fromDate(input.deadline),
    estimatedMinutes: input.estimatedMinutes,
    status: input.status,
    priority: input.priority,
    importance: input.importance ?? "通常",
    subtasks: [],
    memo: "",
    isBuffer: input.isBuffer,
    isAIGenerated: opts.isAIGenerated ?? false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateTask(
  id: string,
  patch: Partial<TaskInput>
): Promise<void> {
  const database = requireDb();
  const data: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.title !== undefined) data.title = patch.title;
  if (patch.description !== undefined) data.description = patch.description;
  if (patch.projectId !== undefined) data.projectId = patch.projectId;
  if (patch.startTime !== undefined)
    data.startTime = Timestamp.fromDate(patch.startTime);
  if (patch.deadline !== undefined)
    data.deadline = Timestamp.fromDate(patch.deadline);
  if (patch.estimatedMinutes !== undefined)
    data.estimatedMinutes = patch.estimatedMinutes;
  if (patch.status !== undefined) data.status = patch.status;
  if (patch.priority !== undefined) data.priority = patch.priority;
  if (patch.importance !== undefined) data.importance = patch.importance;
  if (patch.isBuffer !== undefined) data.isBuffer = patch.isBuffer;
  await updateDoc(doc(database, COLLECTION, id), data);
}

export async function deleteTask(id: string): Promise<void> {
  const database = requireDb();
  await deleteDoc(doc(database, COLLECTION, id));
}

export async function setSubtasks(
  id: string,
  subtasks: Subtask[]
): Promise<void> {
  const database = requireDb();
  await updateDoc(doc(database, COLLECTION, id), {
    subtasks,
    updatedAt: serverTimestamp(),
  });
}

export async function setMemo(id: string, memo: string): Promise<void> {
  const database = requireDb();
  await updateDoc(doc(database, COLLECTION, id), {
    memo,
    updatedAt: serverTimestamp(),
  });
}

/** 新しいサブタスクを生成する(クライアント側でID採番)。 */
export function newSubtask(title: string): Subtask {
  return {
    id:
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    title,
    isCompleted: false,
    completedAt: null,
  };
}
