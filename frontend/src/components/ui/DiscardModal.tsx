// src/components/ui/DiscardModal.tsx
import React, { useEffect } from 'react';
import { Trash2, X } from 'lucide-react';
import { CardData, GameState } from '../../types';
import { StandardCard } from './Card';

interface DiscardModalProps {
  showDiscard: { show: boolean; owner: 'player' | 'enemy' | null };
  setShowDiscard: (show: { show: boolean; owner: 'player' | 'enemy' | null }) => void;
  gameState: GameState;
  setSelectedCard?: (card: CardData | null) => void;
}

export const DiscardModal: React.FC<DiscardModalProps> = ({
  showDiscard,
  setShowDiscard,
  gameState,
  setSelectedCard,
}) => {
  useEffect(() => {
    if (!showDiscard.show) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowDiscard({ show: false, owner: null });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showDiscard.show, setShowDiscard]);

  if (!showDiscard.show) return null;
  const isPlayer = showDiscard.owner === 'player';
  const discardPile = isPlayer ? gameState.player.discard : gameState.enemy.discard;

  return (
    <div
      className="dialog-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="discard-modal-title"
      onClick={() => setShowDiscard({ show: false, owner: null })}
    >
      <div className="dialog-panel dialog-panel-lg" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-header">
          <h2 id="discard-modal-title" className="dialog-title">
            <Trash2 size={18} aria-hidden="true" />
            <span>
              {isPlayer ? '自分の捨て札' : '相手の捨て札'}（{discardPile.length}枚）
            </span>
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => setShowDiscard({ show: false, owner: null })}
            aria-label="閉じる"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="dialog-body">
          {discardPile.length === 0 ? (
            <div className="modal-empty-state">捨て札はまだありません。</div>
          ) : (
            <div className="modal-card-grid">
              {discardPile.map((card: CardData, idx: number) => (
                <div
                  key={card.id || `${card.曲名}-${idx}`}
                  onClick={() => {
                    if (setSelectedCard) setSelectedCard({ ...card, _isPreviewOnly: true });
                  }}
                >
                  <StandardCard card={card} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};