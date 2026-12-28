// src/App.tsx
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  createInitialState,
  getAvailableCards,
  buildDeckFromList,
  STARTER_DECKS,
  generateCPUDeck,
  createOnlineInitialState,
} from './utils/gameLogic';
import {
  createRoom,
  watchRoomsList,
  joinRoom,
  startGameInDB,
  watchRoom,
  watchAuthState,
  deleteRoom,
  type RoomData,
} from './utils/firebase';
import { CARD_BY_NAME, parseStoredBattleSession, sanitizeText } from './utils/security';
import type { CardData, GameMode, GameState, ScreenName } from './types';
import { Home } from './components/screens/Home';
import { Auth } from './components/screens/Auth';
import { BGMProvider } from './context/BGMContext';
import { BGMController } from './components/ui/BGMController';
import { useFeedback } from './context/FeedbackContext';

// Lazy-load heavy feature screens to keep initial bundle small
const DeckBuilder = lazy(() =>
  import('./components/screens/DeckBuilder').then((m) => ({ default: m.DeckBuilder }))
);
const Lobby = lazy(() =>
  import('./components/screens/Lobby').then((m) => ({ default: m.Lobby }))
);
const WaitingRoom = lazy(() =>
  import('./components/screens/WaitingRoom').then((m) => ({ default: m.WaitingRoom }))
);
const Battle = lazy(() =>
  import('./components/screens/Battle').then((m) => ({ default: m.Battle }))
);

// Firebase RTDB strips empty arrays; restore safe structure defensively
const sanitizeGameState = (state: any): GameState => {
  if (!state) return state;
  return {
    ...state,
    setlist: state.setlist || [],
    animations: state.animations || {},
    player: {
      ...state.player,
      hand: state.player?.hand || [],
      deck: state.player?.deck || [],
      discard: state.player?.discard || [],
      buffs: {
        ...state.player?.buffs,
        turnCardsPlayed: state.player?.buffs?.turnCardsPlayed || [],
        turnCardsPlayedDetails: state.player?.buffs?.turnCardsPlayedDetails || [],
        queuedEndTurnEffects: state.player?.buffs?.queuedEndTurnEffects || [],
      },
    },
    enemy: {
      ...state.enemy,
      hand: state.enemy?.hand || [],
      deck: state.enemy?.deck || [],
      discard: state.enemy?.discard || [],
      buffs: {
        ...state.enemy?.buffs,
        turnCardsPlayed: state.enemy?.buffs?.turnCardsPlayed || [],
        turnCardsPlayedDetails: state.enemy?.buffs?.turnCardsPlayedDetails || [],
        queuedEndTurnEffects: state.enemy?.buffs?.queuedEndTurnEffects || [],
      },
    },
  };
};

const ScreenFallback = ({ label = 'Loading...' }: { label?: string }) => (
  <div className="app-loading-screen" role="status" aria-live="polite">
    <div className="app-spinner" aria-hidden="true" />
    <span className="app-loading-label">{label}</span>
  </div>
);

