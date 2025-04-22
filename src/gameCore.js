import { Farm } from './farm.js'
import { Inventory } from './inventory.js'
import { Market } from "./market.js";
import { FirstAidBar } from "./firstAidBar.js"
import { TILE_TYPES, ITEM_ICONS } from "./constants.js";
import { TalentSystem } from './talent.js';
import { TutorialManager } from './tutorial.js';

// 导入拆分后的系统模块
import { FarmSystem } from './farmSystem.js';
import { InventorySystem } from './inventorySystem.js';
import { BattleSystem } from './battleSystem.js';
import { BeastSystem } from './beastSystem.js';
import { SkillSystem } from './skillSystem.js';
import { PetSystem } from './petSystem.js';
import { WorkerSystem } from './workerSystem.js';
import { AnimationSystem } from './animationSystem.js';
import { UISystem } from './uiSystem.js';
import { HelpSystem } from './helpSystem.js';

export class Game {
    constructor() {
        this.farm = new Farm();
        this.inventory = new Inventory();
        this.market = new Market();
        this.gold = 100;
        this.score = 0;
        this.workers = 5;  // 初始工人数量为2
        this.maxWorkers = 10;  // 最大工人数量为5
        this.busyWorkers = 0;  // 正在工作的工人数量
        this.workerCleaningTime = 1;
        this.workerReturnInterval = null;
        this.battleStartTime = 0;
        this.battleTimerInterval = null;
        this.beastActionInterval = null;
        this.firstAidBar = new FirstAidBar(this); // 添加急救栏实例
        this.talentSystem = new TalentSystem(this); // 添加天赋系统实例
        
        // 功能解锁状态
        this.featureUnlocks = {
            talent: true,  // 天赋功能解锁状态，默认开启
            season: true   // 赛季功能解锁状态，默认开启
        };
        
        this.skillSlots = [
            { name: '治疗', description: '恢复目标地块的生命值' },
            { name: '防御增益', description: '提高所有地块的防御力' },
            { name: '陷阱', description: '在目标地块设置陷阱' },
            { name: '群体治疗', description: '治疗目标地块及其周围地块' }
        ];
        
        // 战斗统计数据
        this.battleStats = {
            totalBeastDamage: 0,        // 野兽造成的总伤害
            totalPlayerDamage: 0,       // 玩家/地块造成的总伤害
            tileDamageByType: {},       // 按地块类型分类的伤害统计
            beastDamageByType: {},      // 按野兽类型分类的伤害统计
            totalHealing: 0,            // 总治疗量（如升级恢复血量）
            beatsDefeated: 0,           // 击败野兽数量
            tilesDestroyed: 0,          // 被摧毁地块数量
            startBeasts: 0             // 记录战斗开始时的野兽数量
        };
        
        // 默认选择3级种子和看门狗
        this.selectedSeedQuality = 3;
        this.selectedPetType = '兔子';
        this.selectedPotionType = '*';
        this.selectedWaterPotType = '普通水壶';  // 初始化水壶类型
        
        // 物品图鉴及用途说明
        this.itemGuide = {
            '种子': {
                icon: ITEM_ICONS.SEED,
                description: '用于种植作物，品质不同积分不同。品质越高，作物总血量越大，获得的积分越多。'
            },
            '水壶': {
                icon: ITEM_ICONS.WATER,
                description: '用于浇水促进作物生长。不同类型的水壶效果不同，可减少作物成熟时间。'
            },
            '宠物': {
                icon: ITEM_ICONS.ANIMAL,
                description: '放置在农场提供辅助能力。兔子可自动吃杂草，看门狗可减少野兽伤害，小鸡可增加作物生长速度。'
            },
            '急救': {
                icon: ITEM_ICONS.POTION,
                description: '用于守卫模式中的治疗和增益效果。消耗魔法值，不同类型的急救效果不同。'
            },
            '炸弹': {
                icon: ITEM_ICONS.BOMB,
                description: '点击后可清除中心点周围的杂草。'
            },
            '遗物': {
                icon: ITEM_ICONS.RELIC,
                description: '获得随机奖励和所有已清理杂草但未领取的物品，并重置农场内所有杂草。'
            },
            '作物': {
                icon: ITEM_ICONS.GROWING_CROP,
                description: '种植在地块上的植物，会随时间生长。可以浇水促进生长，成熟后变成果实。农场最多同时拥有10个作物和果实。'
            },
            '果实': {
                icon: ITEM_ICONS.MATURE_CROP,
                description: '作物成熟后的产物，闪烁的果实表示已经成熟。点击收获可获得积分，也可以在黑市出售获得金币。品质越高，售价越高。计入10个作物限制中。'
            },
            '杂草': {
                icon: ITEM_ICONS.WEED,
                description: '阻碍农场种植的植物，需要工人清理。每个工人清理杂草需要10秒时间，清理后可能发现隐藏物品。'
            }
        };
        
        // 野兽图鉴及特性说明
        this.beastGuide = {
            '野狼': {
                icon: '🐺',
                type: '普通',
                health: '中等',
                damage: '中等',
                speed: '较快',
                special: '嚎叫：吸引周围野兽一起攻击，增加友军攻击力。',
                strategy: '尽早消灭，防止其召集援军。使用控制技能阻止其嚎叫。'
            },
            '熊': {
                icon: '🐻',
                type: '精英',
                health: '高',
                damage: '高',
                speed: '较慢',
                special: '重击：对目标造成双倍伤害，并击退防御地块。',
                strategy: '远程攻击，避免正面对抗。优先使用减速和陷阱控制其行动。'
            },
            '毒蛇': {
                icon: '🐍',
                type: '普通',
                health: '低',
                damage: '中等',
                speed: '快',
                special: '毒液：攻击时有概率使地块中毒，持续受到伤害。',
                strategy: '优先消灭，避免毒素蔓延。若地块已中毒，及时使用治疗技能。'
            },
            '猫头鹰': {
                icon: '🦉',
                type: '侦察',
                health: '低',
                damage: '低',
                speed: '非常快',
                special: '侦查：发现农场弱点，标记低血量地块，引导其他野兽攻击。',
                strategy: '迅速击杀，防止其标记重要地块。或使用恐惧技能驱赶。'
            },
            '蜘蛛': {
                icon: '🕷️',
                type: '群居',
                health: '低',
                damage: '低',
                speed: '中等',
                special: '网阱：减缓地块攻击速度，使周围野兽对该地块造成更多伤害。',
                strategy: '使用范围技能清除成群的蜘蛛。被网住的地块应优先治疗。'
            },
            '野猪': {
                icon: '🐗',
                type: '重装',
                health: '高',
                damage: '中等',
                speed: '中等',
                special: '冲撞：直线冲锋，对路径上所有地块造成伤害。',
                strategy: '预判冲锋路线，放置陷阱阻止其前进。或使用减速技能降低冲锋伤害。'
            },
            '狐狸': {
                icon: '🦊',
                type: '迷惑',
                health: '中等',
                damage: '中等',
                speed: '快',
                special: '诱骗：吸引防御地块攻击自己，而非其他威胁更大的野兽。',
                strategy: '不要被其分散注意力，优先处理其他威胁。可使用控制技能解除诱骗效果。'
            },
            '乌鸦': {
                icon: '🐦',
                type: '飞行',
                health: '低',
                damage: '低',
                speed: '极快',
                special: '警报：当受到攻击时，会增加附近野兽的移动速度。',
                strategy: '一击必杀，不要留下残血。或使用群体攻击同时消灭多只。'
            },
            '狂暴兽': {
                icon: '👹',
                type: '首领',
                health: '极高',
                damage: '极高',
                speed: '中等',
                special: '狂化：血量低于50%时，进入狂暴状态，攻击力和移动速度大幅提升。',
                strategy: '集中火力快速击杀，或保持其血量在50%以上慢慢消耗。使用护盾保护重要地块。'
            },
            '幽灵兽': {
                icon: '👻',
                type: '特殊',
                health: '中等',
                damage: '高',
                speed: '中等',
                special: '虚化：周期性地进入无敌状态，持续短时间，期间移动速度提升。',
                strategy: '在其实体化时集中攻击。使用持续性伤害技能，即使在虚化状态也能造成伤害。'
            }
        };
        
        // 技能效果记录
        this.activeEffects = {
            shields: {},          // 盾效果
            healOverTime: {},     // 持续治疗效果
            damageReduction: {},  // 伤害减免效果
            damageBuff: {},       // 伤害增益效果
            speedBuff: {},        // 速度增益效果
            traps: {},            // 陷阱效果
            slows: {},            // 减速效果
            decoys: {},           // 诱饵效果
            fears: {},             // 恐惧效果
            poisons: {}           // 中毒效果
        };
        
        this.relicCountdownInterval = null; // 遗物倒计时间隔器
        
        // 混入各个系统模块的方法
        Object.assign(this, FarmSystem);
        Object.assign(this, InventorySystem);
        Object.assign(this, BattleSystem);
        Object.assign(this, BeastSystem);
        Object.assign(this, SkillSystem);
        Object.assign(this, PetSystem);
        Object.assign(this, WorkerSystem);
        Object.assign(this, AnimationSystem);
        Object.assign(this, UISystem);
        Object.assign(this, HelpSystem);
        
        this.init();
        
        // 初始化工具栏按钮
        this.updateWaterButton();
        this.updateSeedButton();
        this.updatePetButton();
        this.updatePotionButton();
        
        // 设置物品更新回调
        this.inventory.onItemsUpdated = (itemName, autoActivateInfo) => {
            if (itemName === '种子') {
                this.updateSeedButton();
                
                // 自动激活第一个获得的种子
                if (autoActivateInfo && autoActivateInfo.quality) {
                    this.selectedSeedQuality = autoActivateInfo.quality;
                    this.showMessage(`已自动选择${autoActivateInfo.quality}级种子，点击空地即可种植`, 'success');
                    
                    // 触发第一次获得种子的教程
                    if (this.tutorialManager) {
                        this.tutorialManager.triggerAction('first-seed-obtained');
                    }
                }
            } else if (itemName === '水壶') {
                this.updateWaterButton();
                
                // 自动激活第一个获得的水壶
                if (autoActivateInfo && autoActivateInfo.type) {
                    this.selectedWaterPotType = autoActivateInfo.type;
                    this.selectedWaterType = autoActivateInfo.type;
                    this.showMessage(`已自动选择${autoActivateInfo.type}，点击作物即可浇水`, 'success');
                    
                    // 触发第一次获得水壶的教程
                    if (this.tutorialManager) {
                        this.tutorialManager.triggerAction('first-watering-can-obtained');
                    }
                }
            } else if (itemName === '宠物') {
                this.updatePetButton();
                
                // 自动激活第一个获得的宠物
                if (autoActivateInfo && autoActivateInfo.type) {
                    this.selectedPetType = autoActivateInfo.type;
                    this.farm.activatePet(autoActivateInfo.type);
                    this.showMessage(`已自动启用${autoActivateInfo.type}的辅助能力`, 'success');
                }
            }
        };
    }

