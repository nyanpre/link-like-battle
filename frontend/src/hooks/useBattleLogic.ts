// src/hooks/useBattleLogic.ts
import { useState, useEffect, useRef } from 'react';
import { getCalculatedCost, applyCardEffects, drawCard as engineDrawCard } from '../utils/battleEngine';
import { buildDeckFromList, generateCPUDeck, createInitialState } from '../utils/gameLogic';
import { GameState, CardData, FloatingEffectKind, FloatingTextItem, GameMode, ScreenName } from '../types';
import { useFeedback } from '../context/FeedbackContext';
import { playSfx } from '../utils/soundEffects';

const VOLTAGE_FIRST = [0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10];
const VOLTAGE_SECOND = [0,2,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10];
const DRAW_FIRST = (turn: number) => (turn % 2 === 1) ? 1 : 0;
const DRAW_SECOND = (turn: number) => (turn % 2 === 0) ? 1 : 0;

function getVoltage(isFirstPlayer: boolean, globalTurn: number) {
  const table = isFirstPlayer ? VOLTAGE_FIRST : VOLTAGE_SECOND;
  if (globalTurn >= table.length) return 10;
  return table[globalTurn];
}

function getDrawCount(isFirstPlayer: boolean, globalTurn: number) {
  return isFirstPlayer ? DRAW_FIRST(globalTurn) : DRAW_SECOND(globalTurn);
}

// ★ syncDB という「セーブ用関数」を親から受け取るように追加
interface UseBattleLogicProps {
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState | null>>;
  gameMode: GameMode;
  roomId: string;
  isHost: boolean;
  setScreen: (screen: ScreenName) => void;
  selectedCard: CardData | null;
  setSelectedCard: (card: CardData | null) => void;
  syncDB: (state: GameState) => void; 
}

