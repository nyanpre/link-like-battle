// src/components/screens/DeckBuilder.tsx
import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Download,
  HeartPulse,
  Minus,
  Moon,
  Play,
  Plus,
  Shield,
  Smartphone,
  Sun,
  Swords,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { getUnitThemeClass } from '../ui/Card';
import { DeckManager } from './DeckManager';
import { NumberTicker } from '../ui/NumberTicker';
import { useFeedback } from '../../context/FeedbackContext';
import { useTheme } from '../../context/ThemeContext';
import { CARD_BY_NAME } from '../../utils/security';
import type { CardData, GameMode, ScreenName } from '../../types';

interface DeckBuilderProps {
  gameMode: GameMode;
  setScreen: (screen: ScreenName) => void;
  deckTotal: number;
  selectedUnit: string | null;
  setSelectedUnit: React.Dispatch<React.SetStateAction<string | null>>;
  manaCurve: number[];
  maxManaCount: number;
  handleDeckComplete: () => void;
  loadStarterDeck: () => void;
  deckList: Record<string, number>;
  setDeckList: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  availableCards: CardData[];
  selectedCard: CardData | null;
  setSelectedCard: (card: CardData | null) => void;
  removeCardFromDeck: (name: string) => void;
  addCardToDeck: (name: string) => void;
  user: User;
}

const UNITS = [
  {
    name: 'スリーズブーケ',
    theme: 'unit-cerise',
    desc: '手札コントロール・回復・シールドを活かした安定戦術が得意。',
  },
  {
    name: 'DOLLCHESTRA',
    theme: 'unit-doll',
    desc: '自傷トリガーと高火力コンボで一気に勝負を決める戦術が得意。',
  },
  {
    name: 'みらくらぱーく！',
    theme: 'unit-mira',
    desc: 'ボルテージ加速と連続ダメージでテンポを握る攻撃的な戦術が得意。',
  },
] as const;

const COST_FILTERS = ['all', '0', '1', '2', '3', '4', '5', '6+'] as const;

