import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents, BattleEvents, FarmEvents } from '../constants/EventConstants';
import { TileType } from '../constants/GameConstants';

export interface OnboardingGoalDef {
  step: number;
  title: string;
  target: number;
  rewardCoins: number;
  rewardSeeds: number;
  rewardTalentPoints?: number;
  rewardLabel: string;
}

export const ONBOARDING_GOALS: OnboardingGoalDef[] = [
  {
    step: 0,
    title: '① 播下 3 株良种（空地/补种）',
    target: 3,
    rewardCoins: 30,
    rewardSeeds: 3,
    rewardLabel: '+30金 +3种'
  },
  {
    step: 1,
    title: '② 引入 1 只卷轴悬赏异兽',
    target: 1,
    rewardCoins: 40,
    rewardSeeds: 0,
    rewardLabel: '+40金'
  },
  {
    step: 2,
    title: '③ 施放灵术守卫作物爆金',
    target: 1,
    rewardCoins: 60,
    rewardSeeds: 5,
    rewardLabel: '+60金 +5种'
  },
  {
    step: 3,
    title: '④ 点头像交付订单升 Lv.2',
    target: 1,
    rewardCoins: 100,
    rewardSeeds: 0,
    rewardTalentPoints: 1,
    rewardLabel: '+100金 +1天赋'
  }
];

/**
 * P1 农田主屏轻量辅助 HUD 渲染器：
 * 1. 非阻塞式新手 60 秒四步目标指引条（位于沙盘上方草坪，全部领取或跳过后自动收起）
 * 2. 一键田间快捷减负条：一键除草 / 一键补种 / 一键采摘（位于沙盘与异兽卷轴之间）
 */
export class FarmHudAssistRenderer {
  private store: GameStore;
  private eventSystem: EventSystem;
  private questElement: HTMLElement | null = null;
  private quickBarElement: HTMLElement | null = null;
  private currentPage: string = 'farm';

