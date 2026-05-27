// オンボーディング完了フラグ。MVP では端末ローカルに保持する。
// (要件 §6 の settings.isOnboardingCompleted は Firestore 設定実装時=フェーズ3で移行予定)
const KEY = "taskos.onboardingCompleted";

export function isOnboardingCompleted(): boolean {
  if (typeof window === "undefined") return true; // SSR 中は判定しない
  return window.localStorage.getItem(KEY) === "1";
}

export function setOnboardingCompleted(done: boolean): void {
  if (typeof window === "undefined") return;
  if (done) window.localStorage.setItem(KEY, "1");
  else window.localStorage.removeItem(KEY);
}
