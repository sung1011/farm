import { describe, it, expect, beforeEach } from 'vitest';
import { EventSystem } from '../systems/EventSystem';
import { GameConfig } from '../core/GameConfig';
import { GameState } from '../core/GameState';
import { GameStore } from '../core/GameStore';
import { Crop } from '../entities/Crop';
import { BeastType, TileType } from '../constants/GameConstants';

class MemoryStorage {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, String(value));
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  clear(): void {
    this.map.clear();
  }
}

describe('Save Persistence (farm_save_v2) & FARM2: Save Code Compatibility', () => {
  let storage: MemoryStorage;

  beforeEach(() => {
    storage = new MemoryStorage();
    (globalThis as any).localStorage = storage;
  });

  it('saves and restores full v2 state including tiles, talents, codex, and chronicle stats', () => {
    const events1 = new EventSystem();
    const state1 = new GameState(events1, new GameConfig());
    const store1 = new GameStore(state1, events1);

    state1.updateCoins(480); // 120 + 480 = 600, totalCoinsEarned += 480
    state1.updateSeeds(7);   // 15 + 7 = 22
    state1.unlockTalent('harvest_1');
    state1.recordHarvestStat(12);
    state1.recordBeastHostedStat();
    state1.recordSurvivalStreakStat(7);
    state1.recordDiscoveredBeast(BeastType.FOX);

    const tile = state1.tiles[0];
    tile.type = TileType.CROP;
    tile.crop = new Crop(3, 100, 64);

    expect(store1.saveToLocalStorage()).toBe(true);

    // Load into a brand-new GameState + GameStore instance
    const events2 = new EventSystem();
    const state2 = new GameState(events2, new GameConfig());
    const store2 = new GameStore(state2, events2);

    const loadRes = store2.loadFromLocalStorage();
    expect(loadRes.loaded).toBe(true);
    expect(state2.coins).toBe(600);
    expect(state2.seeds).toBe(22);
    expect(state2.unlockedTalents.has('harvest_1')).toBe(true);
    expect(state2.discoveredBeasts.has(BeastType.FOX)).toBe(true);
    expect(state2.farmStats.totalCoinsEarned).toBe(480);
    expect(state2.farmStats.totalCropsHarvested).toBe(12);
    expect(state2.farmStats.totalBeastsHosted).toBe(1);
    expect(state2.farmStats.bestSurvivalStreak).toBe(7);
    expect(state2.tiles[0].type).toBe(TileType.CROP);
    expect(state2.tiles[0].crop?.quality).toBe(3);
    expect(state2.tiles[0].crop?.growth).toBe(64);
  });

  it('exports and imports FARM2: UTF-8 Base64 save codes cleanly', () => {
    const events = new EventSystem();
    const state = new GameState(events, new GameConfig());
    const store = new GameStore(state, events);

    state.updateCoins(500);
    state.recordHealCastStat();
    state.recordBeastTamedStat();

    const code = store.exportSaveCode();
    expect(code.startsWith('FARM2:')).toBe(true);

    // Reset state and verify fresh defaults
    state.reset();
    expect(state.coins).toBe(120);
    expect(state.farmStats.totalCoinsEarned).toBe(0);

    // Import back
    const res = store.importSaveCode(code);
    expect(res.ok).toBe(true);
    expect(state.coins).toBe(620);
    expect(state.farmStats.totalCoinsEarned).toBe(500);
    expect(state.farmStats.totalHealsCast).toBe(1);
    expect(state.farmStats.totalBeastsTamed).toBe(1);
  });

  it('remains backward-compatible with older v2 snapshots missing P2/P3 optional fields', () => {
    const events = new EventSystem();
    const state = new GameState(events, new GameConfig());
    const store = new GameStore(state, events);

    const legacyV2 = state.createSnapshot() as any;
    legacyV2.coins = 333;
    delete legacyV2.stats;
    delete legacyV2.discoveredBeasts;
    delete legacyV2.claimedMilestones;

    const json = JSON.stringify(legacyV2);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach(b => (bin += String.fromCharCode(b)));
    const legacyCode = `FARM2:${btoa(bin)}`;

    const res = store.importSaveCode(legacyCode);
    expect(res.ok).toBe(true);
    expect(state.coins).toBe(333);
    expect(state.farmStats.totalCoinsEarned).toBe(0);
    expect(state.discoveredBeasts.size).toBe(0);
  });

  it('rejects malformed save codes without corrupting active state', () => {
    const events = new EventSystem();
    const state = new GameState(events, new GameConfig());
    const store = new GameStore(state, events);

    state.updateCoins(250);
    const beforeCoins = state.coins;

    expect(store.importSaveCode('INVALID_CODE').ok).toBe(false);
    expect(store.importSaveCode('FARM2:!!!not-base64!!!').ok).toBe(false);
    expect(state.coins).toBe(beforeCoins);
  });
});
