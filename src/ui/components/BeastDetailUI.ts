import { UIComponent } from './UIComponent';
import { Beast } from '../../entities/Beast';
import { HealthBar } from './HealthBar';
import { BeastType } from '../../constants/GameConstants';
import { EventSystem } from '../../systems/EventSystem';
import { BeastAttackRangeHelper } from '../../utils/BeastAttackRangeHelper';
import { getBeastVisualProfile, getFruitSvg } from '../ArtAssets';
import { getBeastTraitProfile } from '../../data/beastTraitsData';

/**
 * 异兽图鉴立绘详情弹窗组件
 * 展示手绘场景立绘横幅、纹章徽记、清晰三项状态条、战术特质与克制策略、5×5 攻击范围棋盘与偏爱仙果谱
 */
export class BeastDetailUI extends UIComponent {
  private satietyBar: HealthBar;
  private likabilityBar: HealthBar;
  private rageBar: HealthBar;
  private portraitBgElement: HTMLElement;
  private crestHolderElement: HTMLElement;
  private nameElement: HTMLElement;
  private titleSubElement: HTMLElement;
  private levelElement: HTMLElement;
  private typeElement: HTMLElement;
  private traitBoxElement: HTMLElement;
  private abilitiesElement: HTMLElement;
  private favoriteComboElement: HTMLElement;
  private currentBeast: Beast | null = null;
  private eventSystem: EventSystem;

  constructor(parent: HTMLElement, eventSystem: EventSystem) {
    super(parent, 'beast-detail-container');
    this.eventSystem = eventSystem;

    this.injectModalStylesOnce();

    this.element.innerHTML = `
      <div class="beast-tachie-hero">
        <div class="beast-tachie-bg"></div>
        <div class="beast-tachie-shade"></div>
        <button class="beast-modal-close" type="button" aria-label="关闭">×</button>
        <div class="beast-tachie-overlay">
          <div class="beast-tachie-crest"></div>
          <div class="beast-tachie-titles">
            <div class="beast-tachie-badges">
              <span class="beast-tier-pill">-</span>
              <span class="beast-lvl-pill">Lv.1</span>
            </div>
            <h2 class="beast-modal-name">未选择异兽</h2>
            <div class="beast-modal-epithet">森林访客</div>
          </div>
        </div>
      </div>

      <div class="beast-modal-body">
        <div class="beast-stats-card">
          <div class="beast-stat-row">
            <span class="beast-stat-label">🌿 饱腹感</span>
            <div class="satiety-bar-container"></div>
          </div>
          <div class="beast-stat-row">
            <span class="beast-stat-label">💗 好感度</span>
            <div class="likability-bar-container"></div>
          </div>
          <div class="beast-stat-row">
            <span class="beast-stat-label">🔥 怒气值</span>
            <div class="rage-bar-container"></div>
          </div>
        </div>

        <div class="beast-section-card beast-trait-card" id="beast-trait-box"></div>

        <div class="beast-section-card">
          <div class="beast-section-header">
            <h3>觅食与攻击范围</h3>
            <button class="view-range-button" id="view-range-button" type="button">在农田预览</button>
          </div>
          <div class="attack-range-diagram" id="attack-range-diagram"></div>
        </div>

        <div class="beast-section-card">
          <h3>偏爱仙果款待（投喂提升好感以收服为伙伴）</h3>
          <div class="combo-content"></div>
          <div class="beast-feed-actions">
            <button class="beast-feed-btn feed-snack" id="beast-feed-snack-btn" type="button">
              <span class="feed-btn-main">投喂仙果 · 25金</span>
              <span class="feed-btn-sub">饱腹 +25% · 好感 +28%</span>
            </button>
            <button class="beast-feed-btn feed-basket" id="beast-feed-basket-btn" type="button">
              <span class="feed-btn-main">丰盛果篮 · 75金</span>
              <span class="feed-btn-sub">好感拉满并立即收服</span>
            </button>
          </div>
        </div>

        <div class="beast-section-card">
          <h3>异兽天赋本领</h3>
          <div class="abilities-list"></div>
        </div>
      </div>
    `;

    this.portraitBgElement = this.element.querySelector('.beast-tachie-bg') as HTMLElement;
    this.crestHolderElement = this.element.querySelector('.beast-tachie-crest') as HTMLElement;
    this.nameElement = this.element.querySelector('.beast-modal-name') as HTMLElement;
    this.titleSubElement = this.element.querySelector('.beast-modal-epithet') as HTMLElement;
    this.levelElement = this.element.querySelector('.beast-lvl-pill') as HTMLElement;
    this.typeElement = this.element.querySelector('.beast-tier-pill') as HTMLElement;
    this.traitBoxElement = this.element.querySelector('#beast-trait-box') as HTMLElement;
    this.abilitiesElement = this.element.querySelector('.abilities-list') as HTMLElement;
    this.favoriteComboElement = this.element.querySelector('.combo-content') as HTMLElement;

    const satietyBarContainer = this.element.querySelector('.satiety-bar-container') as HTMLElement;
    const likabilityBarContainer = this.element.querySelector('.likability-bar-container') as HTMLElement;
    const rageBarContainer = this.element.querySelector('.rage-bar-container') as HTMLElement;

    this.satietyBar = new HealthBar(satietyBarContainer);
    this.likabilityBar = new HealthBar(likabilityBarContainer);
    this.rageBar = new HealthBar(rageBarContainer);

    const closeBtn = this.element.querySelector('.beast-modal-close');
    closeBtn?.addEventListener('click', () => this.hide());

    parent.addEventListener('click', (e) => {
      if (e.target === parent) {
        this.hide();
      }
    });

    this.setupViewRangeButton();
    this.setupFeedButtons();
    this.hide();
  }

