import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { ILLUSTRATION_ASSETS, getTalentNodeSvg } from '../ui/ArtAssets';

interface TalentNodeDef {
  id: string;
  branch: 'harvest' | 'healing' | 'beast';
  tier: number;
  name: string;
  summary: string;
  bonusText: string;
  prereq?: string;
}

const TALENT_NODES: TalentNodeDef[] = [
  // 丰饶耕作系
  {
    id: 'harvest_1',
    branch: 'harvest',
    tier: 1,
    name: '沃土生机',
    summary: '改良果园腐殖土壤，立即获赠 5 枚晨露种子，且除草拾获良种概率永久 +8%。',
    bonusText: '+5 良种 · 掉种 +8%'
  },
  {
    id: 'harvest_2',
    branch: 'harvest',
    tier: 2,
    name: '晨露滋养',
    summary: '引山谷清泉入垄，田间所有作物的自然生长恢复速度永久 +35%。',
    bonusText: '自然生长速度 +35%',
    prereq: 'harvest_1'
  },
  {
    id: 'harvest_3',
    branch: 'harvest',
    tier: 3,
    name: '金穗神恩',
    summary: '农神古树降下丰收金辉，立即赐予 300 金币，且成熟仙果采摘收益永久 +25%。',
    bonusText: '+300 金币 · 采摘 +25%',
    prereq: 'harvest_2'
  },

  // 森之灵愈系
  {
    id: 'healing_1',
    branch: 'healing',
    tier: 1,
    name: '清泉冥想',
    summary: '与森林脉搏同频呼吸，立即盈满灵力泉流，且灵力自然回复速度永久 +25%。',
    bonusText: '回满灵力 · 回灵 +25%'
  },
  {
    id: 'healing_2',
    branch: 'healing',
    tier: 2,
    name: '草本精通',
    summary: '研习古树草药秘典，四象法术台全部灵术治疗量永久 +20%。',
    bonusText: '灵术治疗量 +20%',
    prereq: 'healing_1'
  },
  {
    id: 'healing_3',
    branch: 'healing',
    tier: 3,
    name: '万叶庇护',
    summary: '千年树冠洒下翡翠光幕，作物承受异兽啃食与猛击伤害永久降低 25%。',
    bonusText: '作物承伤 -25%',
    prereq: 'healing_2'
  },

  // 万兽亲和系
  {
    id: 'beast_1',
    branch: 'beast',
    tier: 1,
    name: '甜果诱香',
    summary: '果园散发甘甜芬芳，投喂与安抚森境异兽获得的好感度永久 +25%。',
    bonusText: '异兽好感收益 +25%'
  },
  {
    id: 'beast_2',
    branch: 'beast',
    tier: 2,
    name: '温言抚慰',
    summary: '掌握牧灵安抚旋律，安抚技能持续时长永久 +30%，更容易平息异兽怒意。',
    bonusText: '安抚时长 +30%',
    prereq: 'beast_1'
  },
  {
    id: 'beast_3',
    branch: 'beast',
    tier: 3,
    name: '森灵契约',
    summary: '缔结远古牧灵盟约，获赠 200 金币与 8 枚灵种，且仙果采摘收益额外 +15%。',
    bonusText: '+200 金 · +8 种 · 收益 +15%',
    prereq: 'beast_2'
  }
];

/**
 * 千年农神古树碑天赋渲染器
 * 负责填充 #talentPanel，提供三系九阶可交互 2.5D 浮雕古树天赋与立绘圣碑头部
 */
export class TalentRenderer {
  private store: GameStore;
  private eventSystem: EventSystem;
  private selectedNodeId: string = 'harvest_1';

