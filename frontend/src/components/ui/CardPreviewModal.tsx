// src/components/ui/CardPreviewModal.tsx
import React, { useEffect } from 'react';
import { Shield, Zap, HeartPulse, Swords, Play, X } from 'lucide-react';
import { canPlayCard, getCalculatedCost } from '../../utils/battleEngine';
import { getUnitThemeClass } from './Card';
import { GameState, CardData } from '../../types';

interface CardPreviewModalProps {
  selectedCard: CardData | null;
  gameState: GameState;
  playCard: (card: CardData, isPlayer: boolean) => void;
  setSelectedCard: (card: CardData | null) => void;
}

export const CardPreviewModal: React.FC<CardPreviewModalProps> = ({
  selectedCard,
  gameState,
  playCard,
  setSelectedCard,
}) => {
  useEffect(() => {
    if (!selectedCard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedCard(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCard, setSelectedCard]);

  if (!selectedCard) return null;

  const calcCost = getCalculatedCost(selectedCard, gameState.player);
  const playCheck = canPlayCard(selectedCard, gameState.player);
  const isTurnReady =
    !selectedCard._isPreviewOnly &&
    gameState.isPlayerTurn &&
    !gameState.turnBanner &&
    !gameState.isCoinFlipPhase &&
    !gameState.isAnimating;
  const canPlay = isTurnReady && playCheck.playable;

  return (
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
        <div className="card-preview-cost">{calcCost}</div>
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
          {isTurnReady && !playCheck.playable && playCheck.reason && (
            <div className="form-error" role="status">
              <span>{playCheck.reason}</span>
            </div>
          )}
          <div className="card-preview-actions">
            {canPlay && (
              <button
                type="button"
                className="btn btn-accent"
                onClick={() => {
                  playCard(selectedCard, true);
                  setSelectedCard(null);
                }}
                autoFocus
              >
                <Play size={16} aria-hidden="true" />
                <span>使用する</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setSelectedCard(null)}
            >
              <X size={16} aria-hidden="true" />
              <span>閉じる</span>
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
  );
};