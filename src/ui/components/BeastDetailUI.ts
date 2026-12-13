import { UIComponent } from './UIComponent';
import { Beast } from '../../entities/Beast';
import { HealthBar } from './HealthBar';
import { BeastType } from '../../constants/GameConstants';
import { EventSystem } from '../../systems/EventSystem';
import { BeastAttackRangeHelper } from '../../utils/BeastAttackRangeHelper';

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
  private eventSystem: EventSystem;
  
  constructor(parent: HTMLElement, eventSystem: EventSystem) {
    super(parent, 'beast-detail-container');
    this.eventSystem = eventSystem;
    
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
      <div class="beast-attack-range-section">
        <h3>攻击范围</h3>
        <div class="attack-range-diagram" id="attack-range-diagram">
          <!-- 攻击范围图表将在这里生成 -->
        </div>
        <button class="view-range-button" id="view-range-button">
          <i data-feather="eye"></i>
          查看农场范围
        </button>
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
    
    // 设置查看范围按钮事件
    this.setupViewRangeButton();
    
    // 应用样式
    this.applyStyles();
    
    // 默认隐藏
    this.hide();
  }
  
  /**
   * 设置查看范围按钮事件
   */
  private setupViewRangeButton(): void {
    const viewRangeButton = this.element.querySelector('#view-range-button') as HTMLElement;
    if (viewRangeButton) {
      viewRangeButton.addEventListener('click', () => {
        if (this.currentBeast) {
          // 关闭野兽详情弹窗
          this.hide();
          
          // 发送事件显示农场攻击范围预览
          this.eventSystem.emit('beast:preview_attack_range', { 
            beastType: this.currentBeast.type 
          });
        }
      });
    }
  }

  /**
   * 应用自定义样式
   */
  private applyStyles(): void {
    // 为了确保样式正确应用，我们需要在更新进度条之后重新应用颜色
    // 这个方法会在showBeastDetails中被调用
  }
  
  /**
   * 应用进度条的自定义颜色
   */
  private applyProgressBarColors(): void {
    // 创建更强的样式规则来覆盖默认颜色
    const style = document.createElement('style');
    style.textContent = `
      .beast-detail-container .satiety-bar-container .health-bar-fill {
        background-color: #8B4513 !important; /* 饱腹感 - 棕色 */
      }
      .beast-detail-container .likability-bar-container .health-bar-fill {
        background-color: #FF69B4 !important; /* 好感度 - 粉色 */
      }
      .beast-detail-container .rage-bar-container .health-bar-fill {
        background-color: #FF0000 !important; /* 怒气值 - 红色 */
      }
    `;
    
    // 如果已存在相同样式，先移除
    const existingStyle = document.querySelector('#beast-detail-colors');
    if (existingStyle) {
      existingStyle.remove();
    }
    
    style.id = 'beast-detail-colors';
    document.head.appendChild(style);
    
    console.log('BeastDetailUI: 已应用自定义进度条颜色');
  }
  
  /**
   * 显示野兽详情
   * @param beast 要显示的野兽对象
   */
  showBeastDetails(beast: Beast): void {
    console.log('BeastDetailUI: showBeastDetails调用，野兽:', beast);
    console.log('BeastDetailUI: 野兽属性值 - 饱腹感:', beast.satiety, '好感度:', beast.likability, '怒气值:', beast.rage);
    this.currentBeast = beast;
    
    // 更新基本信息
    this.nameElement.textContent = this.getBeastName(beast.type);
    this.levelElement.textContent = `等级: ${beast.level}`;
    this.typeElement.textContent = `类型: ${this.getBeastType(beast.type)}`;
    
    // 更新属性条 - 确保获取实际值
    console.log('BeastDetailUI: 更新饱腹感进度条:', beast.satiety, '/100');
    this.satietyBar.update(beast.satiety, 100);
    
    console.log('BeastDetailUI: 更新好感度进度条:', beast.likability, '/100');
    this.likabilityBar.update(beast.likability, 100);
    
    console.log('BeastDetailUI: 更新怒气值进度条:', beast.rage, '/100');
    this.rageBar.update(beast.rage, 100);
    
    // 更新偏爱果实组
    this.updateFavoriteCombo(beast.favoriteCombo);
    
    // 更新技能列表
    this.updateAbilities(beast);
    
    // 更新攻击范围图表
    this.updateAttackRangeDiagram(beast.type);
    
    // 显示详情面板
    console.log('BeastDetailUI: 调用show()方法');
    this.show();
    
    // 在DOM完全渲染后应用自定义颜色（增加延迟时间）
    setTimeout(() => {
      this.applyProgressBarColors();
      console.log('BeastDetailUI: 自定义颜色应用完成');
    }, 100); // 增加延迟时间确保DOM完全更新
    
    console.log('BeastDetailUI: showBeastDetails完成，元素display:', this.element.style.display);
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
   * 更新攻击范围图表
   * @param beastType 野兽类型
   */
  private updateAttackRangeDiagram(beastType: BeastType): void {
    const diagramContainer = this.element.querySelector('#attack-range-diagram') as HTMLElement;
    if (!diagramContainer) return;

    // 清空现有内容
    diagramContainer.innerHTML = '';

    // 创建5x5的小网格来展示攻击范围
    const gridSize = 5;
    const centerIndex = Math.floor(gridSize * gridSize / 2); // 中心位置 (2,2)

    // 获取野兽的攻击范围
    const attackRange = BeastAttackRangeHelper.getAttackRange(
      beastType,
      centerIndex,
      gridSize,
      gridSize
    );

    // 创建网格容器
    const grid = document.createElement('div');
    grid.className = 'attack-range-grid';
    grid.style.cssText = `
      display: grid;
      grid-template-columns: repeat(${gridSize}, 30px);
      grid-template-rows: repeat(${gridSize}, 30px);
      gap: 2px;
      margin: 10px auto;
      width: fit-content;
    `;

    // 创建网格单元
    for (let i = 0; i < gridSize * gridSize; i++) {
      const cell = document.createElement('div');
      cell.className = 'range-cell';
      
      const isCenter = i === centerIndex;
      const isInRange = attackRange.includes(i);
      
      // 设置单元格样式
      let backgroundColor = '#f0f0f0'; // 默认灰色
      let border = '1px solid #ccc';
      let content = '';
      
      if (isCenter) {
        backgroundColor = '#4A90E2'; // 蓝色表示野兽位置
        content = this.getBeastIcon(beastType);
      } else if (isInRange) {
        backgroundColor = '#FF6B6B'; // 红色表示攻击范围
        content = '×';
      }
      
      cell.style.cssText = `
        width: 30px;
        height: 30px;
        background-color: ${backgroundColor};
        border: ${border};
        border-radius: 4px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 14px;
        font-weight: bold;
        color: white;
      `;
      
      cell.textContent = content;
      grid.appendChild(cell);
    }

    // 添加说明文字
    const legend = document.createElement('div');
    legend.className = 'range-legend';
    legend.style.cssText = `
      display: flex;
      justify-content: center;
      gap: 15px;
      margin-top: 8px;
      font-size: 12px;
      color: #666;
    `;
    
    legend.innerHTML = `
      <div style="display: flex; align-items: center; gap: 4px;">
        <div style="width: 12px; height: 12px; background-color: #4A90E2; border-radius: 2px;"></div>
        <span>野兽位置</span>
      </div>
      <div style="display: flex; align-items: center; gap: 4px;">
        <div style="width: 12px; height: 12px; background-color: #FF6B6B; border-radius: 2px;"></div>
        <span>攻击范围</span>
      </div>
    `;

    diagramContainer.appendChild(grid);
    diagramContainer.appendChild(legend);
  }

  /**
   * 获取野兽图标
   * @param beastType 野兽类型
   * @returns 野兽图标字符
   */
  private getBeastIcon(beastType: BeastType): string {
    switch (beastType) {
      case BeastType.RAT: return '🐭';
      case BeastType.BOAR: return '🐗';
      case BeastType.FOX: return '🦊';
      case BeastType.RABBIT: return '🐰';
      case BeastType.CHICKEN: return '🐔';
      case BeastType.WILD_CAT: return '🐱';
      case BeastType.WATER_BIRD: return '🦆';
      case BeastType.SCORPION: return '🦂';
      case BeastType.GOAT: return '🐐';
      case BeastType.SPIDER: return '🕷️';
      case BeastType.BAT: return '🦇';
      case BeastType.BEAR_KING: return '🐻';
      case BeastType.GHOST_OWL: return '🦉';
      case BeastType.SQUIRREL_PACK: return '🐿️';
      case BeastType.ANCIENT_TURTLE: return '🐢';
      case BeastType.PEACOCK: return '🦚';
      default: return '👾';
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