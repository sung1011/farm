import { getBeastVisualProfile } from '../ui/ArtAssets';

export type FloatingBadgeTheme =
  | 'heal'
  | 'crit'
  | 'mana'
  | 'shield'
  | 'control'
  | 'quantum'
  | 'damage'
  | 'nature';

/**
 * 方案 A：2.5D 微缩立体箱庭法术视觉特效引擎 (EffectsRenderer)
 * 核心架构：
 * 1. 在 .farm-board-frame 内挂载独立于 #farm-grid 重绘生命周期的 #farm-vfx-stage 舞台层，
 *    确保 TILE_UPDATED 重绘农田时绝不打断正在播放的光束、水链、雨幕、爆炸波与立体飘字。
 * 2. 持久地面装置（生命之泉 3D 石泉、护盾金晶穹顶、魔法沃土符阵、荆棘护环、2.5D 木币 Buff 角标）
 *    统一标记 .persistent-skill-prop 或 .buff-icon，由 FarmRenderer 跨帧保留。
 */
export class EffectsRenderer {
  private buffCleanupInterval: number | null = null;

  constructor() {
    this.injectCoreVfxStylesOnce();
    this.startBuffCleanup();
  }

  private injectCoreVfxStylesOnce(): void {
    if (document.getElementById('diorama-skill-vfx-styles')) return;
    const style = document.createElement('style');
    style.id = 'diorama-skill-vfx-styles';
    style.textContent = `
      /* 独立于 #farm-grid innerHTML 重绘的棋盘顶层特效舞台 */
      .farm-vfx-stage {
        position: absolute;
        inset: 13px;
        pointer-events: none;
        z-index: 45;
        overflow: visible;
      }

      .farm-vfx-svg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        overflow: visible;
        pointer-events: none;
      }

      /* 2.5D 玩具木雕风高质感飘字铭牌 */
      .diorama-float-badge {
        position: absolute;
        transform: translate(-50%, -50%);
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 2px 8px;
        border-radius: 999px;
        font-family: var(--sans-font);
        font-size: 12.5px;
        font-weight: 900;
        letter-spacing: 0.01em;
        white-space: nowrap;
        pointer-events: none;
        z-index: 60;
        box-shadow: 0 4px 10px rgba(16, 9, 3, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.65);
        animation: dioramaBadgeFloat 1.35s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }

      .diorama-float-badge.theme-heal {
        background: linear-gradient(180deg, #98F26E 0%, #3EA628 100%);
        border: 1.8px solid #E8FFD4;
        color: #FFFFFF;
        text-shadow: 0 1.5px 2px rgba(14, 52, 8, 0.95);
      }

      .diorama-float-badge.theme-crit {
        background: linear-gradient(180deg, #FFF08E 0%, #E5981E 100%);
        border: 2px solid #FFFDF0;
        color: #3D1F05;
        font-size: 14px;
        text-shadow: 0 1px 0 rgba(255, 255, 255, 0.75);
        box-shadow: 0 0 14px rgba(255, 214, 82, 0.85), 0 4px 10px rgba(16, 9, 3, 0.45);
      }

      .diorama-float-badge.theme-mana {
        background: linear-gradient(180deg, #8CEBFF 0%, #1F88C9 100%);
        border: 1.8px solid #E8FCFF;
        color: #FFFFFF;
        text-shadow: 0 1.5px 2px rgba(8, 38, 66, 0.95);
      }

      .diorama-float-badge.theme-shield {
        background: linear-gradient(180deg, #FFE48A 0%, #C8841D 100%);
        border: 1.8px solid #FFF9DB;
        color: #3B1E06;
      }

      .diorama-float-badge.theme-control {
        background: linear-gradient(180deg, #FBE5B8 0%, #C7823B 100%);
        border: 1.8px solid #593315;
        color: #381D08;
      }

      .diorama-float-badge.theme-quantum {
        background: linear-gradient(180deg, #DFB3FF 0%, #8646C4 100%);
        border: 1.8px solid #F7EAFF;
        color: #FFFFFF;
        text-shadow: 0 1.5px 2px rgba(38, 12, 68, 0.95);
      }

      .diorama-float-badge.theme-damage {
        background: linear-gradient(180deg, #FF9B82 0%, #C93B24 100%);
        border: 1.8px solid #FFE6DF;
        color: #FFFFFF;
        text-shadow: 0 1.5px 2px rgba(64, 12, 4, 0.95);
      }

      .diorama-float-badge.theme-nature {
        background: linear-gradient(180deg, #8EF7C8 0%, #249668 100%);
        border: 1.8px solid #E6FFF4;
        color: #FFFFFF;
        text-shadow: 0 1.5px 2px rgba(8, 52, 34, 0.95);
      }

      @keyframes dioramaBadgeFloat {
        0% {
          opacity: 0;
          transform: translate(-50%, -25%) scale(0.55);
        }
        18% {
          opacity: 1;
          transform: translate(-50%, -70%) scale(1.12);
        }
        34% {
          transform: translate(-50%, -85%) scale(1);
        }
        80% {
          opacity: 1;
          transform: translate(-50%, -135%) scale(0.98);
        }
        100% {
          opacity: 0;
          transform: translate(-50%, -165%) scale(0.86);
        }
      }

      /* 地块冲击光环与粒子 */
      .vfx-tile-burst {
        position: absolute;
        transform: translate(-50%, -50%);
        pointer-events: none;
        z-index: 48;
      }

      .vfx-ring-wave {
        position: absolute;
        inset: 0;
        border-radius: 14px;
        border: 2.8px solid #9EFFC0;
        box-shadow: 0 0 14px rgba(102, 248, 162, 0.85), inset 0 0 10px rgba(150, 255, 198, 0.55);
        animation: vfxRingExpand 0.78s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      }

      @keyframes vfxRingExpand {
        0% { transform: scale(0.45); opacity: 0.95; }
        70% { transform: scale(1.08); opacity: 0.75; }
        100% { transform: scale(1.24); opacity: 0; }
      }

      .vfx-leaf-particle {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 13px;
        height: 13px;
        margin-left: -6.5px;
        margin-top: -6.5px;
        pointer-events: none;
        animation: vfxParticleRise 0.95s cubic-bezier(0.2, 0.9, 0.3, 1) forwards;
      }

      @keyframes vfxParticleRise {
        0% {
          opacity: 0;
          transform: translate(0, 4px) scale(0.4) rotate(0deg);
        }
        22% {
          opacity: 1;
        }
        100% {
          opacity: 0;
          transform: translate(var(--tx, 0px), var(--ty, -34px)) scale(1.05) rotate(var(--rot, 45deg));
        }
      }

      /* 治疗链/虹吸/涌泉 SVG 光束流光动画 */
      .vfx-beam-outer {
        fill: none;
        stroke-linecap: round;
        opacity: 0.55;
        animation: vfxBeamFade 0.75s ease-out forwards;
      }

      .vfx-beam-core {
        fill: none;
        stroke-linecap: round;
        stroke-dasharray: 260;
        stroke-dashoffset: 260;
        animation: vfxBeamShoot 0.68s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }

      @keyframes vfxBeamShoot {
        0% { stroke-dashoffset: 260; opacity: 1; }
        55% { stroke-dashoffset: 0; opacity: 1; }
        100% { stroke-dashoffset: 0; opacity: 0; }
      }

      @keyframes vfxBeamFade {
        0% { opacity: 0.15; }
        35% { opacity: 0.75; }
        100% { opacity: 0; }
      }

      /* 治疗大雨 2.5D 立体云团与晶莹雨滴层 */
      .vfx-rain-canopy {
        position: absolute;
        transform: translate(-50%, -50%);
        pointer-events: none;
        z-index: 52;
        animation: vfxCloudHover 2.3s ease-in-out forwards;
      }

      @keyframes vfxCloudHover {
        0% { opacity: 0; transform: translate(-50%, -62%) scale(0.75); }
        16% { opacity: 1; transform: translate(-50%, -52%) scale(1); }
        82% { opacity: 0.96; transform: translate(-48%, -54%) scale(1.02); }
        100% { opacity: 0; transform: translate(-46%, -64%) scale(0.9); }
      }

      .vfx-rain-streak {
        position: absolute;
        width: 3px;
        height: 15px;
        border-radius: 999px;
        background: linear-gradient(180deg, rgba(220, 250, 255, 0) 0%, #86E8FF 55%, #FFFFFF 100%);
        box-shadow: 0 0 6px rgba(84, 214, 255, 0.85);
        transform: rotate(14deg);
        opacity: 0;
        animation: vfxRainStreakFall 0.72s linear infinite;
      }

      @keyframes vfxRainStreakFall {
        0% { transform: translate(4px, -18px) rotate(14deg); opacity: 0; }
        20% { opacity: 0.95; }
        85% { opacity: 0.9; }
        100% { transform: translate(-5px, 28px) rotate(14deg); opacity: 0; }
      }

      /* 全场时空法阵 / 冲击波 / 3D 命运骰子舞台演出 */
      .vfx-center-banner {
        position: absolute;
        left: 50%;
        top: 50%;
        transform: translate(-50%, -50%);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        z-index: 65;
        pointer-events: none;
        animation: vfxCenterShowcase 1.45s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }

      @keyframes vfxCenterShowcase {
        0% { opacity: 0; transform: translate(-50%, -42%) scale(0.5); }
        22% { opacity: 1; transform: translate(-50%, -50%) scale(1.08); }
        36% { transform: translate(-50%, -50%) scale(1); }
        80% { opacity: 1; transform: translate(-50%, -53%) scale(1); }
        100% { opacity: 0; transform: translate(-50%, -64%) scale(0.9); }
      }

      /* 持久地面装置：生命之泉 3D 微缩石砌涌泉雕塑 */
      .persistent-skill-prop {
        position: absolute;
        inset: 0;
        pointer-events: none;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .life-spring-prop {
        z-index: 7;
      }

      .life-spring-prop svg {
        width: 90%;
        height: 90%;
        filter: drop-shadow(0 3px 5px rgba(10, 32, 48, 0.55));
        animation: springFountainBob 1.8s ease-in-out infinite alternate;
      }

      @keyframes springFountainBob {
        0% { transform: translateY(0) scale(0.98); }
        100% { transform: translateY(-2px) scale(1.03); }
      }

      /* 持久作物护盾：半透明立体琥珀金晶穹顶 */
      .shield-dome-prop {
        z-index: 8;
      }

      .shield-dome-prop svg {
        width: 96%;
        height: 96%;
        animation: shieldDomeBreath 2.1s ease-in-out infinite alternate;
      }

      @keyframes shieldDomeBreath {
        0% { transform: scale(0.97); opacity: 0.85; }
        100% { transform: scale(1.02); opacity: 1; }
      }

      /* 持久沃土/荆棘光环 */
      .fertilizer-rune-prop,
      .thorns-ring-prop {
        z-index: 6;
      }

      /* 2.5D 精致木镶宝石 Buff 小徽章 */
      .buff-icon.diorama-buff-badge {
        position: absolute;
        top: -3px;
        left: -3px;
        width: 19px;
        height: 19px;
        border-radius: 50%;
        background: radial-gradient(circle at 35% 30%, #FFF5D6 0%, #C98E3A 70%, #6D4318 100%);
        border: 1.5px solid #3D210D;
        box-shadow: 0 2px 4px rgba(16, 8, 2, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 14;
        pointer-events: none;
        animation: buffPulse 2s ease-in-out infinite;
      }

      .buff-icon.diorama-buff-badge svg {
        width: 13px;
        height: 13px;
        display: block;
      }

      /* 技能槽施法瞬间冲击闪光 */
      .healing-skill-slot.slot-cast-flash::after {
        content: '';
        position: absolute;
        inset: -2px;
        border-radius: inherit;
        background: radial-gradient(circle, rgba(255, 255, 230, 0.88) 0%, rgba(142, 255, 178, 0) 72%);
        animation: slotFlashFade 0.48s ease-out forwards;
        pointer-events: none;
        z-index: 6;
      }

      @keyframes slotFlashFade {
        0% { opacity: 1; transform: scale(0.85); }
        100% { opacity: 0; transform: scale(1.25); }
      }

      @keyframes buffPulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.08); }
      }

      @keyframes buffFadeOut {
        0% { opacity: 1; transform: scale(1); }
        100% { opacity: 0; transform: scale(0.7); }
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * 获取或创建挂载在 .farm-board-frame 内的顶层法术特效舞台（不受 #farm-grid 重绘影响）
   */
  private ensureBoardVfxStage(): { stage: HTMLElement; svg: SVGSVGElement } | null {
    const frame = document.querySelector('.farm-board-frame') as HTMLElement | null;
    const grid = document.getElementById('farm-grid');
    if (!frame || !grid) return null;

    let stage = frame.querySelector('.farm-vfx-stage') as HTMLElement | null;
    if (!stage) {
      stage = document.createElement('div');
      stage.className = 'farm-vfx-stage';
      stage.innerHTML = `<svg class="farm-vfx-svg" xmlns="http://www.w3.org/2000/svg"></svg>`;
      frame.appendChild(stage);
    }

    // 同步舞台与 #farm-grid 的精确几何对齐
    const frameRect = frame.getBoundingClientRect();
    const gridRect = grid.getBoundingClientRect();
    if (frameRect.width > 0 && gridRect.width > 0) {
      stage.style.left = `${gridRect.left - frameRect.left}px`;
      stage.style.top = `${gridRect.top - frameRect.top}px`;
      stage.style.width = `${gridRect.width}px`;
      stage.style.height = `${gridRect.height}px`;
    }

    const svg = stage.querySelector('.farm-vfx-svg') as SVGSVGElement;
    return { stage, svg };
  }

  /**
   * 计算指定地块在特效舞台内的中心像素坐标与尺寸
   */
  private getTileCenterInStage(tileIndex: number): { x: number; y: number; w: number; h: number } | null {
    const vfx = this.ensureBoardVfxStage();
    const tileEl = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement | null;
    if (!vfx || !tileEl) return null;

    const stageRect = vfx.stage.getBoundingClientRect();
    const tileRect = tileEl.getBoundingClientRect();
    if (stageRect.width <= 0 || tileRect.width <= 0) return null;

    return {
      x: tileRect.left - stageRect.left + tileRect.width / 2,
      y: tileRect.top - stageRect.top + tileRect.height / 2,
      w: tileRect.width,
      h: tileRect.height
    };
  }

  /**
   * 触发底部技能槽位方块的施法流光回弹脉冲
   */
  public playSlotCastPulse(slotIndex?: number): void {
    if (!slotIndex) return;
    const slotEl = document.querySelector(`.healing-skill-slot[data-slot="${slotIndex}"]`) as HTMLElement | null;
    if (!slotEl) return;
    slotEl.classList.remove('slot-cast-flash');
    void slotEl.offsetWidth;
    slotEl.classList.add('slot-cast-flash');
    setTimeout(() => slotEl.classList.remove('slot-cast-flash'), 520);
  }

  /**
   * 在地块上方弹出 2.5D 立体玩具质感飘字徽章（自动防越界裁剪 + 浮点数值整数化）
   */
  public spawnFloatingBadge(tileIndex: number, text: string, theme: FloatingBadgeTheme = 'heal', delayMs: number = 0): void {
    const run = () => {
      const vfx = this.ensureBoardVfxStage();
      const pos = this.getTileCenterInStage(tileIndex);
      if (!vfx || !pos) return;

      const stageWidth = vfx.stage.clientWidth || vfx.stage.getBoundingClientRect().width || 320;
      const safeMargin = Math.min(44, stageWidth * 0.16);
      const clampedX = Math.max(safeMargin, Math.min(stageWidth - safeMargin, pos.x));
      const cleanText = text.replace(/\d+\.\d{2,}/g, match => Math.round(parseFloat(match)).toString());

      const badge = document.createElement('div');
      badge.className = `diorama-float-badge theme-${theme}`;
      badge.style.left = `${clampedX}px`;
      badge.style.top = `${pos.y - pos.h * 0.12}px`;
      badge.textContent = cleanText;
      vfx.stage.appendChild(badge);

      setTimeout(() => badge.remove(), 1400);
    };

    if (delayMs > 0) {
      setTimeout(run, delayMs);
    } else {
      run();
    }
  }

  /**
   * 单体灵愈爆发（3D 翡翠叶片、金辉星芒、水滴涟漪与分档爆发）
   */
  public playSingleHealBurst(
    tileIndex: number,
    healAmount: number,
    variant: 'leaf' | 'emergency' | 'gamble_jackpot' | 'gamble_low' = 'leaf'
  ): void {
    const vfx = this.ensureBoardVfxStage();
    const pos = this.getTileCenterInStage(tileIndex);
    if (!vfx || !pos) return;

    const burst = document.createElement('div');
    burst.className = 'vfx-tile-burst';
    burst.style.left = `${pos.x}px`;
    burst.style.top = `${pos.y}px`;
    burst.style.width = `${pos.w}px`;
    burst.style.height = `${pos.h}px`;

    const ringColor =
      variant === 'gamble_jackpot'
        ? '#FFE57F'
        : variant === 'emergency'
        ? '#7CF8B8'
        : '#9EFFAD';

    const ring = document.createElement('div');
    ring.className = 'vfx-ring-wave';
    ring.style.borderColor = ringColor;
    burst.appendChild(ring);

    const offsets = [
      { tx: -20, ty: -32, rot: '-35deg' },
      { tx: 22, ty: -30, rot: '32deg' },
      { tx: -12, ty: -42, rot: '-18deg' },
      { tx: 14, ty: -40, rot: '24deg' },
      { tx: 0, ty: -46, rot: '0deg' }
    ];

    offsets.forEach((o, i) => {
      const p = document.createElement('div');
      p.className = 'vfx-leaf-particle';
      p.style.setProperty('--tx', `${o.tx}px`);
      p.style.setProperty('--ty', `${o.ty}px`);
      p.style.setProperty('--rot', o.rot);
      p.style.animationDelay = `${i * 35}ms`;
      p.innerHTML =
        variant === 'gamble_jackpot' || i % 2 === 1
          ? `<svg viewBox="0 0 16 16"><path d="M8 1 L9.8 6.2 L15 8 L9.8 9.8 L8 15 L6.2 9.8 L1 8 L6.2 6.2 Z" fill="#FFF3A1" stroke="#C88719" stroke-width="0.9"/></svg>`
          : `<svg viewBox="0 0 16 16"><path d="M3 13 C3 6 7 2 14 2 C14 9 10 13 3 13 Z" fill="#7BE854" stroke="#235E16" stroke-width="1.1"/></svg>`;
      burst.appendChild(p);
    });

    vfx.stage.appendChild(burst);
    setTimeout(() => burst.remove(), 1050);

    if (healAmount > 0) {
      if (variant === 'gamble_jackpot') {
        this.spawnFloatingBadge(tileIndex, `✦ 大吉 +${Math.round(healAmount)}`, 'crit');
      } else if (variant === 'emergency') {
        this.spawnFloatingBadge(tileIndex, `✚ 急救 +${Math.round(healAmount)}`, 'nature');
      } else {
        this.spawnFloatingBadge(tileIndex, `✦ +${Math.round(healAmount)}`, 'heal');
      }
    } else if (variant === 'gamble_low') {
      this.spawnFloatingBadge(tileIndex, '✦ 满生机', 'heal');
    }
  }

  /**
   * 跨地块流光弧线弹跳特效（用于：治疗链逐跳水链、连锁反应金翠光弧、生命汲取虹吸光束、生命之泉抛物水珠）
   */
  public playArcBeamBetweenTiles(
    fromTileIndex: number,
    toTileIndex: number,
    theme: 'aqua' | 'gold' | 'siphon' | 'emerald' = 'aqua',
    delayMs: number = 0
  ): void {
    const run = () => {
      const vfx = this.ensureBoardVfxStage();
      const fromPos = this.getTileCenterInStage(fromTileIndex);
      const toPos = this.getTileCenterInStage(toTileIndex);
      if (!vfx || !fromPos || !toPos) return;

      const palette = {
        aqua: { outer: '#32B9F4', core: '#D4FAFF', impact: '#7EE8FF' },
        gold: { outer: '#F0A830', core: '#FFF6C4', impact: '#FFE07D' },
        siphon: { outer: '#E04F5F', core: '#9EFFB8', impact: '#FF98A6' },
        emerald: { outer: '#42C96A', core: '#E0FFE8', impact: '#8EFFB2' }
      }[theme];

      const mx = (fromPos.x + toPos.x) / 2;
      const my = Math.min(fromPos.y, toPos.y) - 28;
      const d = `M ${fromPos.x.toFixed(1)} ${fromPos.y.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${toPos.x.toFixed(1)} ${toPos.y.toFixed(1)}`;

      const ns = 'http://www.w3.org/2000/svg';
      const g = document.createElementNS(ns, 'g');

      const outerPath = document.createElementNS(ns, 'path');
      outerPath.setAttribute('d', d);
      outerPath.setAttribute('class', 'vfx-beam-outer');
      outerPath.setAttribute('stroke', palette.outer);
      outerPath.setAttribute('stroke-width', '7');

      const corePath = document.createElementNS(ns, 'path');
      corePath.setAttribute('d', d);
      corePath.setAttribute('class', 'vfx-beam-core');
      corePath.setAttribute('stroke', palette.core);
      corePath.setAttribute('stroke-width', '3.2');

      g.appendChild(outerPath);
      g.appendChild(corePath);
      vfx.svg.appendChild(g);

      // 落点水花/光环涟漪
      setTimeout(() => {
        const splash = document.createElement('div');
        splash.className = 'vfx-tile-burst';
        splash.style.left = `${toPos.x}px`;
        splash.style.top = `${toPos.y}px`;
        splash.style.width = `${toPos.w * 0.88}px`;
        splash.style.height = `${toPos.h * 0.88}px`;
        const ring = document.createElement('div');
        ring.className = 'vfx-ring-wave';
        ring.style.borderColor = palette.impact;
        splash.appendChild(ring);
        vfx.stage.appendChild(splash);
        setTimeout(() => splash.remove(), 700);
      }, 160);

      setTimeout(() => g.remove(), 760);
    };

    if (delayMs > 0) {
      setTimeout(run, delayMs);
    } else {
      run();
    }
  }

  /**
   * 治疗链完整逐跳水光演出（第 1 跳 -> 第 2 跳 -> 第 3 跳 -> 第 4 跳依次点亮）
   */
  public playHealingChainSequence(chainSteps: Array<{ tileIndex: number; heal: number }>): void {
    chainSteps.forEach((step, idx) => {
      const delay = idx * 145;
      if (idx > 0) {
        this.playArcBeamBetweenTiles(chainSteps[idx - 1].tileIndex, step.tileIndex, 'aqua', delay - 60);
      }
      setTimeout(() => {
        const vfx = this.ensureBoardVfxStage();
        const pos = this.getTileCenterInStage(step.tileIndex);
        if (vfx && pos) {
          const splash = document.createElement('div');
          splash.className = 'vfx-tile-burst';
          splash.style.left = `${pos.x}px`;
          splash.style.top = `${pos.y}px`;
          splash.style.width = `${pos.w}px`;
          splash.style.height = `${pos.h}px`;
          const ring = document.createElement('div');
          ring.className = 'vfx-ring-wave';
          ring.style.borderColor = '#84EAFF';
          splash.appendChild(ring);
          vfx.stage.appendChild(splash);
          setTimeout(() => splash.remove(), 780);
        }
        if (step.heal > 0) {
          this.spawnFloatingBadge(step.tileIndex, `💧 +${Math.round(step.heal)}`, 'mana');
        } else {
          this.spawnFloatingBadge(step.tileIndex, `💧 链愈`, 'mana');
        }
      }, delay);
    });
  }

  /**
   * 野兽控制/净化/驯化/传送门专属 2.5D 演出
   */
  public playBeastControlVfx(
    tileIndex: number,
    mode: 'pacify' | 'enrage' | 'curse' | 'tame_ally' | 'purify' | 'portal',
    badgeText: string,
    durationSec: number = 0
  ): void {
    const vfx = this.ensureBoardVfxStage();
    const pos = this.getTileCenterInStage(tileIndex);
    if (!vfx || !pos) return;

    const ringColors: Record<typeof mode, string> = {
      pacify: '#FFE082',
      enrage: '#FF6E4A',
      curse: '#C88BFF',
      tame_ally: '#FF9EB8',
      purify: '#FFF9C4',
      portal: '#6EEBFF'
    };

    const burst = document.createElement('div');
    burst.className = 'vfx-tile-burst';
    burst.style.left = `${pos.x}px`;
    burst.style.top = `${pos.y}px`;
    burst.style.width = `${pos.w * 1.05}px`;
    burst.style.height = `${pos.h * 1.05}px`;

    const ring = document.createElement('div');
    ring.className = 'vfx-ring-wave';
    ring.style.borderColor = ringColors[mode];
    ring.style.borderRadius = '50%';
    burst.appendChild(ring);
    vfx.stage.appendChild(burst);
    setTimeout(() => burst.remove(), 860);

    const badgeTheme: FloatingBadgeTheme =
      mode === 'enrage'
        ? 'damage'
        : mode === 'curse' || mode === 'portal'
        ? 'quantum'
        : mode === 'pacify' || mode === 'purify'
        ? 'shield'
        : 'crit';
    this.spawnFloatingBadge(tileIndex, badgeText, badgeTheme);

    if (durationSec > 0) {
      const tileEl = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement | null;
      if (tileEl) {
        this.addBuffIcon(tileEl, `beast-${mode}`, mode, durationSec);
      }
    }
  }

  /**
   * 范围爆裂 / 炼金转化 / 圣果甘霖 / 命运骰子 2.5D 演出
   */
  public playAlchemyOrBurstVfx(
    centerTileIndex: number,
    mode: 'nova' | 'fruit_burst' | 'weed_sprout' | 'fusion' | 'sacrifice' | 'fertilizer' | 'dice',
    headlineText?: string
  ): void {
    const vfx = this.ensureBoardVfxStage();
    if (!vfx) return;

    if (mode === 'dice' && headlineText) {
      this.playCenterShowcaseBanner('dice', headlineText);
      return;
    }

    const pos = this.getTileCenterInStage(centerTileIndex);
    if (!pos) return;

    const burst = document.createElement('div');
    burst.className = 'vfx-tile-burst';
    burst.style.left = `${pos.x}px`;
    burst.style.top = `${pos.y}px`;
    const scaleMult = mode === 'nova' ? 2.6 : mode === 'fruit_burst' ? 2.0 : 1.15;
    burst.style.width = `${pos.w * scaleMult}px`;
    burst.style.height = `${pos.h * scaleMult}px`;

    const ring = document.createElement('div');
    ring.className = 'vfx-ring-wave';
    ring.style.borderRadius = mode === 'nova' || mode === 'fruit_burst' ? '50%' : '14px';
    ring.style.borderColor =
      mode === 'nova'
        ? '#FFB347'
        : mode === 'fruit_burst' || mode === 'fertilizer'
        ? '#FFE074'
        : mode === 'sacrifice'
        ? '#FF7B6B'
        : '#88F79E';
    burst.appendChild(ring);
    vfx.stage.appendChild(burst);
    setTimeout(() => burst.remove(), 900);

    if (headlineText) {
      const theme: FloatingBadgeTheme =
        mode === 'sacrifice' ? 'damage' : mode === 'nova' || mode === 'fruit_burst' ? 'crit' : 'nature';
      this.spawnFloatingBadge(centerTileIndex, headlineText, theme);
    }

    if (mode === 'fertilizer') {
      const tileEl = document.querySelector(`[data-index="${centerTileIndex}"]`) as HTMLElement | null;
      if (tileEl) {
        this.attachFertilizerProp(tileEl);
      }
    }
  }

  /**
   * 沙盘中央大型立体徽章演出（用于：暂停时空、时光倒流、时间加速、命运骰子、急速冷却、节流施法、生命共享）
   */
  public playCenterShowcaseBanner(
    kind: 'clock' | 'dice' | 'lightning' | 'mana_prism' | 'life_share' | 'shield_all' | 'thorns_all',
    labelText: string
  ): void {
    const vfx = this.ensureBoardVfxStage();
    if (!vfx) return;

    const iconSvgMap: Record<typeof kind, string> = {
      clock: `<svg width="56" height="56" viewBox="0 0 64 64"><circle cx="32" cy="34" r="23" fill="#FCE294" stroke="#4D2C0C" stroke-width="3"/><circle cx="32" cy="34" r="18" fill="#FFF7DC" stroke="#B87A1E" stroke-width="2"/><path d="M32 22 V34 L40 39" fill="none" stroke="#4D2C0C" stroke-width="3.2" stroke-linecap="round"/><rect x="27" y="5" width="10" height="5" rx="2" fill="#E0A034" stroke="#4D2C0C" stroke-width="2"/></svg>`,
      dice: `<svg width="56" height="56" viewBox="0 0 64 64"><rect x="10" y="10" width="44" height="44" rx="11" fill="#FFF8E8" stroke="#4D2C0C" stroke-width="3"/><circle cx="22" cy="22" r="4" fill="#C9412B"/><circle cx="42" cy="22" r="3.6" fill="#4D2C0C"/><circle cx="32" cy="32" r="4.4" fill="#C9412B"/><circle cx="22" cy="42" r="3.6" fill="#4D2C0C"/><circle cx="42" cy="42" r="4" fill="#C9412B"/></svg>`,
      lightning: `<svg width="56" height="56" viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="rgba(72,212,255,0.25)" stroke="#9EF4FF" stroke-width="2.5"/><polygon points="36,8 16,35 30,35 26,56 48,28 34,28" fill="#9CF6FF" stroke="#14588A" stroke-width="2.6" stroke-linejoin="round"/></svg>`,
      mana_prism: `<svg width="54" height="54" viewBox="0 0 64 64"><polygon points="32,7 52,26 44,54 20,54 12,26" fill="#7CE3FF" stroke="#FFF4B8" stroke-width="2.8"/><polygon points="32,12 46,27 32,48 18,27" fill="#D6FBFF" opacity="0.75"/></svg>`,
      life_share: `<svg width="56" height="56" viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="rgba(126,242,154,0.25)" stroke="#A2FFBE" stroke-width="2.5"/><path d="M32 49 C32 49 13 37 13 23 C13 16.5 18.2 12 24 12 C28 12 30.6 14.2 32 17 C33.4 14.2 36 12 40 12 C45.8 12 51 16.5 51 23 C51 37 32 49 32 49 Z" fill="#7BE868" stroke="#215E1B" stroke-width="2.5"/></svg>`,
      shield_all: `<svg width="56" height="56" viewBox="0 0 64 64"><path d="M32 8 L52 15 V30 C52 43 42.5 52 32 56 C21.5 52 12 43 12 30 V15 Z" fill="#FFE078" stroke="#5C3409" stroke-width="2.8"/><path d="M32 15 V49" stroke="#FFFBE4" stroke-width="2.2"/></svg>`,
      thorns_all: `<svg width="56" height="56" viewBox="0 0 64 64"><circle cx="32" cy="32" r="21" fill="none" stroke="#4CA632" stroke-width="5"/><path d="M32 7 L35 14 L29 14 Z M57 32 L50 35 L50 29 Z M32 57 L29 50 L35 50 Z M7 32 L14 29 L14 35 Z" fill="#A6F26B" stroke="#245915" stroke-width="1.5"/></svg>`
    };

    const banner = document.createElement('div');
    banner.className = 'vfx-center-banner';
    banner.innerHTML = `
      <div style="filter:drop-shadow(0 6px 12px rgba(14,8,2,0.55));">${iconSvgMap[kind]}</div>
      <div style="padding:4px 14px;border-radius:999px;background:linear-gradient(180deg,#FBF0D9 0%,#E3C796 100%);border:2.2px solid #4E2D12;box-shadow:0 6px 14px rgba(16,9,3,0.48);color:#3D210B;font-size:13px;font-weight:900;white-space:nowrap;">
        ${labelText}
      </div>
    `;
    vfx.stage.appendChild(banner);
    setTimeout(() => banner.remove(), 1480);
  }

  /**
   * 为空地挂载持久「魔法沃土」金色符纹地垫
   */
  public attachFertilizerProp(tileElement: HTMLElement): void {
    tileElement.querySelector('.fertilizer-rune-prop')?.remove();
    const prop = document.createElement('div');
    prop.className = 'persistent-skill-prop fertilizer-rune-prop';
    prop.innerHTML = `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <rect x="7" y="7" width="50" height="50" rx="10" fill="rgba(255, 224, 102, 0.16)" stroke="#FFE074" stroke-width="2" stroke-dasharray="5 3"/>
        <circle cx="20" cy="22" r="2.2" fill="#FFF3A8"/>
        <circle cx="45" cy="20" r="1.8" fill="#FFF3A8"/>
        <circle cx="42" cy="44" r="2.2" fill="#FFF3A8"/>
      </svg>
    `;
    tileElement.appendChild(prop);
  }

  /**
   * 为作物挂载持久「反伤荆棘」翡翠藤环
   */
  public attachThornsProp(tileElement: HTMLElement, durationSec: number): void {
    tileElement.querySelector('.thorns-ring-prop')?.remove();
    const prop = document.createElement('div');
    prop.className = 'persistent-skill-prop thorns-ring-prop';
    prop.setAttribute('data-expiration-time', (Date.now() + durationSec * 1000).toString());
    prop.innerHTML = `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <rect x="5" y="5" width="54" height="54" rx="11" fill="none" stroke="#5BC838" stroke-width="2.4"/>
        <polygon points="32,2 35,8 29,8" fill="#B2F774" stroke="#245C14" stroke-width="1"/>
        <polygon points="62,32 56,35 56,29" fill="#B2F774" stroke="#245C14" stroke-width="1"/>
        <polygon points="32,62 29,56 35,56" fill="#B2F774" stroke="#245C14" stroke-width="1"/>
        <polygon points="2,32 8,29 8,35" fill="#B2F774" stroke="#245C14" stroke-width="1"/>
      </svg>
    `;
    tileElement.appendChild(prop);
    setTimeout(() => prop.remove(), durationSec * 1000);
  }

  // ==================== 兼容原有全部公共方法（全面升级为 2.5D 立体表现） ====================

  public showWaterEffect(element: HTMLElement): void {
    const idx = parseInt(element.getAttribute('data-index') || '-1', 10);
    if (idx >= 0) {
      this.playSingleHealBurst(idx, 10, 'leaf');
    }
  }

  public showHarvestEffect(element: HTMLElement, text: string): void {
    const idx = parseInt(element.getAttribute('data-index') || '-1', 10);
    if (idx >= 0) {
      this.spawnFloatingBadge(idx, text, 'crit');
    }
  }

  /**
   * 采摘成熟仙果：3D 立体金币迸射 + 丰收暖金光环 + 金币飘字
   */
  public playHarvestBurst(tileIndex: number, coins: number): void {
    const vfx = this.ensureBoardVfxStage();
    const pos = this.getTileCenterInStage(tileIndex);
    if (!vfx || !pos) return;

    const burst = document.createElement('div');
    burst.className = 'vfx-tile-burst';
    burst.style.left = `${pos.x}px`;
    burst.style.top = `${pos.y}px`;
    burst.style.width = `${pos.w}px`;
    burst.style.height = `${pos.h}px`;

    const ring = document.createElement('div');
    ring.className = 'vfx-ring-wave';
    ring.style.borderColor = '#FFE066';
    burst.appendChild(ring);

    const coinVectors = [
      { tx: -18, ty: -34, rot: '-25deg' },
      { tx: 18, ty: -36, rot: '25deg' },
      { tx: -6, ty: -46, rot: '-10deg' },
      { tx: 8, ty: -44, rot: '15deg' }
    ];

    coinVectors.forEach((cv, i) => {
      const coin = document.createElement('div');
      coin.className = 'vfx-leaf-particle';
      coin.style.width = '14px';
      coin.style.height = '14px';
      coin.style.setProperty('--tx', `${cv.tx}px`);
      coin.style.setProperty('--ty', `${cv.ty}px`);
      coin.style.setProperty('--rot', cv.rot);
      coin.style.animationDelay = `${i * 45}ms`;
      coin.innerHTML = `<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.5" fill="#F9C73D" stroke="#5C3609" stroke-width="1.4"/><circle cx="8" cy="8" r="4" fill="#FFE680"/></svg>`;
      burst.appendChild(coin);
    });

