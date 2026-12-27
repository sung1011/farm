import { describe, it, expect } from 'vitest';
import { EventSystem } from '../systems/EventSystem';
import { GameConfig } from '../core/GameConfig';
import { GameState } from '../core/GameState';
import { BeastCombatSystem } from '../systems/BeastCombatSystem';
import { WeatherSystem, WEATHER_DEFS } from '../systems/WeatherSystem';
import { Beast } from '../entities/Beast';
import { Crop } from '../entities/Crop';
import { BeastType, TileType } from '../constants/GameConstants';

describe('Beast Combat Rewards, Multi-Beast Multipliers, Taming & Weather Cycling', () => {
  it('pays heal-to-earn gold on crop survival with streak, multi-beast, and golden_breeze multipliers', () => {
    const events = new EventSystem();
    const state = new GameState(events, new GameConfig());
    const combat = new BeastCombatSystem(state, events, 1);

    const beast1 = new Beast(BeastType.SQUIRREL_PACK, 1, { x: 0, y: 0 });
    state.insideBeasts.push(beast1);

    const tile = state.tiles[1];
    tile.type = TileType.CROP;
    tile.crop = new Crop(1, 90, 20);

    const rewards: number[] = [];
    events.on('battle:crop_survived_reward', (d: { coins: number }) => rewards.push(d.coins));

    // Trigger 3 consecutive survivals with 1 beast in sunny weather
    const rewardFn = (combat as any).rewardCropSurvival.bind(combat);
    rewardFn(beast1, tile, 10, 'normal'); // streak 1 -> 1.0x
    rewardFn(beast1, tile, 10, 'normal'); // streak 2 -> 1.0x
    rewardFn(beast1, tile, 10, 'normal'); // streak 3 -> 1.2x

    expect(rewards.length).toBe(3);
    expect(rewards[2]).toBeGreaterThan(rewards[0]);

    // Add 2nd beast (1.5x multi-beast) and golden_breeze (+35% gold)
    const beast2 = new Beast(BeastType.FOX, 1, { x: 1, y: 0 });
    state.insideBeasts.push(beast2);
    state.setCurrentWeather(WEATHER_DEFS.golden_breeze);

    rewardFn(beast1, tile, 10, 'normal'); // streak 4, 2 beasts, golden_breeze
    expect(rewards[3]).toBeGreaterThan(rewards[2]);

    // Crop death resets streak and awards no survival gold
    tile.crop.stats.health = 0;
    rewardFn(beast1, tile, 10, 'normal');
    expect(rewards.length).toBe(4);
    expect((combat as any).survivalStreak).toBe(0);
  });

  it('settles full-satiety bounty with beast_moon multiplier and taming celebration bonus', () => {
    const events = new EventSystem();
    const state = new GameState(events, new GameConfig());
    const combat = new BeastCombatSystem(state, events, 1);

    const beast = new Beast(BeastType.MOON_DEER, 1, { x: 0, y: 0 });
    beast.bountyCoins = 100;
    beast.bountySeeds = 2;
    beast.satiety = 100;
    beast.likability = 100; // canBeTamed() = true

    state.insideBeasts.push(beast);
    state.tiles[4].beast = beast;
    state.setCurrentWeather(WEATHER_DEFS.beast_moon); // bountyMultiplier = 1.5

    let tamedEventFired = false;
    let bountyPayload: any = null;
    events.on('beast:tamed', () => { tamedEventFired = true; });
    events.on('beast:bounty_claimed', (d: any) => { bountyPayload = d; });

    const coinsBefore = state.coins;
    const seedsBefore = state.seeds;

    const exited = (combat as any).checkTaming(beast);
    expect(exited).toBe(true);
    expect(tamedEventFired).toBe(true);
    // 100 * 1.0 (1 beast) * 1.5 (beast_moon) * 1.2 (tamed) = 180
    expect(bountyPayload.coins).toBe(180);
    expect(bountyPayload.seeds).toBe(2);
    expect(state.coins).toBe(coinsBefore + 180);
    expect(state.seeds).toBe(seedsBefore + 2);
    expect(state.insideBeasts.length).toBe(0);
    expect(state.tiles[4].beast).toBeNull();
  });

  it('cycles all 4 weather phases via WeatherSystem and syncs GameState.currentWeather', () => {
    const events = new EventSystem();
    const state = new GameState(events, new GameConfig());
    const weather = new WeatherSystem(events, state);

    expect(state.currentWeather.id).toBe('sunny');
    weather.cycleNextWeather(true);
    expect(state.currentWeather.id).toBe('dew_rain');
    weather.cycleNextWeather(true);
    expect(state.currentWeather.id).toBe('golden_breeze');
    weather.cycleNextWeather(true);
    expect(state.currentWeather.id).toBe('beast_moon');
    weather.resetToSunny();
    expect(state.currentWeather.id).toBe('sunny');
  });
});
