import { GameState } from '../core/GameState';
import { Beast } from '../entities/Beast';
import { BeastType } from '../constants/GameConstants';
import { GameEvents, BattleEvents } from '../constants/EventConstants';
import { EventSystem } from '../systems/EventSystem';

/**
 * 野兽数据栏渲染器
 * 负责渲染场内和场外野兽的信息
 */
export class BeastBarRenderer {
  private gameState: GameState;
  private eventSystem: EventSystem;
  private insideBarElement: HTMLElement | null = null;
  private outsideBarElement: HTMLElement | null = null;

  constructor(gameState: GameState, eventSystem: EventSystem) {
    this.gameState = gameState;
    this.eventSystem = eventSystem;

    // 初始化视图元素
    this.initializeView();
    
    // 注册事件监听
    this.eventSystem.on(GameEvents.BEAST_ATTACKED, () => this.render());
    this.eventSystem.on(BattleEvents.BEAST_DEFEATED, () => this.render());
    this.eventSystem.on(BattleEvents.BEAST_ENTERED, () => this.render());
    this.eventSystem.on(BattleEvents.BEAST_EXITED, () => this.render());
    this.eventSystem.on(BattleEvents.BEAST_SPAWNED, () => this.render());
  }

  /**
   * 初始化视图元素
   */
  private initializeView(): void {
    // 创建场内野兽数据栏
    this.insideBarElement = document.createElement('div');
    this.insideBarElement.className = 'inside-beast-bar';
    this.insideBarElement.style.cssText = `
      position: fixed;
      top: 60px;
      left: 0;
      width: 100%;
      height: 80px;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 10px;
      background-color: rgba(246, 242, 233, 0.95);
      border-bottom: 1px solid #594A41;
      box-shadow: 0 2px 5px rgba(0, 0, 0, 0.1);
      z-index: 1000;
    `;
    document.body.appendChild(this.insideBarElement);

    // 创建场外野兽数据栏
    this.outsideBarElement = document.createElement('div');
    this.outsideBarElement.className = 'outside-beast-bar';
    this.outsideBarElement.style.cssText = `
      position: fixed;
      bottom: 80px;
      left: 0;
      width: 100%;
      height: 80px;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 10px;
      background-color: rgba(246, 242, 233, 0.95);
      border-top: 1px solid #594A41;
      box-shadow: 0 -2px 5px rgba(0, 0, 0, 0.1);
      z-index: 1000;
    `;
    document.body.appendChild(this.outsideBarElement);
    
    console.log('野兽数据栏已初始化:', this.insideBarElement, this.outsideBarElement);
  }

  /**
   * 渲染野兽数据栏
   */
  public render(): void {
    console.log('BeastBarRenderer.render() 被调用');
    console.log('场内野兽数量:', this.gameState.insideBeasts?.length || 0);
    console.log('场外野兽数量:', this.gameState.outsideBeasts?.length || 0);
    
    this.renderInsideBeasts();
    this.renderOutsideBeasts();
  }

  /**
   * 渲染场内野兽
   */
  private renderInsideBeasts(): void {
    if (!this.insideBarElement) return;
    
    // 清空内容
    this.insideBarElement.innerHTML = '';

    const insideBeasts = this.gameState.insideBeasts || [];
    
    if (insideBeasts.length === 0) {
      this.insideBarElement.innerHTML = '<div class="empty-message">场内没有野兽</div>';
      return;
    }

    // 创建场内野兽列表
    const beastList = document.createElement('div');
    beastList.className = 'beast-list';
    beastList.style.cssText = `
      display: flex;
      align-items: center;
      gap: 20px;
      width: 100%;
      overflow-x: auto;
      padding: 0 10px;
    `;

    // 渲染每个场内野兽
    insideBeasts.forEach((beast: Beast) => {
      const beastElement = this.createBeastElement(beast, true);
      beastList.appendChild(beastElement);
    });

    this.insideBarElement.appendChild(beastList);
  }

  /**
   * 渲染场外野兽
   */
  private renderOutsideBeasts(): void {
    if (!this.outsideBarElement) return;
    
    // 清空内容
    this.outsideBarElement.innerHTML = '';

    const outsideBeasts = this.gameState.outsideBeasts || [];
    
    if (outsideBeasts.length === 0) {
      this.outsideBarElement.innerHTML = '<div class="empty-message">场外没有野兽</div>';
      return;
    }

    // 创建场外野兽列表
    const beastList = document.createElement('div');
    beastList.className = 'beast-list';
    beastList.style.cssText = `
      display: flex;
      align-items: center;
      gap: 20px;
      width: 100%;
      overflow-x: auto;
      padding: 0 10px;
    `;

    // 渲染每个场外野兽
    outsideBeasts.forEach((beast: Beast) => {
      const beastElement = this.createBeastElement(beast, false);
      beastList.appendChild(beastElement);
    });

    this.outsideBarElement.appendChild(beastList);
  }

