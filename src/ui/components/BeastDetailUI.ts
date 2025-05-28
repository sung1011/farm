import { UIComponent } from './UIComponent';
import { Beast } from '../../entities/Beast';
import { HealthBar } from './HealthBar';
import { BeastType } from '../../constants/GameConstants';

/**
 * 野兽详情UI组件
 * 用于展示野兽的详细信息和属性
 */
export class BeastDetailUI extends UIComponent {
  private satietyBar: HealthBar;
  private likabilityBar: HealthBar;
  private rageBar: HealthBar;
  private nameElement: HTMLElement;
  private levelElement: HTMLElement;
  private typeElement: HTMLElement;
  private abilitiesElement: HTMLElement;
  private favoriteComboElement: HTMLElement;
  private currentBeast: Beast | null = null;
  
  constructor(parent: HTMLElement) {
    super(parent, 'beast-detail-container');
    
    // 创建基本UI结构
    this.element.innerHTML = `
      <div class="beast-detail-header">
        <h2 class="beast-name">未选择野兽</h2>
        <button class="close-button" onclick="this.closest('.beast-detail-wrapper').style.display='none'">×</button>
        <div class="beast-level">等级: -</div>
        <div class="beast-type">类型: -</div>
      </div>
      <div class="beast-stats">
        <div class="stat-container">
          <div class="stat-label">饱腹感:</div>
          <div class="satiety-bar-container"></div>
        </div>
        <div class="stat-container">
          <div class="stat-label">好感度:</div>
          <div class="likability-bar-container"></div>
        </div>
        <div class="stat-container">
          <div class="stat-label">怒气值:</div>
          <div class="rage-bar-container"></div>
        </div>
      </div>
      <div class="beast-favorite-combo">
        <div class="combo-label">偏爱果实组:</div>
        <div class="combo-content"></div>
      </div>
      <div class="beast-abilities">
        <h3>野兽技能</h3>
        <div class="abilities-list"></div>
      </div>
    `;
    
    // 获取UI元素引用
    this.nameElement = this.element.querySelector('.beast-name') as HTMLElement;
    this.levelElement = this.element.querySelector('.beast-level') as HTMLElement;
    this.typeElement = this.element.querySelector('.beast-type') as HTMLElement;
    this.abilitiesElement = this.element.querySelector('.abilities-list') as HTMLElement;
    this.favoriteComboElement = this.element.querySelector('.combo-content') as HTMLElement;
    
    // 创建属性条
    const satietyBarContainer = this.element.querySelector('.satiety-bar-container') as HTMLElement;
    const likabilityBarContainer = this.element.querySelector('.likability-bar-container') as HTMLElement;
    const rageBarContainer = this.element.querySelector('.rage-bar-container') as HTMLElement;
    
    this.satietyBar = new HealthBar(satietyBarContainer);
    this.likabilityBar = new HealthBar(likabilityBarContainer);
    this.rageBar = new HealthBar(rageBarContainer);
    
    // 应用样式
    this.applyStyles();
    
    // 默认隐藏
    this.hide();
  }
  
  /**
   * 应用自定义样式
   */
  private applyStyles(): void {
    // 饱腹感条样式 - 不同颜色
    const satietyFill = this.element.querySelector('.satiety-bar-container .health-bar-fill') as HTMLElement;
    if (satietyFill) {
      satietyFill.style.backgroundColor = '#8B4513'; // 棕色
    }
    
    // 好感度条样式
    const likabilityFill = this.element.querySelector('.likability-bar-container .health-bar-fill') as HTMLElement;
    if (likabilityFill) {
      likabilityFill.style.backgroundColor = '#FF69B4'; // 粉色
    }
    
    // 怒气值条样式
    const rageFill = this.element.querySelector('.rage-bar-container .health-bar-fill') as HTMLElement;
    if (rageFill) {
      rageFill.style.backgroundColor = '#FF0000'; // 红色
    }
  }
  
  /**
   * 显示野兽详情
   * @param beast 要显示的野兽对象
   */
  showBeastDetails(beast: Beast): void {
    console.log('BeastDetailUI: showBeastDetails调用，野兽:', beast);
    this.currentBeast = beast;
    
    // 更新基本信息
    this.nameElement.textContent = this.getBeastName(beast.type);
    this.levelElement.textContent = `等级: ${beast.level}`;
    this.typeElement.textContent = `类型: ${this.getBeastType(beast.type)}`;
    
    // 更新属性条
    this.satietyBar.update(beast.satiety, 100);
    this.likabilityBar.update(beast.likability, 100);
    this.rageBar.update(beast.rage, 100);
    
    // 更新偏爱果实组
    this.updateFavoriteCombo(beast.favoriteCombo);
    
    // 更新技能列表
    this.updateAbilities(beast);
    
    // 显示详情面板
    console.log('BeastDetailUI: 调用show()方法');
    this.show();
    console.log('BeastDetailUI: show()调用完成，元素display:', this.element.style.display);
  }
  
