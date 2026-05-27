import type { DangerState, Task } from "./types";

/**
 * 危険度ゲージの状態を算出する (要件定義書 §7)。
 *
 * | 残り時間   | レベル | 色          | 点滅 |
 * |-----------|-------|-------------|------|
 * | 100%〜50% | 余裕   | 青          | -    |
 * | 49%〜25%  | 注意   | 黄          | -    |
 * | 24%〜10%  | 危険   | 赤          | -    |
 * | 9%〜0%    | 限界   | 赤(点滅)   | あり |
 *
 * 残り割合は startTime→deadline の区間を基準にする。startTime がまだ
 * 来ていない場合は満タン(1)、deadline を過ぎたら 0 にクランプする。
 */
export function computeDanger(
  startMs: number,
  deadlineMs: number,
  nowMs: number
): DangerState {
  const total = deadlineMs - startMs;
  const remainingMs = deadlineMs - nowMs;

  let remainingRatio: number;
  if (total <= 0) {
    // 区間が無い/不正なら締切到達でのみ判定。
    remainingRatio = remainingMs > 0 ? 1 : 0;
  } else {
    remainingRatio = Math.min(1, Math.max(0, remainingMs / total));
  }

  if (remainingRatio >= 0.5) {
    return { level: "余裕", remainingRatio, remainingMs, color: "blue", blink: false };
  }
  if (remainingRatio >= 0.25) {
    return { level: "注意", remainingRatio, remainingMs, color: "yellow", blink: false };
  }
  if (remainingRatio >= 0.1) {
    return { level: "危険", remainingRatio, remainingMs, color: "red", blink: false };
  }
  return { level: "限界", remainingRatio, remainingMs, color: "red", blink: true };
}

export function dangerForTask(task: Task, nowMs: number): DangerState {
  return computeDanger(
    task.startTime.toMillis(),
    task.deadline.toMillis(),
    nowMs
  );
}

/** 残りミリ秒を "HH:MM:SS" / "MM:SS" 形式に整形する。超過時は先頭に "-"。 */
export function formatCountdown(remainingMs: number): string {
  const overdue = remainingMs < 0;
  const abs = Math.abs(remainingMs);
  const totalSec = Math.floor(abs / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  const body = h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  return overdue ? `-${body}` : body;
}
