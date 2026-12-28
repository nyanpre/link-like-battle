// src/utils/firebase.ts
import { initializeApp } from 'firebase/app';
import {
  getDatabase,
  ref,
  set,
  onValue,
  get,
  update,
  remove,
  runTransaction,
} from 'firebase/database';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInAnonymously,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { GameState, CardData, SavedDeck } from '../types';
import {
  generateSecureRoomId,
  isValidRoomId,
  isValidUid,
  sanitizeForFirebase,
  sanitizeText,
  validateDeckCards,
} from './security';

// Support environment overrides while keeping existing GitHub Pages deployment working
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyAb1mwHVwbxJbbf2WAFlqclFPGRUid4Oeg",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "link-like-battle.firebaseapp.com",
  databaseURL:
    import.meta.env.VITE_FIREBASE_DATABASE_URL ||
    "https://link-like-battle-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "link-like-battle",
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "link-like-battle.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "452412670826",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:452412670826:web:3bcee6fa21c456202a5b13",
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);

const ROOM_STALE_MS = 2 * 60 * 60 * 1000; // 2 hours

export interface DeckData {
  deck: CardData[];
  unit: string;
}

export interface RoomData {
  id?: string;
  status: 'waiting' | 'ready' | 'playing';
  hostUid?: string;
  hostName: string;
  roomName: string;
  hostDeck: DeckData;
  clientUid?: string | null;
  clientName: string | null;
  clientDeck: DeckData | null;
  gameState: GameState | null;
  createdAt?: number;
}

function assertAuthenticatedUser(): User {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('ログインが必要です。再度ログインしてください。');
  }
  return user;
}

export const createRoom = async (hostDeckData: DeckData, hostName: string): Promise<string> => {
  const user = assertAuthenticatedUser();
  const deckValidation = validateDeckCards(hostDeckData.deck);
  if (!deckValidation.valid) {
    throw new Error(deckValidation.reason || 'デッキデータが不正です。');
  }

  const safeHostName = sanitizeText(hostName, 6, 'YOU');
  const safeRoomLabel = sanitizeText(hostName, 6, '名無し');
  const safeUnit = sanitizeText(hostDeckData.unit, 24, '');

  // Generate collision-free cryptographic room ID (up to 5 retries)
  let roomId = '';
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = generateSecureRoomId(6);
    const existing = await get(ref(db, `rooms/${candidate}`));
    if (!existing.exists()) {
      roomId = candidate;
      break;
    }
  }
  if (!roomId) {
    throw new Error('ルームIDの生成に失敗しました。もう一度お試しください。');
  }

  const initialRoomData: RoomData = sanitizeForFirebase({
    status: 'waiting',
    hostUid: user.uid,
    hostName: safeHostName,
    roomName: `${safeRoomLabel}の部屋`,
    hostDeck: { deck: hostDeckData.deck, unit: safeUnit },
    clientUid: null,
    clientName: null,
    clientDeck: null,
    gameState: null,
    createdAt: Date.now(),
  });

  await set(ref(db, `rooms/${roomId}`), initialRoomData);
  return roomId;
};

export const watchRoomsList = (callback: (rooms: RoomData[]) => void) => {
  const roomsRef = ref(db, 'rooms');
  return onValue(roomsRef, (snapshot) => {
    const data = snapshot.val();
    const rooms: RoomData[] = [];
    const now = Date.now();
    if (data && typeof data === 'object') {
      Object.keys(data).forEach((key) => {
        if (!isValidRoomId(key)) return;
        const room = data[key];
        if (!room || room.status !== 'waiting' || room.clientName) return;
        if (typeof room.createdAt === 'number' && now - room.createdAt > ROOM_STALE_MS) return;
        rooms.push({ id: key, ...room });
      });
    }
    rooms.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    callback(rooms);
  });
};

