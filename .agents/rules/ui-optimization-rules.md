---
description: Dembrandt + tweakcn / Impeccable + awesome-design-md / shadcn/ui + Magic UI / Open Props + Lucide / chroma.js + Leonardo を自動統合してUIを最適化するための詳細ルール
---

# UI自動最適化ルール（5層統合スタック仕様）

本ルールは、以下 5 つのデザイン・UI ツール群を**個別バラバラではなく1つの自動最適化パイプラインとして統合運用**するための規約です。

| 層 | ツール組み合わせ | 役割 | 本リポジトリでの自動適用対象 |
|---|---|---|---|
| **Layer 1** | **Dembrandt + tweakcn** | 既存サイトからのデザイン抽出 ＆ セマンティックテーマ調整 | 参考サイト分析、既存画面からのトークン逆抽出、shadcn/tweakcn 互換テーマ変数生成 |
| **Layer 2** | **chroma.js + Leonardo** | 単一シード色からの配色スケール・ダークモード算出 ＆ コントラスト保証 | Light/Dark テーマ、ユニット3種のカード配色、ステータス色（Power/Shield/Heal/Damage/Voltage）の数理生成・WCAG検証 |
| **Layer 3** | **Open Props + Lucide** | 300+標準CSS変数（タイポ・余白・比率・影・モーション）＆ 統一アイコン | `tokens.css` 設計、マジックナンバー排除、絵文字の全廃（`lucide-react` 統一） |
| **Layer 4** | **shadcn/ui + Magic UI** | アクセシブルなUIプリミティブ ＆ 高品質アニメーションセクション | Dialog/Toast/Tabs/Button/Card 基盤、Bento Grid、Border Beam、Number Ticker 等の要所演出 |
| **Layer 5** | **awesome-design-md + Impeccable** | `DESIGN.md` による一貫性統制 ＆ AI特有のダサさ（AI Slop）自動検出・改善 | `DESIGN.md` 維持、Impeccable 語彙での改善、63ルール相当の Anti-Slop 監査・UX 評価 |

---

## 1. タスク種別ごとの自動組み合わせマトリクス

AIエージェントはユーザーのUI依頼を受けたら、以下に従い**必要な層を自動で組み合わせて**実行する。

| 依頼タイプ | 自動実行する組み合わせ順序 | 必須アウトプット |
|---|---|---|
| **参考サイトをもとにデザイン刷新** | `1(Dembrandt→tweakcn)` → `2(chroma/Leonardo補正)` → `3(Open Props/Lucide)` → `4(shadcn/Magic UI)` → `5(DESIGN.md更新→Impeccable監査)` | 更新された `DESIGN.md`・トークン・画面実装・監査レポート |
| **既存画面のUI/UX・使いやすさ改善** | `5(Impeccable現状Critique/Audit)` → `2(コントラスト修正)` → `3(インラインCSS/絵文字のトークン・Lucide化)` → `4(shadcn/Magic UIで操作性・フィードバック強化)` → `5(再監査)` | P0〜P2 改善の適用・実機検証結果 |
| **テーマ・カラー・ダークモード追加** | `1(tweakcn変数構造)` → `2(chroma.js + LeonardoでLight/Dark算出)` → `3(CSS変数へ反映)` → `5(DESIGN.md更新→コントラスト全件PASS確認)` | 検証済み Light/Dark トークンセット |
| **新規画面・ランディング・ホーム画面構築** | `5(DESIGN.md読込・Mode選定)` → `3(Open Props比率・Lucide)` → `4(shadcn/ui + Magic UI Bento/Ticker/Beam)` → `2(コントラスト検証)` → `5(Impeccable Polish & Harden)` | 統一感のある新規画面・全状態実装 |
| **カード・縦長/横長ビジュアル・モーダル調整** | `3(Open Props --ratio-* / --size-* + Lucide)` → `2(カード色相ティント文字検証)` → `4(アクセシブルモーダル・マイクロモーション)` → `5(モバイル横画面見切れ検査)` | 見切れゼロ・高視認性コンポーネント |

---

## 2. 各層の具体的な運用ルール

### 1️⃣ Dembrandt + tweakcn（抽出 ＆ テーマ調整）

- **参考サイトが指定された場合（または既存アプリの現状抽出時）**:
  - 見た目を目視で推測せず、まず Dembrandt CLI または MCP で計算済みスタイルからトークンを抽出する。
  - CLI 例:
    ```bash
    npx dembrandt <target-url> --design-md --shadcn --dtcg --wcag
    ```
  - MCP 設定例（`~/.gemini/config/mcp_config.json` に登録してエージェントから直接呼び出す場合）:
    ```json
    {
      "mcpServers": {
        "dembrandt": {
          "command": "npx",
          "args": ["-y", "dembrandt", "mcp"]
        }
      }
    }
    ```
    ※ MCP 初回利用前は `npx dembrandt install-browser` を1回実行する。
