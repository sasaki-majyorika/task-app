import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";
import type { Project } from "./types";

const COLLECTION = "projects";

// ネオン調のデフォルトパレット(プロジェクト作成時に色を割り当てる)。
const PALETTE = ["#38bdf8", "#a855f7", "#facc15", "#f43f5e", "#22c55e", "#fb923c"];

export function pickColor(index: number): string {
  return PALETTE[index % PALETTE.length];
}

function requireDb() {
  if (!db) {
    throw new Error(
      "Firestore が初期化されていません。.env.local に Firebase 設定を記入してください。"
    );
  }
  return db;
}

/** projects コレクションを作成日昇順で購読する(初期データなし)。 */
export function subscribeProjects(
  onChange: (projects: Project[]) => void,
  onError: (err: Error) => void
): () => void {
  if (!db) {
    onChange([]);
    return () => {};
  }
  const q = query(collection(db, COLLECTION), orderBy("createdAt", "asc"));
  return onSnapshot(
    q,
    (snap) => {
      onChange(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Project));
    },
    (err) => onError(err)
  );
}

export async function createProject(input: {
  name: string;
  description?: string;
  color: string;
}): Promise<string> {
  const database = requireDb();
  const ref = await addDoc(collection(database, COLLECTION), {
    name: input.name,
    description: input.description ?? "",
    color: input.color,
    isActive: true,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateProject(
  id: string,
  patch: Partial<Pick<Project, "name" | "description" | "color" | "isActive">>
): Promise<void> {
  const database = requireDb();
  await updateDoc(doc(database, COLLECTION, id), patch);
}

export async function deleteProject(id: string): Promise<void> {
  const database = requireDb();
  await deleteDoc(doc(database, COLLECTION, id));
}
