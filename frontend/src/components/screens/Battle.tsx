// src/components/screens/Battle.tsx
import React, { useEffect, useState } from 'react';
import type { CardData, GameMode, GameState, ScreenName } from '../../types';
import { useBattleLogic } from '../../hooks/useBattleLogic';
import { BattleBoard } from './BattleBoard';
import { updateGameStateToDB } from '../../utils/firebase';
import { sanitizeForFirebase } from '../../utils/security';

interface BattleProps {
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState | null>>;
  gameMode: GameMode;
  roomId: string;
  isHost: boolean;
  setScreen: (screen: ScreenName) => void;
  selectedCard: CardData | null;
  setSelectedCard: (card: CardData | null) => void;
}

const flipState = (state: GameState | null): GameState | null => {
  if (!state) return state;
  return {
    ...state,
    player: state.enemy,
    enemy: state.player,
    isPlayerTurn: !state.isPlayerTurn,
    battleResult: (state.battleResult === 'WIN'
      ? 'LOSE'
      : state.battleResult === 'LOSE'
      ? 'WIN'
      : state.battleResult) as 'WIN' | 'LOSE' | 'DRAW' | null,
    turnBanner: state.turnBanner?.includes('YOU')
      ? state.turnBanner.replace('YOU', 'ENEMY')
      : state.turnBanner?.includes('YOUR')
      ? state.turnBanner.replace('YOUR', 'ENEMY')
      : state.turnBanner?.includes('ENEMY') && state.turnBanner.includes('TURN')
      ? state.turnBanner.replace('ENEMY', 'YOUR')
      : state.turnBanner?.includes('ENEMY')
      ? state.turnBanner.replace('ENEMY', 'YOU')
      : state.turnBanner,
  };
};

export const Battle: React.FC<BattleProps> = (props) => {
  const isGuest = props.gameMode === 'online' && !props.isHost;
  const [disconnectCount, setDisconnectCount] = useState<number | null>(null);

  // Clear own disconnect flag on reconnect
  useEffect(() => {
    if (props.gameMode !== 'online' || !props.roomId || !props.gameState || props.gameState.battleResult) {
      return;
    }

    const amIDisconnected = props.isHost
      ? props.gameState.hostDisconnected
      : props.gameState.guestDisconnected;
    if (amIDisconnected) {
      props.setGameState((current) => {
        if (!current || current.battleResult) return current;
        const nextState: GameState = {
          ...current,
          hostDisconnected: props.isHost ? false : current.hostDisconnected,
          guestDisconnected: !props.isHost ? false : current.guestDisconnected,
        };
        updateGameStateToDB(props.roomId, nextState).catch(() => {});
        return nextState;
      });
    }
  }, [
    props.gameState?.hostDisconnected,
    props.gameState?.guestDisconnected,
    props.isHost,
    props.gameMode,
    props.roomId,
    props.setGameState,
  ]);

  // Mark disconnect flag on browser close/reload
  useEffect(() => {
    if (props.gameMode !== 'online' || !props.roomId || props.gameState?.battleResult) return;

    const handleDisconnect = () => {
      props.setGameState((current) => {
        if (!current || current.battleResult) return current;
        const nextState: GameState = {
          ...current,
          hostDisconnected: props.isHost ? true : current.hostDisconnected || false,
          guestDisconnected: !props.isHost ? true : current.guestDisconnected || false,
        };
        updateGameStateToDB(props.roomId, nextState).catch(() => {});
        return nextState;
      });
    };

    window.addEventListener('beforeunload', handleDisconnect);
    return () => window.removeEventListener('beforeunload', handleDisconnect);
  }, [props.gameMode, props.roomId, props.isHost, props.gameState?.battleResult, props.setGameState]);

  // 60-second grace timer when opponent disconnects
  useEffect(() => {
    if (props.gameMode !== 'online' || !props.gameState || props.gameState.battleResult) return;

    const isOpponentDisconnected = props.isHost
      ? props.gameState.guestDisconnected
      : props.gameState.hostDisconnected;

    if (isOpponentDisconnected) {
      setDisconnectCount(60);

      const interval = window.setInterval(() => {
        setDisconnectCount((prev) => {
          if (prev === null) return null;
          if (prev <= 1) {
            window.clearInterval(interval);
            props.setGameState((prevDB) => {
              if (!prevDB || prevDB.battleResult) return prevDB;
              const finalResult = props.isHost ? 'WIN' : 'LOSE';
              const finalState: GameState = { ...prevDB, battleResult: finalResult };
              updateGameStateToDB(props.roomId, finalState).catch(() => {});
              return finalState;
            });
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => window.clearInterval(interval);
    } else {
      setDisconnectCount(null);
    }
  }, [
    props.gameState?.hostDisconnected,
    props.gameState?.guestDisconnected,
    props.isHost,
    props.gameMode,
    props.roomId,
    props.setGameState,
  ]);

  const baseLocalState = isGuest ? flipState(props.gameState) : props.gameState;

  // Avoid mutating props.gameState directly when overlaying disconnect banner
  const isOpponentDisconnected = props.isHost
    ? props.gameState.guestDisconnected
    : props.gameState.hostDisconnected;

  const localGameState =
    baseLocalState && isOpponentDisconnected && !props.gameState.battleResult && disconnectCount !== null
      ? {
          ...baseLocalState,
          turnBanner: `相手の通信が切断されました。復帰を待っています...（残り${disconnectCount}秒）`,
        }
      : baseLocalState;

  const logic = useBattleLogic({
    ...props,
    gameState: localGameState as GameState,
    setGameState: (action: any) => {
      props.setGameState((realPrev) => {
        if (!isGuest) return typeof action === 'function' ? action(realPrev) : action;
        const fakePrev = flipState(realPrev);
        const fakeNext = typeof action === 'function' ? action(fakePrev) : action;
        return flipState(fakeNext);
      });
    },
    syncDB: (fakedState: GameState) => {
      const realState = isGuest ? flipState(fakedState) : fakedState;
      if (!realState) return;
      updateGameStateToDB(props.roomId, sanitizeForFirebase(realState)).catch((err) => {
        console.error('同期エラー:', err);
      });
    },
  });

  if (!localGameState) return null;

  const isMyTurn =
    localGameState.isPlayerTurn &&
    !localGameState.turnBanner &&
    !localGameState.isCoinFlipPhase &&
    !localGameState.isAnimating &&
    disconnectCount === null;

  const safeLogic = {
    ...logic,
    playCard: (card: CardData, isPlayer: boolean, ignoreCost?: boolean) => {
      if (isPlayer && !isMyTurn && !ignoreCost) return;
      logic.playCard(card, isPlayer, ignoreCost);
    },
    endTurnPlayer: () => {
      if (!isMyTurn) return;
      logic.endTurnPlayer();
    },
    handleSpSkill: () => {
      if (!isMyTurn) return;
      logic.handleSpSkill();
    },
  };

  return <BattleBoard {...props} gameState={localGameState} {...safeLogic} />;
};