  constructor(store: GameStore, eventSystem: EventSystem) {
    this.store = store;
    this.eventSystem = eventSystem;

    this.injectStylesOnce();

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.initializeDOM());
    } else {
      this.initializeDOM();
    }

    this.setupEventListeners();
  }

  private injectStylesOnce(): void {
    if (document.getElementById('farm-hud-assist-styles')) return;
    const style = document.createElement('style');
    style.id = 'farm-hud-assist-styles';
    style.textContent = `
      /* ==================== 新手引导轻量目标条（沙盘上方） ==================== */
      .onboarding-quest-strip {
        width: min(92%, 356px);
        min-height: 28px;
        margin: 0 auto 5px;
        padding: 3px 8px 3px 10px;
        border-radius: 999px;
        background: linear-gradient(180deg, #FCF3DF 0%, #E8D0A3 100%);
        border: 1.8px solid #6E4722;
        border-bottom-width: 2.8px;
        box-shadow: 0 3px 8px rgba(24, 14, 4, 0.34), inset 0 1px 0 rgba(255, 252, 240, 0.85);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        z-index: 15;
        flex-shrink: 0;
      }

      .onboarding-quest-strip.is-ready {
        background: linear-gradient(180deg, #FFF7D1 0%, #F0CA6C 100%);
        border-color: #6B3F0B;
        box-shadow: 0 0 12px rgba(255, 214, 88, 0.55), 0 3px 8px rgba(24, 14, 4, 0.35);
      }

      .onboarding-quest-main {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
        flex: 1;
      }

      .onboarding-quest-text {
        font-size: 11px;
        font-weight: 800;
        color: #42250E;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .onboarding-quest-prog {
        font-size: 10px;
        font-weight: 900;
        color: #5C3A16;
        background: rgba(110, 71, 34, 0.14);
        border-radius: 999px;
        padding: 1px 6px;
        flex-shrink: 0;
      }

      .onboarding-quest-actions {
        display: flex;
        align-items: center;
        gap: 4px;
        flex-shrink: 0;
      }

      .onboarding-claim-btn {
        padding: 2px 9px;
        border-radius: 999px;
        border: 1.5px solid #2A5B14;
        border-bottom-width: 2.5px;
        background: linear-gradient(180deg, #9EE052 0%, #59A324 100%);
        color: #FFFDF8;
        font-size: 10.5px;
        font-weight: 900;
        text-shadow: 0 1px 1px rgba(18, 46, 6, 0.75);
        cursor: pointer;
        white-space: nowrap;
        animation: questClaimPulse 1.2s ease-in-out infinite alternate;
      }

      @keyframes questClaimPulse {
        from { transform: scale(1); filter: brightness(1); }
        to { transform: scale(1.05); filter: brightness(1.09); }
      }

      .onboarding-reward-hint {
        font-size: 10px;
        font-weight: 800;
        color: #8A530B;
        white-space: nowrap;
      }

      .onboarding-dismiss-btn {
        width: 18px;
        height: 18px;
        border-radius: 50%;
        border: none;
        background: rgba(92, 58, 22, 0.18);
        color: #5C3A16;
        font-size: 12px;
        font-weight: 900;
        line-height: 1;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 0;
      }

      .onboarding-dismiss-btn:hover {
        background: rgba(92, 58, 22, 0.32);
      }

      /* ==================== 农田一键快捷减负操作条（沙盘下方） ==================== */
      .farm-quick-actions {
        width: min(92%, 352px);
        margin: 6px auto 0;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        z-index: 15;
        flex-shrink: 0;
      }

      .farm-quick-btn {
        flex: 1;
        min-width: 0;
        height: 28px;
        padding: 0 8px;
        border-radius: 999px;
        border: 1.8px solid #4A2A11;
        border-bottom-width: 3px;
        background: linear-gradient(180deg, #9C6940 0%, #744726 100%);
        color: #FFF8E7;
        font-family: var(--sans-font);
        font-size: 11px;
        font-weight: 800;
        text-shadow: 0 1px 1.5px rgba(24, 12, 3, 0.8);
        box-shadow: 0 3px 6px rgba(16, 10, 3, 0.34), inset 0 1px 0 rgba(255, 224, 180, 0.4);
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        white-space: nowrap;
        transition: transform 0.14s ease, filter 0.14s ease, opacity 0.16s ease;
      }

      .farm-quick-btn:hover:not(:disabled) {
        transform: translateY(-1px);
        filter: brightness(1.08);
      }

      .farm-quick-btn:active:not(:disabled) {
        transform: translateY(1px);
        border-bottom-width: 1.8px;
      }

      .farm-quick-btn:disabled {
        opacity: 0.48;
        cursor: not-allowed;
        filter: saturate(0.55);
      }

      .farm-quick-btn.is-highlight-harvest:not(:disabled) {
        background: linear-gradient(180deg, #FFE48A 0%, #D99526 100%);
        border-color: #5C360C;
        color: #3B1E06;
        text-shadow: 0 1px 0 rgba(255, 255, 255, 0.65);
        box-shadow: 0 0 10px rgba(255, 212, 84, 0.55), 0 3px 6px rgba(16, 10, 3, 0.32);
      }

      .farm-quick-btn.is-highlight-plant:not(:disabled) {
        background: linear-gradient(180deg, #8ED14D 0%, #538E22 100%);
        border-color: #2A520E;
      }

      .farm-quick-count {
        font-size: 10px;
        font-weight: 900;
        padding: 0 5px;
        border-radius: 999px;
        background: rgba(28, 14, 4, 0.28);
        line-height: 1.45;
      }

      .farm-quick-btn.is-highlight-harvest:not(:disabled) .farm-quick-count {
        background: rgba(92, 54, 12, 0.18);
        color: #3B1E06;
      }

      @media (max-width: 480px) {
        .onboarding-quest-strip {
          min-height: 26px;
          padding: 2px 7px 2px 9px;
          margin-bottom: 4px;
        }
        .onboarding-quest-text {
          font-size: 10.5px;
        }
        .farm-quick-actions {
          margin-top: 5px;
          gap: 5px;
        }
        .farm-quick-btn {
          height: 27px;
          font-size: 10.5px;
          padding: 0 6px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  private initializeDOM(): void {
    const shell = document.querySelector('.farm-stage-shell');
    const boardFrame = shell?.querySelector('.farm-board-frame');
    if (!shell || !boardFrame) return;

    // 1. 新手目标条（置于沙盘木框上方）
    if (!document.getElementById('onboarding-quest-strip')) {
      this.questElement = document.createElement('div');
      this.questElement.id = 'onboarding-quest-strip';
      this.questElement.className = 'onboarding-quest-strip';
      shell.insertBefore(this.questElement, boardFrame);
    } else {
      this.questElement = document.getElementById('onboarding-quest-strip');
    }

    // 2. 一键快捷操作条（置于沙盘木框下方草坪）
    if (!document.getElementById('farm-quick-actions')) {
      this.quickBarElement = document.createElement('div');
      this.quickBarElement.id = 'farm-quick-actions';
      this.quickBarElement.className = 'farm-quick-actions';
      this.quickBarElement.innerHTML = `
        <button type="button" class="farm-quick-btn" id="quick-clear-weeds" title="一键派遣空闲农夫清理杂草">
          <span>🌿 除草</span>
          <span class="farm-quick-count" data-role="weed-count">0</span>
        </button>
        <button type="button" class="farm-quick-btn is-highlight-plant" id="quick-plant-all" title="一键在空地播撒种子">
          <span>🌱 补种</span>
          <span class="farm-quick-count" data-role="plant-count">0</span>
        </button>
        <button type="button" class="farm-quick-btn is-highlight-harvest" id="quick-harvest-all" title="一键采摘全部成熟仙果">
          <span>✨ 采摘</span>
          <span class="farm-quick-count" data-role="ripe-count">0</span>
        </button>
      `;
      shell.appendChild(this.quickBarElement);

      this.quickBarElement.querySelector('#quick-clear-weeds')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.eventSystem.emit('farm:clear_all_weeds_workers', {});
      });
      this.quickBarElement.querySelector('#quick-plant-all')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.eventSystem.emit('farm:plant_all_empty', {});
      });
      this.quickBarElement.querySelector('#quick-harvest-all')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.eventSystem.emit('farm:harvest_all_ripe', {});
      });
    } else {
      this.quickBarElement = document.getElementById('farm-quick-actions');
    }

    this.render();
  }

  private setupEventListeners(): void {
    // 监听四大核心节点进度推进新手目标
    this.eventSystem.on(FarmEvents.CROP_ACTION, (data: any) => {
      if (data?.cropAction?.success && data.cropAction.type === 'plant') {
        this.advanceOnboarding(0, 1);
      }
      this.render();
    });

    this.eventSystem.on(BattleEvents.BEAST_ENTERED, () => {
      this.advanceOnboarding(1, 1);
      this.render();
    });

    this.eventSystem.on(GameEvents.HEALING_SKILL_USED, () => {
      this.advanceOnboarding(2, 1);
      this.render();
    });

    this.eventSystem.on('farm:levelup', () => {
      const state = this.store.getState();
      if (state && state.farmLevel >= 2) {
        this.advanceOnboarding(3, 1);
      }
      this.render();
    });

    this.eventSystem.on(GameEvents.STATE_UPDATED, () => this.render());
    this.eventSystem.on(GameEvents.TILE_UPDATED, () => this.render());
    this.eventSystem.on(GameEvents.TILE_INITIALIZED, () => this.render());
    this.eventSystem.on(GameEvents.GAME_INITIALIZED, () => this.render());

    this.eventSystem.on(GameEvents.GAME_MODE_CHANGED, (payload: { mode?: string } | string) => {
      this.currentPage = typeof payload === 'string' ? payload : payload?.mode || 'farm';
      this.render();
    });
  }

  private advanceOnboarding(expectedStep: number, delta: number): void {
    const state = this.store.getState();
    if (!state || state.onboardingDismissed || state.onboardingStep !== expectedStep) return;
    const goal = ONBOARDING_GOALS[expectedStep];
    if (!goal) return;

    const nextProgress = Math.min(goal.target, state.onboardingProgress + delta);
    if (nextProgress !== state.onboardingProgress) {
      state.setOnboardingProgress(nextProgress);
    }
  }

  public render(): void {
    this.renderQuestStrip();
    this.renderQuickBar();
  }

  private renderQuestStrip(): void {
    if (!this.questElement) return;
    const state = this.store.getState();
    if (!state || this.currentPage !== 'farm' || state.onboardingDismissed) {
      this.questElement.style.display = 'none';
      return;
    }

    const goal = ONBOARDING_GOALS[state.onboardingStep];
    if (!goal) {
      this.questElement.style.display = 'none';
      return;
    }

    // 若玩家已提前升级到 Lv.2 且正处于步骤 3，自动标为可领取
    if (goal.step === 3 && state.farmLevel >= 2 && state.onboardingProgress < goal.target) {
      state.setOnboardingProgress(goal.target);
    }

    const progress = Math.min(goal.target, state.onboardingProgress);
    const isReady = progress >= goal.target;

    this.questElement.style.display = 'flex';
    this.questElement.classList.toggle('is-ready', isReady);

    const actionHtml = isReady
      ? `<button type="button" class="onboarding-claim-btn" id="onboarding-claim-btn">领取 ${goal.rewardLabel}</button>`
      : `<span class="onboarding-reward-hint">奖 ${goal.rewardLabel}</span>`;

    this.questElement.innerHTML = `
      <div class="onboarding-quest-main">
        <span class="onboarding-quest-text">${goal.title}</span>
        <span class="onboarding-quest-prog">${progress}/${goal.target}</span>
      </div>
      <div class="onboarding-quest-actions">
        ${actionHtml}
        <button type="button" class="onboarding-dismiss-btn" id="onboarding-dismiss-btn" title="隐藏指引">×</button>
      </div>
    `;

    this.questElement.querySelector('#onboarding-claim-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.handleClaimReward(goal);
    });

    this.questElement.querySelector('#onboarding-dismiss-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      state.dismissOnboarding();
      this.renderQuestStrip();
    });
  }

  private handleClaimReward(goal: OnboardingGoalDef): void {
    const state = this.store.getState();
    if (!state) return;

    if (goal.rewardCoins > 0) state.updateCoins(goal.rewardCoins);
    if (goal.rewardSeeds > 0) state.updateSeeds(goal.rewardSeeds);
    if (goal.rewardTalentPoints && goal.rewardTalentPoints > 0) {
      state.addTalentPoints(goal.rewardTalentPoints);
      this.eventSystem.emit('talent:updated', {});
    }

    const nextStep = goal.step + 1;
    state.advanceOnboardingStep(nextStep);

    const isAllDone = nextStep >= ONBOARDING_GOALS.length;
    this.eventSystem.emit('message:show', {
      type: 'success',
      content: isAllDone
        ? `🎉 新手田园指引全部完成！获赠 ${goal.rewardLabel}，尽情开拓果园吧！`
        : `🎁 目标达成，领取 ${goal.rewardLabel}！`
    });

    this.render();
  }

  private renderQuickBar(): void {
    if (!this.quickBarElement) return;
    const state = this.store.getState();
    if (!state || this.currentPage !== 'farm') {
      this.quickBarElement.style.display = 'none';
      return;
    }

    this.quickBarElement.style.display = 'flex';

    const tiles = state.tiles || [];
    const idleFarmers = state.getAvailableFarmers ? state.getAvailableFarmers() : 0;

    // 统计尚未被农夫清理的杂草数
    const busyTileIndices = new Set(
      (state.farmers || [])
        .filter(f => f.status === 'working' && f.targetTileIndex !== null)
        .map(f => f.targetTileIndex as number)
    );
    const actionableWeeds = tiles.filter(
      t => t.type === TileType.WEED && !t.beast && !busyTileIndices.has(t.index)
    ).length;

    const emptyTiles = tiles.filter(t => t.type === TileType.EMPTY && !t.beast).length;
    const plantableCount = Math.min(emptyTiles, Math.max(0, state.seeds || 0));

    const ripeCount = tiles.filter(t => t.type === TileType.CROP && t.crop?.isFruit() && !t.beast).length;

    const weedBtn = this.quickBarElement.querySelector('#quick-clear-weeds') as HTMLButtonElement | null;
    const plantBtn = this.quickBarElement.querySelector('#quick-plant-all') as HTMLButtonElement | null;
    const harvestBtn = this.quickBarElement.querySelector('#quick-harvest-all') as HTMLButtonElement | null;

    if (weedBtn) {
      const badge = weedBtn.querySelector('[data-role="weed-count"]');
      if (badge) badge.textContent = actionableWeeds.toString();
      weedBtn.disabled = actionableWeeds <= 0 || idleFarmers <= 0;
    }
    if (plantBtn) {
      const badge = plantBtn.querySelector('[data-role="plant-count"]');
      if (badge) badge.textContent = plantableCount.toString();
      plantBtn.disabled = plantableCount <= 0;
    }
    if (harvestBtn) {
      const badge = harvestBtn.querySelector('[data-role="ripe-count"]');
      if (badge) badge.textContent = ripeCount.toString();
      harvestBtn.disabled = ripeCount <= 0;
    }
  }

  public forceRender(): void {
    this.render();
  }
}
