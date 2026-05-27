import type { AIKind, AIStreamEvent, ChatMessage, Proposals } from "./ai-types";

interface StreamCallbacks {
  onText: (delta: string) => void;
  onProposals: (proposals: Proposals) => void;
  onError: (message: string) => void;
  onDone: () => void;
}

/**
 * /api/ai を呼び、NDJSON ストリームを行単位でパースしてコールバックする。
 */
export async function streamAI(
  kind: AIKind,
  messages: ChatMessage[],
  cb: StreamCallbacks,
  signal?: AbortSignal
): Promise<void> {
  let res: Response;
  try {
    res = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, messages }),
      signal,
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") return;
    cb.onError("ネットワークエラーが発生しました。");
    return;
  }

  if (!res.ok || !res.body) {
    try {
      const data = await res.json();
      cb.onError(data.error ?? `エラー (${res.status})`);
    } catch {
      cb.onError(`エラー (${res.status})`);
    }
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const handleLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let event: AIStreamEvent;
    try {
      event = JSON.parse(trimmed) as AIStreamEvent;
    } catch {
      return;
    }
    switch (event.type) {
      case "text":
        cb.onText(event.value);
        break;
      case "proposals":
        cb.onProposals(event.value);
        break;
      case "error":
        cb.onError(event.value);
        break;
      case "done":
        cb.onDone();
        break;
    }
  };

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let idx: number;
      while ((idx = buffer.indexOf("\n")) >= 0) {
        handleLine(buffer.slice(0, idx));
        buffer = buffer.slice(idx + 1);
      }
    }
    if (buffer.trim()) handleLine(buffer);
  } catch (e) {
    if ((e as Error).name !== "AbortError") {
      cb.onError("ストリームの読み込み中にエラーが発生しました。");
    }
  }
}

/** AI機能が有効か(サーバ側でAPIキーが設定済みか)を確認する。 */
export async function checkAIEnabled(): Promise<boolean> {
  try {
    const res = await fetch("/api/ai", { method: "GET" });
    if (!res.ok) return false;
    const data = (await res.json()) as { enabled: boolean };
    return data.enabled;
  } catch {
    return false;
  }
}
