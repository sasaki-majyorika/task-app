// アプリ設定。MVP では端末ローカル(localStorage)に保持する。
// (要件 §6 の settings コレクションへの移行はマルチデバイス同期が必要になった段階で行う)

export interface AppSettings {
  bufferRatio: number; // 0.33
  focusMinutes: number; // 25
  breakMinutes: number; // 15
  notificationsEnabled: boolean;
  notificationSound: boolean;
  /** AI機能をUI上で使うか(サーバにキーがあっても個人設定でオフにできる)。 */
  aiEnabled: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  bufferRatio: 0.33,
  focusMinutes: 25,
  breakMinutes: 15,
  notificationsEnabled: true,
  notificationSound: true,
  aiEnabled: true,
};

const KEY = "taskos.settings";

export function loadSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: AppSettings): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(s));
  // 同一タブ内の他コンポーネントへ通知。
  window.dispatchEvent(new CustomEvent("taskos:settings", { detail: s }));
}
