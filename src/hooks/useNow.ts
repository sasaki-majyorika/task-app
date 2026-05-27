"use client";

import { useEffect, useState } from "react";

/**
 * 指定間隔(ms)で現在時刻(ミリ秒)を更新するフック。
 * カウントダウン・危険度ゲージのリアルタイム更新に使う。
 */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
