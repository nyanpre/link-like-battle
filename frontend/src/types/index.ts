// src/types/index.ts

export type ScreenName = 'home' | 'lobby' | 'waitingRoom' | 'deckBuilder' | 'battle';
export type GameMode = 'cpu' | 'online' | null;
export type UnitName = 'スリーズブーケ' | 'DOLLCHESTRA' | 'みらくらぱーく！';

// ==========================================
// 1. カードデータの型
// ==========================================
export interface CardData {
  id?: string;
  曲名: string;
  コスト: number | string;
  パワー?: number;
  シールド?: number;
  ヒール?: number;
  ダメージ?: number; // 自傷ダメージ
  歌唱: string;
  センター: string;
  効果1?: string;
  効果2?: string;
  _isPreviewOnly?: boolean;
}

export interface SavedDeck {
  name: string;
  unit: string;
  deckList: Record<string, number>;
}

// ==========================================
// 2. プレイヤーの状態（HP、手札、デッキなど）の型
// ==========================================
export interface PlayerBuffs {
  damageImmune?: boolean;
  cannotDrawNextTurn?: boolean;
  sayakaDmgActive?: boolean;
  onyourmark102Active?: boolean;
  yupYupYupActive?: boolean;
  tookDamageThisTurn?: boolean;
  tookDamageCount?: number;
  tookDamageAmount?: number;
  nextCardCostDown?: number;
  turnCardsPlayed?: string[];
  turnCardsPlayedDetails?: CardData[];
  queuedEndTurnEffects?: any[];
  setEnemyVoltage3?: boolean;
  [key: string]: any;
}

export interface PlayerState {
  name: string;
  baseUnit: string;
  hp: number;
  maxHp: number;
  currentVoltage: number;
  maxVoltage: number;
  shield: number;
  deck: CardData[];
  hand: CardData[];
  discard: CardData[];
  specialUsed: boolean;
  isFirstPlayer?: boolean;
  buffs: PlayerBuffs;
  originalDeckNames?: string[];
}

// ==========================================
// 3. ゲーム全体の状態の型
// ==========================================
export interface GameState {
  turn: number;
  isPlayerTurn: boolean;
  isCoinFlipPhase: boolean;
  turnBanner: string | null;
  player: PlayerState;
  enemy: PlayerState;
  setlist: { card: CardData; owner: 'player' | 'enemy' }[];
  enemyPlayedCard: CardData | null;
  isAnimating: boolean;
  animations?: {
    playerShake?: boolean;
    enemyShake?: boolean;
    playerDamage?: boolean;
    enemyDamage?: boolean;
    playerHeal?: boolean;
    enemyHeal?: boolean;
    playerShield?: boolean;
    enemyShield?: boolean;
    playerVoltage?: boolean;
    enemyVoltage?: boolean;
    [key: string]: any;
  };
  battleResult: 'WIN' | 'LOSE' | 'DRAW' | null;
  forceTurnEnd?: boolean;
  hostDisconnected?: boolean;
  guestDisconnected?: boolean;
}

export type FloatingEffectKind = 'damage' | 'damage_self' | 'heal' | 'voltage' | 'shield' | 'draw';

export interface FloatingTextItem {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  cssClass: string;
  kind?: FloatingEffectKind;
}