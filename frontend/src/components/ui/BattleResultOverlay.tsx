// src/components/ui/BattleResultOverlay.tsx
import React from 'react';
import { Home, MinusCircle, RotateCcw, ShieldAlert, Trophy } from 'lucide-react';
import { deleteRoom } from '../../utils/firebase';
import type { GameMode, GameState, ScreenName } from '../../types';

interface BattleResultOverlayProps {
  gameState: GameState;
  gameMode: GameMode;
  isHost: boolean;
  roomId: string;
  handleRematch: () => void;
  setScreen: (screen: ScreenName) => void;
}

export const BattleResultOverlay: React.FC<BattleResultOverlayProps> = ({
  gameState,
  gameMode,
  isHost,
  roomId,
  handleRematch,
  setScreen,
}) => {
  if (!gameState.battleResult) return null;

  const isWin = gameState.battleResult === 'WIN';
  const isLose = gameState.battleResult === 'LOSE';
  const stateModifier = isWin ? 'is-win' : isLose ? 'is-lose' : 'is-draw';

  return (
    <div className="battle-end-overlay" role="dialog" aria-modal="true" aria-label="バトル結果">
      <div className="battle-end-card">
        <div className={`battle-result-icon ${stateModifier}`} aria-hidden="true">
          {isWin ? (
            <Trophy size={28} />
          ) : isLose ? (
            <ShieldAlert size={28} />
          ) : (
            <MinusCircle size={28} />
          )}
        </div>

        <h2 className={`battle-result-text ${stateModifier}`}>
          {isWin ? 'Victory!' : isLose ? 'Defeat...' : 'Draw'}
        </h2>

        <div className="battle-result-stats">
          <div className="battle-stat-tile">
            <span>経過ターン</span>
            <strong>Turn {gameState.turn}</strong>
          </div>
          <div className="battle-stat-tile">
            <span>残りメンタル</span>
            <strong>
              {gameState.player.hp} / {gameState.player.maxHp}
            </strong>
          </div>
        </div>

        <div className="battle-end-actions">
          {gameMode === 'cpu' && (
            <button type="button" className="btn btn-primary btn-lg" onClick={handleRematch}>
              <RotateCcw size={17} aria-hidden="true" />
              <span>もう一度戦う</span>
            </button>
          )}
          <button
            type="button"
            className="btn btn-outline btn-lg"
            onClick={() => {
              if (gameMode === 'online' && isHost && roomId) {
                deleteRoom(roomId).catch(() => {});
              }
              setScreen('home');
            }}
          >
            <Home size={17} aria-hidden="true" />
            <span>ホームに戻る</span>
          </button>
        </div>
      </div>
    </div>
  );
};