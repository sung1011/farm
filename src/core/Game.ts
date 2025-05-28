import { GameState } from './GameState';
import { GameStore } from './GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { FarmEvents } from '../constants/EventConstants';
import { FarmSystem } from '../systems/FarmSystem';
import { BeastSpawnSystem } from '../systems/BeastSpawnSystem';
import { BeastSystem } from '../systems/BeastSystem';
import { BeastCombatSystem } from '../systems/BeastCombatSystem';
import { UIManager } from '../ui/UIManager';
import { ResourceManager } from '../managers/ResourceManager';
import { EntityManager } from '../managers/EntityManager';
import { MessageManager } from '../managers/MessageManager';
import { FarmRenderer } from '../renderers/FarmRenderer';
import { TopBarRenderer } from '../renderers/TopBarRenderer';
import { SkillBarRenderer } from '../renderers/SkillBarRenderer';
import { BottomNavRenderer } from '../renderers/BottomNavRenderer';
import { SidePanelRenderer } from '../renderers/SidePanelRenderer';
import { HealingSystem } from '../systems/HealingSystem';
import { HealingSkillSlotsRenderer } from '../renderers/HealingSkillSlotsRenderer';
import { HealingPanelRenderer } from '../renderers/HealingPanelRenderer';
import { TooltipRenderer } from '../renderers/TooltipRenderer';
import { EffectsRenderer } from '../renderers/EffectsRenderer';
import { BeastBarRenderer } from '../renderers/BeastBarRenderer';
import { PetRenderer } from '../renderers/PetRenderer';
import { AttackRangeRenderer } from '../renderers/AttackRangeRenderer';
import { GameConfig } from './GameConfig';
import { BattleEvents } from '../constants/EventConstants';
import { PetType } from '../constants/GameConstants';

/**
 * 游戏核心类
 * 负责初始化和协调所有游戏系统
 */
export class Game {
  // 核心系统
  private gameState: GameState;
  private gameStore: GameStore;
  private eventSystem: EventSystem;
  private gameConfig: GameConfig;

  // 游戏系统
  private farmSystem: FarmSystem;
  private beastSpawnSystem: BeastSpawnSystem;
  private beastSystem: BeastSystem;
  private beastCombatSystem: BeastCombatSystem;
  private healingSystem: HealingSystem;
  private uiManager: UIManager;

  // 管理器
  private resourceManager: ResourceManager;
  private entityManager: EntityManager;
  private messageManager: MessageManager;

  // 渲染器
  private farmRenderer: FarmRenderer;
  private topBarRenderer: TopBarRenderer;
  private skillBarRenderer: SkillBarRenderer;
  private bottomNavRenderer: BottomNavRenderer;
  private sidePanelRenderer: SidePanelRenderer;
  private tooltipRenderer: TooltipRenderer;
  private effectsRenderer: EffectsRenderer;
  private beastBarRenderer: BeastBarRenderer;
  private petRenderer: PetRenderer;
  private attackRangeRenderer: AttackRangeRenderer;
  private healingSkillSlotsRenderer: HealingSkillSlotsRenderer;
  private healingPanelRenderer: HealingPanelRenderer;

