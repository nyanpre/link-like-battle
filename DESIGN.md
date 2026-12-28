# DESIGN.md — Link! Like! Battle!

> 本ドキュメントは `VoltAgent/awesome-design-md` / `Dembrandt --design-md` / `Impeccable` の規約に準拠した、**Link! Like! Battle!** のデザインシステム定義書です。すべてのUI設計・修正・レビューはこの仕様を単一情報源（Single Source of Truth）として実行します。

---

## Overview

### Product Identity
- **Product**: **Link! Like! Battle!** — 蓮ノ空女学院スクールアイドルクラブの楽曲カードで対戦する、横画面デジタルカードバトルゲーム。
- **Visual Direction**: **「Live Stage Precision × Clean Tactical Clarity」**
  - スクールアイドルのライブステージが持つ華やかさ・高揚感（スリーズブーケ／DOLLCHESTRA／みらくらぱーく！の3ユニット色彩）と、カードゲームに不可欠な**瞬時の盤面判読性・誤操作のなさ**を両立する。
  - AI生成テンプレート風の派手なネオン装飾に逃げず、数理的にコントラスト保証された配色・整理されたタイポグラフィ・1画面1主役のモーションで「触りたくなる完成度」を作る。

### Surface Modes（Impeccable モード定義）
| 画面 | Mode | デザインの優先順位 |
|---|---|---|
| `Home`, `Auth`, `BattleResultOverlay` | **Experience / Persuade** | 世界観・ライブの期待感・明確な1stアクション導線 |
| `BattleBoard`, `DeckBuilder`, `Lobby`, `WaitingRoom` | **Operate** | 盤面判読性・情報階層・誤タップ防止・高速な操作フィードバック |
| `HowToPlayModal`, `CardPreviewModal`, `DiscardModal` | **Read** | 可読性・検索性・余白リズム・即時クローズ操作 |

---

## Colors

すべての配色は **chroma.js（OKLCH/Lab補間）＋ Leonardo（目標コントラスト比逆算）** の原則に基づき、感覚ではなく WCAG 2.1 AA（通常テキスト ≥ 4.5:1、大文字・UI部品 ≥ 3.0:1）を満たす値で定義する。

### 1. Semantic Theme Tokens（tweakcn / shadcn 互換）

#### Light Mode（デフォルト：デッキ構築・ホーム・ロビー・閲覧系に最適）
| Token | Value | Role | Verified Contrast |
|---|---|---|---|
| `--background` | `#F8FAFC` | アプリ基底背景（柔らかいクールホワイト） | vs `--foreground`: **17.06:1 (AAA)** |
| `--foreground` | `#0F172A` | 主テキスト | vs `--background`: **17.06:1 (AAA)** |
| `--card` | `#FFFFFF` | パネル・カード・モーダル基底面 | vs `--foreground`: **17.85:1 (AAA)** |
| `--card-foreground` | `#0F172A` | カード内主テキスト | — |
| `--muted` | `#F1F5F9` | 補助面・入力欄背景・非アクティブ領域 | — |
| `--muted-foreground` | `#475569` | 補助ラベル・説明文 | vs `--card`: **7.58:1 (AAA)** |
| `--border` | `#E2E8F0` | 1px 標準境界線 | — |
| `--primary` | `#C82D6B` | 主CTA（スリーズブーケ由来・高視認ローズピンク） | vs `#FFFFFF`: **5.19:1 (AA)** |
| `--primary-foreground` | `#FFFFFF` | Primary 上テキスト | — |
| `--secondary` | `#5B36B5` | 副CTA（通信対戦・ライブバイオレット） | vs `#FFFFFF`: **7.96:1 (AAA)** |
| `--secondary-foreground` | `#FFFFFF` | Secondary 上テキスト | — |
| `--accent` | `#007A91` | コスト・ボルテージ・強調アクション（ディープシアン） | vs `#FFFFFF`: **5.01:1 (AA)** |
| `--accent-foreground` | `#FFFFFF` | Accent 上テキスト | — |
| `--destructive` | `#C92A2A` | 降参・削除・危険操作・ダメージ警告 | vs `#FFFFFF`: **5.46:1 (AA)** |
| `--success` | `#117A4B` | 回復・保存完了・準備完了 | vs `#FFFFFF`: **5.37:1 (AA)** |
| `--ring` | `#007A91` | キーボードフォーカスリング（2px solid + 2px offset） | — |

