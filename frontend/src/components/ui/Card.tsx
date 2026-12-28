// src/components/ui/Card.tsx
import React from 'react';
import { Swords, Shield, HeartPulse, Zap } from 'lucide-react';
import { CardData } from '../../types';

export type UnitThemeClass = 'unit-cerise' | 'unit-doll' | 'unit-mira' | 'unit-all' | 'unit-neutral';

/**
 * Returns the WCAG-verified hue-tinted unit theme class for a card or unit name.
 */
export function getUnitThemeClass(singing: string | undefined): UnitThemeClass {
  if (!singing) return 'unit-neutral';
  if (
    singing.includes('スリーズブーケ') &&
    singing.includes('DOLLCHESTRA') &&
    singing.includes('みらくらぱーく')
  ) {
    return 'unit-all';
  }
  if (singing.includes('スリーズブーケ')) return 'unit-cerise';
  if (singing.includes('DOLLCHESTRA')) return 'unit-doll';
  if (singing.includes('みらくらぱーく')) return 'unit-mira';
  return 'unit-neutral';
}

export function getCardBackground(singing: string | undefined): string {
  const cls = getUnitThemeClass(singing);
  switch (cls) {
    case 'unit-cerise':
      return 'var(--unit-cerise-bg)';
    case 'unit-doll':
      return 'var(--unit-doll-bg)';
    case 'unit-mira':
      return 'var(--unit-mira-bg)';
    case 'unit-all':
      return 'var(--unit-all-bg)';
    default:
      return 'var(--unit-neutral-bg)';
  }
}

export function formatSingingLabel(singing: string | undefined): string {
  if (!singing) return '';
  if (singing === '蓮ノ空女学院スクールアイドルクラブ') return '蓮ノ空';
  if (singing === 'スリーズブーケ＆DOLLCHESTRA＆みらくらぱーく！') return '全員曲';
  return singing;
}

export const StandardCard: React.FC<{ card: CardData; className?: string }> = ({
  card,
  className = '',
}) => {
  if (!card) return null;
  const unitClass = getUnitThemeClass(card.歌唱);

  return (
    <div className={`card ${unitClass} ${className}`.trim()}>
      <div className="card-cost" aria-label={`コスト ${card.コスト}`}>
        {card.コスト}
      </div>
      <div className="card-title">{card.曲名}</div>
      <div className="card-tags">
        <span>{formatSingingLabel(card.歌唱)}</span>
        <span>{card.センター}</span>
      </div>
      <div className="card-stats">
        {card.パワー ? (
          <span className="stat-item stat-power">
            <Swords size={12} aria-hidden="true" />
            {card.パワー}
          </span>
        ) : null}
        {card.シールド ? (
          <span className="stat-item stat-shield">
            <Shield size={12} aria-hidden="true" />
            {card.シールド}
          </span>
        ) : null}
        {card.ヒール ? (
          <span className="stat-item stat-heal">
            <HeartPulse size={12} aria-hidden="true" />
            {card.ヒール}
          </span>
        ) : null}
        {card.ダメージ ? (
          <span className="stat-item stat-damage">
            <Zap size={12} aria-hidden="true" />
            {card.ダメージ}
          </span>
        ) : null}
      </div>
      <div className="card-effect">
        {card.効果1 && <div className="card-effect-line">{card.効果1}</div>}
        {card.効果2 && <div className="card-effect-line">{card.効果2}</div>}
      </div>
    </div>
  );
};