  constructor() {
    console.log('初始化游戏核心组件...');

    // 初始化核心系统
    this.eventSystem = new EventSystem();

    // 初始化游戏配置
    this.gameConfig = new GameConfig();

    // 初始化游戏状态，传入配置
    this.gameState = new GameState(this.eventSystem, this.gameConfig);
    this.gameStore = new GameStore(this.gameState, this.eventSystem);

    // 初始化渲染器
    this.farmRenderer = new FarmRenderer(this.gameStore, this.eventSystem);
    this.topBarRenderer = new TopBarRenderer(this.gameStore, this.eventSystem);
    this.skillBarRenderer = new SkillBarRenderer(this.gameStore, this.eventSystem);
    this.bottomNavRenderer = new BottomNavRenderer(this.gameStore, this.eventSystem);
    this.sidePanelRenderer = new SidePanelRenderer(this.gameStore, this.eventSystem);
    this.tooltipRenderer = new TooltipRenderer();
    this.effectsRenderer = new EffectsRenderer();
    this.beastBarRenderer = new BeastBarRenderer(this.gameState, this.eventSystem);
    this.petRenderer = new PetRenderer(this.gameStore, this.eventSystem);
    this.attackRangeRenderer = new AttackRangeRenderer(this.gameState, this.eventSystem);
    this.healingSkillSlotsRenderer = new HealingSkillSlotsRenderer(this.eventSystem, this.gameState);
    this.healingPanelRenderer = new HealingPanelRenderer(this.eventSystem);

    // 初始化游戏系统
    this.farmSystem = new FarmSystem(this.eventSystem, this.gameState);
    this.beastSystem = new BeastSystem(this.gameState, this.eventSystem, this.gameStore);
    this.beastCombatSystem = new BeastCombatSystem(this.gameState, this.eventSystem, this.gameStore, 1); // 默认选择1个最近的目标
    this.beastSpawnSystem = new BeastSpawnSystem(this.gameState, this.eventSystem, 10, 5, this.beastSystem); // 每10秒生成一个野兽，最多5个场外野兽
    this.healingSystem = new HealingSystem(this.eventSystem, this.gameState);
    this.uiManager = new UIManager(this.gameState, this.farmRenderer, this.eventSystem, this.topBarRenderer);

    // 初始化管理器
    this.resourceManager = new ResourceManager();
    this.entityManager = new EntityManager(this.gameStore, this.eventSystem);
    this.messageManager = new MessageManager(this.eventSystem);

    // 注册事件处理器
    this.setupEventHandlers();

    console.log('游戏核心组件初始化完成');
  }

  /**
   * 启动游戏
   */
  start(): void {
    console.log('启动游戏...');

    // 设置魔力恢复定时器
    // 根据配置的每秒恢复速率计算恢复间隔
    // 公式: 1000毫秒 / (每秒恢复值 / 每次恢复的量)
    // 这里每次恢复1点，所以直接用1000除以每秒恢复率即可
    const manaRegenInterval = 1000 / (this.gameConfig.magicRegenRate / 60);
    setInterval(() => {
      if (this.gameState.mana < this.gameState.maxMana) {
        this.gameState.updateMana(1);
        // 通知状态已更改
        this.gameState.notifyStateChanged();

        this.uiManager.updateUI();

        // 更新魔力相关渲染器
        this.skillBarRenderer.update();
      }
    }, manaRegenInterval);

    // 预加载资源
    this.resourceManager.preloadGameResources(
      (percent) => console.log(`资源加载进度: ${percent.toFixed(0)}%`),
      () => console.log('资源加载完成')
    );

    // 将游戏实例挂载到全局变量，方便调试
    (window as any).game = {
      state: this.gameState,
      store: this.gameStore,
      ui: this.uiManager,
      events: this.eventSystem,
      farm: this.farmSystem,
      beast: this.beastSystem,
      beastCombat: this.beastCombatSystem,
      healing: this.healingSystem,
      resources: this.resourceManager,
      entities: this.entityManager,
      messages: this.messageManager,
      render: {
        farm: this.farmRenderer,
        topBar: this.topBarRenderer,
        skillBar: this.skillBarRenderer,
        bottomNav: this.bottomNavRenderer,
        sidePanel: this.sidePanelRenderer,
        beastBar: this.beastBarRenderer,
        pet: this.petRenderer,
        attackRange: this.attackRangeRenderer,
        healingSlots: this.healingSkillSlotsRenderer,
        healingPanel: this.healingPanelRenderer
      }
    };

    // 启动游戏主循环
    this.startGameLoop();

    // 确保所有UI渲染器强制渲染一次
    console.log('强制渲染所有UI组件...');
    this.farmRenderer.forceRender();
    this.topBarRenderer.forceRender();
    this.skillBarRenderer.forceRender();
    this.bottomNavRenderer.forceRender();
    this.sidePanelRenderer.forceRender();
    this.petRenderer.forceRender();
    this.healingSkillSlotsRenderer.forceRender();

    // 确保野兽数据栏被渲染，并且添加了延迟执行，确保在DOM完全加载后渲染
    console.log('强制渲染野兽数据栏...');
    setTimeout(() => {
      console.log('延迟执行野兽数据栏渲染...');
      this.beastBarRenderer.render();
    }, 1000);

    // 发送游戏初始化完成事件
    this.eventSystem.emit(GameEvents.GAME_INITIALIZED, null);

    console.log('游戏启动完成');
  }