  constructor(store: GameStore, eventSystem: EventSystem) {
    this.store = store;
    this.eventSystem = eventSystem;

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.initialize());
    } else {
      this.initialize();
    }

    this.eventSystem.on('farm:levelup', () => {
      const state = this.store.getState();
      state?.addTalentPoints(1);
      this.eventSystem.emit('talent:updated', {});
      this.render();
    });

    this.eventSystem.on(GameEvents.GAME_MODE_CHANGED, (payload: { mode?: string } | string) => {
      const mode = typeof payload === 'string' ? payload : payload?.mode;
      if (mode === 'talent') {
        this.render();
      }
    });
  }

  private get availablePoints(): number {
    return this.store.getState()?.availableTalentPoints ?? 0;
  }

  private get unlockedIds(): Set<string> {
    return this.store.getState()?.unlockedTalents ?? new Set<string>();
  }

  private initialize(): void {
    this.injectStylesOnce();
    this.render();
  }

  private injectStylesOnce(): void {
    if (document.getElementById('ghibli-talent-styles')) return;
    const style = document.createElement('style');
    style.id = 'ghibli-talent-styles';
    style.textContent = `
      #talentPanel .talent-panel {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .talent-toolbar {
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 9px 14px;
        background: var(--surface-card);
        border: 2px solid var(--border-warm);
        border-radius: 14px;
      }

      .talent-points-pill {
        font-size: 13.5px;
        font-weight: 800;
        color: var(--primary-deep);
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      .talent-points-count {
        background: linear-gradient(180deg, #FFE284 0%, #D99626 100%);
        border: 1.5px solid #5C360C;
        color: #3D210B;
        padding: 1px 10px;
        border-radius: 999px;
        font-size: 13px;
        font-weight: 900;
      }

      .talent-branches-board {
        flex-shrink: 0;
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 10px;
      }

      .talent-branch-col {
        background: var(--surface-card);
        border: 2px solid var(--border-warm);
        border-bottom-width: 3.5px;
        border-radius: 15px;
        padding: 11px 8px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }

      .talent-branch-title {
        font-family: var(--serif-font);
        font-size: 13px;
        font-weight: 800;
        color: var(--text-color);
        padding-bottom: 6px;
        border-bottom: 1.5px dashed var(--border-warm);
        width: 100%;
        text-align: center;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .talent-step-connector {
        width: 3.5px;
        height: 12px;
        background: #D4C3A8;
        border-radius: 999px;
      }

      .talent-step-connector.lit {
        background: linear-gradient(180deg, #5E9E34, #ECA938);
      }

      .talent-card-node {
        width: 100%;
        padding: 9px 6px;
        border-radius: 12px;
        border: 2px solid #C4A57B;
        border-bottom-width: 3px;
        background: linear-gradient(180deg, #FFFDF7 0%, #EFE1C6 100%);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        cursor: pointer;
        transition: all 0.18s ease;
        position: relative;
        text-align: center;
      }

      .talent-card-node:hover {
        transform: translateY(-2px);
        border-color: var(--primary-color);
      }

      .talent-card-node.unlocked {
        background: linear-gradient(180deg, #FFFDF0 0%, #F5DDA0 100%);
        border-color: #C9861E;
        box-shadow: 0 4px 12px rgba(196, 130, 26, 0.24);
      }

      .talent-card-node.available {
        border-color: #5C9934;
        background: linear-gradient(180deg, #F7FDEC 0%, #E1F0CC 100%);
      }

      .talent-card-node.locked {
        opacity: 0.6;
      }

      .talent-card-node.selected {
        box-shadow: 0 0 0 3px rgba(94, 158, 52, 0.36);
        border-color: #4A8824;
      }

      .talent-node-emblem {
        width: 42px;
        height: 42px;
        border-radius: 50%;
        background: radial-gradient(circle at 35% 30%, #FFFDF5 0%, #EAD6B3 100%);
        border: 1.8px solid #8C633A;
        box-shadow: inset 0 1.5px 0 rgba(255, 255, 255, 0.8), 0 2px 4px rgba(42, 24, 9, 0.16);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 4px;
      }

      .talent-node-emblem svg {
        width: 100%;
        height: 100%;
        display: block;
      }

      .talent-node-title {
        font-size: 12px;
        font-weight: 800;
        color: var(--text-color);
        line-height: 1.2;
      }

      .talent-node-state {
        font-size: 10px;
        font-weight: 800;
        color: var(--primary-deep);
      }

      .talent-card-node.unlocked .talent-node-state {
        color: #9A5E0E;
      }

      .talent-detail-inspector {
        flex-shrink: 0;
        background: linear-gradient(135deg, #FFF9EB 0%, #EAD6B1 100%);
        border: 2px solid var(--border-warm);
        border-bottom-width: 3.5px;
        border-radius: 15px;
        padding: 12px 14px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
      }

      .talent-inspector-head {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 4px;
        flex-wrap: wrap;
      }

      .talent-inspector-mini-svg {
        width: 26px;
        height: 26px;
        display: inline-flex;
        flex-shrink: 0;
      }

      .talent-inspector-mini-svg svg {
        width: 100%;
        height: 100%;
      }

      @media (max-width: 480px) {
        .talent-branches-board {
          gap: 6px;
        }
        .talent-branch-col {
          padding: 9px 5px;
        }
        .talent-branch-title {
          font-size: 11.5px;
        }
        .talent-node-emblem {
          width: 36px;
          height: 36px;
        }
        .talent-node-title {
          font-size: 11px;
        }
        .talent-node-state {
          font-size: 9.5px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  private canUnlock(node: TalentNodeDef): boolean {
    if (this.unlockedIds.has(node.id)) return false;
    if (this.availablePoints <= 0) return false;
    if (node.prereq && !this.unlockedIds.has(node.prereq)) return false;
    return true;
  }

  private activateTalent(node: TalentNodeDef): void {
    if (!this.canUnlock(node)) return;

    const state = this.store.getState();
    if (!state || !state.unlockTalent(node.id)) return;
    this.selectedNodeId = node.id;

    if (node.id === 'harvest_1') {
      state.updateSeeds(5);
    } else if (node.id === 'harvest_3') {
      state.updateCoins(300);
    } else if (node.id === 'healing_1') {
      state.updateMana(state.maxMana);
      state.healingMana = state.maxHealingMana;
      this.eventSystem.emit('healing:refill_mana', {});
    } else if (node.id === 'beast_3') {
      state.updateCoins(200);
      state.updateSeeds(8);
    }
    state.notifyStateChanged();
    this.eventSystem.emit('talent:updated', { nodeId: node.id });

    this.eventSystem.emit('message:show', {
      type: 'success',
      content: `古树祝福已点亮：「${node.name}」（${node.bonusText}）`
    });

    this.render();
  }

  public render(): void {
    const panelContainer = document.querySelector('#talentPanel .talent-panel') as HTMLElement | null;
    if (!panelContainer) return;

    const branches: { key: 'harvest' | 'healing' | 'beast'; title: string }[] = [
      { key: 'harvest', title: '丰饶耕作系' },
      { key: 'healing', title: '森之灵愈系' },
      { key: 'beast', title: '万兽亲和系' }
    ];

    const branchesHtml = branches.map((b) => {
      const nodes = TALENT_NODES.filter(n => n.branch === b.key).sort((a, c) => a.tier - c.tier);
      const nodesHtml = nodes.map((node, idx) => {
        const isUnlocked = this.unlockedIds.has(node.id);
        const isAvail = this.canUnlock(node);
        const stateClass = isUnlocked ? 'unlocked' : isAvail ? 'available' : 'locked';
        const stateLabel = isUnlocked ? '✦ 已点亮' : isAvail ? '可点亮' : '待解锁';
        const connectorHtml =
          idx > 0
            ? `<div class="talent-step-connector ${isUnlocked || isAvail ? 'lit' : ''}"></div>`
            : '';

        return `
          ${connectorHtml}
          <div class="talent-card-node ${stateClass} ${this.selectedNodeId === node.id ? 'selected' : ''}" data-talent-id="${node.id}">
            <div class="talent-node-emblem">${getTalentNodeSvg(node.id)}</div>
            <div class="talent-node-title">${node.name}</div>
            <div class="talent-node-state">${stateLabel}</div>
          </div>
        `;
      }).join('');

      return `
        <div class="talent-branch-col">
          <div class="talent-branch-title">${b.title}</div>
          ${nodesHtml}
        </div>
      `;
    }).join('');

    const selectedNode = TALENT_NODES.find(n => n.id === this.selectedNodeId) || TALENT_NODES[0];
    const isSelectedUnlocked = this.unlockedIds.has(selectedNode.id);
    const isSelectedAvail = this.canUnlock(selectedNode);

    panelContainer.innerHTML = `
      <div class="ghibli-hero-banner">
        <img class="ghibli-hero-portrait" src="${ILLUSTRATION_ASSETS.talentShrinePortrait}" alt="千年农神古树碑立绘" />
        <div class="ghibli-hero-body">
          <span class="ghibli-hero-tag">千年农神盆景圣碑 · 已点亮 ${this.unlockedIds.size}/${TALENT_NODES.length}</span>
          <h3 class="ghibli-hero-heading">聆听森之回响，镌刻田园永久祝福</h3>
          <p class="ghibli-hero-desc">每当农场等级提升均可获赠新的古树祝福点。点亮三系木雕符石，为果园赋予丰收、灵愈与万兽亲和之力。</p>
        </div>
      </div>

      <div class="talent-toolbar">
        <div class="talent-points-pill">
          可用天赋祝福点 <span class="talent-points-count" id="availableTalentPoints">${this.availablePoints}</span>
        </div>
        <span style="font-size:11.5px;font-weight:700;color:#755336;">点击符印查看，再次点击点亮</span>
      </div>

      <div class="talent-branches-board">
        ${branchesHtml}
      </div>

      <div class="talent-detail-inspector">
        <div style="flex:1;min-width:190px;">
          <div class="talent-inspector-head">
            <span class="talent-inspector-mini-svg">${getTalentNodeSvg(selectedNode.id)}</span>
            <strong style="font-family:var(--serif-font);font-size:15px;color:#3E2410;">${selectedNode.name}</strong>
            <span style="font-size:11px;font-weight:800;color:#3E741E;background:rgba(94,158,52,0.16);padding:2px 8px;border-radius:999px;">${selectedNode.bonusText}</span>
          </div>
          <div style="font-size:12px;color:#6E5136;line-height:1.5;">${selectedNode.summary}</div>
        </div>
        <div>
          <button class="ghibli-btn" id="activate-talent-btn" type="button" ${!isSelectedAvail ? 'disabled style="opacity:0.55;cursor:not-allowed;"' : ''}>
            ${isSelectedUnlocked ? '✦ 已点亮此祝福' : isSelectedAvail ? '消耗 1 点点亮祝福' : '前置未满足'}
          </button>
        </div>
      </div>
    `;

    const nodeCards = panelContainer.querySelectorAll('.talent-card-node');
    nodeCards.forEach((card) => {
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-talent-id');
        if (!id) return;
        if (this.selectedNodeId === id) {
          const targetNode = TALENT_NODES.find(n => n.id === id);
          if (targetNode && this.canUnlock(targetNode)) {
            this.activateTalent(targetNode);
            return;
          }
        }
        this.selectedNodeId = id;
        this.render();
        requestAnimationFrame(() => {
          const inspector = document.querySelector('#talentPanel .talent-detail-inspector') as HTMLElement | null;
          inspector?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      });
    });

    const activateBtn = panelContainer.querySelector('#activate-talent-btn');
    activateBtn?.addEventListener('click', () => {
      if (isSelectedAvail) {
        this.activateTalent(selectedNode);
      }
    });
  }

  public forceRender(): void {
    this.render();
  }
}