function App() {
  const { showToast } = useFeedback();

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [screen, setScreen] = useState<ScreenName>('home');
  const [playerName, setPlayerName] = useState<string>('');
  const [gameMode, setGameMode] = useState<GameMode>(null);

  const [selectedUnit, setSelectedUnit] = useState<string | null>(null);
  const [deckList, setDeckList] = useState<Record<string, number>>({});
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [selectedCard, setSelectedCard] = useState<CardData | null>(null);

  const [roomId, setRoomId] = useState<string>('');
  const [isHost, setIsHost] = useState<boolean>(false);
  const [roomsList, setRoomsList] = useState<RoomData[]>([]);
  const [roomData, setRoomData] = useState<RoomData | null>(null);

  const unsubscribeRoomRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const unsubscribe = watchAuthState((currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Safely restore active online session if valid
  useEffect(() => {
    const session = parseStoredBattleSession(localStorage.getItem('battleSession'));
    if (session) {
      setRoomId(session.roomId);
      setIsHost(session.isHost);
      if (session.playerName) setPlayerName(session.playerName);
      setGameMode('online');
      setScreen('waitingRoom');
    } else if (localStorage.getItem('battleSession')) {
      localStorage.removeItem('battleSession');
    }
  }, []);

  // Clean up online session when returning to home
  useEffect(() => {
    if (screen === 'home') {
      localStorage.removeItem('battleSession');
      setRoomId('');
      setRoomData(null);
      setGameState(null);
      if (unsubscribeRoomRef.current) {
        unsubscribeRoomRef.current();
        unsubscribeRoomRef.current = null;
      }
    }
  }, [screen]);

  // Watch open lobby rooms
  useEffect(() => {
    if (screen === 'lobby') {
      const unsub = watchRoomsList((rooms) => setRoomsList(rooms));
      return () => unsub();
    }
  }, [screen]);

  // Watch active room in waitingRoom / battle
  useEffect(() => {
    if (!roomId || (screen !== 'waitingRoom' && screen !== 'battle')) return;

    unsubscribeRoomRef.current = watchRoom(roomId, (data) => {
      if (!data) {
        showToast('対戦ルームが終了または解散されました。', 'info');
        setScreen('home');
        return;
      }
      setRoomData(data);

      if (data.status === 'playing' && data.gameState) {
        const safeState = sanitizeGameState(data.gameState);
        setGameState(safeState);
        if (screen !== 'battle') setScreen('battle');
      }
    });

    return () => {
      if (unsubscribeRoomRef.current) {
        unsubscribeRoomRef.current();
        unsubscribeRoomRef.current = null;
      }
    };
  }, [roomId, screen, showToast]);

  const availableCards = useMemo(
    () => (selectedUnit ? getAvailableCards(selectedUnit) : []),
    [selectedUnit]
  );

  const deckTotal = useMemo(
    () => Object.values(deckList).reduce((sum, count) => sum + count, 0),
    [deckList]
  );

  const { manaCurve, maxManaCount } = useMemo(() => {
    const curve = [0, 0, 0, 0, 0, 0, 0, 0];
    Object.entries(deckList).forEach(([name, count]) => {
      const card = CARD_BY_NAME.get(name);
      const cost = Math.min(Math.max(0, Number(card?.コスト) || 0), 7);
      curve[cost] += count;
    });
    return { manaCurve: curve, maxManaCount: Math.max(1, ...curve) };
  }, [deckList]);

  const addCardToDeck = useCallback(
    (cardName: string) => {
      if (deckTotal >= 30) return;
      const current = deckList[cardName] || 0;
      if (current >= 3) return;
      if (cardName === 'On your mark(102期Ver.)' && current >= 2) {
        showToast('「On your mark(102期Ver.)」はデッキに2枚までしか入れられません。', 'info');
        return;
      }
      setDeckList((prev) => ({ ...prev, [cardName]: (prev[cardName] || 0) + 1 }));
    },
    [deckList, deckTotal, showToast]
  );

  const removeCardFromDeck = useCallback((cardName: string) => {
    setDeckList((prev) => {
      const current = prev[cardName] || 0;
      if (current <= 0) return prev;
      const next = { ...prev };
      if (current <= 1) delete next[cardName];
      else next[cardName] = current - 1;
      return next;
    });
  }, []);

  const loadStarterDeck = useCallback(() => {
    if (!selectedUnit) return;
    const starter = STARTER_DECKS[selectedUnit];
    if (!starter) return;
    const counts: Record<string, number> = {};
    starter.forEach((name) => {
      counts[name] = (counts[name] || 0) + 1;
    });
    setDeckList(counts);
    showToast(`${selectedUnit}のスターターデッキを読み込みました。`, 'success');
  }, [selectedUnit, showToast]);

  const expandDeckCardNames = useCallback(() => {
    const names: string[] = [];
    Object.entries(deckList).forEach(([name, count]) => {
      for (let i = 0; i < count; i++) names.push(name);
    });
    return names;
  }, [deckList]);

  const handleDeckComplete = useCallback(() => {
    if (gameMode === 'cpu') {
      const playerDeck = buildDeckFromList(expandDeckCardNames());
      const enemyDeck = generateCPUDeck();

      const state = createInitialState(
        { deck: playerDeck, unit: selectedUnit || 'スリーズブーケ' },
        enemyDeck
      );
      state.player.name = sanitizeText(playerName, 6, 'YOU');
      state.enemy.name = '寮母さん';

      setGameState(state);
      setScreen('battle');
    } else {
      setScreen('lobby');
    }
  }, [expandDeckCardNames, gameMode, playerName, selectedUnit]);

  const handleCreateRoom = useCallback(async () => {
    try {
      const playerDeck = buildDeckFromList(expandDeckCardNames());
      const safeName = sanitizeText(playerName, 6, '');
      const newRoomId = await createRoom(
        { deck: playerDeck, unit: selectedUnit || '' },
        safeName
      );
      setRoomId(newRoomId);
      setIsHost(true);
      setScreen('waitingRoom');
      localStorage.setItem(
        'battleSession',
        JSON.stringify({ roomId: newRoomId, isHost: true, playerName: safeName, gameMode: 'online' })
      );
      showToast(`ルーム ${newRoomId} を作成しました。`, 'success');
    } catch (error: any) {
      console.error('部屋作成エラー:', error);
      showToast(`部屋の作成に失敗しました: ${error?.message || '通信エラー'}`, 'error');
    }
  }, [expandDeckCardNames, playerName, selectedUnit, showToast]);

  const handleJoinRoom = useCallback(
    async (id: string) => {
      try {
        const playerDeck = buildDeckFromList(expandDeckCardNames());
        const safeName = sanitizeText(playerName, 6, '');
        await joinRoom(id, { deck: playerDeck, unit: selectedUnit || '' }, safeName);
        setRoomId(id);
        setIsHost(false);
        setScreen('waitingRoom');
        localStorage.setItem(
          'battleSession',
          JSON.stringify({ roomId: id, isHost: false, playerName: safeName, gameMode: 'online' })
        );
      } catch (error: any) {
        showToast(error?.message || 'ルームに参加できませんでした。', 'error');
      }
    },
    [expandDeckCardNames, playerName, selectedUnit, showToast]
  );

  const handleLeaveWaitingRoom = useCallback(async () => {
    try {
      if (isHost && roomId) {
        await deleteRoom(roomId);
      }
    } catch (error) {
      console.error('ルーム解散エラー:', error);
    } finally {
      localStorage.removeItem('battleSession');
      setRoomId('');
      setRoomData(null);
      setScreen('lobby');
    }
  }, [isHost, roomId]);

  const handleHostStartGame = useCallback(async () => {
    if (!roomData || !roomData.clientDeck) return;
    try {
      const initialState = createOnlineInitialState(roomData.hostDeck, roomData.clientDeck);
      initialState.player.name = roomData.hostName || 'YOU';
      initialState.enemy.name = roomData.clientName || '相手';
      await startGameInDB(roomId, initialState);
    } catch (error: any) {
      showToast(error?.message || 'バトル開始に失敗しました。', 'error');
    }
  }, [roomData, roomId, showToast]);

  const renderContent = () => {
    if (authLoading) {
      return <ScreenFallback label="認証状態を確認中..." />;
    }

    if (!user) {
      return <Auth />;
    }

    if (screen === 'home') {
      return (
        <Home
          playerName={playerName}
          setPlayerName={setPlayerName}
          setGameMode={setGameMode}
          setScreen={setScreen}
          user={user}
        />
      );
    }

    return (
      <Suspense fallback={<ScreenFallback label="画面を読み込み中..." />}>
        {screen === 'lobby' && (
          <Lobby
            roomsList={roomsList}
            handleCreateRoom={handleCreateRoom}
            handleJoinRoom={handleJoinRoom}
            setScreen={setScreen}
          />
        )}

        {screen === 'waitingRoom' && (
          <WaitingRoom
            isHost={isHost}
            playerName={playerName}
            roomData={roomData}
            roomId={roomId}
            handleHostStartGame={handleHostStartGame}
            onLeaveRoom={handleLeaveWaitingRoom}
          />
        )}

        {screen === 'deckBuilder' && (
          <DeckBuilder
            gameMode={gameMode}
            setScreen={setScreen}
            deckTotal={deckTotal}
            selectedUnit={selectedUnit}
            setSelectedUnit={setSelectedUnit}
            manaCurve={manaCurve}
            maxManaCount={maxManaCount}
            handleDeckComplete={handleDeckComplete}
            loadStarterDeck={loadStarterDeck}
            deckList={deckList}
            setDeckList={setDeckList}
            availableCards={availableCards}
            selectedCard={selectedCard}
            setSelectedCard={setSelectedCard}
            removeCardFromDeck={removeCardFromDeck}
            addCardToDeck={addCardToDeck}
            user={user}
          />
        )}

        {screen === 'battle' && gameState && (
          <Battle
            gameState={gameState}
            setGameState={setGameState}
            gameMode={gameMode}
            roomId={roomId}
            isHost={isHost}
            setScreen={setScreen}
            selectedCard={selectedCard}
            setSelectedCard={setSelectedCard}
          />
        )}
      </Suspense>
    );
  };

  return (
    <div className="app-wrapper">
      {!authLoading && user ? (
        <BGMProvider>
          <BGMController />
          {renderContent()}
        </BGMProvider>
      ) : (
        renderContent()
      )}
    </div>
  );
}

export default App;