  private injectModalStylesOnce(): void {
    if (document.getElementById('ghibli-beast-detail-styles')) return;
    const style = document.createElement('style');
    style.id = 'ghibli-beast-detail-styles';
    style.textContent = `
      .beast-tachie-hero {
        position: relative;
        height: 152px;
        overflow: hidden;
        border-bottom: 1.5px solid var(--border-warm);
      }

      .beast-tachie-bg {
        position: absolute;
        inset: 0;
        background-size: cover;
        background-position: center 40%;
        transform: scale(1.03);
      }

      .beast-tachie-shade {
        position: absolute;
        inset: 0;
        background: linear-gradient(180deg, rgba(35, 28, 22, 0.18) 0%, rgba(35, 28, 22, 0.76) 100%);
      }

      .beast-modal-close {
        position: absolute;
        top: 10px;
        right: 12px;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        border: 1px solid rgba(255, 255, 255, 0.5);
        background: rgba(42, 33, 25, 0.55);
        color: #FFFDF8;
        font-size: 20px;
        cursor: pointer;
        z-index: 4;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .beast-tachie-overlay {
        position: absolute;
        left: 16px;
        right: 16px;
        bottom: 12px;
        display: flex;
        align-items: flex-end;
        gap: 12px;
        z-index: 3;
      }

      .beast-tachie-crest {
        width: 64px;
        height: 64px;
        flex-shrink: 0;
        filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.35));
      }

      .beast-tachie-crest svg {
        width: 100%;
        height: 100%;
      }

      .beast-tachie-titles {
        flex: 1;
        min-width: 0;
        color: #FFFDF8;
      }

      .beast-tachie-badges {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-bottom: 4px;
      }

      .beast-tier-pill,
      .beast-lvl-pill {
        display: inline-flex;
        align-items: center;
        padding: 1px 8px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
      }

      .beast-tier-pill {
        background: rgba(229, 184, 105, 0.92);
        color: #3E2C18;
      }

      .beast-lvl-pill {
        background: rgba(255, 253, 248, 0.9);
        color: #4A3C33;
      }

      .beast-modal-name {
        font-family: var(--serif-font);
        font-size: 20px;
        font-weight: 700;
        margin: 0;
        color: #FFFDF8;
        text-shadow: 0 2px 6px rgba(0, 0, 0, 0.45);
      }

      .beast-modal-epithet {
        font-size: 12px;
        color: rgba(255, 253, 248, 0.88);
      }

      .beast-modal-body {
        padding: 14px 16px 18px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .beast-stats-card,
      .beast-section-card {
        background: var(--surface-card);
        border: 1.5px solid var(--border-warm);
        border-radius: 14px;
        padding: 12px 14px;
      }

      .beast-stats-card {
        display: flex;
        flex-direction: column;
        gap: 9px;
      }

      .beast-stat-row {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .beast-stat-label {
        width: 72px;
        font-size: 12px;
        font-weight: 700;
        color: var(--text-color);
        flex-shrink: 0;
      }

      .beast-section-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 8px;
      }

      .beast-section-card h3 {
        font-family: var(--serif-font);
        font-size: 14px;
        font-weight: 700;
        color: var(--text-color);
        margin: 0 0 8px 0;
      }

      .beast-section-header h3 {
        margin: 0;
      }

      .view-range-button {
        padding: 4px 11px;
        border-radius: 999px;
        border: 1.5px solid var(--primary-color);
        background: rgba(94, 140, 106, 0.12);
        color: var(--primary-deep);
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
      }

      .view-range-button:hover {
        background: var(--primary-color);
        color: #FFFDF8;
      }

      .combo-pills-wrap {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .combo-fruit-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 4px 10px;
        border-radius: 999px;
        background: #F4EFE2;
        border: 1px solid #D5C6AE;
        font-size: 12px;
        font-weight: 700;
        color: var(--text-color);
      }

      .combo-fruit-svg {
        width: 24px;
        height: 24px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      .combo-fruit-svg svg,
      .combo-fruit-svg .clay-crop-stage {
        width: 100%;
        height: 100%;
      }

      .abilities-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .ability-item {
        background: #FFF9EC;
        border: 1.5px solid #C8A77A;
        border-radius: 10px;
        padding: 9px 11px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .ability-name {
        font-size: 13px;
        font-weight: 800;
        color: var(--text-color);
      }

      .ability-meta-badges {
        display: flex;
        gap: 6px;
        font-size: 11px;
        font-weight: 800;
      }

      .ability-cd-tag {
        color: #1F6E96;
        background: rgba(54, 183, 238, 0.16);
        padding: 2px 7px;
        border-radius: 6px;
      }

      .ability-dmg-tag {
        color: #B83D27;
        background: rgba(217, 78, 59, 0.15);
        padding: 2px 7px;
        border-radius: 6px;
      }

      .beast-feed-actions {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        margin-top: 11px;
        padding-top: 10px;
        border-top: 1.5px dashed rgba(180, 142, 95, 0.45);
      }

      .beast-feed-btn {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2px;
        padding: 8px 8px;
        border-radius: 11px;
        cursor: pointer;
        transition: transform 0.16s ease, filter 0.16s ease;
        text-align: center;
      }

      .beast-feed-btn:hover {
        transform: translateY(-1.5px);
        filter: brightness(1.06);
      }

      .beast-feed-btn:active {
        transform: translateY(1px);
      }

      .beast-feed-btn.feed-snack {
        background: linear-gradient(180deg, #98CE52 0%, #5F9E28 100%);
        border: 2px solid #335C12;
        border-bottom-width: 3.5px;
        color: #FFFDF7;
        box-shadow: inset 0 1.5px 0 rgba(232, 255, 186, 0.55);
      }

      .beast-feed-btn.feed-basket {
        background: linear-gradient(180deg, #FFE48A 0%, #D99528 100%);
        border: 2px solid #5C360C;
        border-bottom-width: 3.5px;
        color: #3B2009;
        box-shadow: inset 0 1.5px 0 rgba(255, 252, 230, 0.8);
      }

      .feed-btn-main {
        font-size: 12px;
        font-weight: 900;
        line-height: 1.2;
      }

      .beast-feed-btn.feed-snack .feed-btn-main {
        text-shadow: 0 1px 2px rgba(20, 44, 8, 0.85);
      }

      .feed-btn-sub {
        font-size: 10px;
        font-weight: 700;
        opacity: 0.92;
      }
    `;
    document.head.appendChild(style);
  }

