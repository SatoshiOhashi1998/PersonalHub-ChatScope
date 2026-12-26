# PersonalHub-ChatScope

PersonalHub と連携して、YouTube ライブチャットの収集データを検索・閲覧する React アプリケーションです。収集済みチャット、動画情報、チャンネル情報、収集処理の状態を PersonalHub の Flask API から取得します。

## 主な機能

### チャット検索
- キーワード検索と AND / OR などの検索条件
- チャンネルの指定・除外
- 動画タイトルによる絞り込み
- 対象期間・コメント数による絞り込み
- 並び替え、ページネーション
- 動画ごとのコメント詳細表示
- 検索条件の URL クエリパラメータ連動

### チャット収集
- 現在のライブ配信を対象とした収集処理の実行
- チャンネルと期間を指定した過去配信の収集処理
- 収集処理の実行状態・実行ログ・終了状態の確認

収集処理そのものは PersonalHub 側の API と Collector が実行します。ブラウザを閉じた後の処理継続は、バックエンド側の実装・実行環境に依存します。

## 技術構成

- React
- TypeScript
- Vite
- React Select

## PersonalHub との連携

本アプリケーションは PersonalHub の Flask API を利用します。API は同じホストのポート 5000 に接続する構成です。

主な API:

| API | 用途 |
|---|---|
| `GET /api/chatscope/channels` | 検索対象チャンネル一覧 |
| `GET /api/chatscope/search` | コメント検索 |
| `GET /api/chatscope/videos/:videoId/comments` | 動画別コメント |
| `GET /api/chatscope/collection/status` | 収集処理の状態 |
| `GET /api/youtube/cache/channels` | 過去配信収集用チャンネル情報 |

収集処理の開始など、その他の操作も PersonalHub 側の API 仕様に従います。

PersonalHub の開発環境では Flask サーバーをポート 5000 で起動し、通常は次のパスで配信します。

```text
http://localhost:5000/react/ChatScope/
```

## 開発環境

Node.js と npm を用意し、リポジトリのルートで実行します。

```bash
npm install
npm run dev
```

型チェックを含む本番用ビルドと lint:

```bash
npm run build
npm run lint
```

## ディレクトリ構成

```text
src/
├── App.tsx       # 検索・詳細・収集画面と状態管理
├── App.css       # アプリケーションのスタイル
├── index.css     # 共通スタイル
└── main.tsx      # エントリーポイント
```

## 開発方針

- PersonalHub の API を通じてデータを取得・更新する
- 検索条件は URL クエリパラメータと連動させる
- 非同期処理の読み込み・エラー・キャンセルを適切に扱う
- 収集処理の状態はサーバー側の情報を参照する
- API の仕様変更時は PersonalHub 側と合わせて更新する

## 関連プロジェクト

- [PersonalHub](https://github.com/SatoshiOhashi1998/PersonalHub) — Flask API・Collector 連携
- [youtube-live-chat-collector](https://github.com/SatoshiOhashi1998/youtube-live-chat-collector) — YouTube Live Chat 収集処理