  /**
   * 创建野兽元素
   * @param beast 野兽对象
   * @param isInside 是否是场内野兽
   * @returns 野兽HTML元素
   */
  private createBeastElement(beast: Beast, isInside: boolean): HTMLElement {
    const beastElement = document.createElement('div');
    beastElement.className = 'beast-card';
    beastElement.style.cssText = `
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 5px;
      background-color: #F6F2E9;
      border: 1px solid #594A41;
      border-radius: 8px;
      min-width: 80px;
      cursor: pointer;
      transition: transform 0.2s;
    `;

    // 添加点击效果
    beastElement.addEventListener('mousedown', () => {
      beastElement.style.transform = 'scale(0.95)';
    });
    
    beastElement.addEventListener('mouseup', () => {
      beastElement.style.transform = 'scale(1)';
    });

    // 添加点击事件
    beastElement.addEventListener('click', () => {
      if (isInside) {
        // 显示野兽详细信息
        this.showBeastDetails(beast);
      } else {
        // 野兽入场
        this.beastEnter(beast);
      }
    });

    // 野兽头像
    const avatar = document.createElement('div');
    avatar.className = 'beast-avatar';
    avatar.style.cssText = `
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background-color: #AEC3B0;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 5px;
      font-weight: bold;
      color: #594A41;
    `;
    avatar.textContent = this.getBeastInitial(beast.type);

    // 野兽名称
    const name = document.createElement('div');
    name.className = 'beast-name';
    name.style.cssText = `
      font-size: 12px;
      color: #594A41;
      margin-bottom: 2px;
      text-align: center;
    `;
    name.textContent = this.getBeastName(beast.type);

    // 如果是场内野兽，显示详细数据
    if (isInside) {
      // 饱腹感
      const satiety = document.createElement('div');
      satiety.className = 'beast-satiety';
      satiety.style.cssText = `
        font-size: 10px;
        color: #594A41;
        display: flex;
        align-items: center;
        gap: 2px;
      `;
      const satietyIcon = document.createElement('span');
      satietyIcon.textContent = '🍽️';
      satietyIcon.style.fontSize = '10px';
      
      const satietyValue = document.createElement('span');
      satietyValue.textContent = '50%'; // 假设值，需要替换为实际数据
      
      satiety.appendChild(satietyIcon);
      satiety.appendChild(satietyValue);

      // 好感度
      const mood = document.createElement('div');
      mood.className = 'beast-mood';
      mood.style.cssText = `
        font-size: 10px;
        color: #594A41;
        display: flex;
        align-items: center;
        gap: 2px;
      `;
      const moodIcon = document.createElement('span');
      moodIcon.textContent = '❤️';
      moodIcon.style.fontSize = '10px';
      
      const moodValue = document.createElement('span');
      moodValue.textContent = '30%'; // 假设值，需要替换为实际数据
      
      mood.appendChild(moodIcon);
      mood.appendChild(moodValue);

      // 怒气值
      const anger = document.createElement('div');
      anger.className = 'beast-anger';
      anger.style.cssText = `
        font-size: 10px;
        color: #594A41;
        display: flex;
        align-items: center;
        gap: 2px;
      `;
      const angerIcon = document.createElement('span');
      angerIcon.textContent = '😠';
      angerIcon.style.fontSize = '10px';
      
      const angerValue = document.createElement('span');
      angerValue.textContent = '20%'; // 假设值，需要替换为实际数据
      
      anger.appendChild(angerIcon);
      anger.appendChild(angerValue);

      beastElement.appendChild(avatar);
      beastElement.appendChild(name);
      beastElement.appendChild(satiety);
      beastElement.appendChild(mood);
      beastElement.appendChild(anger);
    } else {
      // 场外野兽只显示头像和名称
      beastElement.appendChild(avatar);
      beastElement.appendChild(name);
      
      // 添加入场提示
      const enterHint = document.createElement('div');
      enterHint.className = 'enter-hint';
      enterHint.style.cssText = `
        font-size: 10px;
        color: #6A8D73;
        margin-top: 2px;
      `;
      enterHint.textContent = '点击入场';
      beastElement.appendChild(enterHint);
    }

    return beastElement;
  }

