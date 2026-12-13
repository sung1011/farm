import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { ILLUSTRATION_ASSETS } from '../ui/ArtAssets';

interface TalentNodeDef {
  id: string;
  branch: 'harvest' | 'healing' | 'beast';
  tier: number;
  name: string;
  icon: string;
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
    icon: '🌾',
    summary: '改良果园腐殖土壤，立即获赠 5 枚晨露种子并提升耕作底蕴。',
    bonusText: '激活赠礼：+5 良种'
  },
  {
    id: 'harvest_2',
    branch: 'harvest',
    tier: 2,
    name: '晨露滋养',
    icon: '💧',
    summary: '引山谷清泉入垄，作物在田间受自然露水滋润，生机愈发旺盛。',
    bonusText: '高阶祝福：自然生机强化',
    prereq: 'harvest_1'
  },
  {
    id: 'harvest_3',
    branch: 'harvest',
    tier: 3,
    name: '金穗神恩',
    icon: '🌻',
    summary: '农神古树降下丰收金辉，立即赐予 300 金币丰收礼赞。',
    bonusText: '激活赠礼：+300 金币',
    prereq: 'harvest_2'
  },

  // 森之灵愈系
  {
    id: 'healing_1',
    branch: 'healing',
    tier: 1,
    name: '清泉冥想',
    icon: '🍃',
    summary: '与森林脉搏同频呼吸，立即盈满当前灵力泉流。',
    bonusText: '激活赠礼：灵力立即回满'
  },
  {
    id: 'healing_2',
    branch: 'healing',
    tier: 2,
    name: '草本精通',
    icon: '🧪',
    summary: '研习古树草药秘典，四象治疗符文凝练度显著提升。',
    bonusText: '高阶祝福：灵愈亲和提升',
    prereq: 'healing_1'
  },
  {
    id: 'healing_3',
    branch: 'healing',
    tier: 3,
    name: '万叶庇护',
    icon: '🌳',
    summary: '千年树冠洒下翡翠光幕，守护田垄免遭狂风与利爪侵袭。',
    bonusText: '终极祝福：古树翡翠庇佑',
    prereq: 'healing_2'
  },

  // 万兽亲和系
  {
    id: 'beast_1',
    branch: 'beast',
    tier: 1,
    name: '甜果诱香',
    icon: '🍎',
    summary: '果园散发甘甜芬芳，更容易令来访异兽心生欢喜、放下戒备。',
    bonusText: '初阶祝福：果香亲和'
  },
  {
    id: 'beast_2',
    branch: 'beast',
    tier: 2,
    name: '温言抚慰',
    icon: '🕊️',
    summary: '掌握牧灵安抚旋律，平息暴躁异兽的怒火，化敌意为羁绊。',
    bonusText: '高阶祝福：异兽安抚共鸣',
    prereq: 'beast_1'
  },
  {
    id: 'beast_3',
    branch: 'beast',
    tier: 3,
    name: '森灵契约',
    icon: '🦌',
    summary: '缔结远古牧灵盟约，获赠 200 金币与 8 枚灵种作为契约贺礼。',
    bonusText: '激活赠礼：+200 金币 · +8 良种',
    prereq: 'beast_2'
  }
];

/**
 * 千年农神古树碑天赋渲染器
 * 负责填充 #talentPanel，提供三系九阶可交互古树天赋与立绘圣碑头部
 */
