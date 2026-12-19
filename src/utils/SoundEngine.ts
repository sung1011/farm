/**
 * P2 零外链 Web Audio 轻触感音效引擎
 * 采用低音量柔和木雕/水滴/金币合成音色，自动遵循浏览器首次手势解锁规则，
 * 与顶部设置面板的 localStorage('topBarSounds') 开关保持双向同步。
 */
export class SoundEngine {
  private static readonly STORAGE_KEY = 'topBarSounds';
  private ctx: AudioContext | null = null;
  private lastPlayedAt: Map<string, number> = new Map();

  constructor() {
    // 默认开启音效（仅当显式关闭 'false' 时静音）
    if (localStorage.getItem(SoundEngine.STORAGE_KEY) === null) {
      localStorage.setItem(SoundEngine.STORAGE_KEY, 'true');
    }
  }

  public isEnabled(): boolean {
    return localStorage.getItem(SoundEngine.STORAGE_KEY) !== 'false';
  }

  public setEnabled(enabled: boolean): void {
    localStorage.setItem(SoundEngine.STORAGE_KEY, enabled ? 'true' : 'false');
    if (enabled) {
      this.playClick();
    }
  }

  public toggle(): boolean {
    const next = !this.isEnabled();
    this.setEnabled(next);
    return next;
  }

  private ensureContext(): AudioContext | null {
    if (!this.isEnabled()) return null;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private canPlay(key: string, throttleMs: number = 65): boolean {
    const now = performance.now();
    const prev = this.lastPlayedAt.get(key) || 0;
    if (now - prev < throttleMs) return false;
    this.lastPlayedAt.set(key, now);
    return true;
  }

  private playTone(
    ctx: AudioContext,
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec: number = 0
  ): void {
    const startTime = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, startTime);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + Math.min(0.015, durationSec * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.02);
  }

  /** 轻柔木雕点击音 */
  public playClick(): void {
    if (!this.canPlay('click', 45)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(ctx, 420, 310, 0.045, 'triangle', 0.06);
  }

  /** 播种泥土萌芽轻弹音 */
  public playPlant(): void {
    if (!this.canPlay('plant', 75)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(ctx, 290, 460, 0.085, 'sine', 0.075);
    this.playTone(ctx, 460, 580, 0.06, 'triangle', 0.045, 0.04);
  }

  /** 丰收采摘愉悦双音 */
  public playHarvest(): void {
    if (!this.canPlay('harvest', 80)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(ctx, 587.3, 587.3, 0.09, 'sine', 0.08, 0);
    this.playTone(ctx, 880, 932.3, 0.14, 'triangle', 0.085, 0.065);
  }

  /** 奶住爆金清脆金币铃音 */
  public playCoinPop(): void {
    if (!this.canPlay('coin', 90)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(ctx, 987.8, 1318.5, 0.09, 'sine', 0.065, 0);
    this.playTone(ctx, 1318.5, 1568, 0.11, 'sine', 0.055, 0.045);
  }

  /** 清泉水滴灵愈音效 */
  public playHeal(): void {
    if (!this.canPlay('heal', 90)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(ctx, 523.25, 784, 0.12, 'sine', 0.075, 0);
    this.playTone(ctx, 784, 1046.5, 0.16, 'sine', 0.06, 0.06);
  }

  /** 异兽入场/啃食低沉木鼓轻击 */
  public playBeastHit(): void {
    if (!this.canPlay('hit', 120)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(ctx, 155, 72, 0.09, 'triangle', 0.075, 0);
  }

  /** 满饱腹悬赏/收服/晋升/里程碑庆典三和弦 */
  public playFanfare(): void {
    if (!this.canPlay('fanfare', 180)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.playTone(ctx, freq, freq, 0.18, 'triangle', 0.075, i * 0.075);
    });
  }
}