export const useBattleLogic = ({
  gameState, setGameState, gameMode, isHost, syncDB
}: UseBattleLogicProps) => {
  const { confirm } = useFeedback();
  const [damageTexts, setDamageTexts] = useState<FloatingTextItem[]>([]);
  const [showDiscard, setShowDiscard] = useState<{ show: boolean, owner: 'player' | 'enemy' | null }>({ show: false, owner: null });
  const [overdrawnCards, setOverdrawnCards] = useState<{id: number, card: CardData, isPlayer: boolean}[]>([]);
  const [selectFromDiscard, setSelectFromDiscard] = useState<{ show: boolean, maxCost: number, excludeId?: string, reason: string } | null>(null);
  
  const cpuTurnRef = useRef<any>(null);

  useEffect(() => {
    if (!gameState || gameState.battleResult || gameState.isCoinFlipPhase) return;

    if (gameState.player.hp <= 0 || gameState.enemy.hp <= 0) {
      const timer = setTimeout(() => {
        setGameState((prev: any) => {
          if (prev.battleResult) return prev;
          let result: 'WIN' | 'LOSE' | 'DRAW' | null = null;
          if (prev.player.hp <= 0 && prev.enemy.hp <= 0) result = "DRAW";
          else if (prev.enemy.hp <= 0) result = "WIN";
          else if (prev.player.hp <= 0) result = "LOSE";
          
          if (!result) return prev;

          if (result === 'WIN') playSfx('victory');
          else if (result === 'LOSE') playSfx('defeat');

          const finalState = { ...prev, battleResult: result };
          if (gameMode === 'online') syncDB(finalState); // ★ DB保存を委託
          return finalState;
        });
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [gameState?.player?.hp, gameState?.enemy?.hp, gameState?.battleResult, gameState?.isCoinFlipPhase, gameMode, setGameState]);

  const triggerOverdrawAnim = (card: CardData, isPlayer: boolean) => {
    const id = Math.random();
    setOverdrawnCards(prev => [...prev, { id, card, isPlayer }]);
    setTimeout(() => {
      setOverdrawnCards(prev => prev.filter(c => c.id !== id));
    }, 1500);
  };

  useEffect(() => {
    if (!gameState) return;
    if (gameState.isCoinFlipPhase) {
      if (gameMode === 'online' && !isHost) {
        return;
      }
      setTimeout(() => {
        const playerGoesFirst = Math.random() > 0.5;
        const playerVoltage = getVoltage(playerGoesFirst, 1);
        const enemyVoltage = getVoltage(!playerGoesFirst, 1);
        const playerDraw = getDrawCount(playerGoesFirst, 1);
        const enemyDraw = getDrawCount(!playerGoesFirst, 1);
        
        setGameState((prev: any) => {
          if (!prev) return prev;
          const newPlayer = {
            ...prev.player, isFirstPlayer: playerGoesFirst, maxVoltage: playerVoltage, currentVoltage: playerVoltage, deck: [...prev.player.deck], hand: [...prev.player.hand], discard: [...prev.player.discard],
          };
          const newEnemy = {
            ...prev.enemy, isFirstPlayer: !playerGoesFirst, maxVoltage: enemyVoltage, currentVoltage: enemyVoltage, deck: [...prev.enemy.deck], hand: [...prev.enemy.hand], discard: [...prev.enemy.discard],
          };
          
          for (let i = 0; i < playerDraw; i++) {
            const res = engineDrawCard(newPlayer);
            if (res.overdrawn && res.card) {
                setTimeout(() => triggerOverdrawAnim(res.card as CardData, true), i * 300);
            }
          }
          for (let i = 0; i < enemyDraw; i++) {
            const res = engineDrawCard(newEnemy);
            if (res.overdrawn && res.card) {
                setTimeout(() => triggerOverdrawAnim(res.card as CardData, false), i * 300);
            }
          }
          
          const newState = {
            ...prev, turn: 1, isCoinFlipPhase: false, isPlayerTurn: playerGoesFirst,
            turnBanner: playerGoesFirst ? "YOU FIRST!" : (gameMode === 'cpu' ? "CPU FIRST!" : "ENEMY FIRST!"),
            player: newPlayer, enemy: newEnemy,
          };

          if (gameMode === 'online' && isHost) {
            syncDB(newState); // ★ DB保存を委託
          }
          return newState;
        });
      }, 2000);
    }
  }, [gameState?.isCoinFlipPhase, gameMode, isHost, setGameState]);

  useEffect(() => {
    if (!gameState) return;
    if (!gameState.isCoinFlipPhase && gameState.turnBanner) {
      setTimeout(() => {
        setGameState((prev: any) => prev ? { ...prev, turnBanner: null } : prev);
      }, 2000);
    }
  }, [gameState?.turnBanner, gameState?.isCoinFlipPhase, setGameState]);

  const addDamageText = (
    x: number,
    y: number,
    text: string,
    color = '#ef4444',
    cssClass = 'damage-text',
    kind: FloatingEffectKind = 'damage'
  ) => {
    const id = Math.random();
    setDamageTexts(prev => [...prev, { id, x, y, text, color, cssClass, kind }]);
    setTimeout(() => { setDamageTexts(prev => prev.filter(dt => dt.id !== id)); }, 1500); 
  };

  const addDrawEffect = (x: number, y: number, text: string) => {
    addDamageText(x, y, text, '#007A91', 'draw-effect-text', 'draw');
  };

  const triggerAnimation = (target: string, type: string) => {
    const key = `${target}${type}`; // 例: "playerDamage", "enemyHeal"
    setGameState((prev: any) => ({ ...prev, animations: { ...prev.animations, [key]: true } }));
    setTimeout(() => { 
      setGameState((prev: any) => ({ ...prev, animations: { ...prev.animations, [key]: false } })); 
    }, 800); // 0.8秒で光を消す
  };

  const startTurn = (isPlayer: boolean) => {
    playSfx('turn');
    setGameState((prev: any) => {
      const nextGlobalTurn = prev.turn + 1;
      const prevTarget = isPlayer ? prev.enemy : prev.player;
      const newPrevTarget = {
        ...prevTarget,
        buffs: { ...prevTarget.buffs, damageImmune: false, kozueDrawActive: false, sayakaDmgActive: false, doubleNextEffect: false, onyourmark102Active: false, yupYupYupActive: false, damageReflectionActive: false, tookDamageThisTurn: false, tookDamageAmount: 0, tookDamageCount: 0, turnCardsPlayed: [], turnCardsPlayedDetails: [] }
      };
      
      const target = isPlayer ? prev.player : prev.enemy;
      const amIFirstPlayer = target.isFirstPlayer === true;
      const newMax = getVoltage(amIFirstPlayer, nextGlobalTurn);
      const drawCount = getDrawCount(amIFirstPlayer, nextGlobalTurn);
      
      let newTarget = {
        ...target, maxVoltage: newMax, currentVoltage: newMax, deck: [...target.deck], hand: [...target.hand], discard: [...target.discard],
        buffs: { ...target.buffs, damageImmune: false, kozueDrawActive: false, sayakaDmgActive: false, doubleNextEffect: false, onyourmark102Active: false, yupYupYupActive: false, damageReflectionActive: false, tookDamageThisTurn: false, tookDamageAmount: 0, nextCardCostDown: 0, turnCardsPlayed: [], turnCardsPlayedDetails: [] }
      };

      if (newTarget.buffs.cannotDrawNextTurn) {
        newTarget.buffs.cannotDrawNextTurn = false;
        const newState = {
          ...prev, isPlayerTurn: isPlayer, turnBanner: isPlayer ? "YOUR TURN (NO DRAW)" : (gameMode === 'cpu' ? "CPU TURN (NO DRAW)" : "ENEMY TURN (NO DRAW)"),
          setlist: [], enemyPlayedCard: null, player: isPlayer ? newTarget : newPrevTarget, enemy: isPlayer ? newPrevTarget : newTarget, turn: nextGlobalTurn
        };
        if (gameMode === 'online' && syncDB) syncDB(newState); // ★ 追加：ターン移行を相手に送信
        return newState;
      }
      
      if (newPrevTarget.buffs.setEnemyVoltage3) { newTarget.currentVoltage = 3; newPrevTarget.buffs.setEnemyVoltage3 = false; }
      
      for (let i = 0; i < drawCount; i++) { 
        const res = engineDrawCard(newTarget);
        if (res.overdrawn && res.card) {
            setTimeout(() => triggerOverdrawAnim(res.card as CardData, isPlayer), i * 300);
        }
      }
      
      const newState = {
        ...prev, isPlayerTurn: isPlayer, turnBanner: isPlayer ? "YOUR TURN" : (gameMode === 'cpu' ? "CPU TURN" : "ENEMY TURN"),
        setlist: [], enemyPlayedCard: null, player: isPlayer ? newTarget : newPrevTarget, enemy: isPlayer ? newPrevTarget : newTarget, turn: nextGlobalTurn
      };
      if (gameMode === 'online' && syncDB) syncDB(newState); // ★ 追加：ターン移行を相手に送信
      return newState;
    });
  };

  const endTurnPlayer = () => {
    if (!gameState.isPlayerTurn || gameState.player.hp <= 0 || gameState.enemy.hp <= 0) return;

    if (gameState.player.buffs.yupYupYupActive) {
      setGameState((prev: any) => {
        const next = { ...prev, player: { ...prev.player, hand: [...prev.player.hand], deck: [...prev.player.deck], discard: [...prev.player.discard] } };
        for (let i = 0; i < prev.player.currentVoltage; i++) { 
          const res = engineDrawCard(next.player); 
          if (res.overdrawn && res.card) {
              setTimeout(() => triggerOverdrawAnim(res.card as CardData, true), i * 200);
          }
        }
        return next;
      });
    }

    setGameState((prev: any) => {
      const queued = prev.player.buffs.queuedEndTurnEffects;
      if (!queued || queued.length === 0) return prev;
      
      const newPlayer = { ...prev.player, deck: [...prev.player.deck], hand: [...prev.player.hand], discard: [...prev.player.discard], buffs: { ...prev.player.buffs, queuedEndTurnEffects: [] } };
      
      queued.forEach((effect: any) => {
        if (effect.type === 'draw_voltage') {
          for (let i = 0; i < newPlayer.currentVoltage; i++) { 
            const res = engineDrawCard(newPlayer); 
            if (res.overdrawn && res.card) setTimeout(() => triggerOverdrawAnim(res.card as CardData, true), i * 200);
          }
        } else if (effect.type === 'draw_specific' && effect.name) {
          const idx = newPlayer.deck.findIndex((c: any) => c.曲名 === effect.name);
          if (idx !== -1) {
            const [found] = newPlayer.deck.splice(idx, 1);
            if (found) {
                if (newPlayer.hand.length >= 8) {
                   newPlayer.discard.push(found);
                   setTimeout(() => triggerOverdrawAnim(found, true), 300);
                } else newPlayer.hand.push(found);
            }
          } else {
            const dIdx = newPlayer.discard.findIndex((c: any) => c.曲名 === effect.name);
            if (dIdx !== -1) {
              const [found] = newPlayer.discard.splice(dIdx, 1);
              if (found) {
                  if (newPlayer.hand.length >= 8) {
                     newPlayer.discard.push(found);
                     setTimeout(() => triggerOverdrawAnim(found, true), 300);
                  } else newPlayer.hand.push(found);
              }
            }
          }
        } else if (effect.type === 'heal' && effect.value) {
          newPlayer.hp = Math.min(newPlayer.maxHp, newPlayer.hp + effect.value);
        }
      });
      return { ...prev, player: newPlayer };
    });

    setGameState((prev: any) => {
      const lastPlayed = prev.setlist[prev.setlist.length - 1];
      if (lastPlayed && lastPlayed.owner === 'player' && lastPlayed.card.曲名 === 'Dream Believers') {
        const deckIdx = prev.player.deck.findIndex((c: any) => c.曲名 === 'Dream Believers');
        if (deckIdx !== -1) {
          const newPlayer = { ...prev.player, deck: [...prev.player.deck], hand: [...prev.player.hand] };
          const [dbCard] = newPlayer.deck.splice(deckIdx, 1);
          newPlayer.hand.push(dbCard);
          return { ...prev, player: newPlayer };
        }
      }
      return prev;
    });
    startTurn(false);
  };

  useEffect(() => {
    if (!gameState) return;
    if (gameState.isPlayerTurn && !gameState.isCoinFlipPhase && !gameState.turnBanner && gameState.player.hp > 0 && gameState.enemy.hp > 0 && !gameState.isAnimating && !selectFromDiscard) {
      const hasPlayable = gameState.player.hand.some((c: any) => gameState.player.currentVoltage >= getCalculatedCost(c, gameState.player));
      const canUseSP = !gameState.player.specialUsed;
      if (!hasPlayable && !canUseSP) {
        const t = setTimeout(() => endTurnPlayer(), 800);
        return () => clearTimeout(t);
      }
    }
  }, [gameState?.isPlayerTurn, gameState?.player?.currentVoltage, gameState?.player?.hand?.length, gameState?.player?.specialUsed, gameState?.turnBanner, gameState?.isCoinFlipPhase, gameState?.isAnimating, selectFromDiscard]);

  useEffect(() => {
    if (!gameState || gameMode !== 'cpu') return;
    if (!gameState.isCoinFlipPhase && !gameState.isPlayerTurn && gameState.enemy.hp > 0 && gameState.player.hp > 0 && !gameState.turnBanner && !gameState.isAnimating) {
      cpuTurnRef.current = setTimeout(() => { playEnemyTurn(); }, 1500);
      return () => clearTimeout(cpuTurnRef.current);
    }
  }, [gameState?.isPlayerTurn, gameState?.enemy?.currentVoltage, gameState?.enemy?.hand?.length, gameState?.turnBanner, gameState?.isCoinFlipPhase, gameState?.isAnimating, gameMode]);

  const playEnemyTurn = () => {
    const { enemy } = gameState;
    const affordable = enemy.hand.filter((c: any) => getCalculatedCost(c, enemy) <= enemy.currentVoltage);
    
    if (affordable.length > 0) {
      const cardToPlay = affordable[Math.floor(Math.random() * affordable.length)];
      playCard(cardToPlay, false);
    } else {
      if (enemy.buffs.yupYupYupActive) {
        setGameState((prev: any) => {
          const next = { ...prev, enemy: { ...prev.enemy, hand: [...prev.enemy.hand], deck: [...prev.enemy.deck], discard: [...prev.enemy.discard] } };
          for (let i = 0; i < prev.enemy.currentVoltage; i++) { 
             const res = engineDrawCard(next.enemy); 
             if (res.overdrawn && res.card) setTimeout(() => triggerOverdrawAnim(res.card as CardData, false), i * 300);
          }
          return next;
        });
      }
      setGameState((prev: any) => {
        const queued = prev.enemy.buffs.queuedEndTurnEffects;
        if (!queued || queued.length === 0) return prev;
        
        const newEnemy = { ...prev.enemy, deck: [...prev.enemy.deck], hand: [...prev.enemy.hand], discard: [...prev.enemy.discard], buffs: { ...prev.enemy.buffs, queuedEndTurnEffects: [] } };
        
        queued.forEach((effect: any) => {
          if (effect.type === 'draw_voltage') {
            for (let i = 0; i < newEnemy.currentVoltage; i++) { 
               const res = engineDrawCard(newEnemy);
               if (res.overdrawn && res.card) setTimeout(() => triggerOverdrawAnim(res.card as CardData, false), i * 300);
            }
          } else if (effect.type === 'draw_specific' && effect.name) {
            const idx = newEnemy.deck.findIndex((c: any) => c.曲名 === effect.name);
            if (idx !== -1) {
              const [found] = newEnemy.deck.splice(idx, 1);
              if (found) {
                  if (newEnemy.hand.length >= 8) {
                     newEnemy.discard.push(found);
                     setTimeout(() => triggerOverdrawAnim(found, false), 300);
                  } else newEnemy.hand.push(found);
              }
            } else {
              const dIdx = newEnemy.discard.findIndex((c: any) => c.曲名 === effect.name);
              if (dIdx !== -1) {
                const [found] = newEnemy.discard.splice(dIdx, 1);
                if (found) {
                    if (newEnemy.hand.length >= 8) {
                       newEnemy.discard.push(found);
                       setTimeout(() => triggerOverdrawAnim(found, false), 300);
                    } else newEnemy.hand.push(found);
                }
              }
            }
          } else if (effect.type === 'heal' && effect.value) {
            newEnemy.hp = Math.min(newEnemy.maxHp, newEnemy.hp + effect.value);
          }
        });
        
        return { ...prev, enemy: newEnemy };
      });
      startTurn(true);
    }
  };

  const playCard = (card: CardData, isPlayer: boolean, ignoreCost = false) => {
    if (gameState.isAnimating) return;

    const userCheck = isPlayer ? gameState.player : gameState.enemy;
    const costCheck = getCalculatedCost(card, userCheck);
    if (!ignoreCost && userCheck.currentVoltage < costCheck) return;

    playSfx('cardPlay');

    setGameState((prev: any) => {
      const newState = {
        ...prev,
        player: { ...prev.player, buffs: { ...prev.player.buffs, turnCardsPlayed: [...prev.player.buffs.turnCardsPlayed] }, hand: [...prev.player.hand], discard: [...prev.player.discard] },
        enemy: { ...prev.enemy, buffs: { ...prev.enemy.buffs, turnCardsPlayed: [...prev.enemy.buffs.turnCardsPlayed] }, hand: [...prev.enemy.hand], discard: [...prev.enemy.discard] },
        setlist: [...prev.setlist]
      };
      const user = isPlayer ? newState.player : newState.enemy;

      let cost = getCalculatedCost(card, user);
      
      if (!ignoreCost) {
          if (user.currentVoltage < cost) return prev;
          user.currentVoltage -= cost;
          if (user.buffs.nextCardCostDown > 0) user.buffs.nextCardCostDown = 0;
          user.hand = user.hand.filter((c: any) => c.id !== card.id);
      }
      
      user.discard.push(card);
      newState.setlist.push({ card, owner: isPlayer ? 'player' : 'enemy' });
      
      user.buffs.turnCardsPlayed.push(card.曲名);
      if (!user.buffs.turnCardsPlayedDetails) user.buffs.turnCardsPlayedDetails = [];
      user.buffs.turnCardsPlayedDetails.push({ 曲名: card.曲名, 歌唱: card.歌唱, センター: card.センター, uid: card.id });
      
      newState.enemyPlayedCard = !isPlayer ? card : null;
      newState.isAnimating = true;
      return newState;
    });

    setTimeout(() => {
      setGameState((prevState: any) => {
        if (!prevState || !prevState.isAnimating) return prevState;

        const { newState: finalResolvedState, events } = applyCardEffects(prevState, card, isPlayer);

        const healEvents = events.filter((ev: any) => ev.type === 'heal');
        const shieldEvents = events.filter((ev: any) => ev.type === 'shield');
        const selfDmgEvents = events.filter((ev: any) => ev.type === 'damage_self');
        const attackEvents = events.filter((ev: any) => ev.type === 'damage');
        const voltageEvents = events.filter((ev: any) => ev.type === 'voltage');
        const discardEvents = events.filter((ev: any) => ev.type === 'discard');
        const drawEvents = events.filter(
          (ev: any) =>
            ev.type === 'draw' || ev.type === 'overdraw' || ev.type === 'discard_select'
        );

        type PhaseKind = 'heal' | 'shield' | 'damage_self' | 'attack' | 'voltage' | 'discard' | 'draw';
        const phases: Array<{ kind: PhaseKind; items: any[] }> = [];
        if (healEvents.length > 0) phases.push({ kind: 'heal', items: healEvents });
        if (shieldEvents.length > 0) phases.push({ kind: 'shield', items: shieldEvents });
        if (selfDmgEvents.length > 0) phases.push({ kind: 'damage_self', items: selfDmgEvents });
        if (attackEvents.length > 0) phases.push({ kind: 'attack', items: attackEvents });
        if (voltageEvents.length > 0) phases.push({ kind: 'voltage', items: voltageEvents });
        if (discardEvents.length > 0) phases.push({ kind: 'discard', items: discardEvents });
        if (drawEvents.length > 0) phases.push({ kind: 'draw', items: drawEvents });

        const PHASE_INTERVAL_MS = 580;
        const initialDelayMs = phases.length === 1 && phases[0].kind === 'draw' ? 420 : 0;

        phases.forEach((phase, phaseIdx) => {
          const phaseDelay = initialDelayMs + phaseIdx * PHASE_INTERVAL_MS;

          setTimeout(() => {
            if (phase.kind === 'heal') {
              playSfx('heal');
              const totalHeal = phase.items.reduce((sum: number, ev: any) => sum + (Number(ev.data.value) || 0), 0);
              setGameState((cur: any) => {
                if (!cur) return cur;
                const actorKey = isPlayer ? 'player' : 'enemy';
                return {
                  ...cur,
                  [actorKey]: {
                    ...cur[actorKey],
                    hp: Math.min(cur[actorKey].maxHp, cur[actorKey].hp + totalHeal),
                  },
                };
              });
              const baseY = isPlayer ? window.innerHeight - 170 : 120;
              addDamageText(48, baseY, `+${totalHeal}`, '#15803D', 'heal-text', 'heal');
              triggerAnimation(isPlayer ? 'player' : 'enemy', 'Heal');
            } else if (phase.kind === 'shield') {
              playSfx('shield');
              const totalShield = phase.items.reduce((sum: number, ev: any) => sum + (Number(ev.data.value) || 0), 0);
              setGameState((cur: any) => {
                if (!cur) return cur;
                const actorKey = isPlayer ? 'player' : 'enemy';
                return {
                  ...cur,
                  [actorKey]: {
                    ...cur[actorKey],
                    shield: cur[actorKey].shield + totalShield,
                  },
                };
              });
              const baseY = isPlayer ? window.innerHeight - 170 : 120;
              addDamageText(56, baseY, `+${totalShield}`, '#1D4ED8', 'shield-text', 'shield');
              triggerAnimation(isPlayer ? 'player' : 'enemy', 'Shield');
            } else if (phase.kind === 'damage_self') {
              playSfx('damageSelf');
              const totalSelfDmg = phase.items.reduce((sum: number, ev: any) => sum + (Number(ev.data.value) || 0), 0);
              setGameState((cur: any) => {
                if (!cur) return cur;
                const actorKey = isPlayer ? 'player' : 'enemy';
                return {
                  ...cur,
                  [actorKey]: {
                    ...cur[actorKey],
                    hp: Math.max(0, cur[actorKey].hp - totalSelfDmg),
                  },
                };
              });
              const baseY = isPlayer ? window.innerHeight - 170 : 120;
              addDamageText(44, baseY, `-${totalSelfDmg}`, '#7E22CE', 'damage-text', 'damage_self');
              triggerAnimation(isPlayer ? 'player' : 'enemy', 'Shake');
              triggerAnimation(isPlayer ? 'player' : 'enemy', 'Damage');
            } else if (phase.kind === 'attack') {
              playSfx('attack');
              setGameState((cur: any) => {
                if (!cur) return cur;
                const next = {
                  ...cur,
                  player: { ...cur.player },
                  enemy: { ...cur.enemy },
                };
                phase.items.forEach((ev: any) => {
                  const targetKey = ev.data.target === 'player' ? 'player' : 'enemy';
                  const rawDmg = Number(ev.data.originalValue ?? ev.data.value) || 0;
                  const blocked = Math.min(next[targetKey].shield, rawDmg);
                  next[targetKey].shield -= blocked;
                  const hpLoss = Number(ev.data.value) || 0;
                  next[targetKey].hp = Math.max(0, next[targetKey].hp - hpLoss);
                });
                return next;
              });

              phase.items.forEach((ev: any, idx: number) => {
                const offsetX = 36 + (idx % 3) * 56;
                const offsetY = (idx % 3) * 34;
                const isTargetPlayer = ev.data.target === 'player';
                const baseY = isTargetPlayer ? window.innerHeight - 170 : 120;
                const shown = ev.data.value > 0 ? `-${ev.data.value}` : 'BLOCK';
                addDamageText(offsetX, baseY - offsetY, shown, '#B91C1C', 'damage-text', 'damage');
                triggerAnimation(isTargetPlayer ? 'player' : 'enemy', 'Shake');
                triggerAnimation(isTargetPlayer ? 'player' : 'enemy', 'Damage');
              });
            } else if (phase.kind === 'voltage') {
              playSfx('voltage');
              const totalVoltage = phase.items.reduce((sum: number, ev: any) => sum + (Number(ev.data.value) || 0), 0);
              setGameState((cur: any) => {
                if (!cur) return cur;
                const actorKey = isPlayer ? 'player' : 'enemy';
                return {
                  ...cur,
                  [actorKey]: {
                    ...cur[actorKey],
                    currentVoltage: Math.min(cur[actorKey].maxVoltage, cur[actorKey].currentVoltage + totalVoltage),
                  },
                };
              });
              const baseY = isPlayer ? window.innerHeight - 170 : 120;
              addDamageText(64, baseY, `+${totalVoltage}`, '#B45309', 'voltage-text', 'voltage');
              triggerAnimation(isPlayer ? 'player' : 'enemy', 'Voltage');
            } else if (phase.kind === 'discard') {
              playSfx('cardPlay');
              const discardedIds = new Set(phase.items.map((ev: any) => ev.data?.card?.id).filter(Boolean));
              setGameState((cur: any) => {
                if (!cur) return cur;
                const actorKey = isPlayer ? 'player' : 'enemy';
                const remainingHand = cur[actorKey].hand.filter((c: any) => !discardedIds.has(c.id));
                const addedDiscards = phase.items.map((ev: any) => ev.data?.card).filter(Boolean);
                return {
                  ...cur,
                  [actorKey]: {
                    ...cur[actorKey],
                    hand: remainingHand,
                    discard: [...cur[actorKey].discard, ...addedDiscards],
                  },
                };
              });
              phase.items.forEach((ev: any) => {
                if (ev.data?.card) triggerOverdrawAnim(ev.data.card, isPlayer);
              });
            } else if (phase.kind === 'draw') {
              playSfx('draw');
              // Commit drawn hand & deck ONLY in the final Draw phase
              setGameState((cur: any) => {
                if (!cur) return cur;
                return {
                  ...cur,
                  player: {
                    ...cur.player,
                    hand: finalResolvedState.player.hand,
                    deck: finalResolvedState.player.deck,
                    discard: finalResolvedState.player.discard,
                    hp: finalResolvedState.player.hp,
                  },
                  enemy: {
                    ...cur.enemy,
                    hand: finalResolvedState.enemy.hand,
                    deck: finalResolvedState.enemy.deck,
                    discard: finalResolvedState.enemy.discard,
                    hp: finalResolvedState.enemy.hp,
                  },
                };
              });

              const drawCount = phase.items
                .filter((ev: any) => ev.type === 'draw')
                .reduce((sum: number, ev: any) => sum + (Number(ev.data.count) || 1), 0);
              if (drawCount > 0) {
                const baseY = isPlayer ? window.innerHeight / 2 : window.innerHeight / 2 - 50;
                addDrawEffect(window.innerWidth / 2 - 55, baseY, `Draw ${drawCount}`);
              }
              phase.items.forEach((ev: any) => {
                if (ev.type === 'overdraw' && ev.data.card) {
                  triggerOverdrawAnim(ev.data.card, isPlayer);
                }
                if (ev.type === 'discard_select' && isPlayer) {
                  setSelectFromDiscard({
                    show: true,
                    maxCost: ev.data.maxCost,
                    reason: ev.data.reason,
                    excludeId: ev.data.excludeId,
                  });
                }
              });
            }
          }, phaseDelay);
        });

        const totalDelay = Math.max(initialDelayMs + phases.length * PHASE_INTERVAL_MS + 200, 650);
        const forceTurnEnd = finalResolvedState.forceTurnEnd;

        setTimeout(() => {
          setGameState((current: any) => {
            if (!current) return current;
            const finalState = {
              ...finalResolvedState,
              animations: current.animations || {},
              isAnimating: false,
              enemyPlayedCard: null,
            };
            if (gameMode === 'online' && isPlayer) {
              syncDB(finalState);
            }
            return finalState;
          });

          if (forceTurnEnd) {
            if (isPlayer) endTurnPlayer();
            else startTurn(true);
          }
        }, totalDelay);

        // Keep pre-effect state while staged phases animate; only show enemy played card
        return {
          ...prevState,
          isAnimating: true,
          enemyPlayedCard: !isPlayer ? card : prevState.enemyPlayedCard,
        };
      });
    }, 260);
  };

  const playCardFromDiscard = (card: CardData) => {
    setSelectFromDiscard(null);
    setGameState((prev: any) => {
        const newState = { ...prev };
        const discardIdx = newState.player.discard.findIndex((c: any) => c.id === card.id);
        if (discardIdx !== -1) newState.player.discard.splice(discardIdx, 1);
        return newState;
    });
    playCard(card, true, true);
  };

  const handleRematch = () => {
    if (!gameState) return;
    const playerDeck = buildDeckFromList(gameState.player.originalDeckNames || []);
    const enemyDeck = generateCPUDeck();
    setGameState(createInitialState({ deck: playerDeck, unit: gameState.player.baseUnit }, enemyDeck));
    setDamageTexts([]);
  };

  const handleSpSkill = () => {
    if(!gameState.player.specialUsed && gameState.isPlayerTurn && !gameState.turnBanner) {
        playSfx('sp');
        setGameState((prev: any) => {
            const newVoltage = Math.min(prev.player.maxVoltage, prev.player.currentVoltage + 4);
            const newState = {
                ...prev,
                player: { ...prev.player, currentVoltage: newVoltage, specialUsed: true }
            };
            if (gameMode === 'online') syncDB(newState);
            return newState;
        });
    }
  };

  // サレンダー（降参）処理 — アクセシブルな確認ダイアログを使用
  const handleSurrender = async () => {
    const accepted = await confirm({
      title: 'バトルから降参しますか？',
      message: '降参するとこの対戦は敗北として記録されます。',
      confirmLabel: '降参する',
      cancelLabel: '続ける',
      destructive: true,
    });
    if (accepted) {
      setGameState((prev: any) => {
        if (!prev || prev.battleResult) return prev;
        const finalState = { ...prev, battleResult: 'LOSE' };
        if (gameMode === 'online') {
          syncDB(finalState);
        }
        return finalState;
      });
    }
  };

  return {
    damageTexts,
    showDiscard, setShowDiscard,
    overdrawnCards,
    selectFromDiscard, setSelectFromDiscard,
    endTurnPlayer, playCard, playCardFromDiscard, handleRematch, handleSpSkill,
    handleSurrender // ★この1行を追加！
  };
}; // <- ファイルの末尾