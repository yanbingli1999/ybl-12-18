import type { StatusEffectConfig, StatusEffectType, StatusEffect, CabinType } from '../types';

export const statusEffectConfigs: Record<StatusEffectType, StatusEffectConfig> = {
  ionization: {
    name: '离子化',
    icon: '⚡',
    description: '能量系统受干扰，护盾舱效率下降',
    maxStacks: 5,
    defaultDuration: 3,
    affectedCabins: ['shield'],
    color: 'text-neon-cyan',
    perStackEffect: '每层使护盾舱效率 -20%',
  },
  corrosion: {
    name: '腐蚀',
    icon: '🦠',
    description: '船体被腐蚀，持续受到伤害',
    maxStacks: 5,
    defaultDuration: 3,
    affectedCabins: ['repair'],
    color: 'text-neon-green',
    perStackEffect: '每层回合结束受到 3 伤害，维修舱效率 -20%',
  },
  depressurization: {
    name: '泄压',
    icon: '💨',
    description: '舱室压力流失，能量恢复下降',
    maxStacks: 3,
    defaultDuration: 3,
    affectedCabins: ['engine', 'scanner'],
    color: 'text-gray-400',
    perStackEffect: '每层回合结束能量 -2，引擎和扫描舱效率 -25%',
  },
  fire_control: {
    name: '火控紊乱',
    icon: '🎯',
    description: '武器校准失效，攻击精度下降',
    maxStacks: 4,
    defaultDuration: 2,
    affectedCabins: ['weapon'],
    color: 'text-neon-red',
    perStackEffect: '每层武器舱伤害 -15%，暴击率 -10%',
  },
  navigation_drift: {
    name: '导航漂移',
    icon: '🧭',
    description: '导航系统干扰，闪避能力下降',
    maxStacks: 4,
    defaultDuration: 2,
    affectedCabins: ['engine'],
    color: 'text-neon-purple',
    perStackEffect: '每层闪避率 -8%',
  },
};