    init() {
        // 确保没有正在运行的计时器
        if (this.beastActionInterval) {
            clearInterval(this.beastActionInterval);
            this.beastActionInterval = null;
        }
        
        if (this.battleTimerInterval) {
            clearInterval(this.battleTimerInterval);
            this.battleTimerInterval = null;
        }
        
        if (this.workerReturnInterval) {
            clearInterval(this.workerReturnInterval);
            this.workerReturnInterval = null;
        }
        
        // 初始化消息容器
        this.messageContainer = document.getElementById('message-container');
        if (!this.messageContainer) {
            // 如果消息容器不存在，创建一个
            this.messageContainer = document.createElement('div');
            this.messageContainer.id = 'message-container';
            this.messageContainer.className = 'message-container';
            document.body.appendChild(this.messageContainer);
        }
        
        this.initEventListeners();
        this.createFarmGrid();
        
        // 重写Farm类的getActivePetLevel方法，以使用Game类的宠物等级获取逻辑
        this.overrideFarmPetLevelMethod();
        
        // 初始化UI状态，默认隐藏天赋和赛季按钮
        this.updateFeatureAvailability();
        
        this.updateUI();
        this.startWorkerReturn();
        this.startCropGrowth();
        
        // 初始状态不自动激活宠物，因为没有宠物
        this.createSkillSlotsPanel();
        
        // 初始化新手引导系统
        console.log("正在初始化教程管理器...");
        try {
            this.tutorialManager = new TutorialManager(this);
            console.log("教程管理器初始化成功");
            
            // 加载玩家数据后根据新手状态决定是否开始引导
            // 使用更安全的方式调用 checkTutorialStart 方法
            if (typeof this.checkTutorialStart === 'function') {
                this.checkTutorialStart();
            } else {
                console.error("checkTutorialStart 方法未定义");
                // 如果方法不存在，直接使用内联实现
                if (this.tutorialManager && this.farm) {
                    const isNewPlayer = (!this.farm.firstVisit || this.farm.firstVisit === true) && 
                                      (!this.tutorialManager.hasCompletedTutorial('welcome'));
                    console.log('检查是否新玩家:', isNewPlayer);
                    if (isNewPlayer) {
                        console.log("启动新手基础引导...");
                        try {
                            this.tutorialManager.startBasicTutorial();
                        } catch (error) {
                            console.error("启动新手引导失败:", error);
                        }
                    }
                }
            }
        } catch (error) {
            console.error("教程管理器初始化失败:", error);
        }
    }

