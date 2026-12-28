// src/components/screens/BattleBoard.tsx
import React, { useEffect } from 'react';
import {
  Flag,
  HeartPulse,
  Layers,
  Moon,
  Shield,
  Smartphone,
  Sparkles,
  Sun,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import type { CardData, FloatingEffectKind, FloatingTextItem, GameMode, GameState, ScreenName } from '../../types';
import { StandardCard } from '../ui/Card';
import { PlayerStatus } from '../ui/PlayerStatus';
import { PlayerHand } from '../ui/PlayerHand';
import { CardPreviewModal } from '../ui/CardPreviewModal';
import { DiscardModal } from '../ui/DiscardModal';
import { BattleResultOverlay } from '../ui/BattleResultOverlay';
import { VoltageSidebar } from '../ui/VoltageSidebar';
import { SetlistBoard } from '../ui/SetlistBoard';
import { useTheme } from '../../context/ThemeContext';

interface BattleBoardProps {
  gameState: GameState;
  gameMode: GameMode;
  roomId: string;
  isHost: boolean;
  setScreen: (screen: ScreenName) => void;
  selectedCard: CardData | null;
  setSelectedCard: (card: CardData | null) => void;

  damageTexts: FloatingTextItem[];
  showDiscard: { show: boolean; owner: 'player' | 'enemy' | null };
  setShowDiscard: React.Dispatch<
    React.SetStateAction<{ show: boolean; owner: 'player' | 'enemy' | null }>
  >;
  overdrawnCards: { id: number; card: CardData; isPlayer: boolean }[];
  selectFromDiscard: {
    show: boolean;
    maxCost: number;
    excludeId?: string;
    reason: string;
  } | null;
  setSelectFromDiscard: React.Dispatch<
    React.SetStateAction<{
      show: boolean;
      maxCost: number;
      excludeId?: string;
      reason: string;
    } | null>
  >;
  endTurnPlayer: () => void;
  playCard: (card: CardData, isPlayer: boolean, ignoreCost?: boolean) => void;
  playCardFromDiscard: (card: CardData) => void;
  handleRematch: () => void;
  handleSpSkill: () => void;
  handleSurrender: () => void;
}

function renderFloatingIcon(kind?: FloatingEffectKind) {
  switch (kind) {
    case 'voltage':
      return <Sparkles size={18} aria-hidden="true" />;
    case 'shield':
      return <Shield size={18} aria-hidden="true" />;
    case 'heal':
      return <HeartPulse size={18} aria-hidden="true" />;
    case 'damage_self':
      return <Zap size={18} aria-hidden="true" />;
    case 'draw':
      return <Layers size={16} aria-hidden="true" />;
    case 'damage':
    default:
      return <Swords size={18} aria-hidden="true" />;
  }
}

export const BattleBoard: React.FC<BattleBoardProps> = ({
  gameState,
  gameMode,
  roomId,
  isHost,
  setScreen,
  selectedCard,
  setSelectedCard,
  damageTexts,
  showDiscard,
  setShowDiscard,
  overdrawnCards,
  selectFromDiscard,
  setSelectFromDiscard,
  endTurnPlayer,
  playCard,
  playCardFromDiscard,
  handleRematch,
  handleSpSkill,
  handleSurrender,
}) => {
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    if (!selectFromDiscard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectFromDiscard(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectFromDiscard, setSelectFromDiscard]);

  const isEndTurnDisabled = !(
    gameState.isPlayerTurn &&
    !gameState.turnBanner &&
    !gameState.isCoinFlipPhase &&
    !gameState.isAnimating
  );
  const isSpReady = !isEndTurnDisabled && !gameState.player.specialUsed;

  return (
    <>
      <div className="orientation-warning" role="alert">
        <Smartphone size={56} className="orientation-warning-icon" aria-hidden="true" />
        <h2>画面を横向きにしてください</h2>
        <p>このゲームは横画面専用です</p>
      </div>

      <div className="game-container">
        <div className="battle-stage">
          {/* Top-right Turn Indicator, Theme Toggle & Surrender */}
          <div className="battle-top-controls">
            <span className={`turn-pill ${gameState.isPlayerTurn ? 'is-your-turn' : ''}`}>
              <span>Turn {gameState.turn}</span>
              <span>·</span>
              <span>{gameState.isPlayerTurn ? 'YOUR TURN' : 'ENEMY TURN'}</span>
            </span>

            <button
              type="button"
              className="btn btn-outline btn-icon"
              style={{ minWidth: '32px', minHeight: '32px', padding: '5px' }}
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'ライトモードへ切替' : 'ダークモードへ切替'}
            >
              {theme === 'dark' ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
            </button>

            {!gameState.battleResult && (
              <button
                type="button"
                className="btn btn-outline btn-sm btn-pill"
                onClick={handleSurrender}
              >
                <Flag size={13} aria-hidden="true" />
                <span>降参</span>
              </button>
            )}
          </div>

          {gameState.turnBanner && (
            <div className="turn-banner" role="status" aria-live="polite">
              {gameState.turnBanner}
            </div>
          )}

          {gameState.enemyPlayedCard && !gameState.turnBanner && (
            <div className="enemy-played-popup">
              <StandardCard card={gameState.enemyPlayedCard} />
            </div>
          )}

          {overdrawnCards.map((od) => (
            <div
              key={od.id}
              className={`overdraw-container ${od.isPlayer ? 'player' : 'enemy'}`}
            >
              <StandardCard card={od.card} />
            </div>
          ))}

          {/* Floating Effect Badges (Lucide Icons — Zero Raw Emojis) */}
          {damageTexts.map((dt) => (
            <div
              key={dt.id}
              className={`floating-effect-badge ${dt.cssClass || 'damage-text'}`}
              style={{ left: `${dt.x}px`, top: `${dt.y}px` }}
            >
              {renderFloatingIcon(dt.kind)}
              <span>{dt.text}</span>
            </div>
          ))}

          <div className="enemy-hand-container" aria-label={`相手の手札 ${gameState.enemy.hand.length}枚`}>
            {gameState.enemy.hand.map((_: CardData, i: number) => (
              <div key={i} className="enemy-card-back" />
            ))}
          </div>

          <div className="board-area">
            <div
              className={`status-effect-wrapper ${
                gameState.animations?.enemyDamage
                  ? 'glow-damage'
                  : gameState.animations?.enemyHeal
                  ? 'glow-heal'
                  : gameState.animations?.enemyShield
                  ? 'glow-shield'
                  : ''
              }`}
            >
              <PlayerStatus
                data={gameState.enemy}
                isEnemy={true}
                isShaking={gameState.animations?.enemyShake}
                onDiscardClick={(owner) => setShowDiscard({ show: true, owner })}
              />
            </div>

            <SetlistBoard gameState={gameState} setSelectedCard={setSelectedCard} />

            <div
              className={`status-effect-wrapper ${
                gameState.animations?.playerDamage
                  ? 'glow-damage'
                  : gameState.animations?.playerHeal
                  ? 'glow-heal'
                  : gameState.animations?.playerShield
                  ? 'glow-shield'
                  : ''
              }`}
            >
              <PlayerStatus
                data={gameState.player}
                isEnemy={false}
                isShaking={gameState.animations?.playerShake}
                onDiscardClick={(owner) => setShowDiscard({ show: true, owner })}
              />
            </div>
          </div>

          {/* Right HUD Rail: Voltage + SP Skill + End Turn */}
          <aside className="battle-right-rail" aria-label="ボルテージと行動操作">
            <div
              className={`voltage-effect-wrapper ${
                gameState.animations?.playerVoltage || gameState.animations?.enemyVoltage
                  ? 'glow-voltage'
                  : ''
              }`}
            >
              <VoltageSidebar player={gameState.player} enemy={gameState.enemy} />
            </div>

            <div className="battle-actions-stack">
              <div className="sp-control">
                <div className={`sp-btn-wrap ${isSpReady ? 'border-beam-wrap' : ''}`}>
                  <button
                    type="button"
                    className="btn-special"
                    onClick={handleSpSkill}
                    disabled={!isSpReady}
                    aria-label="SPスキル発動（ボルテージ+4）"
                  >
                    SP
                  </button>
                </div>
                <span className="sp-caption">ボルテージ +4</span>
              </div>

              <button
                type="button"
                className="end-turn-btn"
                onClick={endTurnPlayer}
                disabled={isEndTurnDisabled}
              >
                END TURN
              </button>
            </div>
          </aside>

          <PlayerHand gameState={gameState} setSelectedCard={setSelectedCard} />

          {/* Select Card From Discard Dialog */}
          {selectFromDiscard && (
            <div
              className="dialog-overlay"
              role="dialog"
              aria-modal="true"
              aria-labelledby="select-discard-title"
              onClick={() => setSelectFromDiscard(null)}
            >
              <div className="dialog-panel dialog-panel-lg" onClick={(e) => e.stopPropagation()}>
                <div className="dialog-header">
                  <h2 id="select-discard-title" className="dialog-title">
                    コスト{selectFromDiscard.maxCost}以下のカードを選んで使用
                  </h2>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    onClick={() => setSelectFromDiscard(null)}
                    aria-label="閉じる"
                  >
                    <X size={18} aria-hidden="true" />
                  </button>
                </div>
                <div className="dialog-body">
                  <div className="modal-card-grid">
                    {gameState.player.discard
                      .filter(
                        (c: CardData) =>
                          (Number(c.コスト) || 0) <= selectFromDiscard.maxCost &&
                          c.id !== selectFromDiscard.excludeId
                      )
                      .map((card: CardData, idx: number) => (
                        <div
                          key={card.id || `${card.曲名}-${idx}`}
                          onClick={() => playCardFromDiscard(card)}
                        >
                          <StandardCard card={card} />
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          <CardPreviewModal
            selectedCard={selectedCard}
            gameState={gameState}
            playCard={playCard}
            setSelectedCard={setSelectedCard}
          />
          <DiscardModal
            showDiscard={showDiscard}
            setShowDiscard={setShowDiscard}
            gameState={gameState}
            setSelectedCard={setSelectedCard}
          />
          <BattleResultOverlay
            gameState={gameState}
            gameMode={gameMode}
            isHost={isHost}
            roomId={roomId}
            handleRematch={handleRematch}
            setScreen={setScreen}
          />
        </div>
      </div>
    </>
  );
};