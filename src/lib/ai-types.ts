// AI 対話で使う型。Firestore に依存しないのでクライアント/サーバ両方から import 可能。

export type AIKind =
  | "onboarding"
  | "chat"
  | "task_decomposition"
  | "project_proposal";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/** AI が提案するプロジェクトの雛形(ユーザーが採用するまで DB には入らない)。 */
export interface ProjectProposal {
  name: string;
  description?: string;
  /** カラーコード (#RRGGBB)。省略時はクライアントが既定色を割り当てる。 */
  color?: string;
}

/** AI が提案するタスクの雛形。締切は相対時間で受け取り、採用時に確定する。 */
export interface TaskProposal {
  title: string;
  description?: string;
  estimatedMinutes?: number;
  priority?: "高" | "中" | "低";
  importance?: "超重要" | "重要" | "通常";
  /** 今から何時間後を締切の目安にするか(採用時に編集可)。 */
  deadlineInHours?: number;
}

export interface Proposals {
  projects: ProjectProposal[];
  tasks: TaskProposal[];
}

// --- NDJSON ストリームのイベント。1行 = 1 JSON。 ---
export type AIStreamEvent =
  | { type: "text"; value: string }
  | { type: "proposals"; value: Proposals }
  | { type: "error"; value: string }
  | { type: "done" };
