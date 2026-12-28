// src/components/ui/PlayerStatus.tsx
import React from 'react';
import { Shield, Zap, Layers, Trash2, Play } from 'lucide-react';
import { PlayerState } from '../../types';
import { NumberTicker } from './NumberTicker';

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
  const hpPercent = Math.max(0, Math.min(100, (data.hp / Math.max(1, data.maxHp)) * 100));

  return (
    <div className={`player-status ${statusClass} ${isShaking ? 'shake' : ''}`}>
      <div className="player-info">
        <div className="player-identity">
          <span className="player-name">{displayName}</span>
          {data.baseUnit && <span className="player-unit-sub">{data.baseUnit}</span>}
        </div>
        <span className="hp-text" aria-label={`メンタル ${data.hp} / ${data.maxHp}`}>
          <NumberTicker value={data.hp} /> / {data.maxHp}
        </span>
      </div>

      <div
        className="hp-bar-container"
        role="progressbar"
        aria-valuenow={data.hp}
        aria-valuemin={0}
        aria-valuemax={data.maxHp}
        aria-label={`${displayName}のメンタル`}
      >
        <div
          className={`hp-bar ${data.hp <= 10 ? 'danger' : ''}`}
          style={{ width: `${hpPercent}%` }}
        />
      </div>

      <div className="deck-info">
        <div className="deck-info-row">
          <span className="deck-stat" title="山札の残り枚数">
            <Layers size={13} aria-hidden="true" />
            <span>{data.deck?.length || 0}</span>
          </span>
          <button
            type="button"
            className="deck-stat deck-stat-btn"
            onClick={() => onDiscardClick(ownerStr)}
            title="捨て札を見る"
            aria-label={`${displayName}の捨て札を見る（${data.discard?.length || 0}枚）`}
          >
            <Trash2 size={13} aria-hidden="true" />
            <span>{data.discard?.length || 0}</span>
          </button>
          {data.shield > 0 && (
            <span className="shield-badge" title="シールド値">
              <Shield size={13} aria-hidden="true" />
              <NumberTicker value={data.shield} />
            </span>
          )}
        </div>
        <div className="deck-info-row">
          <span className="deck-stat" title="このターンに使用した枚数">
            <Play size={12} aria-hidden="true" />
            <span>{data.buffs?.turnCardsPlayed?.length || 0}</span>
          </span>
          <span className="deck-stat" title="このターンの被ダメージ回数">
            <Zap size={12} color="var(--stat-damage)" aria-hidden="true" />
            <span>{data.buffs?.tookDamageCount || 0}</span>
          </span>
        </div>
      </div>
    </div>
  );
};