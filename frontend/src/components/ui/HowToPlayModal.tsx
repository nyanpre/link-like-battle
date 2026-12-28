// src/components/ui/HowToPlayModal.tsx
import React, { useEffect } from 'react';
import {
  BookOpen,
  HeartPulse,
  Layers,
  Play,
  Shield,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';

interface HowToPlayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="dialog-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-to-play-title"
      onClick={onClose}
    >
      <div className="dialog-panel dialog-panel-lg" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-header">
          <h2 id="how-to-play-title" className="dialog-title">
            <BookOpen size={20} color="var(--primary)" aria-hidden="true" />
            <span>遊び方ガイド</span>
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="ガイドを閉じる"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="dialog-body">
          <div className="guide-sections">
            <section className="guide-block">
              <h3 className="guide-block-title">
                <Swords size={17} color="var(--primary)" aria-hidden="true" />
                <span>バトルの目的と流れ</span>
              </h3>
              <p className="guide-text">
                30枚のデッキを使い、先に相手のメンタルを <span className="guide-highlight">0</span>{' '}
                にしたプレイヤーの勝利です。毎ターンカードを引き、ボルテージを消費して楽曲カードをプレイしたら
                <strong>「END TURN」</strong>で相手のターンへ進みます。
              </p>
            </section>

            <section className="guide-block">
              <h3 className="guide-block-title">
                <Layers size={17} color="var(--accent)" aria-hidden="true" />
                <span>デッキ作成と3つのユニット</span>
              </h3>
              <p className="guide-text">
                基本ユニットを1つ選び、<strong>全員曲</strong>と<strong>ユニット曲</strong>を組み合わせて{' '}
                <span className="guide-highlight">30枚</span> のデッキを作成します（同名カードは原則3枚まで）。
              </p>
              <div className="guide-unit-list">
                <div className="guide-unit-item unit-cerise">
                  <strong>スリーズブーケ</strong>
                  <p>手札コントロール・回復・シールドを活かした安定戦術が得意。</p>
                </div>
                <div className="guide-unit-item unit-doll">
                  <strong>DOLLCHESTRA</strong>
                  <p>自傷ダメージと大火力コンボによるスリルある戦術が得意。</p>
                </div>
                <div className="guide-unit-item unit-mira">
                  <strong>みらくらぱーく！</strong>
                  <p>ボルテージ回復や連続ダメージによるテンポ重視の戦術が得意。</p>
                </div>
              </div>
            </section>

            <section className="guide-block">
              <h3 className="guide-block-title">
                <Sparkles size={17} color="var(--secondary)" aria-hidden="true" />
                <span>ボルテージとSPスキル</span>
              </h3>
              <p className="guide-text">
                <strong>ボルテージ：</strong> 毎ターン最大値が増加（最大10）し、そのターンに使用できるコスト上限になります。
              </p>
              <p className="guide-text">
                <strong>SPスキル：</strong> バトル中1回だけ発動可能。現在のボルテージを即座に <strong>+4</strong> 回復できます。
              </p>
            </section>

            <section className="guide-block">
              <h3 className="guide-block-title">
                <HeartPulse size={17} color="var(--success)" aria-hidden="true" />
                <span>4つの基本効果</span>
              </h3>
              <div className="guide-effects-grid">
                <div className="guide-effect-item">
                  <div className="guide-effect-label stat-power">
                    <Swords size={15} aria-hidden="true" />
                    <span>攻撃（パワー）</span>
                  </div>
                  <p className="guide-effect-desc">相手のメンタル（シールド優先）にダメージを与えます。</p>
                </div>
                <div className="guide-effect-item">
                  <div className="guide-effect-label stat-heal">
                    <HeartPulse size={15} aria-hidden="true" />
                    <span>回復（ヒール）</span>
                  </div>
                  <p className="guide-effect-desc">減少した自分のメンタルを回復します。</p>
                </div>
                <div className="guide-effect-item">
                  <div className="guide-effect-label stat-shield">
                    <Shield size={15} aria-hidden="true" />
                    <span>シールド</span>
                  </div>
                  <p className="guide-effect-desc">相手からの攻撃ダメージを肩代わりする防御値を付与します。</p>
                </div>
                <div className="guide-effect-item">
                  <div className="guide-effect-label stat-damage">
                    <Zap size={15} aria-hidden="true" />
                    <span>自傷ダメージ</span>
                  </div>
                  <p className="guide-effect-desc">強力な効果やトリガー発動の代償として自分のメンタルが減ります。</p>
                </div>
              </div>
            </section>

            <section className="guide-block">
              <h3 className="guide-block-title">
                <Sparkles size={17} color="var(--stat-voltage)" aria-hidden="true" />
                <span>条件で発動するトリガー効果</span>
              </h3>
              <div className="guide-trigger-list">
                <div className="guide-trigger-item">
                  <div className="guide-trigger-head">
                    <Sparkles size={15} color="var(--stat-voltage)" aria-hidden="true" />
                    <span>ボルテージ数トリガー</span>
                  </div>
                  <p className="guide-effect-desc">現在のボルテージが指定値以上のときに追加効果が発動します。</p>
                  <div className="guide-trigger-example">
                    例：「ボルテージが5以上の時、相手に2ダメージ与える」
                  </div>
                </div>
                <div className="guide-trigger-item">
                  <div className="guide-trigger-head">
                    <Play size={15} color="var(--accent)" aria-hidden="true" />
                    <span>行動回数トリガー</span>
                  </div>
                  <p className="guide-effect-desc">そのターンにプレイしたカード枚数に応じてコスト軽減や追加効果が発動します。</p>
                  <div className="guide-trigger-example">
                    例：「このカードのコストは、ターン中に使用したカードの枚数分小さくなる」
                  </div>
                </div>
                <div className="guide-trigger-item">
                  <div className="guide-trigger-head">
                    <Zap size={15} color="var(--stat-damage)" aria-hidden="true" />
                    <span>自傷ダメージトリガー</span>
                  </div>
                  <p className="guide-effect-desc">そのターン中に自分のカード効果でダメージを受けていると発動します。</p>
                  <div className="guide-trigger-example">
                    例：「このターン中、既にダメージを受けている場合、カードを1枚引く」
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>

        <div className="dialog-footer">
          <button type="button" className="btn btn-primary btn-pill" onClick={onClose}>
            閉じてゲームに戻る
          </button>
        </div>
      </div>
    </div>
  );
};