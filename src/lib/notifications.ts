import { loadSettings } from "./settings";

/** 通知が利用可能で許可されているか。 */
export function canNotify(): boolean {
  return (
    typeof window !== "undefined" &&
    "Notification" in window &&
    Notification.permission === "granted" &&
    loadSettings().notificationsEnabled
  );
}

/** 追い込みモード突入などの通知を出す(許可・設定がある場合のみ)。 */
export function notify(title: string, body: string): void {
  if (!canNotify()) return;
  try {
    new Notification(title, { body, icon: "/icon.svg" });
  } catch {
    // 通知に失敗しても致命的ではないので無視。
  }
}