- **tweakcn 形式のセマンティックトークンへ正規化**:
  - 抽出した生カラーをそのままコンポーネントに直書きせず、必ず tweakcn / shadcn 互換の役割トークンへマッピングする:
    - サーフェス: `--background`, `--foreground`, `--card`, `--card-foreground`, `--popover`, `--popover-foreground`
    - アクション: `--primary`, `--primary-foreground`, `--secondary`, `--secondary-foreground`, `--accent`, `--accent-foreground`
    - 補助・境界: `--muted`, `--muted-foreground`, `--border`, `--input`, `--ring`, `--destructive`, `--destructive-foreground`
    - 形状: `--radius`
  - 既存の `frontend/src/index.css` に存在する命名矛盾（例: `--bg-dark: #ffffff`）は廃止し、`:root`（Light）と `[data-theme="dark"]` / `.dark`（Dark）で厳密に分離する。

---

### 2️⃣ chroma.js + Leonardo（数理配色 ＆ コントラスト保証）

- **感覚配色（目視HEX選定）の全面禁止**:
  - テーマカラーやユニットカラーを追加・調整する際は、必ず **シード色 → OKLCH / Lab 補間（`chroma-js`） → 目標コントラスト比からの逆算（`@adobe/leonardo-contrast-colors` 方式）** で算出する。
- **目標コントラスト比（WCAG 2.1 / 2.2 準拠）**:
  - 通常テキスト・入力欄・プレースホルダー・カード効果文: **4.5:1 以上**（推奨 7.0:1 以上）
  - 大見出し（24px以上 / 18.66px太字以上）・UIアイコン・ボタン境界・フォーカスリング: **3.0:1 以上**
  - Disabled 状態のみ例外だが、視認不能にせず最低限の判別性を保つ。
- **色付きサーフェス上の文字色ルール（重要）**:
  - ユニットカード（スリーズブーケ／DOLLCHESTRA／みらくらぱーく！）のような有彩色カードの上に、無彩色のグレー（`#444`, `#555`, `#666`）を置かない。
  - 必ず元カラーの色相を維持しつつ明度を落とした **Hue-tinted ink** を算出し、コントラスト 4.5:1 以上を保証する（例: 桜色 `#FCE1EC` 上の主テキスト `#4D1029` / 補助 `#7A2044`）。
- **Light / Dark 自動対応**:
  - Dark モードでは単純な色反転をせず、背景を深いネイビー系（`#0B1020` / `#131B33`）に置き、アクセント彩度・明度を Leonardo 基準で再計算してハレーションを防ぐ。
- **検証方法**:
  - 配色変更時は Node.js スクリプト（`chroma-js` / `@adobe/leonardo-contrast-colors` または WCAG 相対輝度計算）を実行し、全ペアの `PASS(AA)` を数値確認する。

---

### 3️⃣ Open Props + Lucide（標準デザイン変数 ＆ 統一アイコン）

- **Open Props 準拠トークン（マジックナンバー排除）**:
  - `open-props`（パッケージ導入または同等の `--op-*` / セマンティック変数定義）を基準に、以下の数値体系を統一する:
    - **タイポグラフィ**: `--font-size-00` 〜 `--font-size-7`（fluid clamp 併用）、`--font-lineheight-1` 〜 `4`、`--font-letterspacing-0` 〜 `4`
    - **スペーシング**: 4px / 0.25rem 基準の `--size-1`〜`--size-10`（カード内余白、HUD間隔、モーダルパディング）
    - **角丸**: `--radius-2`（入力/小ボタン 6–8px）、`--radius-3`（カード/パネル 12–16px）、`--radius-round`（ピル/丸バッジ）
    - **影・深度**: `--shadow-1` 〜 `--shadow-4`（オフセットと柔らかいブラーを持つ自然な影のみ）
    - **モーション**: `--ease-out-3`, `--ease-out-4`, `--ease-spring-2`
    - **アスペクト比**: `--ratio-portrait`（カード標準比率 約 `5 / 7`）、`--ratio-widescreen`（`16 / 9`）、`--ratio-square`（`1 / 1`）
  - ポスター・カード・バナー・縦長/横長パーツの寸法を当てずっぽうの `px` で作らない。