  /**
   * 启动游戏主循环
   * 使用requestAnimationFrame实现游戏循环
   */
  private startGameLoop(): void {
    let lastTime = performance.now();

    const gameLoop = (currentTime: number) => {
      // 计算时间增量（毫秒）
      const deltaTime = currentTime - lastTime;
      lastTime = currentTime;

      // 更新农场系统
      this.farmSystem.update(deltaTime);

      // 更新野兽生成系统
      this.beastSpawnSystem.update(deltaTime);

      // 更新野兽战斗系统
      this.beastCombatSystem.update(deltaTime);

      // 更新治疗系统
      this.healingSystem.update(deltaTime / 1000); // 转换为秒

      // 继续下一帧
      requestAnimationFrame(gameLoop);
    };

    // 启动游戏循环
    requestAnimationFrame(gameLoop);
  }

  /**
   * 设置事件处理器
   */
  private setupEventHandlers(): void {
    console.log('设置事件处理器...');

    // 注册地块点击事件处理
    this.eventSystem.on(GameEvents.TILE_CLICKED, (data: { index: number }) => {
      console.log(`地块点击事件: ${data.index}`);
      this.farmSystem.handleTileClick(data.index);
    });

    // 处理种子获取事件
    this.eventSystem.on(GameEvents.SEED_OBTAINED, (data: { seeds: number }) => {
      console.log(`获得了${data.seeds}个种子`);
      // 更新UI - 种子数量已在GameState中更新
      this.uiManager.updateUI();
      this.topBarRenderer.update();
    });



    // 处理资源更新事件（包括显示消息）
    this.eventSystem.on(FarmEvents.RESOURCE_UPDATED, (data: any) => {
      if (data && data.ui && data.ui.type === 'message' && data.ui.message) {
        // 显示消息 - 现在由MessageManager处理
        // this.tooltipRenderer.showMessage(data.ui.message);
      }
      // 更新UI
      this.uiManager.updateUI();
      this.topBarRenderer.update();
    });

    // 处理物品掉落事件
    this.eventSystem.on(FarmEvents.ITEM_COLLECTED, (data: any) => {
      if (data && data.item) {
        const { type, amount, tileIndex } = data.item;

        // 找到对应的地块元素
        const plotElements = document.querySelectorAll('.plot');
        if (plotElements && plotElements.length > tileIndex) {
          const plotElement = plotElements[tileIndex] as HTMLElement;

          // 根据物品类型显示不同效果
          switch (type) {
            case 'seed':
              this.effectsRenderer.showEffect(plotElement, `+${amount} 种子`, '#4CAF50', 'item-effect');
              this.eventSystem.emit('message:show', {
                type: 'success',
                content: `获得了${amount}个种子`
              });
              break;

            case 'bomb':
              this.effectsRenderer.showEffect(plotElement, '炸弹', '#FF5722', 'item-effect');
              this.eventSystem.emit('message:show', {
                type: 'info',
                content: `获得了炸弹`
              });
              break;
          }
        }

        // 更新UI
        this.uiManager.updateUI();
        this.topBarRenderer.update();
      }
    });

    // 处理农民分配事件
    this.eventSystem.on(GameEvents.FARMER_ASSIGNED, (data: { farmerId: string, tileIndex: number, duration: number }) => {
      // 农民已在GameState中被分配，只需更新UI
      this.uiManager.updateUI();
      this.topBarRenderer.update();
    });

    // 处理农民完成工作事件
    this.eventSystem.on(GameEvents.FARMER_FINISHED, () => {
      // 农民状态已在GameState中更新，只需更新UI
      this.uiManager.updateUI();
      this.topBarRenderer.update();
    });

    // 处理作物收获事件
    this.eventSystem.on(GameEvents.CROP_HARVESTED, (data: { tileIndex: number, quality: number }) => {
      // 金币增加和地块状态更新已在GameState中处理，只需更新UI
      this.uiManager.updateUI();
      this.topBarRenderer.update();
      this.sidePanelRenderer.update();
    });

    // 处理技能使用事件
    this.eventSystem.on(GameEvents.SKILL_USED, (data: { skillIndex: number }) => {
      console.log(`技能使用事件: ${data.skillIndex}`);
      // 魔力消耗已在SkillBarRenderer中处理，这里可以添加其他逻辑
    });

    // 处理炸弹爆炸事件
    this.eventSystem.on(FarmEvents.BOMB_EXPLODED, (data: any) => {
      console.log('收到炸弹爆炸事件', data);

      if (data && data.bombExplosion) {
        const { centerTileIndex, affectedTiles } = data.bombExplosion;

        // 找到对应的地块元素
        const plotElements = document.querySelectorAll('.plot');
        console.log('获取到地块元素', plotElements.length, '个，中心索引为', centerTileIndex);

        if (plotElements && plotElements.length > centerTileIndex) {
          // 处理中心爆炸点
          const centerElement = plotElements[centerTileIndex] as HTMLElement;
          console.log('处理中心爆炸点', centerElement);
          this.effectsRenderer.showBigExplosion(centerElement);

          // 处理受影响的周围地块
          affectedTiles.forEach((tileInfo: { index: number, wasWeed: boolean }) => {
            if (tileInfo.index !== centerTileIndex && tileInfo.index < plotElements.length) {
              console.log('处理波及地块', tileInfo.index);
              const element = plotElements[tileInfo.index] as HTMLElement;
              this.effectsRenderer.showSmallExplosion(element);
            }
          });

          // 播放爆炸音效 (如果有音效系统)
          // this.soundManager.playSound('explosion');

          // 添加全局震动效果
          document.body.classList.add('shake');
          setTimeout(() => {
            document.body.classList.remove('shake');
          }, 1000);

          // 显示消息
          this.eventSystem.emit('message:show', {
            type: 'warning',
            content: '轰隆隆！炸弹爆炸了！'
          });
        } else {
          console.error('无法找到中心爆炸点地块元素', centerTileIndex, plotElements.length);
        }

        // 更新UI
        this.uiManager.updateUI();
      } else {
        console.error('炸弹爆炸事件数据无效', data);
      }
    });

    // 从存储转发状态更改事件到事件系统
    this.gameStore.subscribe('state:updated', (data) => {
      this.eventSystem.emit(GameEvents.STATE_UPDATED, data);
    });

    // 处理野兽生成事件
    this.eventSystem.on(BattleEvents.BEAST_SPAWNED, (data: { beast: any }) => {
      console.log('野兽生成事件触发:', data);
      // 确保渲染野兽数据栏
      this.beastBarRenderer.render();
    });

    // 处理野兽入场事件
    this.eventSystem.on(BattleEvents.BEAST_ENTERED, (data: { beast: any }) => {
      console.log('Game: 野兽入场事件触发:', data);

      // 注意：不再在这里调用placeBeastOnFarm方法，避免重复放置野兽
      // 由BeastSystem负责处理野兽放置逻辑

      // 确保渲染野兽数据栏
      this.beastBarRenderer.render();
    });

    // 处理野兽放置需求事件
    this.eventSystem.on(BattleEvents.BEAST_PLACEMENT_NEEDED, (data: { beasts: any[] }) => {
      console.log('Game: 野兽放置需求事件触发:', data);
    });

    // 处理野兽攻击事件
    this.eventSystem.on('battle:beast_attack_executed', (data: { beast: any, targetIndex: number, damage: number, effect?: string, attackType: string }) => {
      console.log('Game: 野兽攻击事件触发:', data);

      // 找到对应的地块元素
      const plotElements = document.querySelectorAll('.plot');
      if (plotElements && plotElements.length > data.targetIndex) {
        const plotElement = plotElements[data.targetIndex] as HTMLElement;

        // 根据攻击类型显示不同效果
        switch (data.attackType) {
          case 'normal':
            // 普通攻击效果
            this.effectsRenderer.showEffect(plotElement, `-${data.damage}`, '#ff4444', 'attack-effect');
            break;
          case 'skill1':
            // 技能1效果 (2倍普攻)
            this.effectsRenderer.showEffect(plotElement, `-${data.damage} 技能1`, '#ff8800', 'skill-effect');
            break;
          case 'skill2':
            // 技能2效果 (3倍普攻)
            this.effectsRenderer.showEffect(plotElement, `-${data.damage} 技能2`, '#ff0000', 'skill-effect');
            break;
        }
      }
    });

    // 处理野兽目标选择事件
    this.eventSystem.on('battle:target_selected', (data: { targetIndex: number, beastType: string }) => {
      console.log('Game: 野兽目标选择事件触发:', data);

      // 找到对应的地块元素
      const plotElements = document.querySelectorAll('.plot');
      if (plotElements && plotElements.length > data.targetIndex) {
        const plotElement = plotElements[data.targetIndex] as HTMLElement;

        // 显示目标选择效果
        this.effectsRenderer.showTargetSelectedEffect(plotElement, data.beastType);
      }
    });

    // 处理野兽被收服事件
    this.eventSystem.on('beast:tamed', (data: { beast: any }) => {
      console.log('Game: 野兽被收服事件触发:', data);

      // 将野兽转化为宠物
      this.convertBeastToPet(data.beast);

      // 显示收服成功消息
      this.eventSystem.emit('message:show', {
        type: 'success',
        content: `成功收服了${this.getBeastName(data.beast.type)}！`
      });

      // 播放收服成功音效（如果有音效系统）
      // this.soundManager.playSound('tamed');

      // 添加收服成功特效
      const mainContent = document.querySelector('.main-content');
      if (mainContent) {
        // 创建特效容器
        const effectContainer = document.createElement('div');
        effectContainer.className = 'tamed-effect';
        effectContainer.style.cssText = `
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          pointer-events: none;
        `;

        // 创建特效内容
        const effectContent = document.createElement('div');
        effectContent.style.cssText = `
          font-size: 32px;
          color: #FF69B4;
          text-shadow: 0 0 10px #fff, 0 0 20px #fff, 0 0 30px #FF69B4;
          animation: scale-up 1s ease-out forwards;
        `;
        effectContent.textContent = '收服成功！';

        // 添加动画样式
        const style = document.createElement('style');
        style.textContent = `
          @keyframes scale-up {
            0% { transform: scale(0.5); opacity: 0; }
            50% { transform: scale(1.2); opacity: 1; }
            100% { transform: scale(1); opacity: 0; }
          }
        `;
        document.head.appendChild(style);

        // 组装特效
        effectContainer.appendChild(effectContent);
        mainContent.appendChild(effectContainer);

        // 2秒后移除特效
        setTimeout(() => {
          if (mainContent.contains(effectContainer)) {
            mainContent.removeChild(effectContainer);
          }
        }, 2000);
      }

      // 更新UI
      this.beastBarRenderer.render();
    });

    // 处理饱腹感更新事件
    this.eventSystem.on('beast:satiety_updated', (data: { beastId: string, satiety: number }) => {
      // 更新UI
      this.beastBarRenderer.render();
    });

    // 处理好感度更新事件
    this.eventSystem.on('beast:likability_updated', (data: { beastId: string, likability: number }) => {
      // 更新UI
      this.beastBarRenderer.render();
    });

    // 处理治疗系统事件
    this.eventSystem.on(GameEvents.HEALING_SKILL_USED, (data: { skillId: number, targetTileIndex: number, manaCost: number }) => {
      console.log(`治疗技能使用: 技能${data.skillId}, 目标地块${data.targetTileIndex}, 消耗魔法${data.manaCost}%`);

      // 更新治疗技能槽位显示
      this.healingSkillSlotsRenderer.updateSkillSlots(this.healingSystem.getSkillSlots());
    });

    this.eventSystem.on(GameEvents.MANA_UPDATED, (data: { mana: number, maxMana: number }) => {
    //   console.log(`魔法值更新: ${data.mana}/${data.maxMana}`);

      // 更新治疗技能槽位显示
      this.healingSkillSlotsRenderer.updateSkillSlots(this.healingSystem.getSkillSlots());
    });

    this.eventSystem.on(GameEvents.SKILL_COOLDOWN_UPDATED, (data: { skills: any[] }) => {
      // 更新治疗技能槽位显示
      this.healingSkillSlotsRenderer.updateSkillSlots(this.healingSystem.getSkillSlots());
    });

    this.eventSystem.on(GameEvents.TARGET_SELECTION_MODE, (data: { slotIndex: number, targetType: string }) => {
      console.log(`进入目标选择模式: 槽位${data.slotIndex}, 目标类型${data.targetType}`);
      // 可以在这里添加视觉提示，比如高亮可选择的目标
    });

    this.eventSystem.on(GameEvents.HEALING_EFFECT_APPLIED, (data: { skillId: number, targetTileIndex: number, effect: string }) => {
      console.log(`治疗效果应用: 技能${data.skillId}, 目标地块${data.targetTileIndex}, 效果${data.effect}`);

      // 显示治疗效果
      const plotElements = document.querySelectorAll('.plot');
      if (plotElements && plotElements.length > data.targetTileIndex) {
        const plotElement = plotElements[data.targetTileIndex] as HTMLElement;
        this.effectsRenderer.showEffect(plotElement, '治疗', '#4CAF50', 'healing-effect');
      }

      // 更新UI
      this.uiManager.updateUI();
    });

    // 处理页面切换事件，更新治疗面板显示
    this.eventSystem.on(GameEvents.GAME_MODE_CHANGED, (data: { mode: string }) => {
      if (data.mode === 'rescue') {
        // 切换到治疗页面时，更新治疗面板数据
        this.healingPanelRenderer.update(
          this.healingSystem.getSkillSlots(),
          this.healingSystem.getState().skills
        );
      }
    });

    // 处理宠物获得事件
    this.eventSystem.on('pet:obtained', (data: { pet: any, source: string, beastType?: string }) => {
      console.log('Game: 宠物获得事件触发:', data);

      // 显示宠物获得消息
      let message = '';
      if (data.source === 'tamed' && data.beastType) {
        message = `成功将${this.getBeastName(data.beastType)}转化为宠物：${data.pet.name}！`;
      } else {
        message = `获得了新宠物：${data.pet.name}！`;
      }

      this.eventSystem.emit('message:show', {
        type: 'success',
        content: message
      });

      // 更新宠物UI
      this.petRenderer.render();
    });

    console.log('事件处理器设置完成');
  }