export const DeckBuilder: React.FC<DeckBuilderProps> = ({
  gameMode,
  setScreen,
  deckTotal,
  selectedUnit,
  setSelectedUnit,
  manaCurve,
  maxManaCount,
  handleDeckComplete,
  loadStarterDeck,
  deckList,
  setDeckList,
  availableCards,
  selectedCard,
  setSelectedCard,
  removeCardFromDeck,
  addCardToDeck,
  user,
}) => {
  const { confirm } = useFeedback();
  const { theme, toggleTheme } = useTheme();
  const [currentDeckName, setCurrentDeckName] = useState('新規デッキ');
  const [costFilter, setCostFilter] = useState<(typeof COST_FILTERS)[number]>('all');
  const [isHeaderCollapsed, setIsHeaderCollapsed] = useState(false);

  useEffect(() => {
    if (!selectedCard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedCard(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCard, setSelectedCard]);

  const handleSelectUnit = async (unitName: string) => {
    if (selectedUnit === unitName) return;
    if (deckTotal > 0) {
      const accepted = await confirm({
        title: '基本ユニットを変更しますか？',
        message: '基本ユニットを変更すると、現在編成中のデッキはリセットされます。',
        confirmLabel: '変更してリセット',
        destructive: true,
      });
      if (!accepted) return;
    }
    setSelectedUnit(unitName);
    setDeckList({});
    setCostFilter('all');
  };

  const handleClearDeck = async () => {
    if (deckTotal === 0) return;
    const accepted = await confirm({
      title: 'デッキをクリアしますか？',
      message: '現在編成中のカードをすべて外します。',
      confirmLabel: 'クリアする',
      destructive: true,
    });
    if (accepted) setDeckList({});
  };

  const filteredPool = useMemo(() => {
    return availableCards.filter((card) => {
      if (costFilter === 'all') return true;
      const c = Number(card.コスト) || 0;
      if (costFilter === '6+') return c >= 6;
      return c === Number(costFilter);
    });
  }, [availableCards, costFilter]);

  const sortedDeckEntries = useMemo(() => {
    return Object.entries(deckList).sort(([nameA], [nameB]) => {
      const cardA = CARD_BY_NAME.get(nameA);
      const cardB = CARD_BY_NAME.get(nameB);
      const costDiff = (Number(cardA?.コスト) || 0) - (Number(cardB?.コスト) || 0);
      if (costDiff !== 0) return costDiff;
      return nameA.localeCompare(nameB, 'ja');
    });
  }, [deckList]);

  const isDeckReady = deckTotal === 30;
  const selectedCardCount = selectedCard ? deckList[selectedCard.曲名] || 0 : 0;
  const selectedCardLimit = selectedCard?.曲名 === 'On your mark(102期Ver.)' ? 2 : 3;

  return (
    <>
      <div className="orientation-warning" role="alert">
        <Smartphone size={56} className="orientation-warning-icon" aria-hidden="true" />
        <h2>画面を横向きにしてください</h2>
        <p>デッキ作成とバトルは横画面専用です</p>
      </div>

      <div className="deck-builder-screen">
        {/* Sticky Compact Collapsible Header */}
        <header className={`deck-header ${isHeaderCollapsed ? 'is-collapsed' : ''}`}>
          <div className="deck-header-row deck-header-primary">
            <div className="deck-header-left">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setScreen('home')}
              >
                <ArrowLeft size={14} aria-hidden="true" />
                <span>ホーム</span>
              </button>
              <h1 className="deck-builder-title">デッキ作成</h1>

              <div className="unit-pills" role="group" aria-label="基本ユニット選択">
                {UNITS.map((unit) => (
                  <button
                    key={unit.name}
                    type="button"
                    className={`unit-pill-btn ${unit.theme} ${
                      selectedUnit === unit.name ? 'is-active' : ''
                    }`}
                    onClick={() => handleSelectUnit(unit.name)}
                    aria-pressed={selectedUnit === unit.name}
                  >
                    {unit.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="deck-header-right">
              <div
                className={`deck-counter-badge ${isDeckReady ? 'is-complete' : ''}`}
                aria-label={`デッキ枚数 ${deckTotal} 枚（30枚必要）`}
              >
                <NumberTicker value={deckTotal} /> / 30
              </div>

              <div className={isDeckReady ? 'border-beam-wrap' : ''} style={{ borderRadius: 'var(--radius-2)' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${isDeckReady ? 'btn-primary' : 'btn-outline'}`}
                  disabled={!isDeckReady}
                  onClick={handleDeckComplete}
                >
                  <Play size={14} aria-hidden="true" />
                  <span>{gameMode === 'cpu' ? 'バトル開始' : 'ロビーへ進む'}</span>
                </button>
              </div>

              {selectedUnit && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm deck-collapse-btn"
                  onClick={() => setIsHeaderCollapsed((prev) => !prev)}
                  aria-expanded={!isHeaderCollapsed}
                  aria-label={isHeaderCollapsed ? 'ツールバーを展開' : 'ツールバーを畳む'}
                >
                  {isHeaderCollapsed ? (
                    <>
                      <ChevronDown size={14} aria-hidden="true" />
                      <span>展開</span>
                    </>
                  ) : (
                    <>
                      <ChevronUp size={14} aria-hidden="true" />
                      <span>畳む</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {selectedUnit && !isHeaderCollapsed && (
            <div className="deck-header-row deck-header-secondary">
              <div className="cost-filter-group" role="group" aria-label="コスト絞り込み">
                {COST_FILTERS.map((cf) => (
                  <button
                    key={cf}
                    type="button"
                    className={`cost-chip ${costFilter === cf ? 'is-active' : ''}`}
                    onClick={() => setCostFilter(cf)}
                    aria-pressed={costFilter === cf}
                  >
                    {cf === 'all' ? 'すべて' : cf}
                  </button>
                ))}
              </div>

              <div className="deck-header-tools">
                <div className="deck-name-field">
                  <label htmlFor="deck-name-input" className="deck-name-label">
                    名
                  </label>
                  <input
                    id="deck-name-input"
                    className="deck-name-input"
                    value={currentDeckName}
                    onChange={(e) => setCurrentDeckName(e.target.value)}
                    maxLength={15}
                    placeholder="デッキ名"
                    aria-label="デッキ名"
                  />
                </div>

                <div className="mana-curve" aria-label="コスト分布">
                  {manaCurve.map((count, i) => (
                    <div key={i} className="mana-bar-col">
                      <div className="mana-bar-track">
                        <div
                          className="mana-bar-fill"
                          style={{
                            height: `${maxManaCount > 0 ? (count / maxManaCount) * 100 : 0}%`,
                          }}
                        />
                        {count > 0 && <span className="mana-bar-count">{count}</span>}
                      </div>
                      <span className="mana-bar-label">{i === 7 ? '7+' : i}</span>
                    </div>
                  ))}
                </div>

                <button type="button" className="btn btn-accent btn-sm" onClick={loadStarterDeck}>
                  <Download size={13} aria-hidden="true" />
                  <span>スターター</span>
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleClearDeck}
                  disabled={deckTotal === 0}
                >
                  <Trash2 size={13} aria-hidden="true" />
                  <span>クリア</span>
                </button>

                <DeckManager
                  user={user}
                  deckList={deckList}
                  setDeckList={setDeckList}
                  selectedUnit={selectedUnit}
                  setSelectedUnit={setSelectedUnit}
                  currentDeckName={currentDeckName}
                  setCurrentDeckName={setCurrentDeckName}
                />

                <button
                  type="button"
                  className="btn btn-outline btn-icon deck-theme-btn"
                  onClick={toggleTheme}
                  aria-label={theme === 'dark' ? 'ライトモードへ切替' : 'ダークモードへ切替'}
                >
                  {theme === 'dark' ? (
                    <Sun size={14} aria-hidden="true" />
                  ) : (
                    <Moon size={14} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Unit Selection Onboarding Empty State */}
        {!selectedUnit ? (
          <main className="unit-empty-stage">
            <div className="unit-empty-heading">
              <h2>基本ユニットを選択してください</h2>
              <p>選んだユニットの楽曲＋全員曲から30枚のデッキを編成します</p>
            </div>
            <div className="unit-choice-grid">
              {UNITS.map((unit) => (
                <button
                  key={unit.name}
                  type="button"
                  className={`unit-choice-card ${unit.theme}`}
                  onClick={() => handleSelectUnit(unit.name)}
                >
                  <h3>{unit.name}</h3>
                  <p>{unit.desc}</p>
                </button>
              ))}
            </div>
          </main>
        ) : (
          <div className="deck-builder-body">
            {/* Left Pane: Card Pool */}
            <section className="deck-pane" aria-label="カードプール">
              <div className="deck-pane-header">
                <h2 className="deck-pane-title">カードプール</h2>
                <span className="deck-pane-count">
                  {filteredPool.length} / {availableCards.length} 種類
                </span>
              </div>
              <div className="pool-grid">
                {filteredPool.map((card) => {
                  const count = deckList[card.曲名] || 0;
                  const limit = card.曲名 === 'On your mark(102期Ver.)' ? 2 : 3;
                  const canAdd = count < limit && deckTotal < 30;
                  const unitClass = getUnitThemeClass(card.歌唱);
                  return (
                    <div
                      key={card.曲名}
                      className={`pool-card ${unitClass}`}
                      onClick={() => setSelectedCard(card)}
                    >
                      <div className="pool-card-top">
                        <span className="pool-cost-pill">{card.コスト}</span>
                        <span className="pool-card-name">{card.曲名}</span>
                      </div>
                      <div className="pool-card-meta">
                        <span>
                          {card.歌唱 === '蓮ノ空女学院スクールアイドルクラブ' ? '蓮ノ空' : card.歌唱}
                        </span>
                        <span>{card.センター}</span>
                      </div>
                      <div className="pool-card-stats">
                        {card.パワー ? (
                          <span className="stat-item stat-power">
                            <Swords size={11} aria-hidden="true" />
                            {card.パワー}
                          </span>
                        ) : null}
                        {card.シールド ? (
                          <span className="stat-item stat-shield">
                            <Shield size={11} aria-hidden="true" />
                            {card.シールド}
                          </span>
                        ) : null}
                        {card.ヒール ? (
                          <span className="stat-item stat-heal">
                            <HeartPulse size={11} aria-hidden="true" />
                            {card.ヒール}
                          </span>
                        ) : null}
                        {card.ダメージ ? (
                          <span className="stat-item stat-damage">
                            <Zap size={11} aria-hidden="true" />
                            {card.ダメージ}
                          </span>
                        ) : null}
                      </div>
                      <div className="pool-card-controls">
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeCardFromDeck(card.曲名);
                          }}
                          disabled={count === 0}
                          aria-label={`${card.曲名}を1枚外す`}
                        >
                          <Minus size={14} aria-hidden="true" />
                        </button>
                        <span className="qty-count">
                          {count} / {limit}
                        </span>
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            addCardToDeck(card.曲名);
                          }}
                          disabled={!canAdd}
                          aria-label={`${card.曲名}を1枚追加`}
                        >
                          <Plus size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {filteredPool.length === 0 && (
                  <div className="deck-empty-msg" style={{ gridColumn: '1 / -1' }}>
                    条件に一致するカードが見つかりませんでした。
                  </div>
                )}
              </div>
            </section>

            {/* Right Pane: Current Deck List */}
            <section className="deck-pane" aria-label="編成中のデッキ">
              <div className="deck-pane-header">
                <h2 className="deck-pane-title">デッキ内容</h2>
                <span className="deck-pane-count">{deckTotal} / 30 枚</span>
              </div>
              <div className="deck-list-scroll">
                {sortedDeckEntries.map(([name, count]) => {
                  const card = CARD_BY_NAME.get(name);
                  const unitClass = getUnitThemeClass(card?.歌唱);
                  const limit = name === 'On your mark(102期Ver.)' ? 2 : 3;
                  return (
                    <div
                      key={name}
                      className="deck-row"
                      onClick={() => card && setSelectedCard(card)}
                    >
                      <div className="deck-row-left">
                        <span className={`deck-row-cost ${unitClass}`}>{card?.コスト}</span>
                        <div className="deck-row-info">
                          <div className="deck-row-title-line">
                            <span className="deck-row-name">{name}</span>
                            <span className="deck-row-center">{card?.センター}</span>
                          </div>
                          <div className="deck-row-stats">
                            {card?.パワー ? (
                              <span className="stat-item stat-power">
                                <Swords size={10} aria-hidden="true" />
                                {card.パワー}
                              </span>
                            ) : null}
                            {card?.シールド ? (
                              <span className="stat-item stat-shield">
                                <Shield size={10} aria-hidden="true" />
                                {card.シールド}
                              </span>
                            ) : null}
                            {card?.ヒール ? (
                              <span className="stat-item stat-heal">
                                <HeartPulse size={10} aria-hidden="true" />
                                {card.ヒール}
                              </span>
                            ) : null}
                            {card?.ダメージ ? (
                              <span className="stat-item stat-damage">
                                <Zap size={10} aria-hidden="true" />
                                {card.ダメージ}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                      <div className="deck-row-right">
                        <span className="deck-row-qty">×{count}</span>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ padding: '4px 6px' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            removeCardFromDeck(name);
                          }}
                          aria-label={`${name}を1枚外す`}
                        >
                          <Minus size={12} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-success btn-sm"
                          style={{ padding: '4px 6px' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            addCardToDeck(name);
                          }}
                          disabled={count >= limit || deckTotal >= 30}
                          aria-label={`${name}を1枚追加`}
                        >
                          <Plus size={12} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
                {deckTotal === 0 && (
                  <div className="deck-empty-msg">
                    左のカードプールからカードを追加するか、「スターター読込」で編成を始められます。
                  </div>
                )}
              </div>
            </section>
          </div>
        )}

        {/* Card Detail Preview Modal with Direct Add/Remove Controls */}
        {selectedCard && (
          <div
            className="card-preview-overlay"
            role="dialog"
            aria-modal="true"
            aria-label={selectedCard.曲名}
            onClick={() => setSelectedCard(null)}
          >
            <div
              className={`card-preview ${getUnitThemeClass(selectedCard.歌唱)}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="card-preview-cost">{selectedCard.コスト}</div>
              <div className="card-preview-head">
                <h3 className="card-preview-title">{selectedCard.曲名}</h3>
                <div className="card-preview-tags">
                  <span>{selectedCard.歌唱}</span>
                  <span>{selectedCard.センター}</span>
                </div>
                <div className="card-preview-stats">
                  {selectedCard.パワー ? (
                    <span className="stat-item stat-power">
                      <Swords size={16} aria-hidden="true" />
                      {selectedCard.パワー}
                    </span>
                  ) : null}
                  {selectedCard.シールド ? (
                    <span className="stat-item stat-shield">
                      <Shield size={16} aria-hidden="true" />
                      {selectedCard.シールド}
                    </span>
                  ) : null}
                  {selectedCard.ヒール ? (
                    <span className="stat-item stat-heal">
                      <HeartPulse size={16} aria-hidden="true" />
                      {selectedCard.ヒール}
                    </span>
                  ) : null}
                  {selectedCard.ダメージ ? (
                    <span className="stat-item stat-damage">
                      <Zap size={16} aria-hidden="true" />
                      {selectedCard.ダメージ}
                    </span>
                  ) : null}
                </div>
                <div className="card-preview-actions">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => removeCardFromDeck(selectedCard.曲名)}
                    disabled={selectedCardCount === 0}
                  >
                    <Minus size={14} aria-hidden="true" />
                    <span>外す ({selectedCardCount})</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => addCardToDeck(selectedCard.曲名)}
                    disabled={selectedCardCount >= selectedCardLimit || deckTotal >= 30}
                  >
                    <Plus size={14} aria-hidden="true" />
                    <span>追加</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setSelectedCard(null)}
                    aria-label="プレビューを閉じる"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
              <div className="card-preview-effect">
                {selectedCard.効果1 && <div className="card-effect-line">{selectedCard.効果1}</div>}
                {selectedCard.効果2 && <div className="card-effect-line">{selectedCard.効果2}</div>}
                {!selectedCard.効果1 && !selectedCard.効果2 && (
                  <div className="card-effect-line">特殊効果なし</div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};