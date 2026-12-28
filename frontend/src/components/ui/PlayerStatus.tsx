// src/components/ui/PlayerStatus.tsx
import React, { useEffect, useRef, useState } from 'react';
import { Shield, Zap, Layers, Trash2, Play } from 'lucide-react';
import { PlayerState } from '../../types';
import { NumberTicker } from './NumberTicker';
import { getUnitThemeClass } from './Card';

interface PlayerStatusProps {
  data: PlayerState;
  isEnemy?: boolean;
  isShaking?: boolean;
  onDiscardClick: (owner: 'player' | 'enemy') => void;
}

export const PlayerStatus: React.FC<PlayerStatusProps> = ({
  data,
  isEnemy,
  isShaking,
  onDiscardClick,
}) => {
  const statusClass = isEnemy ? 'enemy-status' : 'self-status';
  const ownerStr: 'player' | 'enemy' = isEnemy ? 'enemy' : 'player';
  const displayName = data.name || (isEnemy ? '相手' : 'YOU');
  const maxHp = Math.max(1, data.maxHp);
  const hpPercent = Math.max(0, Math.min(100, (data.hp / maxHp) * 100));

  // Trailing damage bar & delta indicator for clear HP change visibility
  const [trailPercent, setTrailPercent] = useState(hpPercent);
  const [hpDelta, setHpDelta] = useState<number | null>(null);
  const prevHpRef = useRef(data.hp);

  useEffect(() => {
    const prevHp = prevHpRef.current;
    if (prevHp !== data.hp) {
      const diff = data.hp - prevHp;
      prevHpRef.current = data.hp;
      setHpDelta(diff);

      // Keep trailing ghost bar at previous width briefly when taking damage
      const trailTimer = window.setTimeout(() => {
        setTrailPercent(hpPercent);
      }, diff < 0 ? 380 : 0);

      const deltaTimer = window.setTimeout(() => {
        setHpDelta(null);
      }, 1250);

      return () => {
        window.clearTimeout(trailTimer);
        window.clearTimeout(deltaTimer);
      };
    } else {
      setTrailPercent(hpPercent);
    }
  }, [data.hp, hpPercent]);

  const hpZoneClass =
    hpPercent <= 25 ? 'danger' : hpPercent <= 55 ? 'caution' : '';
  const unitClass = getUnitThemeClass(data.baseUnit);

  return (
    <div className={`player-status ${statusClass} ${isShaking ? 'shake' : ''}`}>
      {/* Row 1: Player Name + HP + Delta */}
      <div className="player-info">
        <span className="player-name">{displayName}</span>
        <span className="hp-readout" aria-label={`メンタル ${data.hp} / ${data.maxHp}`}>
          {hpDelta !== null && (
            <span className={`hp-delta ${hpDelta < 0 ? 'is-loss' : 'is-gain'}`}>
              {hpDelta > 0 ? `+${hpDelta}` : hpDelta}
            </span>
          )}
          <span className="hp-text">
            <NumberTicker value={data.hp} />/{data.maxHp}
          </span>
        </span>
      </div>

      {/* Row 2: Full-width Unit Name (Never truncated) */}
      {data.baseUnit && (
        <div className={`player-unit-pill ${unitClass}`}>{data.baseUnit}</div>
      )}

      {/* Row 3: Dual-layer HP Bar (Immediate bar + delayed trailing damage bar) */}
      <div
        className="hp-bar-container"
        role="progressbar"
        aria-valuenow={data.hp}
        aria-valuemin={0}
        aria-valuemax={data.maxHp}
        aria-label={`${displayName}のメンタル`}
      >
        <div
          className="hp-bar-trail"
          style={{ width: `${Math.max(hpPercent, trailPercent)}%` }}
        />
        <div
          className={`hp-bar ${hpZoneClass}`}
          style={{ width: `${hpPercent}%` }}
        />
      </div>

      {/* Row 4: Deck / Discard / Shield / Turn Counters */}
      <div className="deck-info">
        <div className="deck-info-row">
          <span className="deck-stat" title="山札の残り枚数">
            <Layers size={12} aria-hidden="true" />
            <span>{data.deck?.length || 0}</span>
          </span>
          <button
            type="button"
            className="deck-stat deck-stat-btn"
            onClick={() => onDiscardClick(ownerStr)}
            title="捨て札を見る"
            aria-label={`${displayName}の捨て札を見る（${data.discard?.length || 0}枚）`}
          >
            <Trash2 size={12} aria-hidden="true" />
            <span>{data.discard?.length || 0}</span>
          </button>
          {data.shield > 0 && (
            <span className="shield-badge" title="シールド値">
              <Shield size={12} aria-hidden="true" />
              <NumberTicker value={data.shield} />
            </span>
          )}
        </div>
        <div className="deck-info-row">
          <span className="deck-stat" title="このターンに使用した枚数">
            <Play size={11} aria-hidden="true" />
            <span>{data.buffs?.turnCardsPlayed?.length || 0}</span>
          </span>
          <span className="deck-stat" title="このターンの被ダメージ回数">
            <Zap size={11} color="var(--stat-damage)" aria-hidden="true" />
            <span>{data.buffs?.tookDamageCount || 0}</span>
          </span>
        </div>
      </div>
    </div>
  );
};