- **Lucide アイコン絶対統一（`lucide-react`）**:
  - 本リポジトリには既に `lucide-react` が導入済み。UI 表現で使うアイコンはすべて `lucide-react` からインポートする。
  - **絵文字の完全置換**: `useBattleLogic.ts` の `+⚡` / `+🛡` 等の描画用絵文字や、今後の UI テキスト内の絵文字アイコンはすべて廃止し、Lucide コンポーネント（`Zap`, `Shield`, `Swords`, `HeartPulse`, `Flag`, `Volume2`, `Sparkles`, `Layers`, `Trash2`, `HelpCircle`, `AlertTriangle` 等）へ統一する。
  - **統一スペック**:
    - マイクロ / カード内ステータス: `size={12}`〜`14`, `strokeWidth={2}`
    - ボタン / ナビ / HUD: `size={16}`〜`18`, `strokeWidth={2}`
    - モーダル / 状態アイコン: `size={20}`〜`24`, `strokeWidth={1.75}`
  - テキストと並ぶアイコンは `aria-hidden="true"` を付与し、アイコン単体ボタンには必ず `aria-label` を設定する。

---

### 4️⃣ shadcn/ui + Magic UI（コンポーネント基盤 ＆ 演出レイヤー）

- **コンポーネント基盤（shadcn/ui 原則）**:
  - 段階的移行方針:
    - 現在の Vite + React 18 環境で Tailwind CSS + `shadcn/ui`（`clsx`, `tailwind-merge`, `class-variance-authority`, Radix UI プリミティブ）を導入する場合、既存 `index.css` を一気に破壊せず、トークン層 → 共通プリミティブ（`Button`, `Dialog`, `Toast`, `Badge`, `Card`, `Input`, `Tabs`）→ 画面単位の順で安全に移行する。
    - Tailwind 未導入のフェーズでも、**shadcn/ui と同一の設計原則**（セマンティックCSS変数、バリアント設計、Radix準拠のキーボード操作・フォーカストラップ・`Esc`閉じ・ARIA属性）をコンポーネントに適用する。
  - **ネイティブダイアログの根絶**:
    - `window.alert()` / `window.confirm()`（現在 `App.tsx`, `Home.tsx`, `DeckBuilder.tsx`, `DeckManager.tsx`, `useBattleLogic.ts` に計11箇所）をすべてカスタム `ConfirmDialog` / `Toast` 通知に置き換える。
- **Magic UI の目的別・節度ある適用**:
  - アニメーションは「見た目を派手にするため」ではなく、**状態変化の理解と手触り（Juice）を高めるため**に使う。
  - 推奨適用ポイント（`link-like-battle` 向け）:
    - **Bento Grid**: ホーム画面（モード選択・デッキ管理・遊び方・ステータス）やデッキビルダー概要の整理された情報配置。
    - **Border Beam（流れる光のボーダー）**: 「SPスキル発動可能」「自分のターン開始」「セットリスト最新カード」「デッキ30枚完成（バトル開始可能）」など、**今注目すべき1点**だけに適用。
    - **Number Ticker（数字カウントアップ/ダウン）**: HP変動、ボルテージ増減、デッキ枚数カウンター（`0 / 30`）、勝敗リザルト数値。必ず `font-variant-numeric: tabular-nums` を併用し、桁ブレを防ぐ。
    - **Shimmer / Press Feedback**: 主要CTAボタンの微細なホバー光沢と押下フィードバック。
  - **過剰演出の禁止**:
    - 1画面内で同時に複数の常時ループ発光を走らせない（視線誘導が壊れる）。
    - `@media (prefers-reduced-motion: reduce)` 時は移動・ループアニメーションを即時停止/簡略化する。

---

### 5️⃣ Impeccable + awesome-design-md（デザイン統制 ＆ AI Slop 徹底排除）

- **awesome-design-md 運用**:
  - リポジトリルートの [DESIGN.md](../../DESIGN.md) を常に最新に保つ。
  - 新しい方向性を取り入れる際は、`VoltAgent/awesome-design-md`（134ブランドの `DESIGN.md` コレクション）の設計パターン（Overview / Colors / Typography / Layout / Elevation / Shapes / Components / Do's & Don'ts）を参照・応用し、プロジェクト固有の制約に合わせて `DESIGN.md` を更新してから実装に入る。