    // 检查是否需要启动新手引导
    checkTutorialStart() {
        if (!this.tutorialManager) {
            console.error("教程管理器未初始化，无法启动引导");
            return;
        }
        
        // 检查是否为新玩家(无存档或存档显示未完成新手引导)
        const isNewPlayer = this.farm && 
                           (!this.farm.firstVisit || this.farm.firstVisit === true) && 
                           (!this.tutorialManager.hasCompletedTutorial('welcome'));
        
        console.log('检查是否新玩家:', isNewPlayer);
        
        // 如果是新玩家，启动基础教程
        if (isNewPlayer) {
            console.log("启动新手基础引导...");
            try {
                this.tutorialManager.startBasicTutorial();
            } catch (error) {
                console.error("启动新手引导失败:", error);
            }
        }
    }

    initEventListeners() {
        document.getElementById('water-btn').addEventListener('click', () => {
            // 检查是否有水壶
            const waterPots = this.inventory.getItems().filter(item => item.name === '水壶');
            if (waterPots.length === 0) {
                this.showMessage('背包中没有水壶！', 'error');
                return;
            }
            
            this.showWaterPotSelection();
            
            // 触发水壶按钮点击事件，用于新手引导
            if (this.tutorialManager) {
                this.tutorialManager.triggerAction('water-button-click');
            }
        });

        // 添加技能快捷键
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (this.mode === 'skill' && this.firstAidBar.selectedSkill) {
                    // 取消技能选择
                    this.firstAidBar.cancelSkillSelection();
                    this.setMode('normal');
                    this.showMessage('已取消技能选择');
                }
            } else if (['1', '2', '3', '4'].includes(e.key)) {
                // 只在守护模式下响应技能快捷键
                if (this.farm.guarding) {
                    // 将按键1-4映射到技能ID 1-4
                    const skillId = parseInt(e.key);
                    this.firstAidBar.triggerSkillById(skillId);
                } else {
                    this.showMessage('只有在守护模式下才能使用技能', 'warning');
                }
            }
        });

        document.getElementById('seed-btn').addEventListener('click', () => {
            this.showSeedSelection();
            
            // 触发种子按钮点击事件，用于新手引导
            if (this.tutorialManager) {
                this.tutorialManager.triggerAction('seed-button-click');
            }
        });
        
        document.getElementById('pet-btn').addEventListener('click', () => {
            this.showPetSelection();
        });
        
        document.getElementById('potion-btn').addEventListener('click', () => {
            document.getElementById('skill-slots-panel').classList.add('active');
        });
        
        // 添加天赋按钮事件监听器
        document.getElementById('talent-btn').addEventListener('click', () => {
            this.showTalentPanel();
        });
        
        document.getElementById('dev-btn').addEventListener('click', () => {
            this.toggleDevPanel();
        });
        
        // 添加开发者功能按钮事件监听
        const devFunctions = document.querySelectorAll('.dev-function');
        devFunctions.forEach(btn => {
            btn.addEventListener('click', () => {
                const functionName = btn.dataset.function;
                this.executeDevFunction(functionName);
            });
        });
        
        // 添加帮助图标点击事件
        document.getElementById('help-icon').addEventListener('click', () => {
            this.showHelpPanel();
        });
    }

    setMode(mode) {
        this.mode = mode;
    }

    // 通用工具方法

    playSound(soundName) {
        // 播放声音的实现...
    }

    // 更新功能可用性
    updateFeatureAvailability() {
        // 根据解锁状态显示或隐藏天赋和赛季按钮
        const talentBtn = document.getElementById('talent-btn');
        if (talentBtn) {
            talentBtn.style.display = this.featureUnlocks.talent ? 'inline-block' : 'none';
        }
    }
} 

// 初始化游戏
window.game = new Game(); 