#### Dark Stage Mode（`[data-theme="dark"]` / 認証・ステージ演出・ダーク切替対応）
| Token | Value | Role | Verified Contrast |
|---|---|---|---|
| `--background` | `#0B1020` | ステージ基底背景（ディープミッドナイトネイビー） | vs `--foreground`: **17.28:1 (AAA)** |
| `--foreground` | `#F1F5F9` | 主テキスト | — |
| `--card` | `#131B33` | 浮き上がりパネル・モーダル面 | vs `--foreground`: **15.56:1 (AAA)** |
| `--muted` | `#1E2946` | 入力欄・サブパネル | — |
| `--muted-foreground` | `#94A3B8` | 補助ラベル | vs `--card`: **6.65:1 (AA+)** |
| `--border` | `rgba(148, 163, 184, 0.22)` | 繊細な境界線 | — |
| `--primary` | `#FF6FA5` | 主アクション・強調（ステージピンク） | vs `#1A0510`: **7.52:1 (AAA)** / vs bg: **7.27:1** |
| `--primary-foreground` | `#1A0510` | Primary 上テキスト（色相ティント濃色） | — |
| `--secondary` | `#A78BFA` | 副アクセント（ライブバイオレット） | vs bg: **6.96:1 (AA+)** |
| `--accent` | `#22D3EE` | シアンアクセント（ボルテージ・リンク強調） | vs bg: **10.48:1 (AAA)** |
| `--destructive` | `#F87171` | 警告・ダメージ | vs bg: **6.84:1 (AA+)** |
| `--success` | `#34D399` | 回復・成功 | vs bg: **9.85:1 (AAA)** |

### 2. Unit Card Palettes（色相ティント文字・無彩色グレー禁止）

ユニットカードは盤面で瞬時に識別できるパステル基底を持ちつつ、カード上のテキストには**必ずそのユニット色相の濃色（Hue-tinted ink）**を使用し、無彩色グレー（`#444` 等）を禁止する。

| ユニット | Surface (`--unit-bg`) | Primary Ink (`--unit-fg`) | Secondary Ink (`--unit-muted`) | Border (`--unit-border`) | Contrast (Main / Sub) |
|---|---|---|---|---|---|
| **スリーズブーケ** | `#FCE1EC` | `#4D1029` | `#7A2044` | `#F2A7C3` | **12.04:1 / 8.08:1 (AAA)** |
| **DOLLCHESTRA** | `#DDEBF9` | `#0F294A` | `#1E4678` | `#98C1EB` | **12.06:1 / 7.87:1 (AAA)** |
| **みらくらぱーく！** | `#FDF3C7` | `#4A3104` | `#734D0B` | `#F2CF66` | **10.87:1 / 6.73:1 (AA+)** |
| **全員曲（蓮ノ空）** | `linear-gradient(135deg, #FCE1EC 0%, #DDEBF9 50%, #FDF3C7 100%)` | `#0F172A` | `#334155` | `#CBD5E1` | **14:1+ (AAA)** |
| **ニュートラル / 未分類** | `#F1F5F9` | `#0F172A` | `#475569` | `#CBD5E1` | **15.9:1 / 6.9:1 (AA+)** |

### 3. Battle Stat Semantic Colors（カード内白ピル `#FFFFFF` 上）
| ステータス | Icon (Lucide) | Light Surface Color | Contrast on `#FFFFFF` |
|---|---|---|---|
| **Power（パワー）** | `Swords` | `#B91C1C` | **6.47:1 (AA+)** |
| **Shield（シールド）** | `Shield` | `#1D4ED8` | **6.70:1 (AA+)** |
| **Heal（ヒール）** | `HeartPulse` | `#15803D` | **5.02:1 (AA)** |
| **Damage（ダメージ）** | `Zap` | `#7E22CE` | **6.98:1 (AA+)** |
| **Voltage（ボルテージ）** | `Flame` or `Sparkles` | `#B45309` | **5.02:1 (AA)** |

