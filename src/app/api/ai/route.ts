import Anthropic from "@anthropic-ai/sdk";
import type { AIKind, ChatMessage, Proposals } from "@/lib/ai-types";

// Claude API はサーバ側でのみ実行する。APIキーは NEXT_PUBLIC_ を付けず、
// ブラウザには絶対に渡さない(要件 §5-3, §10)。
export const runtime = "nodejs";

// 要件で「最新のClaude(Sonnet系)」と指定されているため Sonnet を使用。
const MODEL = "claude-sonnet-4-6";

const BASE_SYSTEM = `あなたは「短距離走型タスクOS」のAIアシスタントです。
このアプリは、締切ギリギリの爆発力を最大化したいユーザーのためのタスク管理ツールです。

# あなたの役割
- あなたは「提案役」、ユーザーは「採用役」です。
- あなたが勝手にデータを書き換えることはありません。必ずユーザーの承認を挟みます。
- ただし提案は積極的に、具体的に、待たせずに行ってください。
- 日本語で、短く熱量のある言葉で話します。

# 提案の出し方
- ユーザーにプロジェクトやタスクを提案するときは、必ず propose ツールを呼んでください。
- propose ツールに渡した内容がカードとしてユーザーに提示され、採用/却下されます。
- タスクは「短距離走」で終えられる粒度(数十分〜数時間)に分解してください。
- 会話の返答テキストでは提案内容を長々と列挙せず、要点と意図だけを伝えてください(詳細はカードに出ます)。`;

const KIND_SYSTEM: Record<AIKind, string> = {
  onboarding: `# 今回のモード: オンボーディング対話
初めて使うユーザーです。中身は空っぽです。次の順で1問ずつ短く質問し、答えを踏まえて提案してください。
1. 何を追い込みたい?(プロジェクト名)
2. 今週の目標は?
3. いつまでに?
4. 具体的なタスクに分解する?
ある程度情報が集まったら propose でプロジェクト1件と最初のタスク数件を提案してください。`,
  chat: `# 今回のモード: 相談チャット
ユーザーの状況を聞き、必要に応じて propose でタスクやプロジェクトを提案してください。`,
  task_decomposition: `# 今回のモード: タスク分解
ユーザーのラフな入力を、実行可能なサブタスク群に分解し propose の tasks として提案してください。`,
  project_proposal: `# 今回のモード: プロジェクト提案
ユーザーがやりたい活動を、プロジェクト構造(プロジェクト+初期タスク)として propose で提案してください。`,
};

const PROPOSE_TOOL: Anthropic.Tool = {
  name: "propose",
  description:
    "ユーザーに採用してもらうためのプロジェクト/タスク候補を提示する。提案があるときは必ず呼ぶ。",
  input_schema: {
    type: "object",
    properties: {
      projects: {
        type: "array",
        description: "提案するプロジェクト候補",
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            description: { type: "string" },
            color: { type: "string", description: "#RRGGBB 形式の色(任意)" },
          },
          required: ["name"],
        },
      },
      tasks: {
        type: "array",
        description: "提案するタスク候補",
        items: {
          type: "object",
          properties: {
            title: { type: "string" },
            description: { type: "string" },
            estimatedMinutes: { type: "number" },
            priority: { type: "string", enum: ["高", "中", "低"] },
            importance: { type: "string", enum: ["超重要", "重要", "通常"] },
            deadlineInHours: {
              type: "number",
              description: "今から何時間後を締切の目安にするか",
            },
          },
          required: ["title"],
        },
      },
    },
    required: [],
  },
};

interface RequestBody {
  kind: AIKind;
  messages: ChatMessage[];
}

export async function POST(req: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "AI機能は未設定です。.env.local に ANTHROPIC_API_KEY を設定してください。" },
      { status: 503 }
    );
  }

  let body: RequestBody;
  try {
    body = (await req.json()) as RequestBody;
  } catch {
    return Response.json({ error: "リクエストが不正です。" }, { status: 400 });
  }
  const { kind, messages } = body;
  if (!kind || !Array.isArray(messages) || messages.length === 0) {
    return Response.json({ error: "kind と messages は必須です。" }, { status: 400 });
  }

  const client = new Anthropic({ apiKey });
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) =>
        controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));

      try {
        const ai = client.messages.stream({
          model: MODEL,
          max_tokens: 2048,
          // チャット用途のため思考はオフにして低レイテンシ・安価に。
          thinking: { type: "disabled" },
          output_config: { effort: "low" },
          // システムプロンプトは固定なのでキャッシュ対象にする(プレフィックス一致)。
          system: [
            {
              type: "text",
              text: `${BASE_SYSTEM}\n\n${KIND_SYSTEM[kind]}`,
              cache_control: { type: "ephemeral" },
            },
          ],
          tools: [PROPOSE_TOOL],
          messages: messages.map((m) => ({ role: m.role, content: m.content })),
        });

        ai.on("text", (delta) => send({ type: "text", value: delta }));

        const final = await ai.finalMessage();

        // propose ツール呼び出しを集約して提案として返す。
        const proposals: Proposals = { projects: [], tasks: [] };
        for (const block of final.content) {
          if (block.type === "tool_use" && block.name === "propose") {
            const input = block.input as Partial<Proposals>;
            if (Array.isArray(input.projects)) proposals.projects.push(...input.projects);
            if (Array.isArray(input.tasks)) proposals.tasks.push(...input.tasks);
          }
        }
        if (proposals.projects.length || proposals.tasks.length) {
          send({ type: "proposals", value: proposals });
        }
        send({ type: "done" });
      } catch (err) {
        const message =
          err instanceof Anthropic.APIError
            ? `AI呼び出しに失敗しました (${err.status}): ${err.message}`
            : err instanceof Error
              ? err.message
              : "AI呼び出しに失敗しました。";
        send({ type: "error", value: message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

// AI機能が有効か(キーが設定済みか)をクライアントが確認するための軽量エンドポイント。
export async function GET() {
  return Response.json({ enabled: Boolean(process.env.ANTHROPIC_API_KEY) });
}
