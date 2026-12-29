// src/components/ui/PlayerHand.tsx
import React from 'react';
import { Shield, Zap, HeartPulse, Swords } from 'lucide-react';
import { canPlayCard, getCalculatedCost } from '../../utils/battleEngine';
import { formatSingingLabel, getUnitThemeClass } from './Card';
import { GameState, CardData } from '../../types';

interface PlayerHandProps {
  gameState: GameState;
  setSelectedCard: (card: CardData | null) => void;
}

export const PlayerHand: React.FC<PlayerHandProps> = ({ gameState, setSelectedCard }) => {
  const { player, isPlayerTurn, turnBanner, isCoinFlipPhase, isAnimating } = gameState;
  const handCount = player.hand.length;
  const centerIdx = (handCount - 1) / 2;

  return (
    <div
      className="hand-container"
      style={{ '--hand-count': Math.max(1, handCount) } as React.CSSProperties}
      aria-label="自分の手札"
    >
      {player.hand.map((card: CardData, idx: number) => {
        const calcCost = getCalculatedCost(card, player);
        const playCheck = canPlayCard(card, player);
        const canPlay =
          isPlayerTurn &&
          playCheck.playable &&
          !turnBanner &&
          !isCoinFlipPhase &&
          !isAnimating;

        const relativePos = idx - centerIdx;
        const rotation = relativePos * 1.6;
        const translateY = Math.pow(relativePos, 2) * 0.7;
        const unitClass = getUnitThemeClass(card.歌唱);

        return (
          <div
            key={card.id || `${card.曲名}-${idx}`}
            className={`card ${unitClass} ${canPlay ? 'is-playable' : 'is-unplayable'}`}
            style={
              {
                '--card-ty': `${translateY}px`,
                '--card-rot': `${rotation}deg`,
                zIndex: idx + 1,
              } as React.CSSProperties
            }
            onClick={() => setSelectedCard(card)}
            role="button"
            tabIndex={0}
            aria-label={`${card.曲名} コスト${calcCost}${canPlay ? '（使用可能）' : ''}`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelectedCard(card);
              }
            }}
          >
            <div className="card-cost">{calcCost}</div>
            <div className="card-title">{card.曲名}</div>
            <div className="card-tags">
              <span>{formatSingingLabel(card.歌唱)}</span>
              <span>{card.センター}</span>
            </div>
            <div className="card-stats">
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
            <div className="card-effect">
              {card.効果1 && <div className="card-effect-line">{card.効果1}</div>}
              {card.効果2 && <div className="card-effect-line">{card.効果2}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
};