  /**
   * 更新野兽偏爱果实组显示
   * @param combo 偏爱果实组
   */
  private updateFavoriteCombo(combo: string[]): void {
    if (!combo || combo.length === 0) {
      this.favoriteComboElement.textContent = '无';
      return;
    }
    
    // 统计每种水果的数量
    const fruitCounts: {[key: string]: number} = {};
    for (const fruit of combo) {
      fruitCounts[fruit] = (fruitCounts[fruit] || 0) + 1;
    }
    
    // 生成格式化文本
    const comboText = Object.entries(fruitCounts)
      .map(([fruit, count]) => `${count}个${this.getFruitName(fruit)}`)
      .join('，');
    
    this.favoriteComboElement.textContent = comboText;
  }
  
  /**
   * 更新野兽技能列表显示
   * @param beast 野兽对象
   */
  private updateAbilities(beast: Beast): void {
    if (!beast.abilities || beast.abilities.length === 0) {
      this.abilitiesElement.innerHTML = '<div class="no-abilities">无特殊技能</div>';
      return;
    }
    
    // 清空现有内容
    this.abilitiesElement.innerHTML = '';
    
    // 添加每个技能
    for (const ability of beast.abilities) {
      const abilityElement = document.createElement('div');
      abilityElement.className = 'ability-item';
      
      abilityElement.innerHTML = `
        <div class="ability-name">${ability.name}</div>
        <div class="ability-cooldown">冷却: ${ability.cooldown}秒</div>
        <div class="ability-description">伤害: ${ability.damage}</div>
      `;
      
      this.abilitiesElement.appendChild(abilityElement);
    }
  }
  
  /**
   * 更新野兽详情
   * 如果当前有选中的野兽，更新其属性显示
   */
  update(): void {
    if (this.currentBeast) {
      this.satietyBar.update(this.currentBeast.satiety, 100);
      this.likabilityBar.update(this.currentBeast.likability, 100);
      this.rageBar.update(this.currentBeast.rage, 100);
    }
  }
  
  /**
   * 实现UIComponent的抽象方法
   * @param data 可选数据
   */
  render(data?: any): void {
    if (data && data.beast) {
      this.showBeastDetails(data.beast);
    } else if (this.currentBeast) {
      this.update();
    }
  }
  
  /**
   * 获取野兽中文名称
   * @param type 野兽类型枚举值
   * @returns 野兽中文名称
   */
  private getBeastName(type: BeastType): string {
    switch (type) {
      case BeastType.RAT:
        return '田鼠';
      case BeastType.BOAR:
        return '野猪';
      case BeastType.FOX:
        return '狐狸';
      case BeastType.RABBIT:
        return '野兔';
      case BeastType.CHICKEN:
        return '山鸡';
      case BeastType.WILD_CAT:
        return '草原猫';
      case BeastType.WATER_BIRD:
        return '水鸟';
      case BeastType.SCORPION:
        return '蝎子';
      case BeastType.GOAT:
        return '山羊';
      case BeastType.SPIDER:
        return '蜘蛛';
      case BeastType.BAT:
        return '蝙蝠';
      case BeastType.BEAR_KING:
        return '熊王';
      case BeastType.GHOST_OWL:
        return '幽灵猫头鹰';
      case BeastType.SQUIRREL_PACK:
        return '松鼠群';
      case BeastType.ANCIENT_TURTLE:
        return '远古乌龟';
      case BeastType.PEACOCK:
        return '孔雀';
      default:
        return '未知野兽';
    }
  }
  
  /**
   * 获取野兽类型分类
   * @param type 野兽类型枚举值
   * @returns 野兽类型分类
   */
  private getBeastType(type: BeastType): string {
    // 根据类型返回分类（基础/中级/精英/传说）
    if ([BeastType.RAT, BeastType.BOAR, BeastType.FOX, BeastType.RABBIT, BeastType.CHICKEN, BeastType.WILD_CAT].includes(type)) {
      return '基础野兽';
    } else if ([BeastType.WATER_BIRD, BeastType.SCORPION, BeastType.GOAT, BeastType.SPIDER, BeastType.BAT].includes(type)) {
      return '中级野兽';
    } else if ([BeastType.BEAR_KING, BeastType.GHOST_OWL, BeastType.SQUIRREL_PACK, BeastType.ANCIENT_TURTLE, BeastType.PEACOCK].includes(type)) {
      return '精英野兽';
    } else if ([BeastType.ANCIENT_BULL, BeastType.MOON_DEER, BeastType.FIRE_BIRD, BeastType.DRAGON, BeastType.TREE_SPIRIT].includes(type)) {
      return '传说野兽';
    } else {
      return '未知类型';
    }
  }
  
  /**
   * 获取水果中文名称
   * @param fruit 水果英文名
   * @returns 水果中文名称
   */
  private getFruitName(fruit: string): string {
    switch (fruit) {
      case 'apple':
        return '苹果';
      case 'banana':
        return '香蕉';
      case 'watermelon':
        return '西瓜';
      case 'orange':
        return '橙子';
      case 'grape':
        return '葡萄';
      case 'pear':
        return '梨';
      default:
        return fruit;
    }
  }
} 