    vfx.stage.appendChild(burst);
    setTimeout(() => burst.remove(), 980);

    this.spawnFloatingBadge(tileIndex, `🪙 +${Math.round(coins)}`, 'crit');
  }

  /**
   * 播种嫩芽：湿润泥垄微光涟漪 + 破土翠芽星粒
   */
  public playPlantSproutPop(tileIndex: number): void {
    const vfx = this.ensureBoardVfxStage();
    const pos = this.getTileCenterInStage(tileIndex);
    if (!vfx || !pos) return;

    const burst = document.createElement('div');
    burst.className = 'vfx-tile-burst';
    burst.style.left = `${pos.x}px`;
    burst.style.top = `${pos.y}px`;
    burst.style.width = `${pos.w * 0.9}px`;
    burst.style.height = `${pos.h * 0.9}px`;

    const ring = document.createElement('div');
    ring.className = 'vfx-ring-wave';
    ring.style.borderColor = '#9EF27E';
    burst.appendChild(ring);

    vfx.stage.appendChild(burst);
    setTimeout(() => burst.remove(), 700);
  }

  /**
   * 异兽觅食/猛击：2.5D 绯红爪痕冲击环 + 分级伤害铭牌（替代旧版 "-15 技能1" 生硬文本）
   */
  public playBeastAttackSlash(tileIndex: number, damage: number, attackType: string): void {
    const vfx = this.ensureBoardVfxStage();
    const pos = this.getTileCenterInStage(tileIndex);
    if (!vfx || !pos) return;

    const isHeavy = attackType === 'skill1' || attackType === 'skill2';
    const burst = document.createElement('div');
    burst.className = 'vfx-tile-burst';
    burst.style.left = `${pos.x}px`;
    burst.style.top = `${pos.y}px`;
    burst.style.width = `${pos.w * (isHeavy ? 1.16 : 0.96)}px`;
    burst.style.height = `${pos.h * (isHeavy ? 1.16 : 0.96)}px`;

    const slashSvg = document.createElement('div');
    slashSvg.style.cssText = 'position:absolute;inset:0;animation:vfxRingExpand 0.58s ease-out forwards;';
    slashSvg.innerHTML = `
      <svg viewBox="0 0 64 64" style="width:100%;height:100%;">
        <path d="M14 48 Q30 28 50 14" stroke="#FF6B4A" stroke-width="${isHeavy ? 5 : 3.5}" stroke-linecap="round" fill="none"/>
        ${isHeavy ? '<path d="M22 52 Q36 35 54 22" stroke="#FFD180" stroke-width="3.2" stroke-linecap="round" fill="none"/>' : ''}
      </svg>
    `;
    burst.appendChild(slashSvg);
    vfx.stage.appendChild(burst);
    setTimeout(() => burst.remove(), 650);

    const dmg = Math.max(1, Math.round(damage));
    const label =
      attackType === 'skill2'
        ? `💥 狂暴猛击 -${dmg}`
        : attackType === 'skill1'
        ? `🐾 重爪 -${dmg}`
        : `-${dmg}`;
    this.spawnFloatingBadge(tileIndex, label, 'damage');
  }

  /**
   * 异兽收服庆典：沙盘中央 2.5D 黏土手办金章演出（彻底替代旧版荧光粉文字）
   */
  public playBeastTamedShowcase(beastType?: string): void {
    const vfx = this.ensureBoardVfxStage();
    if (!vfx) return;

    const profile = getBeastVisualProfile(beastType || 'fox');
    const banner = document.createElement('div');
    banner.className = 'vfx-center-banner';
    banner.innerHTML = `
      <div style="width:72px;height:72px;border-radius:50%;background:radial-gradient(circle at 38% 32%,#FFF8DC 0%,#F2C15A 65%,#B57318 100%);border:3px solid #4A280D;box-shadow:0 8px 18px rgba(16,8,2,0.55),0 0 20px rgba(255,218,98,0.85);display:flex;align-items:center;justify-content:center;padding:6px;">
        <img src="${profile.figurineUrl}" alt="${profile.name}" style="width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 3px 4px rgba(28,14,4,0.45));" />
      </div>
      <div style="padding:5px 15px;border-radius:999px;background:linear-gradient(180deg,#FFF8E6 0%,#ECC882 100%);border:2.4px solid #4E2B10;box-shadow:0 6px 14px rgba(16,9,3,0.48);color:#3D210B;font-size:13px;font-weight:900;white-space:nowrap;">
        ✦ 结缘收服「${profile.name}」✦
      </div>
    `;
    vfx.stage.appendChild(banner);
    setTimeout(() => banner.remove(), 1850);
  }

  public showEffect(element: HTMLElement, text: string, _color: string, _className: string): void {
    const idx = parseInt(element.getAttribute('data-index') || '-1', 10);
    if (idx >= 0) {
      this.spawnFloatingBadge(idx, text, 'control');
    }
  }

  public spawnBoss(): void {
    this.playCenterShowcaseBanner('thorns_all', '⚠ 远古异兽降临');
  }

  public showTargetSelectedEffect(element: HTMLElement, beastType?: string): void {
    const existingTargets = element.querySelectorAll('.beast-target-effect');
    existingTargets.forEach(target => {
      element.removeChild(target);
    });

    const profile = getBeastVisualProfile(beastType || 'fox');

    const targetEffect = document.createElement('div');
    targetEffect.className = 'beast-target-effect';
    targetEffect.style.cssText = `
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 7;
      border-radius: inherit;
    `;

    const border = document.createElement('div');
    border.style.cssText = `
      position: absolute;
      inset: 0;
      border-radius: inherit;
      border: 2px solid rgba(255, 172, 118, 0.92);
      box-shadow:
        inset 0 0 9px rgba(224, 78, 44, 0.52),
        0 0 8px rgba(224, 78, 44, 0.45);
      box-sizing: border-box;
    `;
    targetEffect.appendChild(border);

    const miniCoin = document.createElement('div');
    miniCoin.className = 'beast-avatar-container';
    miniCoin.style.cssText = `
      position: absolute;
      top: -4px;
      right: -4px;
      width: 23px;
      height: 23px;
      border-radius: 50%;
      background: radial-gradient(circle at 40% 35%, #8A5D3B 0%, #57351B 100%);
      border: 1.8px solid #FCE089;
      box-shadow: 0 2px 5px rgba(18, 9, 3, 0.55);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 8;
      overflow: hidden;
    `;
    miniCoin.innerHTML = `<img src="${profile.figurineUrl}" alt="${profile.name}" style="width:19px;height:19px;object-fit:contain;" />`;
    targetEffect.appendChild(miniCoin);

    element.appendChild(targetEffect);
  }

  /**
   * 治疗大雨：2.5D 立体软萌雨云悬浮 + 晶莹斜雨丝 + 地面水花涟漪
   */
  public showHealingRainEffect(centerElement: HTMLElement, affectedElements: HTMLElement[]): void {
    const vfx = this.ensureBoardVfxStage();
    const centerIdx = parseInt(centerElement.getAttribute('data-index') || '-1', 10);
    const centerPos = centerIdx >= 0 ? this.getTileCenterInStage(centerIdx) : null;
    if (!vfx || !centerPos) return;

    // 立体黏土白云天幕
    const canopy = document.createElement('div');
    canopy.className = 'vfx-rain-canopy';
    canopy.style.left = `${centerPos.x}px`;
    canopy.style.top = `${Math.max(18, centerPos.y - centerPos.h * 0.9)}px`;
    canopy.style.width = `${centerPos.w * 2.5}px`;
    canopy.style.height = `${centerPos.h * 1.15}px`;
    canopy.innerHTML = `
      <svg viewBox="0 0 180 76" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;filter:drop-shadow(0 6px 10px rgba(14,38,62,0.45));">
        <defs>
          <linearGradient id="clayCloudGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#FFFFFF"/>
            <stop offset="65%" stop-color="#D7F2FF"/>
            <stop offset="100%" stop-color="#9BD4F2"/>
          </linearGradient>
        </defs>
        <path d="M36 58 C19 58 10 47 13 34 C16 22 28 17 39 20 C46 9 62 5 76 11 C88 4 108 6 117 18 C131 15 148 22 151 36 C164 38 168 56 150 58 Z"
              fill="url(#clayCloudGrad)" stroke="#387CA8" stroke-width="2.5"/>
      </svg>
    `;
    vfx.stage.appendChild(canopy);
    setTimeout(() => canopy.remove(), 2350);

    // 在每个受影响地块降下晶莹雨丝与蓝色水纹圈
    affectedElements.forEach((el, i) => {
      const tIdx = parseInt(el.getAttribute('data-index') || '-1', 10);
      const pos = tIdx >= 0 ? this.getTileCenterInStage(tIdx) : null;
      if (!pos) return;

      const rainBox = document.createElement('div');
      rainBox.className = 'vfx-tile-burst';
      rainBox.style.left = `${pos.x}px`;
      rainBox.style.top = `${pos.y}px`;
      rainBox.style.width = `${pos.w}px`;
      rainBox.style.height = `${pos.h}px`;

      for (let d = 0; d < 4; d++) {
        const streak = document.createElement('div');
        streak.className = 'vfx-rain-streak';
        streak.style.left = `${18 + d * 21}%`;
        streak.style.top = `${6 + (d % 2) * 14}%`;
        streak.style.animationDelay = `${i * 40 + d * 130}ms`;
        rainBox.appendChild(streak);
      }

      const ring = document.createElement('div');
      ring.className = 'vfx-ring-wave';
      ring.style.borderColor = '#7CE2FF';
      ring.style.animationDelay = `${i * 45}ms`;
      rainBox.appendChild(ring);

      vfx.stage.appendChild(rainBox);
      setTimeout(() => rainBox.remove(), 2100);
    });
  }

  public showHealingRainBuffIcons(affectedTiles: number[], duration: number): void {
    affectedTiles.forEach(tileIndex => {
      const tileElement = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement | null;
      if (tileElement) {
        this.addBuffIcon(tileElement, 'healing-rain', 'rain', duration);
      }
    });
  }

  /**
   * 2.5D 精致木镶宝石 Buff 徽章（替代旧版蓝底原生 Emoji）
   */
  public addBuffIcon(tileElement: HTMLElement, buffType: string, _icon: string, duration: number): void {
    const existingBuff = tileElement.querySelector(`.buff-icon[data-buff-type="${buffType}"]`);
    if (existingBuff) {
      existingBuff.remove();
    }

    const expirationTime = Date.now() + duration * 1000;
    const buffIcon = document.createElement('div');
    buffIcon.className = 'buff-icon diorama-buff-badge';
    buffIcon.setAttribute('data-buff-type', buffType);
    buffIcon.setAttribute('data-expiration-time', expirationTime.toString());

    // 按状态类型绘制清晰迷你矢量符文
    let miniSvg = `<svg viewBox="0 0 16 16"><path d="M8 2 C8 2 3 7.5 3 10.5 A5 5 0 0 0 13 10.5 C13 7.5 8 2 8 2 Z" fill="#46C8FF" stroke="#124E78" stroke-width="1.2"/></svg>`;
    if (buffType.includes('chain')) {
      miniSvg = `<svg viewBox="0 0 16 16"><rect x="2.5" y="7.5" width="6.5" height="4" rx="2" transform="rotate(-35 5.5 9.5)" fill="none" stroke="#3A200B" stroke-width="1.8"/><rect x="7" y="4.5" width="6.5" height="4" rx="2" transform="rotate(-35 10 6.5)" fill="none" stroke="#1E7CB8" stroke-width="1.8"/></svg>`;
    } else if (buffType.includes('schrodinger') || buffType.includes('quantum')) {
      miniSvg = `<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="5" fill="#B56BFF" stroke="#3E166E" stroke-width="1.2"/><circle cx="6.5" cy="6.5" r="1.4" fill="#FFF"/></svg>`;
    } else if (buffType.includes('pacify') || buffType.includes('shield')) {
      miniSvg = `<svg viewBox="0 0 16 16"><path d="M8 2 L13 4 V8 C13 11.2 10.8 13.4 8 14.5 C5.2 13.4 3 11.2 3 8 V4 Z" fill="#FFE074" stroke="#5C3509" stroke-width="1.2"/></svg>`;
    } else if (buffType.includes('enrage')) {
      miniSvg = `<svg viewBox="0 0 16 16"><path d="M8 2 C11 5 13 7.5 12 11 A4.2 4.2 0 0 1 4 11 C3.5 8 5.5 5.5 8 2 Z" fill="#FF6B4A" stroke="#6E1908" stroke-width="1.2"/></svg>`;
    }

    buffIcon.innerHTML = miniSvg;

    // 若同一地块已有其他 buff，自动横向微移错开避免堆叠
    const count = tileElement.querySelectorAll('.buff-icon').length;
    buffIcon.style.left = `${-3 + count * 15}px`;

    tileElement.appendChild(buffIcon);
  }

  public removeBuffIcon(tileElement: HTMLElement, buffType: string): void {
    const buffIcon = tileElement.querySelector(`.buff-icon[data-buff-type="${buffType}"]`);
    if (buffIcon) {
      buffIcon.remove();
    }
  }

  public addChainReactionBuffIcon(tileElement: HTMLElement, duration: number): void {
    this.addBuffIcon(tileElement, 'chain-reaction', 'chain', duration);
  }

  public showChainReactionEffect(tileElement: HTMLElement, healAmount: number, sourceTileIndex?: number): void {
    const targetIdx = parseInt(tileElement.getAttribute('data-index') || '-1', 10);
    if (typeof sourceTileIndex === 'number' && sourceTileIndex >= 0 && targetIdx >= 0) {
      this.playArcBeamBetweenTiles(sourceTileIndex, targetIdx, 'gold');
    }
    if (targetIdx >= 0) {
      this.spawnFloatingBadge(targetIdx, `⚡ 连锁 +${Math.round(healAmount)}`, 'crit', 120);
    }
  }

  public getBeastIcon(beastType?: string): string {
    return getBeastVisualProfile(beastType || 'fox').symbol;
  }

  public getBeastName(beastType?: string): string {
    return getBeastVisualProfile(beastType || 'fox').name;
  }

  /**
   * 护盾屏障：为作物罩上立体半透明琥珀金晶穹顶（跨重绘保留）
   */
  public playShieldEffect(tileIndex: number): void {
    const tileElement = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement | null;
    if (!tileElement) return;

    tileElement.querySelector('.shield-dome-prop')?.remove();

    const dome = document.createElement('div');
    dome.className = 'persistent-skill-prop shield-dome-prop shield-effect';
    dome.innerHTML = `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="aegisDomeGrad" cx="38%" cy="30%" r="68%">
            <stop offset="0%" stop-color="#FFFBE0" stop-opacity="0.58"/>
            <stop offset="60%" stop-color="#FFD56B" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="#E59C24" stop-opacity="0.52"/>
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="26" fill="url(#aegisDomeGrad)" stroke="#FFE484" stroke-width="2.2"/>
        <path d="M17 22 A20 20 0 0 1 45 18" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity="0.8"/>
      </svg>
    `;
    tileElement.appendChild(dome);
  }

  public removeShieldEffect(tileIndex: number): void {
    const tileElement = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement | null;
    if (!tileElement) return;
    tileElement.querySelector('.shield-dome-prop')?.remove();
    tileElement.querySelector('.shield-effect')?.remove();
  }

  /**
   * 通用生命恢复飘字与微光
   */
  public showHealthRegenerationEffect(element: HTMLElement, healAmount: number): void {
    if (healAmount <= 0) return;
    const idx = parseInt(element.getAttribute('data-index') || '-1', 10);
    if (idx >= 0) {
      this.spawnFloatingBadge(idx, `+${Math.round(healAmount)}`, 'heal');
    }
  }

  /**
   * 生命之泉：在空地泥垄上安放持久 2.5D 石砌涌泉雕塑（跨重绘保留，不再使用原生 ⛲ Emoji）
   */
  public showLifeSpringEffect(springElement: HTMLElement, duration: number): void {
    springElement.querySelector('.life-spring-prop')?.remove();

    const expirationTime = Date.now() + duration * 1000;
    const springProp = document.createElement('div');
    springProp.className = 'persistent-skill-prop life-spring-prop life-spring-effect';
    springProp.setAttribute('data-expiration-time', expirationTime.toString());
    springProp.innerHTML = `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="springStoneGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#E3E8EC"/>
            <stop offset="100%" stop-color="#8C9AA6"/>
          </linearGradient>
          <linearGradient id="springWaterGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#E0FCFF"/>
            <stop offset="55%" stop-color="#4AD0F2"/>
            <stop offset="100%" stop-color="#1884B5"/>
          </linearGradient>
        </defs>
        <!-- 立体圆石泉池底座 -->
        <ellipse cx="32" cy="46" rx="22" ry="9" fill="url(#springStoneGrad)" stroke="#3D4852" stroke-width="2.2"/>
        <ellipse cx="32" cy="44.5" rx="17" ry="6" fill="url(#springWaterGrad)" stroke="#185C80" stroke-width="1.4"/>
        <!-- 中央石柱与双股立体涌泉水花 -->
        <rect x="28" y="29" width="8" height="15" rx="3" fill="url(#springStoneGrad)" stroke="#3D4852" stroke-width="1.8"/>
        <path d="M31 30 C31 18 23 12 16 16 C13 18 14 23 17 23 C20 19 25 21 27 31 Z" fill="url(#springWaterGrad)" stroke="#175A7D" stroke-width="1.4"/>
        <path d="M33 30 C33 18 41 12 48 16 C51 18 50 23 47 23 C44 19 39 21 37 31 Z" fill="url(#springWaterGrad)" stroke="#175A7D" stroke-width="1.4"/>
        <circle cx="32" cy="14" r="3" fill="#E6FDFF"/>
      </svg>
    `;

    springElement.appendChild(springProp);
    this.addBuffIcon(springElement, 'life-spring', 'water', duration);

    const idx = parseInt(springElement.getAttribute('data-index') || '-1', 10);
    if (idx >= 0) {
      this.spawnFloatingBadge(idx, `💧 生命涌泉 ${duration}s`, 'mana');
    }

    setTimeout(() => {
      springProp.remove();
    }, duration * 1000);
  }

  public showManaEfficiencyEffect(_farmElement: HTMLElement | null, duration: number): void {
    this.playCenterShowcaseBanner('mana_prism', `✦ 节流施法 · 灵耗减半 (${duration}s)`);
  }

  public showRapidCooldownEffect(_farmElement: HTMLElement | null): void {
    this.playCenterShowcaseBanner('lightning', '⚡ 急速冷却 · 全技能就绪');
    document.querySelectorAll('.healing-skill-slot').forEach((el, i) => {
      setTimeout(() => {
        el.classList.remove('slot-cast-flash');
        void (el as HTMLElement).offsetWidth;
        el.classList.add('slot-cast-flash');
      }, i * 65);
    });
  }

  public addSchrodingerStateBuffIcon(tileElement: HTMLElement, duration: number): void {
    this.addBuffIcon(tileElement, 'schrodinger-state', 'quantum', duration);
  }

  public showSchrodingerHealEffect(element: HTMLElement, healAmount: number): void {
    if (healAmount <= 0) return;
    const idx = parseInt(element.getAttribute('data-index') || '-1', 10);
    if (idx >= 0) {
      this.spawnFloatingBadge(idx, `🔮 +${Math.round(healAmount)}`, 'quantum');
    }
  }

  public showSchrodingerCollapseEffect(element: HTMLElement): void {
    const idx = parseInt(element.getAttribute('data-index') || '-1', 10);
    if (idx >= 0) {
      this.playBeastControlVfx(idx, 'curse', '🔮 观测塌缩');
    }
  }

  private startBuffCleanup(): void {
    if (this.buffCleanupInterval !== null) return;
    this.buffCleanupInterval = window.setInterval(() => {
      this.cleanupExpiredBuffs();
    }, 3000);
  }

  private cleanupExpiredBuffs(): void {
    const currentTime = Date.now();
    const expiringNodes = document.querySelectorAll('[data-expiration-time]');
    expiringNodes.forEach(node => {
      const expirationTime = parseInt(node.getAttribute('data-expiration-time') || '0', 10);
      if (expirationTime > 0 && currentTime >= expirationTime) {
        (node as HTMLElement).style.animation = 'buffFadeOut 0.35s ease-out forwards';
        setTimeout(() => node.remove(), 360);
      }
    });
  }

  public stopBuffCleanup(): void {
    if (this.buffCleanupInterval !== null) {
      window.clearInterval(this.buffCleanupInterval);
      this.buffCleanupInterval = null;
    }
  }

  public destroy(): void {
    this.stopBuffCleanup();
  }
}