  /**
   * 获取游戏存储
   */
  getStore(): GameStore {
    return this.gameStore;
  }

  /**
   * 获取事件系统
   * @returns EventSystem 事件系统实例
   */
  getEventSystem(): EventSystem {
    return this.eventSystem;
  }

  /**
   * 获取野兽中文名称
   * @param type 野兽类型
   * @returns 野兽名称
   */
  private getBeastName(type: string): string {
    switch (type) {
      case 'rat':
        return '田鼠';
      case 'boar':
        return '野猪';
      case 'fox':
        return '狐狸';
      case 'rabbit':
        return '野兔';
      case 'chicken':
        return '山鸡';
      case 'wildcat':
      case 'wild_cat':
        return '草原猫';
      case 'waterbird':
      case 'water_bird':
        return '水鸟';
      case 'scorpion':
        return '蝎子';
      case 'goat':
        return '山羊';
      case 'spider':
        return '蜘蛛';
      case 'bat':
        return '蝙蝠';
      case 'bearking':
      case 'bear_king':
        return '熊王';
      case 'ghostowl':
      case 'ghost_owl':
        return '幽灵猫头鹰';
      case 'squirrelpack':
      case 'squirrel_pack':
        return '松鼠群';
      case 'ancientturtle':
      case 'ancient_turtle':
        return '远古乌龟';
      case 'peacock':
        return '孔雀';
      case 'wolf':
        return '狼';
      case 'bear':
        return '熊';
      case 'snake':
        return '蛇';
      case 'ancientbull':
      case 'ancient_bull':
        return '远古公牛';
      case 'moondeer':
      case 'moon_deer':
        return '月光鹿';
      case 'firebird':
      case 'fire_bird':
        return '火鸟王';
      case 'dragon':
        return '古龙';
      case 'treespirit':
      case 'tree_spirit':
        return '魔树精';
      default:
        return '未知野兽';
    }
  }

