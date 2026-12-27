import { describe, it, expect } from 'vitest';
import { EventSystem } from '../systems/EventSystem';
import { GameConfig } from '../core/GameConfig';
import { GameState } from '../core/GameState';
import { Crop } from '../entities/Crop';
import { Pet } from '../entities/Pet';
import { BeastType, PetType, TileType } from '../constants/GameConstants';
import { WEATHER_DEFS } from '../systems/WeatherSystem';

function createFreshState(): { events: EventSystem; config: GameConfig; state: GameState } {
  const events = new EventSystem();
  const config = new GameConfig();
  const state = new GameState(events, config);
  return { events, config, state };
}

describe('Economy, Growth, Buff Stacking & Offline Settlement', () => {
  it('initializes with clean P0 starter economy (120 gold, 15 seeds, 0 pets, 1 talent point)', () => {
    const { state } = createFreshState();
    expect(state.coins).toBe(120);
    expect(state.seeds).toBe(15);
    expect(state.farmLevel).toBe(1);
    expect(state.availableTalentPoints).toBe(1);
    expect(state.player?.pets.length).toBe(0);
    expect(state.tiles.length).toBe(36);
  });

  it('aggregates talents, companion pets, and pastoral weather in getFarmBuffSummary()', () => {
    const { state } = createFreshState();

    // Base state has 0% bonuses
    const base = state.getFarmBuffSummary();
    expect(base.growthSpeedPct).toBe(0);
    expect(base.harvestBonusPct).toBe(0);
    expect(base.manaRegenPct).toBe(0);
    expect(base.cropDamageReductionPct).toBe(0);

    // Unlock talents across branches
    state.addTalentPoints(3);
    expect(state.unlockTalent('harvest_1')).toBe(true);
    expect(state.unlockTalent('harvest_2')).toBe(true); // +35% growth
    expect(state.unlockTalent('healing_1')).toBe(true); // +25% mana regen

    // Add a guardian pet (shieldHedgehog Lv.1: +4% dmg reduction, +5% heal power)
    const hedgehog = new Pet(PetType.SHIELD_HEDGEHOG);
    state.player!.pets.push(hedgehog);

    // Switch weather to dew_rain (+40% growth, +30% mana regen)
    state.setCurrentWeather(WEATHER_DEFS.dew_rain);

    const boosted = state.getFarmBuffSummary();
    expect(boosted.growthSpeedPct).toBe(35 + 40);
    expect(boosted.manaRegenPct).toBe(25 + 30);
    expect(boosted.seedDropPct).toBe(8);
    expect(boosted.cropDamageReductionPct).toBe(4);
    expect(boosted.healPowerPct).toBe(5);
    expect(boosted.activePetCount).toBe(1);
    expect(boosted.activeTalentCount).toBe(3);

    // Switch weather to golden_breeze (+10% growth, +35% harvest bonus)
    state.setCurrentWeather(WEATHER_DEFS.golden_breeze);
    const golden = state.getFarmBuffSummary();
    expect(golden.growthSpeedPct).toBe(35 + 10);
    expect(golden.harvestBonusPct).toBe(35);
  });

  it('converts overheal into growth progress on Crop.heal() and matures at 100%', () => {
    const crop = new Crop(1, 80, 50);

    // Heal 60 when missing 20 HP -> 20 actualHeal, 40 overflow * 0.5 = +20 overhealGrowth
    const res = crop.heal(60, 0.5);
    expect(res.actualHeal).toBe(20);
    expect(res.overhealGrowth).toBe(20);
    expect(res.becameMature).toBe(false);
    expect(crop.stats.health).toBe(100);
    expect(crop.growth).toBe(70);
    expect(crop.isFruit()).toBe(false);

    // Advance remaining growth to fruit
    crop.addGrowth(100);
    expect(crop.growth).toBe(100);
    expect(crop.isFruit()).toBe(true);
  });

  it('settles offline crop growth accurately via applyOfflineProgress()', () => {
    const { state } = createFreshState();
    const emptyTile = state.tiles.find(t => t.type === TileType.EMPTY)!;
    const crop = new Crop(1, 100, 10);
    emptyTile.type = TileType.CROP;
    emptyTile.crop = crop;

    const twoMinutesAgo = Date.now() - 120 * 1000;
    const summary = state.applyOfflineProgress(twoMinutesAgo);

    expect(summary.elapsedSeconds).toBeGreaterThanOrEqual(119);
    expect(summary.grewCount).toBe(1);
    expect(summary.maturedCount).toBe(1);
    expect(crop.isFruit()).toBe(true);
  });

  it('tracks codex discoveries and grants milestone rewards exactly once', () => {
    const { state } = createFreshState();
    const initialCoins = state.coins;
    const initialSeeds = state.seeds;

    // First discovery returns true, duplicate returns false
    expect(state.recordDiscoveredBeast(BeastType.SQUIRREL_PACK)).toBe(true);
    expect(state.recordDiscoveredBeast(BeastType.SQUIRREL_PACK)).toBe(false);

    // Claim the first beast milestone (1 beast discovered)
    const claimed = state.claimCodexMilestone('beast_1');
    expect(claimed).not.toBeNull();
    expect(state.coins).toBe(initialCoins + (claimed?.rewardCoins || 0));
    expect(state.seeds).toBe(initialSeeds + (claimed?.rewardSeeds || 0));

    // Re-claiming same milestone must return null and not double-award
    const duplicateClaim = state.claimCodexMilestone('beast_1');
    expect(duplicateClaim).toBeNull();
  });
});