export const joinRoom = async (
  roomId: string,
  clientDeckData: DeckData,
  clientName: string
): Promise<void> => {
  const user = assertAuthenticatedUser();
  if (!isValidRoomId(roomId)) {
    throw new Error('無効なルームIDです。');
  }
  const deckValidation = validateDeckCards(clientDeckData.deck);
  if (!deckValidation.valid) {
    throw new Error(deckValidation.reason || 'デッキデータが不正です。');
  }

  const safeClientName = sanitizeText(clientName, 6, 'YOU');
  const safeUnit = sanitizeText(clientDeckData.unit, 24, '');
  const roomRef = ref(db, `rooms/${roomId}`);

  // Use RTDB transaction to prevent race conditions when two players join simultaneously
  let rejectReason: string | null = null;
  const result = await runTransaction(roomRef, (current: RoomData | null) => {
    if (!current) {
      rejectReason = '部屋が見つかりません';
      return current;
    }
    if (current.status !== 'waiting') {
      rejectReason = '募集を終了しています';
      return;
    }
    if (current.clientName) {
      rejectReason = 'すでに満員です';
      return;
    }
    return sanitizeForFirebase({
      ...current,
      clientUid: user.uid,
      clientName: safeClientName,
      clientDeck: { deck: clientDeckData.deck, unit: safeUnit },
    });
  });

  if (!result.committed) {
    throw new Error(rejectReason || '部屋への参加に失敗しました');
  }
};

export const setClientReady = async (roomId: string): Promise<void> => {
  assertAuthenticatedUser();
  if (!isValidRoomId(roomId)) throw new Error('無効なルームIDです。');
  await update(ref(db, `rooms/${roomId}`), { status: 'ready' });
};

export const startGameInDB = async (roomId: string, initialState: GameState): Promise<void> => {
  assertAuthenticatedUser();
  if (!isValidRoomId(roomId)) throw new Error('無効なルームIDです。');
  await update(ref(db, `rooms/${roomId}`), {
    status: 'playing',
    gameState: sanitizeForFirebase(initialState),
  });
};

export const watchRoom = (roomId: string, callback: (data: RoomData | null) => void) => {
  if (!isValidRoomId(roomId)) {
    callback(null);
    return () => {};
  }
  return onValue(ref(db, `rooms/${roomId}`), (snapshot) => {
    callback(snapshot.val());
  });
};

export const updateGameStateToDB = async (
  roomId: string,
  newGameState: GameState
): Promise<void> => {
  assertAuthenticatedUser();
  if (!isValidRoomId(roomId)) throw new Error('無効なルームIDです。');
  await update(ref(db, `rooms/${roomId}`), {
    gameState: sanitizeForFirebase(newGameState),
  });
};

export const deleteRoom = async (roomId: string): Promise<void> => {
  assertAuthenticatedUser();
  if (!isValidRoomId(roomId)) return;
  await remove(ref(db, `rooms/${roomId}`));
};

// ==========================================
// 認証・アカウント関連の関数群
// ==========================================

export const signUpWithEmail = async (email: string, password: string): Promise<User> => {
  const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  return userCredential.user;
};

export const loginWithEmail = async (email: string, password: string): Promise<User> => {
  const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
  return userCredential.user;
};

export const loginAsGuest = async (): Promise<User> => {
  const userCredential = await signInAnonymously(auth);
  return userCredential.user;
};

export const logoutFromGame = async (): Promise<void> => {
  await signOut(auth);
};

export const watchAuthState = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, callback);
};

export const saveDecksToDB = async (
  uid: string,
  decks: (SavedDeck | null)[]
): Promise<void> => {
  const user = assertAuthenticatedUser();
  if (!isValidUid(uid) || user.uid !== uid) {
    throw new Error('不正なユーザーIDへの書き込みは許可されていません。');
  }
  const normalized = decks.slice(0, 5).map((deck) =>
    deck
      ? {
          name: sanitizeText(deck.name, 15, '無題デッキ'),
          unit: sanitizeText(deck.unit, 24, ''),
          deckList: deck.deckList || {},
        }
      : null
  );
  const userDecksRef = ref(db, `users/${uid}/decks`);
  await set(userDecksRef, sanitizeForFirebase(normalized));
};

export const loadDecksFromDB = async (uid: string): Promise<(SavedDeck | null)[]> => {
  const user = assertAuthenticatedUser();
  if (!isValidUid(uid) || user.uid !== uid) {
    return [];
  }
  const userDecksRef = ref(db, `users/${uid}/decks`);
  const snapshot = await get(userDecksRef);
  if (snapshot.exists()) {
    const val = snapshot.val();
    return Array.isArray(val) ? val : [];
  }
  return [];
};