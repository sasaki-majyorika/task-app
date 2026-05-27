# 追い込みタスクOS

締切ギリギリの爆発力を最大化する、AI対話型のタスクOS。
**中身は空っぽで起動**し、プロジェクトやタスクは利用者自身(将来的にはAI対話)が追加していく設計です。コードに個人データは一切含めません。

> ツール = 仕組み(このリポジトリ) / データ = 中身(各自の Firestore)

詳しい仕様は [`REQUIREMENTS_v2.md`](./REQUIREMENTS_v2.md) を参照してください。

## 実装状況

- ✅ **フェーズ1 (MVP)**: 空起動 / 集中モード / タスクCRUD(手動) / 締切カウントダウン / 危険度ゲージ / ダークモードUI
- ✅ **フェーズ2 (AI対話)**: Claude API接続(API Route経由) / オンボーディング対話 / AIタスク分解・提案 / AIチャットUI / 提案カードの採用・却下・編集して採用
- ✅ **フェーズ3 (全画面)**: タイムライン / タスク詳細(サブタスク・メモ) / 追い込みモード(締切30分前で自動発動) / プロジェクト管理 / 進捗 / 設定 / iPhoneレスポンシブ
- ✅ **フェーズ4 (テンプレート & 仕上げ)**: テンプレート保存・読み込み / AIテンプレート生成 / 振り返りサポート / Web通知 / PWA化(インストール可能) / データエクスポート・インポート(JSON)

## 技術スタック

Next.js (App Router) + TypeScript + Tailwind CSS v4 + Firebase Firestore。
AI連携は Next.js API Route 経由で Claude API を呼ぶ予定(APIキーはサーバ側のみ)。

## セットアップ

### 1. 依存をインストール

```bash
npm install
```

### 2. Firebase プロジェクトを用意

1. [Firebase Console](https://console.firebase.google.com/) でプロジェクトを作成
2. **Firestore Database** を作成(本番モード推奨)
3. プロジェクト設定 → マイアプリ → Web アプリを追加し、SDK設定値を取得

### 3. 環境変数を設定

`.env.example` をコピーして `.env.local` を作り、Firebase の値を記入します。
`.env.local` は `.gitignore` 済みなのでコミットされません。

```bash
cp .env.example .env.local
# エディタで NEXT_PUBLIC_FIREBASE_* を埋める
```

> 未設定でもアプリは起動します(画面上部に「Firebase 未設定」と表示され、データは保存されません)。

### 3-2. (任意) AI機能を有効にする

AI対話・オンボーディング・タスク分解を使うには、`.env.local` に Claude API キーを設定します。
このキーは **API Route 経由でサーバ側だけが使用** し、ブラウザには露出しません(`NEXT_PUBLIC_` を付けない)。

```bash
# https://console.anthropic.com/ で発行
ANTHROPIC_API_KEY=sk-ant-...
```

> 未設定でもアプリは動きます。その場合 AI ボタンは表示されず、手動でのタスク追加のみ利用できます。
> 使用モデル: `claude-sonnet-4-6`(要件の「最新のClaude(Sonnet系)」指定に準拠)。

### 4. 開発サーバを起動

```bash
npm run dev
# http://localhost:3000
```

## Firestore セキュリティルール(最小権限の例)

認証は使わない(URLを知る人のみアクセス)設計のため、必要な範囲だけ開放します。
公開運用する場合はアクセス制御を別途検討してください。

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{collection}/{doc} {
      allow read, write: if collection in ['tasks', 'projects', 'templates', 'settings', 'ai_conversations'];
    }
  }
}
```

## ディレクトリ構成

```
src/
├── app/            # ルーティング・レイアウト・グローバルCSS
├── components/     # UI コンポーネント(集中モード・ゲージ・フォーム等)
├── hooks/          # useTasks(Firestore購読) / useNow(時刻tick)
└── lib/            # firebase / types / tasks(CRUD) / danger(危険度ロジック)
```

## スクリプト

| コマンド | 説明 |
|---|---|
| `npm run dev` | 開発サーバ |
| `npm run build` | 本番ビルド |
| `npm run start` | 本番サーバ |
| `npm run lint` | Lint |