export function createStatusEffect(
  type: StatusEffectType,
  stacks: number = 1,
  duration?: number
): StatusEffect {
  const config = statusEffectConfigs[type];
  return {
    id: `status_${type}_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    type,
    name: config.name,
    icon: config.icon,
    description: config.description,
    stacks: Math.min(stacks, config.maxStacks),
    maxStacks: config.maxStacks,
    duration: duration ?? config.defaultDuration,
    affectedCabins: config.affectedCabins,
    color: config.color,
  };
}

export function applyStatusEffect(
  currentEffects: StatusEffect[],
  type: StatusEffectType,
  stacks: number = 1,
  duration?: number
): StatusEffect[] {
  const config = statusEffectConfigs[type];
  const existingIndex = currentEffects.findIndex(e => e.type === type);

  if (existingIndex >= 0) {
    const newEffects = [...currentEffects];
    const existing = newEffects[existingIndex];
    newEffects[existingIndex] = {
      ...existing,
      stacks: Math.min(existing.stacks + stacks, config.maxStacks),
      duration: Math.max(existing.duration, duration ?? config.defaultDuration),
    };
    return newEffects;
  }

  return [...currentEffects, createStatusEffect(type, stacks, duration)];
}

export function tickStatusEffects(effects: StatusEffect[]): StatusEffect[] {
  return effects
    .map(e => ({ ...e, duration: e.duration - 1 }))
    .filter(e => e.duration > 0);
}

export function getStatusEffectMultiplier(
  effects: StatusEffect[],
  cabinType: CabinType
): number {
  let multiplier = 1;

  for (const effect of effects) {
    if (!effect.affectedCabins.includes(cabinType)) continue;

    switch (effect.type) {
      case 'ionization':
        multiplier -= 0.2 * effect.stacks;
        break;
      case 'corrosion':
        multiplier -= 0.2 * effect.stacks;
        break;
      case 'depressurization':
        multiplier -= 0.25 * effect.stacks;
        break;
      case 'fire_control':
        multiplier -= 0.15 * effect.stacks;
        break;
      case 'navigation_drift':
        multiplier -= 0.15 * effect.stacks;
        break;
    }
  }

  return Math.max(0, multiplier);
}

export function getStatusCritPenalty(effects: StatusEffect[]): number {
  let penalty = 0;
  for (const effect of effects) {
    if (effect.type === 'fire_control') {
      penalty += 0.1 * effect.stacks;
    }
  }
  return Math.min(0.8, penalty);
}

export function getStatusEvasionPenalty(effects: StatusEffect[]): number {
  let penalty = 0;
  for (const effect of effects) {
    if (effect.type === 'navigation_drift') {
      penalty += 0.08 * effect.stacks;
    }
  }
  return penalty;
}

export function processEndOfTurnStatusEffects(
  effects: StatusEffect[]
): {
  damage: number;
  energyLoss: number;
  newEffects: StatusEffect[];
  logs: { type: StatusEffectType; stacks: number; message: string }[];
} {
  let damage = 0;
  let energyLoss = 0;
  const logs: { type: StatusEffectType; stacks: number; message: string }[] = [];

  for (const effect of effects) {
    switch (effect.type) {
      case 'corrosion': {
        const dmg = 3 * effect.stacks;
        damage += dmg;
        logs.push({
          type: 'corrosion',
          stacks: effect.stacks,
          message: `腐蚀造成 ${dmg} 点伤害`,
        });
        break;
      }
      case 'depressurization': {
        const loss = 2 * effect.stacks;
        energyLoss += loss;
        logs.push({
          type: 'depressurization',
          stacks: effect.stacks,
          message: `泄压损失 ${loss} 点能量`,
        });
        break;
      }
    }
  }

  const newEffects = tickStatusEffects(effects);

  return { damage, energyLoss, newEffects, logs };
}

export function repairStatusEffects(
  effects: StatusEffect[],
  repairPower: number
): {
  remainingEffects: StatusEffect[];
  cleared: StatusEffect[];
  reduced: { effect: StatusEffect; fromStacks: number; toStacks: number }[];
} {
  if (repairPower <= 0 || effects.length === 0) {
    return { remainingEffects: effects, cleared: [], reduced: [] };
  }

  let remainingPower = repairPower;
  const remaining: StatusEffect[] = [];
  const cleared: StatusEffect[] = [];
  const reduced: { effect: StatusEffect; fromStacks: number; toStacks: number }[] = [];
  const sortedEffects = [...effects].sort((a, b) => b.stacks - a.stacks);

  for (const effect of sortedEffects) {
    const costPerStack = 2;
    const clearCost = effect.stacks * costPerStack;

    if (remainingPower >= clearCost) {
      remainingPower -= clearCost;
      cleared.push(effect);
    } else if (remainingPower >= costPerStack) {
      const stacksToReduce = Math.floor(remainingPower / costPerStack);
      remainingPower -= stacksToReduce * costPerStack;
      const newStacks = Math.max(0, effect.stacks - stacksToReduce);
      const fromStacks = effect.stacks;
      if (newStacks > 0) {
        remaining.push({ ...effect, stacks: newStacks });
        reduced.push({ effect: { ...effect, stacks: newStacks }, fromStacks, toStacks: newStacks });
      } else {
        cleared.push(effect);
      }
    } else {
      remaining.push(effect);
    }
  }

  return { remainingEffects: remaining, cleared, reduced };
}

export function shieldBlocksStatusEffect(
  currentShield: number,
  maxShield: number,
  blockThreshold: number = 0.5
): boolean {
  return currentShield >= maxShield * blockThreshold;
}

export function engineMitigatesNavigationDrift(
  effects: StatusEffect[],
  enginePoints: number
): {
  newEffects: StatusEffect[];
  mitigatedStacks: number;
} {
  let mitigatedStacks = 0;
  const newEffects = effects.map(e => {
    if (e.type !== 'navigation_drift') return e;
    const reduction = Math.min(e.stacks, Math.floor(enginePoints / 3));
    mitigatedStacks += reduction;
    return {
      ...e,
      stacks: Math.max(0, e.stacks - reduction),
    };
  }).filter(e => e.stacks > 0);

  return { newEffects, mitigatedStacks };
}