  private setupViewRangeButton(): void {
    const viewRangeButton = this.element.querySelector('#view-range-button') as HTMLElement;
    viewRangeButton?.addEventListener('click', () => {
      if (this.currentBeast) {
        this.hide();
        this.eventSystem.emit('beast:preview_attack_range', {
          beastType: this.currentBeast.type
        });
      }
    });
  }

  private setupFeedButtons(): void {
    const snackBtn = this.element.querySelector('#beast-feed-snack-btn');
    const basketBtn = this.element.querySelector('#beast-feed-basket-btn');

    snackBtn?.addEventListener('click', () => {
      if (!this.currentBeast) return;
      this.eventSystem.emit('beast:feed', {
        beastId: this.currentBeast.id,
        cost: 25,
        satietyGain: 25,
        likabilityGain: 28,
        instantTame: false
      });
      this.update();
      if (this.currentBeast.satiety >= 100) {
        this.hide();
      }
    });

    basketBtn?.addEventListener('click', () => {
      if (!this.currentBeast) return;
      this.eventSystem.emit('beast:feed', {
        beastId: this.currentBeast.id,
        cost: 75,
        satietyGain: 100,
        likabilityGain: 100,
        instantTame: true
      });
      this.hide();
    });
  }

  showBeastDetails(beast: Beast): void {
    this.currentBeast = beast;
    const profile = getBeastVisualProfile(beast.type);

    this.portraitBgElement.style.backgroundImage = `url('${profile.portraitUrl}')`;
    this.portraitBgElement.style.backgroundPosition = profile.portraitFocus;
    this.crestHolderElement.innerHTML = profile.crestSvg;
    this.nameElement.textContent = profile.name;
    const bountyCoins = beast.bountyCoins || 45;
    const bountySeeds = beast.bountySeeds || 1;
    this.titleSubElement.textContent = `${profile.title} · 满饱腹悬赏 ${bountyCoins}金 + ${bountySeeds}种`;
    this.levelElement.textContent = `Lv.${beast.level}`;
    this.typeElement.textContent = profile.tierLabel;

    this.satietyBar.update(beast.satiety, 100);
    this.likabilityBar.update(beast.likability, 100);
    this.rageBar.update(beast.rage, 100);

    const trait = getBeastTraitProfile(beast.type);
    if (this.traitBoxElement) {
      this.traitBoxElement.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;">
          <h3 style="margin:0;">⚔️ 异兽战术特质</h3>
          <span style="padding:2px 8px;border-radius:999px;background:${trait.accentColor};color:#FFFDF8;font-size:11px;font-weight:800;">${trait.shortTag} · ${trait.name}</span>
        </div>
        <div style="font-size:11.5px;color:#5D3F26;line-height:1.45;margin-bottom:6px;">${trait.behaviorDesc}</div>
        <div style="padding:6px 8px;border-radius:9px;background:rgba(94,158,52,0.12);border:1px solid rgba(78,138,36,0.35);font-size:11px;color:#2E5914;line-height:1.45;">
          <strong>🎯 克制策略（${trait.counterLabel}）：</strong>${trait.counterBonusDesc}
        </div>
      `;
    }

    this.updateFavoriteCombo(beast.favoriteCombo);
    this.updateAbilities(beast);
    this.updateAttackRangeDiagram(beast.type);

    this.show();
    if (this.element.parentElement) {
      this.element.parentElement.style.display = 'flex';
    }
  }

  override hide(): void {
    super.hide();
    if (this.element.parentElement) {
      this.element.parentElement.style.display = 'none';
    }
  }

  private updateFavoriteCombo(combo: string[]): void {
    if (!combo || combo.length === 0) {
      this.favoriteComboElement.innerHTML = '<span style="font-size:12px;color:#755336;">不挑食的森林访客</span>';
      return;
    }

    const fruitCounts: { [key: string]: number } = {};
    for (const fruit of combo) {
      fruitCounts[fruit] = (fruitCounts[fruit] || 0) + 1;
    }

    const pillsHtml = Object.entries(fruitCounts)
      .map(([fruit, count]) => {
        const cnName = this.getFruitName(fruit);
        return `
          <span class="combo-fruit-pill">
            <span class="combo-fruit-svg">${getFruitSvg(cnName)}</span>
            <span>${cnName} × ${count}</span>
          </span>
        `;
      })
      .join('');

    this.favoriteComboElement.innerHTML = `<div class="combo-pills-wrap">${pillsHtml}</div>`;
  }

  private updateAbilities(beast: Beast): void {
    if (!beast.abilities || beast.abilities.length === 0) {
      this.abilitiesElement.innerHTML = '<div style="font-size:12px;color:#755336;text-align:center;">普通啃食（无特殊秘技）</div>';
      return;
    }

    this.abilitiesElement.innerHTML = beast.abilities
      .map(
        (ability) => `
          <div class="ability-item">
            <div class="ability-name">${ability.name}</div>
            <div class="ability-meta-badges">
              <span class="ability-cd-tag">调息 ${Number(Number(ability.cooldown).toFixed(1))}s</span>
              <span class="ability-dmg-tag">威力 ${Math.round(Number(ability.damage))}</span>
            </div>
          </div>
        `
      )
      .join('');
  }

  private updateAttackRangeDiagram(beastType: BeastType): void {
    const diagramContainer = this.element.querySelector('#attack-range-diagram') as HTMLElement;
    if (!diagramContainer) return;

    diagramContainer.innerHTML = '';

    const gridSize = 5;
    const centerIndex = Math.floor((gridSize * gridSize) / 2);
    const attackRange = BeastAttackRangeHelper.getAttackRange(beastType, centerIndex, gridSize, gridSize);
    const profile = getBeastVisualProfile(beastType);

    const grid = document.createElement('div');
    grid.style.cssText = `
      display: grid;
      grid-template-columns: repeat(${gridSize}, 34px);
      grid-template-rows: repeat(${gridSize}, 34px);
      gap: 4px;
      padding: 6px;
      background: #382010;
      border: 3px solid #6E4523;
      border-radius: 10px;
      box-shadow: inset 0 3px 6px rgba(0, 0, 0, 0.65);
      margin: 4px auto 8px;
      width: fit-content;
    `;

    for (let i = 0; i < gridSize * gridSize; i++) {
      const cell = document.createElement('div');
      const isCenter = i === centerIndex;
      const isInRange = attackRange.includes(i);

      const bg = isCenter
        ? 'radial-gradient(circle at 38% 30%, #B7885F 0%, #8E613E 100%)'
        : isInRange
        ? 'radial-gradient(circle at 38% 30%, #DE6B4A 0%, #A83E22 100%)'
        : 'radial-gradient(circle at 38% 30%, #9E724E 0%, #7C5436 100%)';
      const border = isCenter
        ? '1.5px solid #FFE28A'
        : isInRange
        ? '1.5px solid #FFB79E'
        : '1.5px solid #5D3B21';

      cell.style.cssText = `
        width: 34px;
        height: 34px;
        background: ${bg};
        border: ${border};
        border-bottom-width: 3px;
        border-radius: 6px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 13px;
        font-weight: 800;
        color: #FFFDF8;
        position: relative;
      `;
      if (isCenter) {
        cell.innerHTML = `<img src="${profile.figurineUrl}" alt="${profile.name}" style="width:32px;height:32px;object-fit:contain;filter:drop-shadow(0 2px 2px rgba(0,0,0,0.5));" />`;
      } else if (isInRange) {
        cell.textContent = '✦';
      }
      grid.appendChild(cell);
    }

    const legend = document.createElement('div');
    legend.style.cssText = 'display:flex;justify-content:center;gap:16px;font-size:11px;font-weight:700;color:#755336;';
    legend.innerHTML = `
      <span style="display:inline-flex;align-items:center;gap:5px;"><i style="width:11px;height:11px;border-radius:3px;background:#9E724E;border:1.5px solid #FFE28A;display:inline-block;"></i>异兽手办落点</span>
      <span style="display:inline-flex;align-items:center;gap:5px;"><i style="width:11px;height:11px;border-radius:3px;background:#C85334;display:inline-block;"></i>觅食波及泥垄</span>
    `;

    diagramContainer.appendChild(grid);
    diagramContainer.appendChild(legend);
  }

  update(): void {
    if (this.currentBeast) {
      this.satietyBar.update(this.currentBeast.satiety, 100);
      this.likabilityBar.update(this.currentBeast.likability, 100);
      this.rageBar.update(this.currentBeast.rage, 100);
    }
  }

  render(data?: any): void {
    if (data && data.beast) {
      this.showBeastDetails(data.beast);
    } else if (this.currentBeast) {
      this.update();
    }
  }

  private getFruitName(fruit: string): string {
    const map: Record<string, string> = {
      apple: '苹果',
      banana: '香蕉',
      watermelon: '西瓜',
      orange: '橙子',
      grape: '葡萄',
      pear: '梨',
      carrot: '萝卜'
    };
    return map[fruit] || fruit;
  }
}