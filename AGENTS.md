---
description: Link! Like! Battle! プロジェクト全体のUI/UX自動最適化ルールおよび5層デザインスタック統合ガイドライン
---

# AGENTS.md — Link! Like! Battle!

本リポジトリ（**Link! Like! Battle!** — React 18 / Vite / TypeScript 製の横画面デジタルカードバトルゲーム）における UI 設計・修正・レビューでは、必ず以下の **5層自動統合UI最適化パイプライン** と [DESIGN.md](./DESIGN.md) および [.agents/rules/ui-optimization-rules.md](./.agents/rules/ui-optimization-rules.md) を遵守すること。

---

## 1. 必読ドキュメント（UI変更前に必ず確認）

1. **[DESIGN.md](./DESIGN.md)** — `awesome-design-md` 準拠のビジュアル・トークン・コンポーネント・Do/Don't の単一情報源（Single Source of Truth）。
2. **[.agents/rules/ui-optimization-rules.md](./.agents/rules/ui-optimization-rules.md)** — 5つのツール群を自動で組み合わせて最適化するための実行手順・判定マトリクス・禁止事項（Anti-Slop ゲート）。
3. **[docs/system_specification.md](./docs/system_specification.md)** — ゲーム仕様およびバトルエンジン制約（UI修正時に `battleEngine.ts` / `gameLogic.ts` のゲームロジックを破壊しないこと）。

---

## 2. 5層自動統合UI最適化パイプライン（Mandatory Workflow）

UI の新規作成・リデザイン・使いやすさ改善を行う際は、タスクの規模に応じて以下の 5 層を**自動で組み合わせて**実行する。

```text
[1] 抽出・テーマ調整 (Dembrandt + tweakcn)
      ↓ トークン抽出 / セマンティック変数正規化
[2] 色彩科学・コントラスト保証 (chroma.js + Leonardo)
      ↓ 1シード色からLight/Dark・ユニット配色を数理算出 & WCAG AA検証
[3] トークン標準化・アイコン統一 (Open Props + Lucide)
      ↓ 感覚的な数値(px/rem)と絵文字を全廃し、標準トークン＋Lucideへ統一
[4] コンポーネント基盤・目的あるモーション (shadcn/ui + Magic UI)
      ↓ アクセシブルなUI基盤 + 要所のみの演出 (Bento / Border Beam / Number Ticker)
[5] 仕様準拠・AIダサさ排除ゲート (awesome-design-md + Impeccable)
      ↓ DESIGN.md 同期 + Anti-Slop検知 + ブラウザ実機検証 (Desktop / Mobile横画面)
```

---

## 3. 絶対遵守ルール（Hard Constraints）

### 配色・コントラスト（chroma.js + Leonardo）
- 感覚で HEX 値を選ばない。必ず [DESIGN.md](./DESIGN.md) のコントラスト検証済みトークンを使用するか、`chroma-js` / `@adobe/leonardo-contrast-colors` 相当の WCAG 計算で検証する。
- **本文・入力欄・ラベル**: WCAG AA **4.5:1 以上**。**大見出し・アイコン・フォーカスリング**: **3.0:1 以上**。
- 色付きサーフェス（ユニットカード等）の補助テキストに無彩色のグレー（`#444`, `#666` 等）を使わない。必ず背景の色相を帯びた濃色（Hue-tinted ink）を使う。
- 変数名と値の意味を一致させる（例: `--bg-dark` に `#ffffff` を入れるような意味破綻を禁止）。

### トークン・アイコン（Open Props + Lucide）
- 間隔・フォントサイズ・角丸・影・イージング・アスペクト比は Open Props 準拠の CSS 変数トークンから選択し、根拠のないマジックナンバーやインライン `style={{...}}` の乱立を排除する。
- UI 上のアイコンはすべて `lucide-react` に統一する（`strokeWidth`・サイズ規格を揃える）。**UI描画への絵文字（`⚡`, `🛡`, `❌`, `★` 等）の直接埋め込みを禁止する。**

### コンポーネント・インタラクション（shadcn/ui + Magic UI）
- ブラウザ標準の `window.alert()` / `window.confirm()` を新規追加しない。既存箇所も段階的にアクセシブルなカスタム Dialog / Toast へ置換する。
- すべての操作要素に `default / hover / active / focus-visible / disabled` と、画面単位の `loading / empty / error` 状態を実装する。
- Magic UI 系の演出（Bento Grid、Border Beam、Number Ticker 等）は「1画面につき主役の瞬間を1〜2点」に絞り、`prefers-reduced-motion: reduce` を必ず尊重する。

### Anti-Slop 品質ゲート（Impeccable + awesome-design-md）
- **AI特有のダサさ（AI Slop）を禁止**:
  - 目的のない紫→青グラデーション、無差別なネオングロー（`0 0 20px` の乱用）
  - カードの中にカードを入れ子にする構造、同じサイズの「アイコン＋見出し＋説明」カードの羅列
  - 見出しごとの装飾的な眉毛ラベル（Eyebrow/Kicker）や不要な連番（01/02/03）
  - 本文・UIボタンへのグラデーションテキスト、意味のないガラスモーフィズム（`backdrop-filter`）乱用
  - 角丸ボックスの片側カラー帯（`border-left: 4px solid ...`）の多用（代わりにティント・バッジ・全周ボーダーを使用）
- **横画面ゲーム固有の制約**:
  - バトル画面・デッキ構築画面は **横画面（Desktop `1280×720` / Mobile Landscape `844×390`, `667×375`）** でノッチ（`env(safe-area-inset-*)`）回避・見切れゼロ・誤タップ防止を必ず検証する。
  - CSS セレクタの重複や `!important` の上書き合戦を増やさない。

---

## 4. 変更完了前の必須検証

1. **ビルド & ロジックテスト**: `frontend` で `npm run build` が成功し、既存バトルロジックのテストが壊れていないこと。
2. **デザイン・スロップ検査**: `.agents/rules/ui-optimization-rules.md` の Impeccable チェックリスト（可能なら `npx impeccable detect` およびコントラスト検証スクリプト）を実行し、P0/P1 違反がゼロであること。
3. **実機レンダリング確認**: ブラウザで Desktop・Mobile 横画面のスクリーンショット／レイアウトを確認し、オーバーフロー・コントラスト不良・操作不能箇所がないことを確認してから完了とする。
