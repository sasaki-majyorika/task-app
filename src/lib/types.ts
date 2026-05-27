import type { Timestamp } from "firebase/firestore";

// --- 列挙的な型 (要件定義書 §6 に準拠) ---

export type TaskStatus = "未着手" | "進行中" | "完了" | "延期" | "中止";
export type TaskPriority = "高" | "中" | "低";
export type TaskImportance = "超重要" | "重要" | "通常";

export interface Subtask {
  id: string;
  title: string;
  isCompleted: boolean;
  completedAt?: Timestamp | null;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  projectId: string;
  startTime: Timestamp;
  deadline: Timestamp;
  estimatedMinutes: number;
  actualMinutes?: number;
  status: TaskStatus;
  priority: TaskPriority;
  importance?: TaskImportance;
  subtasks: Subtask[];
  memo?: string;
  isBuffer: boolean;
  isAIGenerated: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  color: string;
  isActive: boolean;
  createdAt: Timestamp;
}

// --- テンプレート(要件 §4-7, §6)。初期データは持たない。 ---

export interface ProjectTemplate {
  name: string;
  description?: string;
  color: string;
}

export interface TaskTemplate {
  title: string;
  description?: string;
  estimatedMinutes: number;
  priority: TaskPriority;
  importance?: TaskImportance;
}

export interface Template {
  id: string;
  name: string;
  description?: string;
  projects: ProjectTemplate[];
  tasks: TaskTemplate[];
  isAIGenerated: boolean;
  createdAt: Timestamp;
}

// --- フォーム入力用 (Timestamp ではなく Date / number で受け取る) ---

export interface TaskInput {
  title: string;
  description?: string;
  projectId: string;
  startTime: Date;
  deadline: Date;
  estimatedMinutes: number;
  status: TaskStatus;
  priority: TaskPriority;
  importance?: TaskImportance;
  isBuffer: boolean;
}

// --- 危険度ゲージ (要件定義書 §7) ---

export type DangerLevel = "余裕" | "注意" | "危険" | "限界";

export interface DangerState {
  level: DangerLevel;
  /** 残り時間の割合 (0〜1)。startTime→deadline を基準に算出。 */
  remainingRatio: number;
  /** 残りミリ秒 (締切超過時は負値)。 */
  remainingMs: number;
  /** Tailwind 用のアクセントカラー識別子。 */
  color: "blue" | "yellow" | "red";
  /** 限界レベルでの点滅演出を有効にするか。 */
  blink: boolean;
}
