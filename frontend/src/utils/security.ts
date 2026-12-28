// src/utils/security.ts
import cardDataRaw from '../data.json';
import { CardData } from '../types';

const cardData = cardDataRaw as unknown as CardData[];

/** O(1) lookup map for card templates by song name. */
export const CARD_BY_NAME: ReadonlyMap<string, CardData> = new Map(
  cardData.map((card) => [card.曲名, card])
);

const ROOM_ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_ID_PATTERN = /^[A-Z0-9]{4,10}$/;
const FIREBASE_UID_PATTERN = /^[A-Za-z0-9_-]{6,128}$/;
const YOUTUBE_VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const CONTROL_CHARS_PATTERN = /[\u0000-\u001F\u007F]/g;

/**
 * Strips control characters, trims whitespace, and caps length.
 */
export function sanitizeText(value: unknown, maxLength: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.replace(CONTROL_CHARS_PATTERN, '').trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLength);
}

/**
 * Validates Firebase Realtime Database room IDs to prevent path traversal or invalid key errors.
 */
export function isValidRoomId(roomId: unknown): roomId is string {
  return typeof roomId === 'string' && ROOM_ID_PATTERN.test(roomId);
}

/**
 * Validates Firebase Auth UID before constructing DB paths.
 */
export function isValidUid(uid: unknown): uid is string {
  return typeof uid === 'string' && FIREBASE_UID_PATTERN.test(uid);
}

/**
 * Validates YouTube 11-character video IDs before handing them to the IFrame API.
 */
export function isValidYouTubeVideoId(videoId: unknown): videoId is string {
  return typeof videoId === 'string' && YOUTUBE_VIDEO_ID_PATTERN.test(videoId);
}

/**
 * Cryptographically strong 6-character room ID (excludes ambiguous 0/O/1/I).
 */
export function generateSecureRoomId(length = 6): string {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let id = '';
  for (let i = 0; i < length; i++) {
    id += ROOM_ID_ALPHABET[bytes[i] % ROOM_ID_ALPHABET.length];
  }
  return id;
}

/**
 * Generates a collision-resistant card instance ID.
 */
export function generateCardInstanceId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().slice(0, 12);
  }
  return generateSecureRoomId(10).toLowerCase();
}

export interface StoredBattleSession {
  roomId: string;
  isHost: boolean;
  playerName: string;
  gameMode: 'online';
}

/**
 * Safely parses and validates persisted battleSession from localStorage.
 */
export function parseStoredBattleSession(raw: string | null): StoredBattleSession | null {
  if (!raw || raw.length > 1024) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    if (!isValidRoomId(parsed.roomId)) return null;
    if (typeof parsed.isHost !== 'boolean') return null;
    return {
      roomId: parsed.roomId,
      isHost: parsed.isHost,
      playerName: sanitizeText(parsed.playerName, 6, ''),
      gameMode: 'online',
    };
  } catch {
    return null;
  }
}

/**
 * Validates deck card array integrity before online room creation/join.
 */
export function validateDeckCards(cards: CardData[]): { valid: boolean; reason?: string } {
  if (!Array.isArray(cards) || cards.length !== 30) {
    return { valid: false, reason: 'デッキはちょうど30枚である必要があります。' };
  }
  const counts = new Map<string, number>();
  for (const card of cards) {
    if (!card || typeof card.曲名 !== 'string' || !CARD_BY_NAME.has(card.曲名)) {
      return { valid: false, reason: '不正なカードデータが含まれています。' };
    }
    const next = (counts.get(card.曲名) || 0) + 1;
    const limit = card.曲名 === 'On your mark(102期Ver.)' ? 2 : 3;
    if (next > limit) {
      return { valid: false, reason: `「${card.曲名}」は最大${limit}枚までです。` };
    }
    counts.set(card.曲名, next);
  }
  return { valid: true };
}

/**
 * Deeply converts undefined values to null for Firebase RTDB safety.
 */
export function sanitizeForFirebase<T>(payload: T): T {
  return JSON.parse(
    JSON.stringify(payload, (_, value) => (value === undefined ? null : value))
  );
}