---

## Typography

### Font Family
- **Display / Numbers / HUD**: `'Outfit', 'Plus Jakarta Sans', sans-serif`
- **Body / Japanese UI**: `'Noto Sans JP', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif`
- **Numeric Precision**: HP、コスト、ボルテージ、デッキ枚数（`24 / 30`）、マナカーブ数値には必ず `font-variant-numeric: tabular-nums` を適用し、変動時の横ブレを防ぐ。

### Scale（Open Props 準拠）
| Role | Token | Size | Weight | Line Height | Tracking |
|---|---|---|---|---|---|
| **Title Hero** | `--text-display` | `clamp(2rem, 6vh, 3.75rem)` | `800` | `1.08` | `-0.03em`（下限 `-0.04em`） |
| **Screen Heading** | `--text-h2` | `clamp(1.125rem, 2.5vh, 1.5rem)` | `700` | `1.25` | `-0.02em` |
| **Section / Card Title** | `--text-h3` | `clamp(0.875rem, 2vh, 1.05rem)` | `700` | `1.3` | `-0.01em` |
| **Body / Effect Text** | `--text-body` | `clamp(0.75rem, 1.8vh, 0.9375rem)` | `400–500` | `1.5` | `0` |
| **Caption / Tag / Stat** | `--text-xs` | `clamp(0.65rem, 1.5vh, 0.75rem)` | `600` | `1.2` | `+0.01em` |

### Typography Principles
- 説明文（遊び方モーダル等）の1行幅は `65ch` 以内に抑える。
- 見出しの上余白は下余白より大きく取り、グルーピングを明確にする。
- 最小可読サイズを極端に割らない（モバイル横画面カード内でも `0.625rem (10px)` 以上を維持し、詳細はタップで `CardPreviewModal` へ逃がす）。

---

## Layout

### Spacing System（Open Props 4px 基準）
- `--space-1`: `0.25rem` (4px) — アイコンとラベルの間隔
- `--space-2`: `0.5rem` (8px) — 密接なコントロール群
- `--space-3`: `0.75rem` (12px) — カード内部パディング
- `--space-4`: `1rem` (16px) — 標準セクション間隔・モーダル余白
- `--space-6`: `1.5rem` (24px) — 独立セクション間の分離
- `--space-8`: `2rem` (32px) — 主要ブロック間の余白

### Viewport & Safe-Area Matrix（横画面ゲーム必須基準）
| Viewport | 解像度例 | 設計方針 |
|---|---|---|
| **Desktop** | `1280×720` / `1440×900` | フルサイズカード、ゆとりあるHUD、Bentoレイアウト |
| **Tablet Landscape** | `1024×768` | デッキビルダー2カラム維持、バトル盤面中央最適化 |
| **Mobile Landscape** | `844×390` / `667×375` | `100dvh` 固定、`env(safe-area-inset-*)` 厳守、タップ領域 ≥ 36px、スクロール領域はデッキリスト内のみに限定 |
| **Portrait（縦画面）** | `< orientation: landscape` | 対戦・デッキ画面では明瞭な横画面案内を表示（ホーム・認証・遊び方は縦でも破綻しない柔軟設計） |

---

## Elevation, Shapes & Motion

### Elevation（二重宣言の禁止）
- **原則**: 「1px 境界線」か「柔らかい影」のどちらかを主軸とし、幅広の影の下に濃い1px枠線を重ねてくどくしない。
- `--shadow-sm`: `0 1px 2px rgba(15, 23, 42, 0.06)`（カード・入力）
- `--shadow-md`: `0 8px 24px -4px rgba(15, 23, 42, 0.12)`（浮き上がりカード・ホバー）
- `--shadow-lg`: `0 20px 40px -12px rgba(15, 23, 42, 0.22)`（モーダル・プレビュー）
- ゼロオフセットの着色グロー（`0 0 20px color`）の乱用を禁止する。

