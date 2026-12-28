// src/components/ui/SetlistBoard.tsx
import React, { useEffect, useState } from 'react';
import { History, X } from 'lucide-react';
import { CardData, GameState } from '../../types';
import { StandardCard } from './Card';

interface SetlistBoardProps {
  gameState: GameState;
  setSelectedCard?: (card: CardData | null) => void;
}

export const SetlistBoard: React.FC<SetlistBoardProps> = ({ gameState, setSelectedCard }) => {
  const { setlist } = gameState;
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (!showModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showModal]);

  if (!setlist || setlist.length === 0) return null;

  const visibleStack = setlist.slice(-5);

  const handleStackClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setShowModal(true);
  };

  return (
    <>
      <div className="setlist-stack" aria-label={`セットリスト履歴（${setlist.length}枚）`}>
        {visibleStack.map((item: any, idx: number) => {
          const actualCard = item.card ? item.card : item;
          const offset = idx * 4;
          const isLatest = idx === visibleStack.length - 1;

          return (
            <div
              key={idx}
              className={`setlist-item ${isLatest ? 'is-latest border-beam-wrap' : ''}`}
              style={{
                transform: `translate(calc(-50% + ${offset}px), calc(-50% + ${offset}px))`,
                zIndex: idx + 1,
                filter: isLatest ? 'none' : 'brightness(0.84)',
                pointerEvents: isLatest ? 'auto' : 'none',
                cursor: isLatest ? 'pointer' : 'default',
              }}
              onClick={isLatest ? handleStackClick : undefined}
              role={isLatest ? 'button' : undefined}
              tabIndex={isLatest ? 0 : undefined}
              aria-label={isLatest ? `セットリスト履歴を開く（全${setlist.length}枚）` : undefined}
              onKeyDown={
                isLatest
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setShowModal(true);
                      }
                    }
                  : undefined
              }
            >
              <StandardCard card={actualCard} />
              {isLatest && <span className="setlist-count-chip">{setlist.length}枚</span>}
            </div>
          );
        })}
      </div>

      {showModal && (
        <div
          className="dialog-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="setlist-modal-title"
          onClick={() => setShowModal(false)}
        >
          <div className="dialog-panel dialog-panel-lg" onClick={(e) => e.stopPropagation()}>
            <div className="dialog-header">
              <h2 id="setlist-modal-title" className="dialog-title">
                <History size={18} aria-hidden="true" />
                <span>セットリスト履歴（{setlist.length}枚）</span>
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setShowModal(false)}
                aria-label="閉じる"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="dialog-body">
              <div className="modal-card-grid">
                {[...setlist].reverse().map((item: any, idx: number) => {
                  const actualCard = item.card ? item.card : item;
                  return (
                    <div
                      key={idx}
                      onClick={() => {
                        if (setSelectedCard) setSelectedCard({ ...actualCard, _isPreviewOnly: true });
                      }}
                    >
                      <StandardCard card={actualCard} />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};