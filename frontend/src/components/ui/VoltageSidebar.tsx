// src/components/ui/VoltageSidebar.tsx
import React from 'react';
import { PlayerState } from '../../types';
import { NumberTicker } from './NumberTicker';

interface VoltageSidebarProps {
  player: PlayerState;
  enemy: PlayerState;
}

const VOLTAGE_SLOTS = Array.from({ length: 10 }, (_, idx) => idx);

export const VoltageSidebar: React.FC<VoltageSidebarProps> = ({ player, enemy }) => {
  const renderPips = (max: number, current: number, activeClass: string) => (
    <div className="voltage-pips" aria-hidden="true">
      {VOLTAGE_SLOTS.map((slot) => {
        const isActive = slot < current;
        const isUnlocked = slot < max;
        const stateClass = isActive ? activeClass : isUnlocked ? 'is-unlocked' : '';
        return <span key={slot} className={`voltage-pip ${stateClass}`} />;
      })}
    </div>
  );

  return (
    <div className="voltage-panel" aria-label="ボルテージ状況">
      <div className="voltage-group">
        <div className="voltage-label-row">
          <span className="voltage-label">Enemy</span>
          <span className="voltage-value">
            <NumberTicker value={enemy.currentVoltage} />/{enemy.maxVoltage}
          </span>
        </div>
        {renderPips(enemy.maxVoltage, enemy.currentVoltage, 'is-active-enemy')}
      </div>

      <div className="voltage-group">
        <div className="voltage-label-row">
          <span className="voltage-label">Voltage</span>
          <span className="voltage-value">
            <NumberTicker value={player.currentVoltage} />/{player.maxVoltage}
          </span>
        </div>
        {renderPips(player.maxVoltage, player.currentVoltage, 'is-active-player')}
      </div>
    </div>
  );
};