  /**
   * 将野兽转化为宠物
   * 根据野兽类型创建对应的宠物
   * @param beast 被收服的野兽
   */
  private convertBeastToPet(beast: any): void {
    console.log(`Game: 开始将野兽 ${beast.id} (${beast.type}) 转化为宠物...`);

    // 根据野兽类型确定宠物类型
    const petType = this.getBeastToPetType(beast.type);

    if (!petType) {
      console.error(`Game: 无法将野兽类型 ${beast.type} 转化为宠物类型`);
      return;
    }

    console.log(`Game: 野兽类型 ${beast.type} 对应的宠物类型为 ${petType}`);

    // 确保从地块中移除野兽引用
    if (this.beastSystem) {
      this.beastSystem.removeBeastFromTile(beast);
      console.log(`Game: 已从农场地块中移除野兽 ${beast.id}`);
    } else {
      console.warn(`Game: 无法从农场地块中移除野兽，beastSystem不存在`);

      // 如果beastSystem不存在，尝试手动从地块中移除野兽引用
      const tile = this.gameState.tiles.find(t => t.beast && t.beast.id === beast.id);
      if (tile) {
        tile.beast = null;
        this.gameState.updateTile(tile.index, tile);
        console.log(`Game: 已手动从地块 ${tile.index} 中移除野兽 ${beast.id}`);
      }
    }

    // 添加宠物到玩家的宠物列表
    if (this.gameState.player) {
      try {
        // 检查玩家的宠物列表
        console.log(`Game: 玩家当前拥有 ${this.gameState.player.pets.length} 只宠物`);

        // 添加宠物
        const pet = this.gameState.player.addPet(petType as any);
        console.log(`Game: 野兽 ${beast.id} (${beast.type}) 被成功转化为宠物 ${pet.id} (${pet.type})`);
        console.log(`Game: 宠物详情: ${pet.getDescription()}`);
        console.log(`Game: 玩家现在拥有 ${this.gameState.player.pets.length} 只宠物`);

        // 触发宠物获得事件
        this.eventSystem.emit('pet:obtained', {
          pet: pet,
          source: 'tamed',
          beastType: beast.type
        });

        // 确保玩家状态更新
        this.gameState.notifyStateChanged();
      } catch (error) {
        console.error(`Game: 添加宠物时发生错误:`, error);
      }
    } else {
      console.error('Game: 无法添加宠物，玩家对象不存在');
    }
  }

