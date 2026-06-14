import React, { useState } from 'react';
import { Heart, Shield, Zap, Target, Crosshair, Navigation, AlertTriangle } from 'lucide-react';
import type { Ship, Enemy, StatusEffect } from '../../types';
import { statusEffectConfigs } from '../../data/statusEffects';

interface ShipStatusProps {
  ship: Ship | Enemy;
  isPlayer?: boolean;
}

const StatusEffectBadge: React.FC<{ effect: StatusEffect }> = ({ effect }) => {
  const [showTooltip, setShowTooltip] = useState(false);
  const config = statusEffectConfigs[effect.type];

  return (
    <div
      className="relative"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <div
        className={`
          flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold
          bg-space-800 border border-space-600
          ${effect.color}
          animate-pulse-slow
        `}
      >
        <span className="text-base">{effect.icon}</span>
        <span>x{effect.stacks}</span>
        <span className="text-gray-500 text-[10px]">({effect.duration}T)</span>
      </div>
      
      {showTooltip && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 z-50">
          <div className="glass-panel neon-border p-3 rounded-lg text-xs">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xl">{effect.icon}</span>
              <span className={`font-bold ${effect.color}`}>{effect.name}</span>
            </div>
            <p className="text-gray-300 mb-2">{effect.description}</p>
            <div className="space-y-1 text-gray-400">
              <div>当前层数: <span className="text-white">{effect.stacks} / {effect.maxStacks}</span></div>
              <div>剩余回合: <span className="text-white">{effect.duration}</span></div>
              <div>效果: <span className="text-neon-purple">{config.perStackEffect}</span></div>
              <div>影响舱室: <span className="text-neon-cyan">{effect.affectedCabins.join(', ')}</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const ShipStatus: React.FC<ShipStatusProps> = ({ ship, isPlayer = true }) => {
  const hpPercent = (ship.hp / ship.maxHp) * 100;
  const shieldPercent = (ship.shield / ship.maxShield) * 100;
  const energyPercent = isPlayer && 'energy' in ship 
    ? (ship.energy / ship.maxEnergy) * 100 
    : 0;
  const critRate = 'critRate' in ship ? ship.critRate : 0.1;
  const statusEffects = isPlayer && 'statusEffects' in ship ? ship.statusEffects : [];

  const getHpColor = () => {
    if (hpPercent > 60) return 'bg-neon-green';
    if (hpPercent > 30) return 'bg-neon-yellow';
    return 'bg-neon-red';
  };

  return (
    <div className={`glass-panel p-4 rounded-xl ${isPlayer ? 'neon-border' : 'neon-border-red'}`}>
      <div className="flex items-center gap-3 mb-4">
        <div className="text-4xl">{isPlayer ? '🚀' : '👾'}</div>
        <div className="flex-1">
          <h3 className="text-lg font-display font-bold text-white">{ship.name}</h3>
          <p className="text-xs text-gray-400">{isPlayer ? '玩家舰船' : '敌方舰船'}</p>
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="flex items-center gap-1 text-sm text-neon-red">
              <Heart className="w-4 h-4" />
              船体
            </span>
            <span className="text-sm font-display">
              {ship.hp} / {ship.maxHp}
            </span>
          </div>
          <div className="stat-bar">
            <div 
              className={`stat-bar-fill ${getHpColor()}`}
              style={{ width: `${hpPercent}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="flex items-center gap-1 text-sm text-neon-cyan">
              <Shield className="w-4 h-4" />
              护盾
            </span>
            <span className="text-sm font-display">
              {ship.shield} / {ship.maxShield}
            </span>
          </div>
          <div className="stat-bar">
            <div 
              className="stat-bar-fill bg-neon-cyan"
              style={{ width: `${shieldPercent}%` }}
            />
          </div>
          {isPlayer && (
            <div className="text-[10px] text-gray-500 mt-1">
              {ship.shield >= ship.maxShield * 0.5 ? (
                <span className="text-neon-cyan">✓ 护盾充足，可抵挡异常状态</span>
              ) : (
                <span className="text-neon-yellow">⚠ 护盾不足，无法完全抵挡异常</span>
              )}
            </div>
          )}
        </div>

        {isPlayer && 'energy' in ship && (
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="flex items-center gap-1 text-sm text-neon-yellow">
                <Zap className="w-4 h-4" />
                能量
              </span>
              <span className="text-sm font-display">
                {ship.energy} / {ship.maxEnergy}
              </span>
            </div>
            <div className="stat-bar">
              <div 
                className="stat-bar-fill bg-neon-yellow"
                style={{ width: `${energyPercent}%` }}
              />
            </div>
          </div>
        )}

        {isPlayer && statusEffects.length > 0 && (
          <div className="pt-2 border-t border-space-600">
            <div className="flex items-center gap-1 mb-2 text-sm">
              <AlertTriangle className="w-4 h-4 text-neon-yellow" />
              <span className="text-gray-400">异常状态</span>
              <span className="text-neon-red font-bold">({statusEffects.length})</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {statusEffects.map(effect => (
                <StatusEffectBadge key={effect.id} effect={effect} />
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-space-600">
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 text-xs text-gray-400">
              <Target className="w-3 h-3" />
              攻击
            </div>
            <div className="text-neon-red font-display font-bold">{ship.attack}</div>
          </div>
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 text-xs text-gray-400">
              <Crosshair className="w-3 h-3" />
              暴击
            </div>
            <div className="text-neon-yellow font-display font-bold">{(critRate * 100).toFixed(0)}%</div>
          </div>
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 text-xs text-gray-400">
              <Navigation className="w-3 h-3" />
              闪避
            </div>
            <div className="text-neon-purple font-display font-bold">{(ship.evasion * 100).toFixed(0)}%</div>
          </div>
        </div>
      </div>
    </div>
  );
};
