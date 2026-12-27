import { describe, it, expect } from 'vitest';
import { EventSystem } from '../systems/EventSystem';
import { GameConfig } from '../core/GameConfig';
import { GameState } from '../core/GameState';
import { BeastCombatSystem } from '../systems/BeastCombatSystem';
import { HealingSystem } from '../systems/HealingSystem';
import { Beast } from '../entities/Beast';
import { Crop } from '../entities/Crop';
import { BeastType, TileType } from '../constants/GameConstants';
import { getBeastTraitProfile, doesSkillCounterBeast } from '../data/beastTraitsData';
import { WEATHER_DEFS } from '../systems/WeatherSystem';

// 轻量无 DOM 特效桩，用于单元测试 HealingSystem 战术克制逻辑
const noopEffects: any = {
  playSlotCastPulse: () => {},
  playSingleHealBurst: () => {},
  playChainHealArcs: () => {},
  playBeastControlVfx: () => {},
  playLifeSpringFountain: () => {},
  playGlobalNatureRain: () => {},
  spawnFloatingBadge: () => {}
};

describe('Beast Differentiated Traits & Four-Element Tactical Counterplay', () => {
  it('maps every BeastType to a valid tactical trait and accurate counter slot', () => {
    Object.values(BeastType).forEach((type) => {
      const trait = getBeastTraitProfile(type);
      expect(trait).toBeDefined();
      expect(trait.shortTag.length).toBeGreaterThan(0);
      expect(trait.behaviorDesc.length).toBeGreaterThan(0);
    });

    expect(getBeastTraitProfile(BeastType.BOAR).id).toBe('frenzy');
    expect(doesSkillCounterBeast(3, BeastType.BOAR)).toBe(true);
    expect(doesSkillCounterBeast(1, BeastType.BOAR)).toBe(false);

    expect(getBeastTraitProfile(BeastType.FOX).id).toBe('swarm');
    expect(doesSkillCounterBeast(2, BeastType.FOX)).toBe(true);

    expect(getBeastTraitProfile(BeastType.SCORPION).id).toBe('venom');
    expect(doesSkillCounterBeast(1, BeastType.SCORPION)).toBe(true);

    expect(getBeastTraitProfile(BeastType.CHICKEN).id).toBe('glutton');
    expect(doesSkillCounterBeast(4, BeastType.CHICKEN)).toBe(true);

    expect(getBeastTraitProfile(BeastType.MOON_DEER).id).toBe('mystic');
    expect(doesSkillCounterBeast(1, BeastType.MOON_DEER)).toBe(true);
    expect(doesSkillCounterBeast(4, BeastType.MOON_DEER)).toBe(true);
  });

  it('triggers Frenzy rage-break counter when Slot 3 Control skill targets a Frenzy beast', () => {
    const events = new EventSystem();
    const state = new GameState(events, new GameConfig());
    const healing = new HealingSystem(events, state, noopEffects);

    const boar = new Beast(BeastType.BOAR, 2, { x: 2, y: 2 });
    boar.rage = 85;
    state.insideBeasts.push(boar);
    state.tiles[14].beast = boar;

    const coinsBefore = state.coins;
    let counterEvent: any = null;
    events.on('battle:tactical_counter', (d: any) => { counterEvent = d; });

    const skill3 = healing.getSkillSlots().find(s => s.index === 3)!.skill!;
    const hit = healing.evaluateTacticalCounterplay(skill3, 14, skill3.manaCost);

    expect(hit).toBe(true);
    expect(boar.rage).toBe(0);
    expect(boar.likability).toBeGreaterThanOrEqual(20);
    expect(state.coins).toBe(coinsBefore + 18 + 2 * 10);
    expect(counterEvent?.traitId).toBe('frenzy');
  });

  it('triggers Swarm AoE resonance (+gold & +10 mana) and Venom cleanse (+14% growth & +gold)', () => {
    const events = new EventSystem();
    const state = new GameState(events, new GameConfig());
    const healing = new HealingSystem(events, state, noopEffects);

    // 1. Swarm (Fox) + Slot 2 AoE skill
    const fox = new Beast(BeastType.FOX, 1, { x: 1, y: 1 });
    state.insideBeasts.push(fox);
    state.tiles[7].beast = fox;
    (healing as any).healingState.mana = 50;

    const skill2 = healing.getSkillSlots().find(s => s.index === 2)!.skill!;
    const coinsBeforeSwarm = state.coins;
    expect(healing.evaluateTacticalCounterplay(skill2, 8, skill2.manaCost)).toBe(true);
    expect(state.coins).toBe(coinsBeforeSwarm + 16 + 8);
    expect(healing.getState().mana).toBe(60);

    // 2. Venom (Scorpion) + Slot 1 Single Heal restores +14% growth
    state.insideBeasts = [];
    state.tiles[7].beast = null;
    const scorpion = new Beast(BeastType.SCORPION, 1, { x: 1, y: 1 });
    state.insideBeasts.push(scorpion);
    state.tiles[7].beast = scorpion;

    const cropTile = state.tiles[8];
    cropTile.type = TileType.CROP;
    cropTile.crop = new Crop(1, 70, 30);

    const skill1 = healing.getSkillSlots().find(s => s.index === 1)!.skill!;
    expect(healing.evaluateTacticalCounterplay(skill1, 8, skill1.manaCost)).toBe(true);
    expect(cropTile.crop.growth).toBe(44);
  });

  it('applies Glutton +25% full-satiety bounty and Mystic 30% mana echo refund', () => {
    const events = new EventSystem();
    const state = new GameState(events, new GameConfig());
    const combat = new BeastCombatSystem(state, events, 1);
    const healing = new HealingSystem(events, state, noopEffects);

    // Glutton full-satiety bounty bonus (+25%)
    const chicken = new Beast(BeastType.CHICKEN, 1, { x: 0, y: 0 });
    chicken.bountyCoins = 100;
    chicken.bountySeeds = 1;
    chicken.satiety = 100;
    chicken.likability = 0; // untamed
    state.insideBeasts.push(chicken);
    state.tiles[0].beast = chicken;

    let bountyCoins = 0;
    events.on('beast:bounty_claimed', (d: any) => { bountyCoins = d.coins; });
    (combat as any).checkTaming(chicken);
    expect(bountyCoins).toBe(125); // 100 * 1.25 glutton bonus

    // Mystic mana echo refund (30% of manaCost)
    const deer = new Beast(BeastType.MOON_DEER, 1, { x: 2, y: 2 });
    state.insideBeasts.push(deer);
    state.tiles[14].beast = deer;
    state.setCurrentWeather(WEATHER_DEFS.beast_moon);
    (healing as any).healingState.mana = 40;

    const skill1 = healing.getSkillSlots().find(s => s.index === 1)!.skill!;
    expect(healing.evaluateTacticalCounterplay(skill1, 14, 40)).toBe(true);
    expect(healing.getState().mana).toBe(52); // 40 + round(40 * 0.3) = 52
    expect(deer.likability).toBeGreaterThanOrEqual(15);
  });
});
