"use client";

import { useEffect } from "react";

/** Service Worker を登録して PWA としてインストール可能にする。 */
export function PWA() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // 登録失敗は致命的ではないので無視。
    });
  }, []);
  return null;
}