  /**
   * 获取野兽名称的首字母作为头像
   * @param type 野兽类型
   * @returns 首字母
   */
  private getBeastInitial(type: BeastType): string {
    const name = this.getBeastName(type);
    return name.charAt(0);
  }

  /**
   * 获取野兽中文名称
   * @param type 野兽类型
   * @returns 野兽名称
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
      case BeastType.ANCIENT_BULL:
        return '远古公牛';
      case BeastType.MOON_DEER:
        return '月光鹿';
      case BeastType.FIRE_BIRD:
        return '火鸟王';
      case BeastType.DRAGON:
        return '古龙';
      case BeastType.TREE_SPIRIT:
        return '魔树精';
      // 兼容旧定义
      case BeastType.WOLF:
        return '狼';
      case BeastType.BEAR:
        return '熊';
      case BeastType.SPIDER:
        return '蜘蛛';
      case BeastType.SNAKE:
        return '蛇';
      default:
        return '未知';
    }
  }

  /**
   * 显示野兽详细信息
   * @param beast 野兽对象
   */
  private showBeastDetails(beast: Beast): void {
    // 创建详细信息弹窗
    const modal = document.createElement('div');
    modal.className = 'beast-details-modal';
    modal.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background-color: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 100;
    `;

    // 创建弹窗内容
    const content = document.createElement('div');
    content.className = 'modal-content';
    content.style.cssText = `
      background-color: #F6F2E9;
      padding: 20px;
      border-radius: 10px;
      max-width: 300px;
      width: 80%;
      box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
    `;

    // 野兽标题
    const title = document.createElement('h3');
    title.style.cssText = `
      margin: 0 0 10px 0;
      color: #594A41;
      font-size: 18px;
      text-align: center;
      border-bottom: 1px solid #AEC3B0;
      padding-bottom: 10px;
    `;
    title.textContent = `${this.getBeastName(beast.type)} (等级 ${beast.level})`;

    // 野兽属性列表
    const statsList = document.createElement('ul');
    statsList.style.cssText = `
      list-style: none;
      padding: 0;
      margin: 0;
    `;

    // 添加各项属性
    const stats = [
      { name: '生命值', value: `${beast.stats.health}/${beast.stats.maxHealth}` },
      { name: '攻击力', value: beast.stats.attack?.toString() || '0' },
      { name: '防御力', value: beast.stats.defense?.toString() || '0' },
      { name: '饱腹感', value: '50%' },  // 假设值，需替换为实际数据
      { name: '好感度', value: '30%' },  // 假设值，需替换为实际数据
      { name: '怒气值', value: '20%' }   // 假设值，需替换为实际数据
    ];

    stats.forEach(stat => {
      const item = document.createElement('li');
      item.style.cssText = `
        margin-bottom: 8px;
        display: flex;
        justify-content: space-between;
      `;
      
      const name = document.createElement('span');
      name.textContent = stat.name;
      name.style.fontWeight = 'bold';
      
      const value = document.createElement('span');
      value.textContent = stat.value;
      
      item.appendChild(name);
      item.appendChild(value);
      statsList.appendChild(item);
    });

    // 关闭按钮
    const closeButton = document.createElement('button');
    closeButton.textContent = '关闭';
    closeButton.style.cssText = `
      background-color: #6A8D73;
      color: white;
      border: none;
      padding: 8px 16px;
      border-radius: 5px;
      cursor: pointer;
      margin-top: 15px;
      width: 100%;
      font-weight: bold;
    `;
    closeButton.addEventListener('click', () => {
      document.body.removeChild(modal);
    });

    // 组装弹窗
    content.appendChild(title);
    content.appendChild(statsList);
    content.appendChild(closeButton);
    modal.appendChild(content);
    document.body.appendChild(modal);

    // 点击弹窗外部关闭
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        document.body.removeChild(modal);
      }
    });
  }

  /**
   * 野兽入场逻辑
   * @param beast 野兽对象
   */
  private beastEnter(beast: Beast): void {
    // 从场外移动到场内
    const outsideBeasts = this.gameState.outsideBeasts || [];
    const index = outsideBeasts.findIndex(b => b.id === beast.id);
    
    if (index !== -1) {
      const insideBeasts = this.gameState.insideBeasts || [];
      
      // 将野兽从场外移动到场内
      outsideBeasts.splice(index, 1);
      insideBeasts.push(beast);
      
      // 更新游戏状态
      this.gameState.outsideBeasts = outsideBeasts;
      this.gameState.insideBeasts = insideBeasts;
      
      // 触发野兽入场事件
      this.eventSystem.emit(BattleEvents.BEAST_ENTERED, { beast });
      
      // 重新渲染
      this.render();
    }
  }
} 