export class TalentRenderer {
  private store: GameStore;
  private eventSystem: EventSystem;
  private availablePoints: number = 3;
  private unlockedIds: Set<string> = new Set();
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
      this.availablePoints += 1;
      this.render();
    });

    this.eventSystem.on(GameEvents.GAME_MODE_CHANGED, (payload: { mode?: string } | string) => {
      const mode = typeof payload === 'string' ? payload : payload?.mode;
      if (mode === 'talent') {
        this.render();
      }
    });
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
        gap: 14px;
      }

      .talent-toolbar {
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 14px;
        background: var(--surface-card);
        border: 1.5px solid var(--border-warm);
        border-radius: 14px;
      }

      .talent-points-pill {
        font-size: 14px;
        font-weight: 700;
        color: var(--primary-deep);
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      .talent-points-count {
        background: var(--accent-color);
        color: #4A3620;
        padding: 1px 10px;
        border-radius: 999px;
        font-size: 13px;
      }

      .talent-branches-board {
        flex-shrink: 0;
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 12px;
      }

      .talent-branch-col {
        background: var(--surface-card);
        border: 1.5px solid var(--border-warm);
        border-radius: 16px;
        padding: 14px 10px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
      }

      .talent-branch-title {
        font-family: var(--serif-font);
        font-size: 14px;
        font-weight: 700;
        color: var(--text-color);
        padding-bottom: 6px;
        border-bottom: 1px dashed var(--border-warm);
        width: 100%;
        text-align: center;
      }

      .talent-step-connector {
        width: 3px;
        height: 16px;
        background: #D9CEBA;
        border-radius: 999px;
      }

      .talent-step-connector.lit {
        background: linear-gradient(180deg, #68A375, #E5B869);
      }

      .talent-card-node {
        width: 100%;
        padding: 10px 8px;
        border-radius: 13px;
        border: 1.5px solid #CFC0A8;
        background: linear-gradient(180deg, #FFFDF9 0%, #F2EBDC 100%);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        cursor: pointer;
        transition: all 0.2s ease;
        position: relative;
        text-align: center;
      }

      .talent-card-node:hover {
        transform: translateY(-2px);
        border-color: var(--primary-color);
      }

      .talent-card-node.unlocked {
        background: linear-gradient(180deg, #FFFDF2 0%, #F5E3B3 100%);
        border-color: #D69B32;
        box-shadow: 0 4px 12px rgba(214, 155, 50, 0.2);
      }

      .talent-card-node.available {
        border-color: #679E74;
        background: linear-gradient(180deg, #F7FCF6 0%, #E5F2E3 100%);
      }

      .talent-card-node.locked {
        opacity: 0.58;
      }

      .talent-card-node.selected {
        outline: 2px solid var(--primary-color);
        outline-offset: 1px;
      }

      .talent-node-emblem {
        width: 42px;
        height: 42px;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.85);
        border: 1.5px solid rgba(138, 121, 98, 0.35);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 20px;
      }

      .talent-node-title {
        font-size: 12px;
        font-weight: 700;
        color: var(--text-color);
      }

      .talent-node-state {
        font-size: 10px;
        font-weight: 700;
        color: var(--primary-deep);
      }

      .talent-card-node.unlocked .talent-node-state {
        color: #9A6512;
      }

      .talent-detail-inspector {
        background: linear-gradient(135deg, #FCF9F0 0%, #EFE6D2 100%);
        border: 1.5px solid var(--border-warm);
        border-radius: 16px;
        padding: 14px 16px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        flex-wrap: wrap;
      }

      @media (max-width: 560px) {
        .talent-branches-board {
          grid-template-columns: 1fr;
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

    this.availablePoints -= 1;
    this.unlockedIds.add(node.id);
    this.selectedNodeId = node.id;

    const state = this.store.getState();
    if (state) {
      if (node.id === 'harvest_1') {
        state.updateSeeds(5);
      } else if (node.id === 'harvest_3') {
        state.updateCoins(300);
      } else if (node.id === 'healing_1') {
        state.updateMana(state.maxMana);
        state.healingMana = state.maxHealingMana;
      } else if (node.id === 'beast_3') {
        state.updateCoins(200);
        state.updateSeeds(8);
      }
      state.notifyStateChanged();
    }

    this.eventSystem.emit('message:show', {
      type: 'success',
      content: `古树祝福已点亮：「${node.name}」`
    });

    this.render();
  }

  public render(): void {
    const panelContainer = document.querySelector('#talentPanel .talent-panel') as HTMLElement | null;
    if (!panelContainer) return;

    const branches: { key: 'harvest' | 'healing' | 'beast'; title: string }[] = [
      { key: 'harvest', title: '🌾 丰饶耕作系' },
      { key: 'healing', title: '🌿 森之灵愈系' },
      { key: 'beast', title: '🦌 万兽亲和系' }
    ];

    const branchesHtml = branches.map((b) => {
      const nodes = TALENT_NODES.filter(n => n.branch === b.key).sort((a, c) => a.tier - c.tier);
      const nodesHtml = nodes.map((node, idx) => {
        const isUnlocked = this.unlockedIds.has(node.id);
        const isAvail = this.canUnlock(node);
        const stateClass = isUnlocked ? 'unlocked' : isAvail ? 'available' : 'locked';
        const stateLabel = isUnlocked ? '✦ 已点亮' : isAvail ? '可点亮 (1点)' : '需前置祝福';
        const connectorHtml =
          idx > 0
            ? `<div class="talent-step-connector ${isUnlocked || isAvail ? 'lit' : ''}"></div>`
            : '';

        return `
          ${connectorHtml}
          <div class="talent-card-node ${stateClass} ${this.selectedNodeId === node.id ? 'selected' : ''}" data-talent-id="${node.id}">
            <div class="talent-node-emblem">${node.icon}</div>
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
          <span class="ghibli-hero-tag">🌳 千年农神古树圣碑 · 已点亮 ${this.unlockedIds.size}/${TALENT_NODES.length}</span>
          <h3 class="ghibli-hero-heading">聆听森之回响，镌刻田园永久祝福</h3>
          <p class="ghibli-hero-desc">每当农场等级提升均可获赠新的古树祝福点。点亮三系石碑符印，为果园赋予丰收、灵愈与万兽亲和之力。</p>
        </div>
      </div>

      <div class="talent-toolbar">
        <div class="talent-points-pill">
          可用天赋祝福点 <span class="talent-points-count" id="availableTalentPoints">${this.availablePoints}</span>
        </div>
        <span style="font-size:12px;color:#7D6C5E;">点击下方符印查看或点亮</span>
      </div>

      <div class="talent-branches-board">
        ${branchesHtml}
      </div>

      <div class="talent-detail-inspector">
        <div style="flex:1;min-width:200px;">
          <div style="font-family:var(--serif-font);font-size:15px;font-weight:700;color:#4A3C33;margin-bottom:4px;">
            ${selectedNode.icon} ${selectedNode.name} <span style="font-size:11px;color:#5E8C6A;margin-left:6px;">${selectedNode.bonusText}</span>
          </div>
          <div style="font-size:12px;color:#6E5E50;line-height:1.5;">${selectedNode.summary}</div>
        </div>
        <div>
          <button class="ghibli-btn" id="activate-talent-btn" type="button" ${!isSelectedAvail ? 'disabled style="opacity:0.55;cursor:not-allowed;"' : ''}>
            ${isSelectedUnlocked ? '已点亮此祝福' : isSelectedAvail ? '消耗 1 点点亮祝福' : '条件未满足'}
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