### Shapes（Open Props 角丸・比率）
- **カード比率**: `--ratio-card: 5 / 7`（標準 `150×210px` / モバイル横画面縮小時も比率維持）
- **角丸規格**:
  - 小コントロール・入力欄: `8px` (`--radius-2`)
  - カード・パネル・モーダル: `12px–16px` (`--radius-3`)
  - バッジ・タグ・主要アクションピル: `9999px` (`--radius-round`)

### Motion（Magic UI 節度ある演出予算）
- **イージング**: 指数的イーズアウト（`cubic-bezier(0.16, 1, 0.3, 1)`）を基本とし、レスポンス重視の操作は `150ms–220ms`、カード移動・バナー演出は `300ms–450ms`。
- **Authored Moments（1画面1〜2点に限定）**:
  - **Border Beam**: SPスキル準備完了ボタン／セットリスト最新カード／デッキ30枚完成時のバトル開始CTA。
  - **Number Ticker**: HP・シールド・ボルテージ・デッキ枚数の数値変化。
  - **Bento Grid Hover**: ホーム・メニューの主要タイル。
- `prefers-reduced-motion: reduce` 時は全ループ・移動演出をフェードまたは即時遷移へ縮退させる。

---

## Iconography（Lucide Strict Standard）

- ライブラリ: **`lucide-react` のみを使用**。
- **絵文字禁止**: UI テキスト・フローティングダメージ/バフ表示・ボタンラベルに Unicode 絵文字（`⚡`, `🛡`, `❌`, `🔥` 等）を使用しない。
- 標準マッピング:
  - Power: `Swords` / Shield: `Shield` / Heal: `HeartPulse` / Damage: `Zap`
  - Voltage: `Sparkles` / Deck: `Layers` / Discard: `Archive` or `History`
  - Surrender: `Flag` / HowToPlay: `BookOpen` / Account: `User` / BGM: `Music`, `Volume2`, `VolumeX`, `SkipForward`

---

## Components

### Buttons（shadcn/ui バリアント準拠）
- `primary`（主CTA）、`secondary`（副CTA）、`outline`（戻る・キャンセル）、`ghost`（補助アクション）、`destructive`（降参・削除）の5バリアントに統一する。
- 全ボタンに `:hover`, `:active`（微小な沈み込み）, `:focus-visible`（2pxリング）, `:disabled`（明確な非活性＋`cursor: not-allowed`）を定義する。

### Cards（Song Card / Pool Card / Deck Row）
- カード内は **「コスト（左上）→ 曲名 → ユニット/センタータグ → ステータス白ピル → 効果テキスト」** の視線順序を固定する。
- デッキリスト行で「片側4px色帯（`border-left`）」を使わず、ユニット色ティントのコストバッジ＋クリーンな全周薄枠で識別する。

### Dialogs & Toasts（ネイティブ `alert`/`confirm` の完全代替）
- 確認が必要な破壊的操作（降参、ユニット変更によるデッキリセット、ログアウト）のみ `ConfirmDialog` を使用する。
- 完了・エラー通知（デッキ保存完了、枚数上限警告、通信エラー）は画面操作を遮断しない `Toast` で表示する。

---

## Do's and Don'ts（Impeccable Anti-Slop ガードレール）

### Do
- すべての配色変更・追加を WCAG コントラスト計算（4.5:1 / 3.0:1）で検証する。
- 状態（loading / empty / error / disabled / focus-visible）を漏れなく設計する。
- CSS はセマンティック変数と整理されたモジュールに集約し、コンポーネントの JSX をクリーンに保つ。
- 変更後は Desktop と Mobile 横画面の両方で実機レイアウトを確認する。

### Don't
- `style={{...}}` のインラインスタイルや `!important` を場当たり的に増やさない。
- カードの中にカードを入れ子にしない。
- 見出しごとに装飾的な眉毛ラベル（Eyebrow）や無意味な番号（01/02/03）を付けない。
- 色付きカードや色付きボタンの上に無彩色のグレー文字を置かない。
- `window.alert()` / `window.confirm()` や生絵文字アイコンを UI に使わない。
- 紫→青のテンプレグラデーションや無差別なグロー発光、意味のないガラスモーフィズムを乱用しない。