- **Impeccable モード分類（画面の目的に応じた最適化）**:
  - **Experience / Persuade**（`Auth`, `Home`, `BattleResultOverlay`）: 世界観・第一印象・ワクワク感を明確に出す。
  - **Operate**（`BattleBoard`, `DeckBuilder`, `Lobby`, `WaitingRoom`）: 操作精度・視認性・誤操作防止・情報密度のバランスを最優先し、装飾は引く。
  - **Read**（`HowToPlayModal`, `CardPreviewModal`）: 読みやすさ（行間 `1.5–1.7`、適切な文字幅、明確な階層）を最優先。
- **Impeccable 改善語彙（レビュー時の指針）**:
  - 改善指示・自己レビュー時は曖昧な表現（「いい感じにする」）を避け、以下の観点で具体的に診断・修正する:
    - `critique`（UXヒューリスティック評価） / `audit`（A11y・性能・レスポンシブ監査、P0〜P3ランク付け）
    - `layout`（余白とリズム） / `typeset`（書体と階層） / `colorize`（戦略的配色） / `distill`（不要要素の削減）
    - `animate`（目的ある動き） / `clarify`（マイクロコピー明確化） / `adapt`（画面サイズ適応） / `harden`（エラー・空状態・境界ケース堅牢化） / `polish`（最終仕上げ）
- **Impeccable Anti-Slop 禁止チェックリスト（実装後に必ず全件検査）**:
  1. [ ] **Inter一辺倒・日本語フォント放置の禁止**: 欧文見出し（`Outfit` 等）＋日本語本文（`Noto Sans JP` 等）＋数値（`tabular-nums`）を明確に設計しているか。
  2. [ ] **安易な紫→青グラデーション＆ネオングロー乱用の禁止**: オフセットのない `0 0 20px` 光輪を装飾としてばら撒いていないか。
  3. [ ] **カード入れ子（Card-in-Card）と均等アイコンカード羅列の禁止**: カードの中に別のカード枠を入れ子にしていないか。
  4. [ ] **不要な眉毛ラベル（Eyebrow/Kicker）と装飾的セクション番号（01/02/03）の禁止**。
  5. [ ] **色付き背景上の無彩色グレー文字の禁止**: 背景色相を帯びた文字色でコントラスト 4.5:1 以上か。
  6. [ ] **グラデーションテキスト＆無目的ガラスモーフィズムの禁止**: 可読性を落とす文字グラデーションや背景ぼかし乱用がないか。
  7. [ ] **角丸ボックスの片側太線（`border-left: 4px solid`）の禁止**: ユニット識別等はティント背景・ピルタグ・全周ボーダー・アイコンで表現しているか。
  8. [ ] **絵文字アイコンの禁止**: すべて `lucide-react` に置換されているか。
  9. [ ] **過剰なインラインスタイルと `!important` の禁止**: コンポーネント内の `style={{...}}` 乱立を解消し、クラス・トークンへ集約できているか。
  10. [ ] **全状態・全ブレークポイント網羅**: `hover / focus-visible / active / disabled / loading / empty / error` および Desktop (`1280×720`)・Mobile横画面 (`844×390`, `667×375`) での見切れ・重なりがないか。
- **自動検知コマンド（利用可能な場合）**:
  ```bash
  npx impeccable detect frontend/src/
  ```

---

## 3. 本リポジトリ固有の優先リファクタリング対象（現状監査ベース）

次回以降のUI修正では、以下の既存課題を本ルールに沿って優先的に解消する:

1. **CSS トークンと命名の正常化**: `frontend/src/index.css`（1,861行）の重複セレクタ（`.modal-overlay`, `.overdraw-container` 等）整理、`--bg-dark: #ffffff` の意味破綻解消、246箇所超のインライン `style={{...}}` の段階的廃止。
2. **認証・ホーム画面のコントラスト修正**: `Auth.tsx`（白背景に白文字の崩れリスク）、`Home.tsx`（`onMouseOut` による色落ちや低コントラストボタン）を Layer 2 基準で完全修正。
3. **ネイティブ `alert`/`confirm` の全廃**: 11箇所のブラウザ標準ダイアログを、ゲームの世界観を壊さないアクセシブルな `Dialog` / `Toast` へ置換。
4. **バトルHUD・デッキビルダーの操作性改善**:
   - モバイル横画面（`max-height: 480px`）での手札・ステータス・ボルテージ・SP/END TURN ボタンの重なりとタップ領域（最低 `36–44px`）の最適化。
   - `+⚡` / `+🛡` 絵文字の Lucide 化、HP・ボルテージ・デッキ枚数への Number Ticker / Border Beam の節度ある導入。
   - デッキビルダーの検索・コスト/ユニットフィルタ・カード詳細プレビューの使いやすさ向上。
