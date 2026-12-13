import { UIComponent } from './UIComponent';
import { Beast } from '../../entities/Beast';
import { HealthBar } from './HealthBar';
import { BeastType } from '../../constants/GameConstants';
import { EventSystem } from '../../systems/EventSystem';
import { BeastAttackRangeHelper } from '../../utils/BeastAttackRangeHelper';
import { getBeastVisualProfile, getFruitSvg } from '../ArtAssets';

/**
 * 异兽图鉴立绘详情弹窗组件
 * 展示手绘场景立绘横幅、纹章徽记、清晰三项状态条、5×5 攻击范围棋盘与偏爱仙果谱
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

        <div class="beast-section-card">
          <div class="beast-section-header">
            <h3>觅食与攻击范围</h3>
            <button class="view-range-button" id="view-range-button" type="button">在农田预览</button>
          </div>
          <div class="attack-range-diagram" id="attack-range-diagram"></div>
        </div>

        <div class="beast-section-card">
          <h3>偏爱仙果组合（投喂提升好感以收服）</h3>
          <div class="combo-content"></div>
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
        width: 20px;
        height: 20px;
        display: inline-flex;
      }

      .combo-fruit-svg svg {
        width: 100%;
        height: 100%;
      }

      .abilities-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .ability-item {
        background: #F6F1E5;
        border: 1px solid #D9CBB5;
        border-radius: 10px;
        padding: 9px 11px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .ability-name {
        font-size: 13px;
        font-weight: 700;
        color: var(--text-color);
      }

      .ability-meta-badges {
        display: flex;
        gap: 6px;
        font-size: 11px;
        font-weight: 700;
      }

      .ability-cd-tag {
        color: #46788E;
        background: rgba(70, 120, 142, 0.12);
        padding: 2px 7px;
        border-radius: 6px;
      }

      .ability-dmg-tag {
        color: #B8523B;
        background: rgba(184, 82, 59, 0.12);
        padding: 2px 7px;
        border-radius: 6px;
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

  showBeastDetails(beast: Beast): void {
    this.currentBeast = beast;
    const profile = getBeastVisualProfile(beast.type);

    this.portraitBgElement.style.backgroundImage = `url('${profile.portraitUrl}')`;
    this.portraitBgElement.style.backgroundPosition = profile.portraitFocus;
    this.crestHolderElement.innerHTML = profile.crestSvg;
    this.nameElement.textContent = profile.name;
    this.titleSubElement.textContent = profile.title;
    this.levelElement.textContent = `Lv.${beast.level}`;
    this.typeElement.textContent = profile.tierLabel;

    this.satietyBar.update(beast.satiety, 100);
    this.likabilityBar.update(beast.likability, 100);
    this.rageBar.update(beast.rage, 100);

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
      this.favoriteComboElement.innerHTML = '<span style="font-size:12px;color:#7D6C5E;">不挑食的森林访客</span>';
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
      this.abilitiesElement.innerHTML = '<div style="font-size:12px;color:#7D6C5E;text-align:center;">普通啃食（无特殊秘技）</div>';
      return;
    }

    this.abilitiesElement.innerHTML = beast.abilities
      .map(
        (ability) => `
          <div class="ability-item">
            <div class="ability-name">${ability.name}</div>
            <div class="ability-meta-badges">
              <span class="ability-cd-tag">调息 ${ability.cooldown}s</span>
              <span class="ability-dmg-tag">威力 ${ability.damage}</span>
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
      grid-template-columns: repeat(${gridSize}, 30px);
      grid-template-rows: repeat(${gridSize}, 30px);
      gap: 4px;
      margin: 4px auto 8px;
      width: fit-content;
    `;

    for (let i = 0; i < gridSize * gridSize; i++) {
      const cell = document.createElement('div');
      const isCenter = i === centerIndex;
      const isInRange = attackRange.includes(i);

      const bg = isCenter ? '#5E8C6A' : isInRange ? '#E58A6E' : '#EFE8D8';
      const border = isCenter ? '1.5px solid #3B6144' : isInRange ? '1.5px solid #C46448' : '1px solid #D5C6AE';

      cell.style.cssText = `
        width: 30px;
        height: 30px;
        background: ${bg};
        border: ${border};
        border-radius: 7px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 13px;
        font-weight: 700;
        color: #FFFDF8;
      `;
      cell.textContent = isCenter ? profile.symbol : isInRange ? '✦' : '';
      grid.appendChild(cell);
    }

    const legend = document.createElement('div');
    legend.style.cssText = 'display:flex;justify-content:center;gap:16px;font-size:11px;color:#7D6C5E;';
    legend.innerHTML = `
      <span style="display:inline-flex;align-items:center;gap:5px;"><i style="width:10px;height:10px;border-radius:3px;background:#5E8C6A;display:inline-block;"></i>异兽落点</span>
      <span style="display:inline-flex;align-items:center;gap:5px;"><i style="width:10px;height:10px;border-radius:3px;background:#E58A6E;display:inline-block;"></i>觅食波及格</span>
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