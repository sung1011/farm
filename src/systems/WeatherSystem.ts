import { EventSystem } from './EventSystem';
import { GameState } from '../core/GameState';

export type WeatherId = 'sunny' | 'dew_rain' | 'golden_breeze' | 'beast_moon';

export interface WeatherDefinition {
  id: WeatherId;
  icon: string;
  name: string;
  shortDesc: string;
  durationSec: number;
  growthSpeedPct: number;
  manaRegenPct: number;
  goldBonusPct: number;
  bountyMultiplier: number;
  spawnSpeedMultiplier: number;
}

export const WEATHER_DEFS: Record<WeatherId, WeatherDefinition> = {
  sunny: {
    id: 'sunny',
    icon: '☀️',
    name: '晴风和煦',
    shortDesc: '微风拂过沙盘，农田稳步生长',
    durationSec: 38,
    growthSpeedPct: 0,
    manaRegenPct: 0,
    goldBonusPct: 0,
    bountyMultiplier: 1.0,
    spawnSpeedMultiplier: 1.0
  },
  dew_rain: {
    id: 'dew_rain',
    icon: '🌧️',
    name: '甘露细雨',
    shortDesc: '作物生长 +40% · 灵力回复 +30%',
    durationSec: 42,
    growthSpeedPct: 40,
    manaRegenPct: 30,
    goldBonusPct: 0,
    bountyMultiplier: 1.0,
    spawnSpeedMultiplier: 1.0
  },
  golden_breeze: {
    id: 'golden_breeze',
    icon: '✨',
    name: '金穗丰年',
    shortDesc: '采摘收益与奶住爆金 +35%',
    durationSec: 40,
    growthSpeedPct: 10,
    manaRegenPct: 0,
    goldBonusPct: 35,
    bountyMultiplier: 1.15,
    spawnSpeedMultiplier: 1.0
  },
  beast_moon: {
    id: 'beast_moon',
    icon: '🌙',
    name: '兽潮夜袭',
    shortDesc: '异兽悬赏 ×1.5 · 访客现身加速',
    durationSec: 40,
    growthSpeedPct: 0,
    manaRegenPct: 15,
    goldBonusPct: 0,
    bountyMultiplier: 1.5,
    spawnSpeedMultiplier: 1.8
  }
};

const WEATHER_ORDER: WeatherId[] = ['sunny', 'dew_rain', 'golden_breeze', 'beast_moon'];

/**
 * P3 森境动态天象系统
 * 负责周期性轮换 4 种田园天象，驱动实时农庄增益、异兽悬赏倍率与轻量视觉氛围滤镜
 */
export class WeatherSystem {
  private eventSystem: EventSystem;
  private gameState: GameState;
  private currentId: WeatherId = 'sunny';
  private endsAt: number;
  private lastTickAt: number = 0;

  constructor(eventSystem: EventSystem, gameState: GameState) {
    this.eventSystem = eventSystem;
    this.gameState = gameState;
    this.endsAt = Date.now() + WEATHER_DEFS.sunny.durationSec * 1000;
    this.syncToStateAndBody();

    this.eventSystem.on('debug:cycle_weather', () => {
      this.cycleNextWeather(true);
    });
  }

  public getCurrentWeather(): WeatherDefinition {
    return WEATHER_DEFS[this.currentId];
  }

  public getRemainingSeconds(now: number = Date.now()): number {
    return Math.max(0, Math.ceil((this.endsAt - now) / 1000));
  }

  public update(): void {
    const now = Date.now();
    if (now - this.lastTickAt < 1000) return;
    this.lastTickAt = now;

    if (now >= this.endsAt) {
      this.cycleNextWeather(false);
    } else {
      this.eventSystem.emit('weather:tick', {
        weather: this.getCurrentWeather(),
        remainingSec: this.getRemainingSeconds(now)
      });
    }
  }

  public cycleNextWeather(manual: boolean = false): void {
    const currentIdx = WEATHER_ORDER.indexOf(this.currentId);
    let nextId: WeatherId;
    if (manual) {
      nextId = WEATHER_ORDER[(currentIdx + 1) % WEATHER_ORDER.length];
    } else {
      // 自动轮换：晴天必切入三种增益天象之一，增益天象结束后回到晴天或切另一天象
      if (this.currentId === 'sunny') {
        const specials: WeatherId[] = ['dew_rain', 'golden_breeze', 'beast_moon'];
        nextId = specials[Math.floor(Math.random() * specials.length)];
      } else {
        nextId = Math.random() < 0.55
          ? 'sunny'
          : WEATHER_ORDER[(currentIdx + 1) % WEATHER_ORDER.length];
      }
    }

    this.currentId = nextId;
    const def = WEATHER_DEFS[nextId];
    this.endsAt = Date.now() + def.durationSec * 1000;
    this.syncToStateAndBody();

    this.eventSystem.emit('weather:changed', {
      weather: def,
      remainingSec: def.durationSec
    });

    if (def.id !== 'sunny' || manual) {
      this.eventSystem.emit('message:show', {
        type: def.id === 'beast_moon' ? 'warning' : 'success',
        content: `${def.icon} 天象变化·「${def.name}」：${def.shortDesc}（持续 ${def.durationSec} 秒）`
      });
    }
  }

  public resetToSunny(): void {
    this.currentId = 'sunny';
    this.endsAt = Date.now() + WEATHER_DEFS.sunny.durationSec * 1000;
    this.syncToStateAndBody();
    this.eventSystem.emit('weather:changed', {
      weather: WEATHER_DEFS.sunny,
      remainingSec: WEATHER_DEFS.sunny.durationSec
    });
  }

  private ensureAmbientLayer(): void {
    if (typeof document === 'undefined' || !document.body) return;
    if (document.getElementById('weather-ambient-layer')) return;

    const layer = document.createElement('div');
    layer.id = 'weather-ambient-layer';
    layer.className = 'weather-ambient-layer';
    layer.setAttribute('aria-hidden', 'true');

    const veil = document.createElement('div');
    veil.className = 'weather-veil';
    layer.appendChild(veil);

    // 16 枚确定性轻量 GPU 粒子（仅变换 transform/opacity，不阻挡任何点击）
    const count = 16;
    for (let i = 0; i < count; i++) {
      const mote = document.createElement('span');
      mote.className = 'weather-mote';
      const x = ((i * 37 + 7) % 94) + 3;
      const y = ((i * 29 + 11) % 82) + 6;
      const delay = -((i * 0.43) % 4.5);
      const dur = 2.6 + (i % 5) * 0.65;
      const scale = 0.72 + (i % 4) * 0.22;
      mote.style.setProperty('--mx', `${x}%`);
      mote.style.setProperty('--my', `${y}%`);
      mote.style.setProperty('--md', `${delay.toFixed(2)}s`);
      mote.style.setProperty('--mt', `${dur.toFixed(2)}s`);
      mote.style.setProperty('--ms', `${scale.toFixed(2)}`);
      layer.appendChild(mote);
    }

    document.body.appendChild(layer);
  }

  private syncToStateAndBody(): void {
    const def = WEATHER_DEFS[this.currentId];
    this.gameState.setCurrentWeather(def);

    if (typeof document !== 'undefined' && document.body) {
      this.ensureAmbientLayer();
      WEATHER_ORDER.forEach(id => document.body.classList.remove(`weather-${id}`));
      document.body.classList.add(`weather-${this.currentId}`);
    }
  }
}