  /**
   * 获取野兽类型对应的宠物类型
   * @param beastType 野兽类型
   * @returns 对应的宠物类型
   */
  private getBeastToPetType(beastType: string): string | null {
    // 野兽类型到宠物类型的映射
    const beastToPetMap: Record<string, string> = {
      // 基础野兽
      'rat': 'diligentDog',           // 田鼠 -> 勤劳小狗
      'rabbit': 'gardenerRabbit',     // 野兔 -> 园丁兔子
      'waterbird': 'weatherDuck',     // 水鸟 -> 天气鸭
      'water_bird': 'weatherDuck',
      'wildcat': 'fertilizerCat',     // 草原猫 -> 肥料猫
      'wild_cat': 'fertilizerCat',
      'bat': 'waterMouse',            // 蝙蝠 -> 水桶鼠
      'squirrelpack': 'seedSquirrel', // 松鼠群 -> 种子松鼠
      'squirrel_pack': 'seedSquirrel',
      'chicken': 'guardianBird',      // 山鸡 -> 看护鸟
      'bear': 'basketBear',           // 熊 -> 果篮熊
      'spider': 'soilWorm',           // 蜘蛛 -> 土壤蚯蚓
      'scorpion': 'compassBee',       // 蝎子 -> 指南针蜜蜂
      'fox': 'archerFox',             // 狐狸 -> 弓箭狐狸
      'goat': 'shieldHedgehog',       // 山羊 -> 护盾刺猬
      'boar': 'battleRooster',        // 野猪 -> 战斗公鸡
      'wolf': 'alarmDog',             // 狼 -> 警报犬
      'snake': 'healingPigeon',       // 蛇 -> 治疗鸽子

      // 精英野兽
      'bearking': 'shieldHedgehog',   // 熊王 -> 护盾刺猬
      'bear_king': 'shieldHedgehog',
      'ghostowl': 'tacticalOwl',      // 幽灵猫头鹰 -> 战术猫头鹰
      'ghost_owl': 'tacticalOwl',
      'peacock': 'decorPeacock',      // 孔雀 -> 装饰孔雀
      'ancientturtle': 'shieldHedgehog', // 远古乌龟 -> 护盾刺猬
      'ancient_turtle': 'shieldHedgehog',

      // 传说野兽
      'ancientbull': 'farmGodCow',    // 远古公牛 -> 农神牛
      'ancient_bull': 'farmGodCow',
      'moondeer': 'harvestDeer',      // 月光鹿 -> 丰收鹿
      'moon_deer': 'harvestDeer',
      'firebird': 'waterGodWhale',    // 火鸟王 -> 水神鲸
      'fire_bird': 'waterGodWhale',
      'dragon': 'warGodTiger',        // 古龙 -> 战神虎
      'treespirit': 'earthGodPig',    // 魔树精 -> 大地神猪
      'tree_spirit': 'earthGodPig',

      // 确保所有BeastType枚举值都有映射
      'RAT': 'diligentDog',
      'BOAR': 'battleRooster',
      'FOX': 'archerFox',
      'RABBIT': 'gardenerRabbit',
      'CHICKEN': 'guardianBird',
      'WILD_CAT': 'fertilizerCat',
      'WATER_BIRD': 'weatherDuck',
      'SCORPION': 'compassBee',
      'GOAT': 'shieldHedgehog',
      'BAT': 'waterMouse',
      'BEAR_KING': 'shieldHedgehog',
      'GHOST_OWL': 'tacticalOwl',
      'SQUIRREL_PACK': 'seedSquirrel',
      'ANCIENT_TURTLE': 'shieldHedgehog',
      'PEACOCK': 'decorPeacock',
      'ANCIENT_BULL': 'farmGodCow',
      'MOON_DEER': 'harvestDeer',
      'FIRE_BIRD': 'waterGodWhale',
      'DRAGON': 'warGodTiger',
      'TREE_SPIRIT': 'earthGodPig',

      // 兼容BeastType枚举中的基础类型
      'WOLF': 'alarmDog',
      'BEAR': 'basketBear',
      'SPIDER': 'soilWorm',
      'SNAKE': 'healingPigeon'
    };

    // 如果找不到映射，使用默认宠物类型
    const result = beastToPetMap[beastType];
    if (!result) {
      console.warn(`未找到野兽类型 ${beastType} 的宠物映射，使用默认宠物类型 diligentDog`);
      return 'diligentDog'; // 默认使用勤劳小狗
    }

    return result;
  }
}