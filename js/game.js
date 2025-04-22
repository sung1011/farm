import { Farm } from './classes.js'
import { Inventory } from './inventory.js'
import { Market } from "./market.js";
import { TILE_TYPES, ITEM_ICONS } from "./constants.js";
import { TalentSystem } from './talent.js';
import { TutorialManager } from './tutorial.js';

class FirstAidBar {
    constructor(game) {
        this.game = game;
        this.container = document.createElement('div');
        this.container.className = 'first-aid-bar';
        
        // 创建技能按钮
        this.skills = [
            // 单体技能
            { id: 1, name: '快速治疗', description: '立即恢复指定地块血量100点', cd: 5, magicCost: 10, targetType: 'single', category: 'single' },
            { id: 2, name: '护盾治疗', description: '立即恢复指定地块血量100点，并施加持续5秒的护盾，吸收100点伤害', cd: 5, magicCost: 10, targetType: 'single', category: 'single' },
            { id: 3, name: '持续治疗', description: '对选定地块施加持续治疗效果，每秒恢复20点血量，持续5秒', cd: 15, magicCost: 25, targetType: 'single', category: 'single' },
            { id: 4, name: '紧急救治', description: '立即为场上血量最低的地块恢复150点血量', cd: 12, magicCost: 20, targetType: 'global', category: 'single' },
            
            // 群体技能
            { id: 5, name: '连锁修复', description: '修复一条直线上的最多3个相邻地块，每个地块恢复80点血量', cd: 15, magicCost: 30, targetType: 'line', category: 'area' },
            { id: 6, name: '十字修复', description: '以指定地块为中心，修复十字形区域内的5个地块，每个地块恢复60点血量', cd: 18, magicCost: 35, targetType: 'cross', category: 'area' },
            { id: 7, name: '抚慰治疗', description: '正在被攻击的地块恢复100点血量, 并恢复血量最低的2个地块各50点血量', cd: 20, magicCost: 40, targetType: 'global', category: 'area' },
            
            // 控制技能
            { id: 8, name: '恐惧', description: '使目标野兽恐惧并向相反方向逃跑，持续5秒', cd: 15, magicCost: 25, targetType: 'beast', category: 'control' },
            { id: 9, name: '定身陷阱', description: '在指定位置创建陷阱, 陷阱面积为3*3, 困住踩到的野兽，持续7秒', cd: 18, magicCost: 30, targetType: 'area', category: 'control' },
            { id: 10, name: '减速光环', description: '在指定区域创建减速光环，范围内的野兽移动速度降低50%，持续8秒', cd: 20, magicCost: 35, targetType: 'area', category: 'control' },
            { id: 11, name: '诱导陷阱', description: '施放后所有野兽立刻重新选择攻击目标', cd: 25, magicCost: 40, targetType: 'global', category: 'control' },
            
            // 辅助技能
            { id: 12, name: '护盾术', description: '为指定地块创建护盾，减少受到的伤害30%，持续12秒', cd: 20, magicCost: 30, targetType: 'single', category: 'support' },
            { id: 13, name: '伤害增幅', description: '使指定地块的攻击力提升50%，持续10秒', cd: 25, magicCost: 35, targetType: 'single', category: 'support' },
            { id: 14, name: '狂暴之力', description: '暂时提高所有地块的攻击速度25%，持续8秒', cd: 30, magicCost: 45, targetType: 'global', category: 'support' }
        ];

        // 默认选择4个技能(每个类别一个)
        this.selectedSkills = [
            this.skills[3], // 紧急救治
            this.skills[5], // 十字修复
            this.skills[10], // 诱导陷阱
            this.skills[12] // 护盾术
        ];

        this.currentMagic = 100;
        this.maxMagic = 100;
        this.magicRegenRate = 10; // 每秒恢复10点魔法值（原来是1）
        this.selectedSkill = null; // 当前选中的技能

        this.createUI();
        this.setupEventListeners();
        this.startMagicRegen();
    }

    createUI() {
        // 创建技能按钮容器
        const skillButtonsContainer = document.createElement('div');
        skillButtonsContainer.className = 'skill-buttons-container';
        
        // 创建技能按钮
        this.selectedSkills.forEach((skill, index) => {
            const button = document.createElement('div');
            button.className = 'skill-button';
            button.dataset.skillId = skill.id;
            
            const number = document.createElement('span');
            number.textContent = index + 1;
            button.appendChild(number);
            
            // 添加类别标识
            button.classList.add(`skill-category-${skill.category}`);

            const tooltip = document.createElement('div');
            tooltip.className = 'tooltip';
            tooltip.textContent = `${skill.name}: ${skill.description}`;
            button.appendChild(tooltip);

            const cooldown = document.createElement('div');
            cooldown.className = 'cooldown';
            cooldown.style.display = 'none';
            button.appendChild(cooldown);

            skillButtonsContainer.appendChild(button);
        });
        
        this.container.appendChild(skillButtonsContainer);
        
        // 创建魔法条
        const magicBarContainer = document.createElement('div');
        magicBarContainer.style.width = '100%';
        magicBarContainer.style.position = 'relative';
        magicBarContainer.style.height = '8px';
        
        const magicBar = document.createElement('div');
        magicBar.className = 'magic-bar';
        
        const magicFill = document.createElement('div');
        magicFill.className = 'fill';
        magicBar.appendChild(magicFill);
        
        magicBarContainer.appendChild(magicBar);
        this.container.appendChild(magicBarContainer);

        // 将急救栏添加到页面
        document.body.appendChild(this.container);
    }

    setupEventListeners() {
        this.selectedSkills.forEach(skill => {
            const button = this.container.querySelector(`[data-skill-id="${skill.id}"]`);
            button.addEventListener('click', () => this.useSkill(skill));
        });
    }
    
    // 更新技能按钮，用于技能变更后刷新UI
    updateSkillButtons() {
        // 清除原有的技能按钮容器
        const oldContainer = this.container.querySelector('.skill-buttons-container');
        if (oldContainer) {
            oldContainer.remove();
        }
        
        // 创建新的技能按钮容器
        const skillButtonsContainer = document.createElement('div');
        skillButtonsContainer.className = 'skill-buttons-container';
        
        // 创建技能按钮
        this.selectedSkills.forEach((skill, index) => {
            const button = document.createElement('div');
            button.className = 'skill-button';
            button.dataset.skillId = skill.id;
            
            const number = document.createElement('span');
            number.textContent = index + 1;
            button.appendChild(number);
            
            // 添加类别标识
            button.classList.add(`skill-category-${skill.category}`);

            const tooltip = document.createElement('div');
            tooltip.className = 'tooltip';
            tooltip.textContent = `${skill.name}: ${skill.description}`;
            button.appendChild(tooltip);

            const cooldown = document.createElement('div');
            cooldown.className = 'cooldown';
            cooldown.style.display = 'none';
            button.appendChild(cooldown);

            skillButtonsContainer.appendChild(button);
        });
        
        // 将新容器添加到急救栏的最前面
        this.container.insertBefore(skillButtonsContainer, this.container.firstChild);
        
        // 重新设置事件监听器
        this.selectedSkills.forEach(skill => {
            const button = this.container.querySelector(`[data-skill-id="${skill.id}"]`);
            button.addEventListener('click', () => this.useSkill(skill));
        });
    }

    useSkill(skill) {
        if (this.currentMagic < skill.magicCost) {
            this.showMagicTip();
            return;
        }

        const button = this.container.querySelector(`[data-skill-id="${skill.id}"]`);
        if (!button) {
            console.warn(`未找到技能ID为${skill.id}的按钮`);
            return;
        }
        
        if (button.classList.contains('disabled')) return;

        // 如果是全局技能，直接释放
        if (skill.targetType === 'global') {
            this.consumeMagicAndStartCooldown(skill);
            this.applySkillEffect(skill);
            return;
        }
        
        // 如果是需要选择目标的技能（所有非全局技能都需要选择目标）
        if (skill.targetType === 'single' || skill.targetType === 'area' || 
            skill.targetType === 'cross' || skill.targetType === 'line' || 
            skill.targetType === 'beast') {
            // 如果当前已经有选中的技能，并且选择的是另一个技能，则取消当前选中的技能
            if (this.selectedSkill && this.selectedSkill.id !== skill.id) {
                const prevButton = this.container.querySelector(`[data-skill-id="${this.selectedSkill.id}"]`);
                if (prevButton) {
                prevButton.classList.remove('selected');
                }
                
                // 如果是选择了新的技能，不需要通知游戏退出技能模式
            } else if (this.selectedSkill && this.selectedSkill.id === skill.id) {
                // 如果点击的是当前已选中的技能，则取消选择
                button.classList.remove('selected');
                this.selectedSkill = null;
                
                // 通知游戏退出技能模式
                if (this.game) {
                    this.game.setMode('normal');
                    this.game.showMessage('已取消技能选择');
                }
                
                return;
            }
            
            // 选中当前技能
            button.classList.add('selected');
            this.selectedSkill = skill;
            
            // 通知游戏进入技能选择模式
            if (this.game) {
                this.game.setMode('skill');
                this.game.showMessage(`选择一个目标释放 ${skill.name}`);
            }
            
            return;
        }
    }
    
    consumeMagicAndStartCooldown(skill) {
        this.currentMagic -= skill.magicCost;
        this.updateMagicBar();

        const button = this.container.querySelector(`[data-skill-id="${skill.id}"]`);
        if (!button) {
            console.warn(`未找到技能ID为${skill.id}的按钮`);
            return;
        }
        
        button.classList.add('disabled');
        if (button.classList.contains('selected')) {
            button.classList.remove('selected');
            this.selectedSkill = null;
        }
        
        const cooldown = button.querySelector('.cooldown');
        if (!cooldown) {
            console.warn(`未找到技能ID为${skill.id}的冷却显示元素`);
            return;
        }
        
        cooldown.style.display = 'flex';
        
        let remainingCD = skill.cd;
        cooldown.textContent = remainingCD;

        const cdInterval = setInterval(() => {
            remainingCD--;
            cooldown.textContent = remainingCD;
            
            if (remainingCD <= 0) {
                clearInterval(cdInterval);
                button.classList.remove('disabled');
                cooldown.style.display = 'none';
            }
        }, 1000);
    }
    
    applySkillEffect(skill, targetIndex = null) {
        // 记录技能使用日志
        console.log(`使用技能：${skill.name}，目标索引：${targetIndex || '全局'}`);
        
        switch(skill.id) {
            // 单体技能
            case 1: // 快速治疗
                if (targetIndex !== null && this.game) {
                    this.game.healTile(targetIndex, 100);
                }
                break;
            case 2: // 护盾治疗
                if (targetIndex !== null && this.game) {
                    this.game.healTile(targetIndex, 100);
                    this.game.applyShieldToTile(targetIndex, 100, 5);
                }
                break;
            case 3: // 持续治疗
                if (targetIndex !== null && this.game) {
                    this.game.applyHealOverTime(targetIndex, 20, 5);
                }
                break;
            case 4: // 紧急救治
                if (this.game) {
                    this.game.healLowestHealthTile(150);
                }
                break;
                
            // 群体技能
            case 5: // 连锁修复
                if (targetIndex !== null && this.game) {
                    this.game.healLineOfTiles(targetIndex, 80, 3);
                }
                break;
            case 6: // 十字修复
                if (targetIndex !== null && this.game) {
                    this.game.healCrossArea(targetIndex, 60);
                }
                break;
            case 7: // 抚慰治疗
                if (this.game) {
                    this.game.healAttackedAndLowestTiles(100, 50, 2);
                }
                break;
                
            // 控制技能
            case 8: // 恐惧
                if (targetIndex !== null && this.game) {
                    this.game.applyFearEffect(targetIndex, 5);
                }
                break;
            case 9: // 定身陷阱
                if (targetIndex !== null && this.game) {
                    this.game.createTrapArea(targetIndex, 7);
                }
                break;
            case 10: // 减速光环
                if (targetIndex !== null && this.game) {
                    this.game.createSlowAura(targetIndex, 0.5, 8);
                }
                break;
            case 11: // 诱导陷阱
                if (this.game) {
                    this.game.createDecoyTrap();
                }
                break;
                
            // 辅助技能
            case 12: // 护盾术
                if (targetIndex !== null && this.game) {
                    this.game.applyDamageReduction(targetIndex, 0.3, 12);
                }
                break;
            case 13: // 伤害增幅
                if (targetIndex !== null && this.game) {
                    this.game.increaseTileDamage(targetIndex, 0.5, 10);
                }
                break;
            case 14: // 狂暴之力
                if (this.game) {
                    this.game.increaseAllTilesAttackSpeed(0.25, 8);
                }
                break;
        }
        
        // 重置选中状态
        this.selectedSkill = null;
        if (this.game) {
            this.game.setMode('normal');
        }
    }

    updateMagicBar() {
        const magicFill = this.container.querySelector('.magic-bar .fill');
        const percentage = (this.currentMagic / this.maxMagic) * 100;
        magicFill.style.width = `${percentage}%`;
    }

    showMagicTip() {
        const tip = document.createElement('div');
        tip.className = 'magic-tip';
        tip.textContent = '魔法值不足！';
        this.container.appendChild(tip);
        
        tip.style.display = 'block';
        setTimeout(() => {
            tip.style.display = 'none';
            tip.remove();
        }, 2000);
    }

    startMagicRegen() {
        setInterval(() => {
            if (this.currentMagic < this.maxMagic) {
                this.currentMagic = Math.min(this.currentMagic + this.magicRegenRate, this.maxMagic);
                this.updateMagicBar();
            }
        }, 1000);
    }

    show() {
        this.container.classList.add('visible');
    }

    hide() {
        this.container.classList.remove('visible');
    }

    // 取消技能选择
    cancelSkillSelection() {
        if (this.selectedSkill) {
            const button = this.container.querySelector(`[data-skill-id="${this.selectedSkill.id}"]`);
            if (button) {
            button.classList.remove('selected');
            }
            this.selectedSkill = null;
            
            if (this.game) {
                this.game.setMode('normal');
                this.game.showMessage('已取消技能选择');
            }
        }
    }

    // 通过ID触发技能
    triggerSkillById(skillId) {
        // 将数字键1-4映射到实际选择的技能
        if (skillId >= 1 && skillId <= 4) {
            const index = skillId - 1;
            if (index < this.selectedSkills.length) {
                const skill = this.selectedSkills[index];
                this.useSkill(skill);
                return;
            }
        }
        
        // 兼容方式：如果通过上面的方法找不到，尝试直接通过ID查找
        const skill = this.selectedSkills.find(s => s.id === skillId);
        if (skill) {
            this.useSkill(skill);
        }
    }
}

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
        
        // 初始化10个3级种子
        // this.inventory.addItem('种子', 10, 3);
        
        // 初始化10个普通水壶
        // this.inventory.addItem('水壶', 10, null, '普通水壶');
        
        // 初始化宠物
        // this.inventory.addItem('宠物', 1, null, '看门狗');   
        // this.inventory.addItem('宠物', 1, null, '兔子');
        // this.inventory.addItem('宠物', 1, null, '小鸡');
        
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
        
        this.relicCountdownInterval = null; // 遗物倒计时间隔器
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

    createFarmGrid() {
        const grid = document.getElementById('farm-grid');
        grid.innerHTML = '';
        
        for (let i = 0; i < 100; i++) {
            const tile = document.createElement('div');
            tile.className = 'farm-tile';
            tile.dataset.index = i;
            tile.addEventListener('click', () => this.handleTileClick(i));
            grid.appendChild(tile);
            
            // 确保tile对象存在并保存DOM元素引用
            if (!this.farm.tiles[i]) {
                this.farm.tiles[i] = {
                    type: TILE_TYPES.EMPTY
                };
            }
            this.farm.tiles[i].element = tile;
            
            this.updateTileVisual(i);
        }
    }
    // 统一的清理杂草方法
    clearWeedTile(index, showMessage = true) {
        // 检查地块是否正在被清理
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        if (tileElement && tileElement.classList.contains('cleaning')) {
            if (showMessage) {
                this.showMessage('此地块正在被清理中，请等待工人完成工作', 'warning');
            }
            return false;
        }

        // 检查是否为杂草地块
        if (this.farm.tiles[index].type !== TILE_TYPES.WEED) {
            return false;
        }

        // 执行清理逻辑
        if (this.farm.clearTile(index)) {
            // 添加清理完成特效
            this.showClearingCompletionEffect(index);

            // 延迟显示物品消息，给特效留出时间
            setTimeout(() => {
                const itemTile = this.farm.tiles[index];
                if (itemTile.type === TILE_TYPES.ITEM && itemTile.item) {
                    const itemName = itemTile.item.name;
                    let quality = '';
                    if (itemName === '种子' && itemTile.item.quality) {
                        quality = `(${itemTile.item.quality}级)`;
                    } else if (itemName === '宠物' && itemTile.item.type) {
                        quality = `(${itemTile.item.type})`;
                    } else if (itemName === '水壶' && itemTile.item.type) {
                        quality = `(${itemTile.item.type})`;
                    }

                    if (showMessage) {
                        this.showMessage(`发现${itemName}${quality}！`, 'success');
                    }

                    // 如果发现了遗物，启动30秒倒计时，倒计时结束后自动进入守卫模式
                    if (itemName === '遗物') {
                        this.startRelicCountdown(index);
                    }
                }
                this.updateTileVisual(index);
                this.updateStatusBar();
            }, 300); // 稍微延迟，让特效先显示

            return true;
        }

        return false;
    }

    handleTileClick(index) {
        const tile = this.farm.tiles[index];
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        
        // 检查是否处于技能释放模式
        if (this.mode === 'skill' && this.firstAidBar.selectedSkill) {
            const skill = this.firstAidBar.selectedSkill;
            
            // 根据不同的技能类型检查目标的有效性
            let canUseSkill = false;
            
            // 野兽类型技能只能对野兽使用
            if (skill.targetType === 'beast') {
                if (tile.type === TILE_TYPES.BEAST && tile.beast) {
                    canUseSkill = true;
                } else {
                    this.showMessage('恐惧技能只能对野兽使用', 'warning');
                }
            }
            // 单体、区域、十字和线性技能可以对有效地块使用（非空地和非杂草）
            else if (skill.targetType === 'single' || skill.targetType === 'area' || 
                     skill.targetType === 'cross' || skill.targetType === 'line') {
                if (tile.type !== TILE_TYPES.EMPTY && tile.type !== TILE_TYPES.WEED) {
                    canUseSkill = true;
                } else {
                    this.showMessage('无法对空地或野草使用技能', 'warning');
                }
            }
            
            if (canUseSkill) {
                // 消耗魔法值并开始冷却
                this.firstAidBar.consumeMagicAndStartCooldown(skill);
                
                // 应用技能效果
                this.firstAidBar.applySkillEffect(skill, index);
                
                return;
            }
            return;
        }
        
        // 检查是否处于守卫模式
        if (this.farm.guarding && tile.type === TILE_TYPES.ITEM && tile.item.name !== '遗物') {
            this.showMessage('守卫模式下不能拾取物品', 'warning');
            return;
        }
        
        // 检查地块是否正在被清理
        if (tileElement && tileElement.classList.contains('cleaning')) {
            this.showMessage('此地块正在被清理中，请等待工人完成工作', 'warning');
            return;
        }
        
        // 处理物品地块 - 修复：添加对物品地块的独立判断
        if (tile.type === TILE_TYPES.ITEM) {
            this.collectAndUseItem(index);
            this.updateStatusBar();
            return;
        }
        
        if (tile.type === TILE_TYPES.WEED) {
            // 触发杂草地块点击事件，用于教程引导
            if (this.tutorialManager) {
                this.tutorialManager.triggerAction('wasteland-click', { index });
            }
            
            if (this.useWorker()) {
                // 为地块添加清理状态和倒计时
                if (tileElement) {
                    tileElement.classList.add('cleaning');
                    
                    // 添加工人图标
                    const workerIcon = document.createElement('div');
                    workerIcon.className = 'worker-icon';
                    workerIcon.innerHTML = '👷';
                    tileElement.appendChild(workerIcon);
                    
                    // 添加倒计时
                    const countdown = document.createElement('div');
                    countdown.className = 'countdown';
                    tileElement.appendChild(countdown);
                    
                    const cleaningTime = this.workerCleaningTime;
                    let remainingTime = cleaningTime;
                    
                    countdown.textContent = remainingTime + 's';
                    
                    // 开始倒计时
                    const timer = setInterval(() => {
                        remainingTime--;
                        countdown.textContent = remainingTime + 's';
                        
                        if (remainingTime <= 0) {
                            // 清理完成
                            clearInterval(timer);
                            
                            // 移除清理状态和倒计时元素
                            tileElement.classList.remove('cleaning');
                            if (workerIcon.parentNode) workerIcon.parentNode.removeChild(workerIcon);
                            if (countdown.parentNode) countdown.parentNode.removeChild(countdown);
                            
                            // 完成清理，释放工人
                            this.busyWorkers--;
                            this.updateUI();
                            this.showMessage('一名工人完成了杂草清理，回到空闲状态', 'info');
                            
                            // 执行清理逻辑 - 使用新的统一方法
                            this.clearWeedTile(index);
                        }
                    }, 1000);
                }
            }
        } else if (tile.type === TILE_TYPES.EMPTY) {
            // 触发空地点击事件，用于教程引导
            if (this.tutorialManager) {
                this.tutorialManager.triggerAction('empty-land-click', { index });
            }
            
            if (!this.selectedSeedQuality) {
                this.showSeedSelection();
                return;
            }
            
            const seeds = this.inventory.getItems().filter(item => 
                item.name === '种子' && item.quality === this.selectedSeedQuality
            );
            
            if (seeds.length === 0 || seeds[0].quantity <= 0) {
                // 当前选择的种子用完了，尝试自动选择其他可用种子
                const availableSeeds = this.inventory.getItems()
                    .filter(item => item.name === '种子' && item.quantity > 0)
                    .sort((a, b) => b.quality - a.quality); // 按品质从高到低排序
                
                if (availableSeeds.length > 0) {
                    const newSeed = availableSeeds[0];
                    this.selectedSeedQuality = newSeed.quality;
                    this.showMessage(`已自动选择${newSeed.quality}级种子，继续种植`, 'success');
                    this.updateSeedButton();
                    
                    // 递归调用自己，使用新选择的种子
                    this.handleTileClick(index);
                    return;
                } else {
                    this.showMessage(`没有可用的种子了！`, 'error');
                    return;
                }
            }
            
            const result = this.farm.plantCrop(index, this.selectedSeedQuality);
            if (result.success) {
                this.inventory.addItem('种子', -1, this.selectedSeedQuality);
                this.showMessage(`种植成功！使用了${this.selectedSeedQuality}级种子`, 'success');
                this.updateTileVisual(index);
                this.updateBackpackButton();
                this.updateSeedButton(); // 更新种子按钮状态
                this.updateStatusBar();
                // 触发种植作物事件，用于教程引导
                if (this.tutorialManager) {
                    this.tutorialManager.triggerAction('plant-crop', { index, seedType: this.selectedSeedQuality, seedLevel: this.selectedSeedQuality });
                }
            } else {
                this.showMessage(result.message, 'error');
            }
        } else if (tile.type === TILE_TYPES.GROWING_CROP && tile.crop && !tile.crop.isMature) {
            // 使用当前选择的水壶类型
            const waterPots = this.inventory.getItems().filter(item => 
                item.name === '水壶' && item.type === this.selectedWaterPotType
            );
            
            if (waterPots.length === 0 || waterPots[0].quantity <= 0) {
                // 当前选择的水壶用完了，尝试自动选择其他可用水壶
                // 水壶类型优先级：超级水壶 > 大水壶 > 普通水壶
                const waterPotRanking = {
                    '超级水壶': 3,
                    '大水壶': 2,
                    '普通水壶': 1
                };
                
                const availableWaterPots = this.inventory.getItems()
                    .filter(item => item.name === '水壶' && item.quantity > 0)
                    .sort((a, b) => {
                        // 按水壶等级排序（等级高的优先）
                        return (waterPotRanking[b.type] || 0) - (waterPotRanking[a.type] || 0);
                    });
                
                if (availableWaterPots.length > 0) {
                    const newWaterPot = availableWaterPots[0];
                    this.selectedWaterPotType = newWaterPot.type;
                    this.showMessage(`已自动选择${newWaterPot.type}，继续浇水`, 'success');
                    this.updateWaterButton();
                    
                    // 递归调用自己，使用新选择的水壶
                    this.handleTileClick(index);
                    return;
                } else {
                    this.showMessage(`没有可用的水壶了！`, 'error');
                    return;
                }
            }
            
            if (this.farm.waterCrop(index, this.selectedWaterPotType)) {
                // 消耗一个水壶
                this.inventory.addItem('水壶', -1, null, this.selectedWaterPotType);
                this.showMessage(`使用${this.selectedWaterPotType}浇水成功！`, 'success');
                this.updateTileVisual(index);
                this.updateBackpackButton();
                this.updateWaterButton(); // 更新水壶按钮状态
                
                // 触发作物浇水事件，用于新手引导
                if (this.tutorialManager) {
                    this.tutorialManager.triggerAction('crop-watered', { index: index });
                }
            }
        } else if (tile.type === TILE_TYPES.MATURE_CROP && tile.crop && tile.crop.isMature) {
            // 收获成熟作物
            const result = this.farm.harvestCrop(index);
            if (result.success) {
                this.score += result.score;
                
                // 将果实添加到背包
                this.inventory.addItem('果实', 1, result.quality);
                
                // 显示收获动画和提示
                const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
                if (tileElement) {
                    // 创建一个浮动的分数提示
                    const scoreFloater = document.createElement('div');
                    scoreFloater.className = 'score-floater';
                    scoreFloater.textContent = `+${result.score}`;
                    tileElement.appendChild(scoreFloater);
                    
                    // 如果有经验值奖励，添加经验值浮动提示
                    if (result.expGained) {
                        const expFloater = document.createElement('div');
                        expFloater.className = 'score-floater exp-floater';
                        expFloater.textContent = `+${result.expGained}经验`;
                        expFloater.style.top = '60%';
                        expFloater.style.color = '#FF9800';
                        tileElement.appendChild(expFloater);
                    }
                    
                    // 添加一个收获的动画效果
                    tileElement.classList.add('harvested');
                    
                    // 动画结束后移除元素
                    setTimeout(() => {
                        if (scoreFloater.parentNode === tileElement) {
                            tileElement.removeChild(scoreFloater);
                        }
                        const expElement = tileElement.querySelector('.exp-floater');
                        if (expElement && expElement.parentNode === tileElement) {
                            tileElement.removeChild(expElement);
                        }
                    }, 2000);
                }
                
                // 更新地块显示
                this.updateTileVisual(index);
                
                // 更新UI
                this.updateBackpackButton();
                this.animateValueChange('score-value', this.score, this.score - result.score);
                
                // 显示信息
                this.showMessage(`收获了${result.quality}级果实！+${result.score}分`, 'success');
                
                // 如果获得了经验值，显示信息
                if (result.expGained) {
                    this.showMessage(`获得${result.expGained}点经验值！`, 'success');
                }
                
                // 检查是否需要触发新手引导
                if (this.tutorialManager) {
                    this.tutorialManager.triggerAction('crop-harvested', { result });
                }
            }
        }
    }

    collectAndUseItem(index) {
        const tile = this.farm.tiles[index];
        
        // 检查是否处于守卫模式，如果是则禁止拾取物品
        if (this.farm.guarding) {
            this.showMessage('守卫模式下不能拾取物品', 'warning');
            return;
        }
        
        if (tile.type === TILE_TYPES.ITEM) {
            if (tile.item.name === '炸弹') {
                this.useExplosive(index);
            } else if (tile.item.name === '遗物') {
                // 开始30秒倒计时，倒计时结束后自动进入守卫模式
                this.startRelicCountdown(index);
                
                // 确保更新地块视觉显示，让倒计时和遗物都能正确显示
                this.updateTileVisual(index);
            } else {
                const collectResult = this.farm.collectItem(index);
                if (collectResult) {
                    this.inventory.addItem(
                        collectResult.name,
                        collectResult.quantity,
                        collectResult.quality,
                        collectResult.type
                    );
                    
                    let message = `收集了${collectResult.name}`;
                    if (collectResult.quality) {
                        message += `(${collectResult.quality}级)`;
                    } else if (collectResult.type) {
                        message += `(${collectResult.type})`;
                    }
                    message += ` x${collectResult.quantity}`;
                    
                    this.showMessage(message, 'success');
                    this.updateTileVisual(index);
                    this.updateBackpackButton();
                }
            }
        }
    }
    
    // 开始守卫农场（遗物收集）
    startDefending(index) {
        console.log(`开始守卫战斗，当前层级: ${this.farm.level}`);
        
        // 清除可能已存在的计时器
        if (this.beastActionInterval) {
            clearInterval(this.beastActionInterval);
            this.beastActionInterval = null;
        }
        
        if (this.tileAttackInterval) {
            clearInterval(this.tileAttackInterval);
            this.tileAttackInterval = null;
        }
        
        if (this.battleTimerInterval) {
            clearInterval(this.battleTimerInterval);
            this.battleTimerInterval = null;
        }
        
        // 激活守卫模式
        this.farm.startGuarding();
        
        // 完全重置战斗统计数据
        this.battleStats = {
            totalBeastDamage: 0,        // 野兽造成的总伤害
            totalPlayerDamage: 0,       // 玩家/地块造成的总伤害
            tileDamageByType: {},       // 按地块类型分类的伤害统计
            beastDamageByType: {},      // 按野兽类型分类的伤害统计
            totalHealing: 0,            // 总治疗量（如升级恢复血量）
            beatsDefeated: 0,           // 击败野兽数量
            tilesDestroyed: 0,          // 被摧毁地块数量
            startBeasts: 0              // 记录战斗开始时的野兽数量
        };
        
        // 创建野兽
        const beasts = this.farm.createBeasts();
        
        // 记录起始野兽数量
        this.battleStats.startBeasts = this.farm.beasts.size;
        
        // 添加守卫模式类
        document.getElementById('farm-grid').classList.add('guarding-mode');
        document.getElementById('toolbar').classList.add('guarding');
        
        // 更新状态栏
        const currentStatusElement = document.getElementById('current-status');
        if (currentStatusElement) {
            currentStatusElement.textContent = `守卫模式 L${this.farm.level}`;
            currentStatusElement.className = 'status-value guarding';
        }
        
        // 为每个地块更新血量和攻击力显示
        for (let i = 0; i < 100; i++) {
            this.updateTileVisual(i);
        }
        
        // 创建野兽元素
        this.renderBeasts(beasts);
        
        // 启动野兽行动计时器
        this.beastActionInterval = setInterval(() => {
            this.updateBeastActions();
        }, 500);
        
        // 启动地块攻击计时器
        this.tileAttackInterval = setInterval(() => {
            this.updateTileAttacks();
        }, 1000);
        
        // 立即执行一次野兽行动
        setTimeout(() => {
            // 先初始化所有野兽的行为状态
            for (const [beastId, beast] of this.farm.beasts) {
                if (!this.farm.beastBehaviorStates[beastId]) {
                    this.farm.initBeastBehaviorState(beastId);
                }
                // 设置lastStateChange为0，强制立即寻找目标
                this.farm.beastBehaviorStates[beastId].lastStateChange = 0;
            }
            this.updateBeastActions();
        }, 100);
        
        // 启动战斗计时器
        this.battleStartTime = Date.now();
        this.battleTimerInterval = setInterval(() => {
            this.updateBattleTimer();
        }, 1000);
        
        // 监听点击野兽显示信息的事件
        document.getElementById('farm-grid').removeEventListener('click', this.handleBattleClick);
        document.getElementById('farm-grid').addEventListener('click', this.handleBattleClick.bind(this));
        
        // 显示提示
        this.showMessage(`开始守卫农场！当前层级: ${this.farm.level}`, 'warning');
        
        this.farm.guarding = true;
        this.firstAidBar.show();
        
        return true;
    }
    
    // 结束守卫战斗
    endDefending(success) {
        // 清除所有计时器
        this.clearBattleIntervals();
        
        console.log(`结束守卫战斗，状态: ${success ? '成功' : '失败'}`);
        
        // 取消任何正在进行的技能选择状态
        if (this.firstAidBar.selectedSkill) {
            this.firstAidBar.cancelSkillSelection();
        }
        
        // 隐藏急救栏
        this.firstAidBar.hide();
        
        // 如果没有显示过战斗统计，则显示
        const existingStatsPanel = document.getElementById('battle-stats-panel');
        if (!existingStatsPanel) {
            this.showBattleStatsPanel(success);
        }
        
        // 移除守卫模式类
        document.getElementById('farm-grid').classList.remove('guarding-mode');
        document.getElementById('toolbar').classList.remove('guarding');
        
        // 更新状态栏
        const currentStatusElement = document.getElementById('current-status');
        if (currentStatusElement) {
            currentStatusElement.textContent = '种植模式';
            currentStatusElement.className = 'status-value';
        }
        
        // 移除所有野兽元素
        const beastElements = document.querySelectorAll('.beast');
        beastElements.forEach(element => {
            element.remove();
        });
        
        // 收集所有已清理杂草但未领取的物品
        const collectedItems = [];
        
        // 将所有非作物地块和非果实地块重置为杂草
        for (let i = 0; i < this.farm.tiles.length; i++) {
            const tile = this.farm.tiles[i];
            
            // 如果是物品地块且有物品，则收集物品
            if (tile.type === TILE_TYPES.ITEM && tile.item) {
                const collectResult = this.farm.collectItem(i);
                if (collectResult) {
                    collectedItems.push(collectResult);
                    // 如果不是遗物，将收集的物品添加到背包中
                    if (collectResult.name !== '遗物') {
                        this.inventory.addItem(
                            collectResult.name, 
                            collectResult.quantity || 1, 
                            collectResult.quality || null, 
                            collectResult.type || null
                        );
                        this.showMessage(`获得 ${collectResult.name}${collectResult.type ? '（' + collectResult.type + '）' : ''}${collectResult.quality ? ' 品质:' + collectResult.quality : ''}`, 'success');
                    }
                }
            }
        }
        this.farm.initWeeds()
        // 添加刷新农场显示
        this.refreshFarmDisplay();
        
        // 重置守卫模式状态
        this.farm.guarding = false;
        
        // 清除野兽并停止计时器
        this.farm.beasts.clear();
        
        if (this.beastActionInterval) {
            clearInterval(this.beastActionInterval);
            this.beastActionInterval = null;
        }
        
        if (this.battleTimerInterval) {
            clearInterval(this.battleTimerInterval);
            this.battleTimerInterval = null;
        }
        
        // 移除野兽点击事件
        document.getElementById('farm-grid').removeEventListener('click', this.handleBattleClick);
        
        // 如果战斗成功，增加遗物层级并给予奖励
        if (success) {
            // 增加层级
            this.farm.level++;
            
            // 显示提示
            this.showMessage(`守卫成功！层级提升至 ${this.farm.level}`, 'success');
            
            // 更新UI
            this.updateUI();
            
            // 检查是否需要解锁新功能
            this.updateFeatureAvailability();
        } else {
            // 失败时，作物受到伤害，失去一些血量

            // 计算伤害比例，基于当前层级，最低10%，最高50%
            const baseRatio = 0.1; // 10%
            const levelRatio = 0.4 * (this.level / 10); // 最高40%
            const damageRatio = Math.min(0.5, baseRatio + levelRatio); // 总计最高50%

            for (let i = 0; i < this.tiles.length; i++) {
                const tile = this.tiles[i];

                if (tile.type === TILE_TYPES.GROWING_CROP || tile.type === TILE_TYPES.MATURE_CROP) {
                    // 作物和果实损失总血量的10%~50%
                    if (tile.crop) {
                        const damageTaken = Math.ceil(tile.crop.totalHealth * damageRatio);
                        tile.crop.takeDamage(damageTaken);
                        tile.health = tile.crop.currentHealth;
                    }
                }
            }
            // 战斗失败，显示提示
            this.showMessage(`守卫失败，层级保持在 ${this.farm.level}`, 'error');
        }
        
        // 如果收集了物品，显示汇总信息
        if (collectedItems.length > 0) {
            this.showMessage(`战斗结束，获得了 ${collectedItems.length} 个物品`, 'success');
        }
        
        // 更新背包按钮显示
        this.updateBackpackButton();
        
        return success;
    }

    useWorker() {
        if (this.workers > this.busyWorkers) {
            this.busyWorkers++;
            this.updateUI();
            
            return true;
        }
        this.showMessage('没有空闲工人！', 'error');
        return false;
    }

    updateTileVisual(index) {
        const tile = this.farm.tiles[index];
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        
        if (!tileElement) return;
        
        // 保存倒计时元素（如果存在）
        const relicCountdown = tileElement.querySelector('.relic-countdown');
        
        // 保存脉冲效果状态
        const hasPulseEffect = tileElement.classList.contains('relic-pulse');
        
        // 清除之前的所有类和内容
        tileElement.className = 'farm-tile';
        tileElement.innerHTML = '';
        
        // 获取槽位等级
        const slotLevel = this.farm.slots[index].level || 1;
        
        // 根据地块类型添加适当的类和图标
        switch (tile.type) {
            case TILE_TYPES.EMPTY:
                tileElement.classList.add('empty-tile');
                
                // 在守卫模式下，添加一个透明的图标容器
                if (this.farm.guarding) {
                    tileElement.classList.add('empty');
                    const iconSpan = document.createElement('span');
                    iconSpan.className = 'transparent-icon';
                    iconSpan.innerHTML = ITEM_ICONS.EMPTY;
                    tileElement.appendChild(iconSpan);
                    
                    this.addLevelDisplay(tileElement, slotLevel);
                    // 不再显示攻击力
                } else {
                    tileElement.innerHTML = ITEM_ICONS.EMPTY;
                    // 在普通模式下也显示等级
                    this.addLevelDisplay(tileElement, slotLevel);
                }
                break;
                
            case TILE_TYPES.WEED:
                tileElement.classList.add('weed-tile');
                
                // 在守卫模式下，添加一个透明的图标容器
                if (this.farm.guarding) {
                    tileElement.classList.add('weed');
                    const iconSpan = document.createElement('span');
                    iconSpan.className = 'transparent-icon';
                    iconSpan.innerHTML = ITEM_ICONS.WEED;
                    tileElement.appendChild(iconSpan);
                    
                    this.addHealthBar(tileElement, tile.health, tile.maxHealth);
                    this.addLevelDisplay(tileElement, slotLevel);
                    // 不再显示攻击力
                } else {
                    tileElement.innerHTML = ITEM_ICONS.WEED;
                    // 在普通模式下也显示等级
                    this.addLevelDisplay(tileElement, slotLevel);
                }
                break;
                
            case TILE_TYPES.GROWING_CROP:
                tileElement.classList.add('growing-crop-tile');
                tileElement.innerHTML = ITEM_ICONS.GROWING_CROP;
                
                // 添加生长进度
                if (tile.crop) {
                    const progressBar = document.createElement('div');
                    // progressBar.className = 'growth-progress';
                    const progress = tile.crop.getGrowthProgress();
                    progressBar.style.width = `${progress}%`;
                    tileElement.appendChild(progressBar);
                }
                
                // 在守卫模式下添加血量等信息显示
                if (this.farm.guarding && tile.crop) {
                    this.addHealthBar(tileElement, tile.crop.currentHealth, tile.crop.totalHealth);
                    this.addLevelDisplay(tileElement, slotLevel);
                    // 不再显示攻击力
                } else if (tile.crop) {
                    // 在普通模式下显示等级和血量
                    this.addLevelDisplay(tileElement, slotLevel);
                    this.addHealthBar(tileElement, tile.crop.currentHealth, tile.crop.totalHealth);
                }
                break;
                
            case TILE_TYPES.MATURE_CROP:
                tileElement.classList.add('mature-crop-tile');
                tileElement.innerHTML = ITEM_ICONS.MATURE_CROP;
                tileElement.classList.add('pulse'); // 添加闪烁效果
                
                // 在守卫模式下添加血量等信息显示
                if (this.farm.guarding && tile.crop) {
                    this.addHealthBar(tileElement, tile.crop.currentHealth, tile.crop.totalHealth);
                    this.addLevelDisplay(tileElement, slotLevel);
                    // 不再显示攻击力
                } else if (tile.crop) {
                    // 在普通模式下显示等级和血量
                    this.addLevelDisplay(tileElement, slotLevel);
                    this.addHealthBar(tileElement, tile.crop.currentHealth, tile.crop.totalHealth);
                }
                break;
                
            case TILE_TYPES.ITEM:
                tileElement.classList.add('item-tile');
                
                if (tile.item) {
                    switch (tile.item.name) {
                        case '种子':
                            tileElement.innerHTML = ITEM_ICONS.SEED;
                            break;
                        case '宠物':
                            tileElement.innerHTML = ITEM_ICONS.ANIMAL;
                            break;
                        case '炸弹':
                            tileElement.innerHTML = ITEM_ICONS.BOMB;
                            break;
                        case '水壶':
                            tileElement.innerHTML = ITEM_ICONS.WATER;
                            break;
                        case '遗物':
                            tileElement.innerHTML = ITEM_ICONS.RELIC;
                            tileElement.classList.add('relic-tile', 'bouncing');
                            
                            // 如果之前有脉冲效果，恢复它
                            if (hasPulseEffect) {
                                tileElement.classList.add('relic-pulse');
                            }
                            break;
                        default:
                            tileElement.innerHTML = ITEM_ICONS.UNKNOWN;
                    }
                    
                    // 在守卫模式下添加血量等信息显示，但遗物地块除外
                    if (this.farm.guarding) {
                        if (!(tile.item && tile.item.name === '遗物')) {
                            this.addHealthBar(tileElement, tile.health, tile.maxHealth);
                            this.addLevelDisplay(tileElement, slotLevel);
                            // 不再显示攻击力
                        }
                    } else {
                        // 在普通模式下也显示等级，但遗物地块除外
                        if (!(tile.item && tile.item.name === '遗物')) {
                            this.addLevelDisplay(tileElement, slotLevel);
                        }
                    }
                } else {
                    tileElement.innerHTML = ITEM_ICONS.UNKNOWN;
                    // 在普通模式下也显示等级
                    this.addLevelDisplay(tileElement, slotLevel);
                }
                break;
        }
        
        // 数据属性用于存储地块信息
        tileElement.dataset.index = index;
        tileElement.dataset.type = tile.type;
        
        // 如果有倒计时元素，重新添加到DOM中
        if (relicCountdown && tile.type === TILE_TYPES.ITEM && tile.item && tile.item.name === '遗物') {
            tileElement.appendChild(relicCountdown);
        }
    }
    
    // 添加血量条显示方法
    addHealthBar(tileElement, currentHealth, maxHealth) {
        const healthBar = document.createElement('div');
        healthBar.className = 'health-bar';
        
        const healthFill = document.createElement('div');
        healthFill.className = 'health-fill';
        const healthPercent = Math.max(0, (currentHealth / maxHealth) * 100);
        healthFill.style.width = `${healthPercent}%`;
        
        // 根据血量百分比添加不同的类
        if (healthPercent > 70) {
            healthFill.classList.add('high');
        } else if (healthPercent > 30) {
            healthFill.classList.add('medium');
        } else {
            healthFill.classList.add('low');
        }
        
        healthBar.appendChild(healthFill);
        tileElement.appendChild(healthBar);
        
        // 添加文本显示实际血量
        const healthText = document.createElement('div');
        healthText.className = 'health-text';
        healthText.textContent = `${Math.ceil(currentHealth)}/${maxHealth}`;
        tileElement.appendChild(healthText);
    }
    
    // 添加等级显示方法
    addLevelDisplay(tileElement, level) {
        const levelBadge = document.createElement('div');
        levelBadge.className = 'level-badge';
        levelBadge.textContent = `Lv${level}`;
        tileElement.appendChild(levelBadge);
    }
    
    // 添加攻击力显示方法
    addAttackDisplay(tileElement, attackPower) {
        const attackBadge = document.createElement('div');
        attackBadge.className = 'attack-badge';
        attackBadge.textContent = `攻击:${attackPower}`;
        tileElement.appendChild(attackBadge);
    }

    updateUI() {
        // 记录旧值，用于检测变化
        const oldWorkers = parseInt(document.getElementById('stamina-value').textContent.split('/')[0]) || this.workers;
        const oldGold = parseInt(document.getElementById('gold-value').textContent) || this.gold;
        const oldScore = parseInt(document.getElementById('score-value').textContent) || this.score;
        const oldCropCount = parseInt(document.getElementById('crop-count').textContent.split('/')[0]) || this.farm.activeCrops;
        
        // 更新值
        document.getElementById('stamina-value').textContent = `${this.workers - this.busyWorkers}/${this.workers}`;
        document.getElementById('stamina-bar').style.width = `${((this.workers - this.busyWorkers) / this.workers) * 100}%`;
        document.getElementById('gold-value').textContent = this.gold;
        document.getElementById('score-value').textContent = this.score;
        document.getElementById('crop-count').textContent = `${this.farm.activeCrops}/${this.farm.maxCrops}`;
        
        // 检测并添加值变化动画
        this.animateValueChange('stamina-value', this.workers - this.busyWorkers, oldWorkers);
        this.animateValueChange('gold-value', this.gold, oldGold);
        this.animateValueChange('score-value', this.score, oldScore);
        this.animateValueChange('crop-count', this.farm.activeCrops, oldCropCount);
        
        this.updateSeedButton();
        this.updateWaterButton();
        this.updatePetButton();
        this.updateStatusBar();
        this.updatePotionButton();
        
        // 检查并更新功能解锁状态
        this.updateFeatureAvailability();
        
        // 更新背包按钮显示
        this.updateBackpackButton();
    }
    
    // 添加值变化的动画效果
    animateValueChange(elementId, newValue, oldValue) {
        if (newValue === oldValue) return;
        
        const element = document.getElementById(elementId);
        
        // 清除旧的类
        element.classList.remove('value-increase', 'value-decrease', 'value-changed');
        
        // 添加新的类和动画
        setTimeout(() => {
            if (newValue > oldValue) {
                element.classList.add('value-increase', 'value-changed');
            } else if (newValue < oldValue) {
                element.classList.add('value-decrease', 'value-changed');
            }
            
            // 动画结束后移除类
            setTimeout(() => {
                element.classList.remove('value-increase', 'value-decrease', 'value-changed');
            }, 1000);
        }, 10);
    }
    
    // 更新状态栏信息
    updateStatusBar() {
        // 更新场景状态
        const currentStatusElement = document.getElementById('current-status');
        if (!this.farm.guarding) {
            currentStatusElement.textContent = '种植模式';
            currentStatusElement.className = 'status-value';
        }
        
        // 统计地块类型数量
        let growingCropCount = 0;
        let matureCropCount = 0;
        let itemCount = 0;
        
        this.farm.tiles.forEach(tile => {
            if (tile.type === TILE_TYPES.GROWING_CROP) {
                growingCropCount++;
            } else if (tile.type === TILE_TYPES.MATURE_CROP) {
                matureCropCount++;
            } else if (tile.type === TILE_TYPES.ITEM && tile.item) {
                itemCount++;
            }
        });
        
        // 更新地块统计
        document.getElementById('growing-crop-count').textContent = `作物:${growingCropCount}`;
        document.getElementById('mature-crop-count').textContent = `果实:${matureCropCount}`;
        document.getElementById('item-count').textContent = `物品:${itemCount}`;
        
        // 添加层级显示
        const statusBar = document.getElementById('status-bar');
        
        // 检查是否已存在层级元素
        let relicLevelElement = document.getElementById('relic-level');
        if (!relicLevelElement) {
            relicLevelElement = document.createElement('div');
            relicLevelElement.id = 'relic-level';
            relicLevelElement.className = 'status-item';
            statusBar.appendChild(relicLevelElement);
        }
        
        relicLevelElement.innerHTML = `<span class="status-label">遗物层级:</span><span class="status-value">L${this.farm.level}</span>`;
    }

    showMessage(message, type = 'info') {
        const messageElement = document.createElement('div');
        messageElement.className = `message message-${type}`;
        messageElement.textContent = message;
        this.messageContainer.appendChild(messageElement);
        
        this.messageContainer.scrollTop = this.messageContainer.scrollHeight;
        
        setTimeout(() => {
            messageElement.remove();
        }, 30000);
    }

    updateBackpackButton() {
        const backpackBtn = document.getElementById('backpack-btn');
        // 添加安全检查，确保元素存在
        if (backpackBtn) {
            const totalItems = this.inventory.getTotalItems();
            backpackBtn.innerHTML = `
                <span>背包</span>
                <small>(${totalItems})</small>
            `;
        }
    }

    // 添加showBackpackPanel作为showBackpack的别名
    showBackpackPanel() {
        this.showBackpack();
    }

    showBackpack() {
        const panel = document.getElementById('backpack-panel');
        const itemsContainer = document.getElementById('backpack-items');
        itemsContainer.innerHTML = '';
        
        const items = this.inventory.getItems();
        items.forEach(item => {
            const itemElement = document.createElement('div');
            itemElement.className = 'backpack-item';
            let itemName = item.name;
            
            if (item.quality) {
                itemName += ` (${item.quality}级)`;
            } else if (item.type && (item.name === '水壶' || item.name === '宠物')) {
                itemName += ` (${item.type})`;
            }
            
            let useButtonHtml = '';
            if (item.name === '种子') {
                useButtonHtml = `<button onclick="window.game.useItem('${item.name}', ${item.quality || null})">使用</button>`;
            } else if (item.name === '水壶') {
                useButtonHtml = `<button onclick="window.game.useItem('${item.name}', null, '${item.type}')">使用</button>`;
            } else {
                useButtonHtml = `<button onclick="window.game.useItem('${item.name}')">使用</button>`;
            }
            
            itemElement.innerHTML = `
                <span>${itemName}</span>
                <span>数量: ${item.quantity}</span>
                ${useButtonHtml}
            `;
            itemsContainer.appendChild(itemElement);
        });
        
        panel.classList.add('active');
        
        const closeButton = document.createElement('button');
        closeButton.textContent = '关闭';
        closeButton.className = 'close-btn';
        closeButton.addEventListener('click', () => {
            panel.classList.remove('active');
        });
        panel.appendChild(closeButton);
    }

    useItem(name, quality = null, type = null) {
        if (name === '种子') {
            this.showSeedSelection(quality);
            this.updateSeedButton();
        } else if (name === '水壶') {
            this.setMode('water');
            this.selectedWaterType = type;
            this.selectedWaterPotType = type;  // 确保设置正确的水壶类型
            this.showMessage(`已选择${type}，点击作物浇水`);
            this.updateWaterButton();
            document.getElementById('backpack-panel').classList.remove('active');
        } else if (name === '宠物') {
            // 直接启用宠物的辅助能力
            this.selectedPetType = type;
            this.farm.activatePet(type);
            this.showMessage(`已启用${type}的辅助能力`);
            document.getElementById('backpack-panel').classList.remove('active');
            this.updatePetButton();
        } else if (name === '急救') {
            // 使用急救
            this.selectedPotionType = type;
            this.showMessage(`已使用${type}急救`);
            document.getElementById('backpack-panel').classList.remove('active');
            this.updatePotionButton();
        } else {
            this.showMessage(`使用了${name}`);
            document.getElementById('backpack-panel').classList.remove('active');
        }
    }

    showSeedSelection(quality) {
        // 获取所有可用的种子（数量大于0）
        const seeds = this.inventory.getItems()
            .filter(item => item.name === '种子' && item.quantity > 0)
            .sort((a, b) => b.quality - a.quality); // 按品质从高到低排序
            
        if (seeds.length === 0) {
            this.showMessage('背包中没有可用的种子！', 'error');
            return;
        }

        // 使用面板而不是创建新元素
        const seedPanel = document.getElementById('seed-panel');
        const seedItems = document.getElementById('seed-items');
        seedItems.innerHTML = '';
        
        seeds.forEach(seed => {
            const seedElement = document.createElement('div');
            seedElement.className = 'seed-item';
            if (seed.quality === this.selectedSeedQuality) {
                seedElement.classList.add('selected');
            }
            seedElement.innerHTML = `
                <span>${seed.quality}级种子 (${seed.quantity}个)</span>
                <button onclick="window.game.selectSeed(${seed.quality})">选择</button>
            `;
            seedItems.appendChild(seedElement);
        });
        
        seedPanel.classList.add('active');
        
        // 添加关闭按钮
        const closeButton = document.createElement('button');
        closeButton.textContent = '关闭';
        closeButton.className = 'close-btn';
        closeButton.addEventListener('click', () => {
            seedPanel.classList.remove('active');
        });
        seedPanel.appendChild(closeButton);
    }

    selectSeed(quality) {
        this.selectedSeedQuality = quality;
        
        // 检查选择的种子是否还有剩余
        const seeds = this.inventory.getItems().filter(item => 
            item.name === '种子' && item.quality === this.selectedSeedQuality
        );
        
        if (seeds.length === 0 || seeds[0].quantity <= 0) {
            // 当前选择的种子已用完，尝试自动选择其他可用种子
            const availableSeeds = this.inventory.getItems()
                .filter(item => item.name === '种子' && item.quantity > 0)
                .sort((a, b) => b.quality - a.quality); // 按品质从高到低排序
            
            if (availableSeeds.length > 0) {
                const newSeed = availableSeeds[0];
                this.selectedSeedQuality = newSeed.quality;
                this.showMessage(`选择的${quality}级种子已用完，自动选择${newSeed.quality}级种子`, 'success');
            } else {
                this.showMessage(`没有可用的种子了！`, 'error');
                this.selectedSeedQuality = null;
            }
        } else {
            this.showMessage(`已选择${quality}级种子，请点击空地种植`);
        }
        
        document.getElementById('seed-panel').classList.remove('active');
        this.updateSeedButton();
        
        // 触发种子选择事件，用于新手引导
        if (this.tutorialManager) {
            this.tutorialManager.triggerAction('seed-select', { quality: quality });
        }
    }

    startWorkerReturn() {
        // 不需要定期增加工人，因为我们使用setTimeout在工人完成工作后回归
    }

    buyFromMarket(itemName) {
        const result = this.market.buyItem(itemName);
        if (result) {
            if (this.gold >= result.cost) {
                this.gold -= result.cost;
                this.inventory.addItem(result.name, result.quantity);
                this.showMessage(`购买了 ${result.name} x${result.quantity}`);
                this.updateUI();
            } else {
                this.showMessage('金币不足！');
            }
        }
    }

    showSellFruitPanel() {
        const fruits = this.inventory.getItems().filter(item => item.name === '果实');
        if (fruits.length === 0) {
            this.showMessage('背包中没有果实可以卖出！', 'error');
            return;
        }

        // 创建一个临时的果实销售面板
        const marketPanel = document.getElementById('market-panel');
        marketPanel.classList.remove('active');

        const sellPanel = document.createElement('div');
        sellPanel.id = 'sell-fruit-panel';
        sellPanel.className = 'panel';
        
        const panelTitle = document.createElement('h2');
        panelTitle.textContent = '卖出果实';
        sellPanel.appendChild(panelTitle);
        
        const fruitItems = document.createElement('div');
        fruitItems.className = 'sell-fruit-items';
        
        fruits.forEach(fruit => {
            const fruitElement = document.createElement('div');
            fruitElement.className = 'sell-fruit-item';
            
            const basePrice = fruit.quality * 2;
            fruitElement.innerHTML = `
                <span>${fruit.quality}级果实 (${fruit.quantity}个)</span>
                <span>单价: ${basePrice}金币</span>
                <button onclick="window.game.sellFruit(${fruit.quality})">卖出1个</button>
                ${fruit.quantity > 1 ? `<button onclick="window.game.sellFruit(${fruit.quality}, ${fruit.quantity})">全部卖出</button>` : ''}
            `;
            fruitItems.appendChild(fruitElement);
        });
        
        sellPanel.appendChild(fruitItems);
        
        // 添加关闭按钮
        const closeButton = document.createElement('button');
        closeButton.textContent = '返回';
        closeButton.className = 'close-btn';
        closeButton.addEventListener('click', () => {
            document.body.removeChild(sellPanel);
            this.market.show();
        });
        sellPanel.appendChild(closeButton);
        
        document.body.appendChild(sellPanel);
        sellPanel.classList.add('active');
    }
    
    sellFruit(quality, quantity = 1) {
        const result = this.market.sellFruit(quality, quantity);
        if (result.success) {
            // 从背包中移除果实
            this.inventory.addItem('果实', -quantity, quality);
            
            // 添加金币
            this.gold += result.gold;
            
            // 显示消息
            this.showMessage(`卖出${quantity}个${quality}级果实，获得${result.gold}金币！`, 'success');
            
            // 更新UI
            this.updateUI();
            
            // 检查是否已经卖完所有果实
            const remainingFruits = this.inventory.getItems().filter(item => item.name === '果实');
            if (remainingFruits.length === 0) {
                // 如果已经没有果实了，关闭销售面板
                const sellPanel = document.getElementById('sell-fruit-panel');
                if (sellPanel) {
                    document.body.removeChild(sellPanel);
                    this.market.show();
                }
            } else {
                // 否则刷新销售面板
                this.showSellFruitPanel();
            }
        }
    }

    startCropGrowth() {
        let updateCounter = 0; // 添加一个计数器用于控制进度条更新频率
        setInterval(() => {
            try {
                // 降低更新频率，减少性能压力
                // 记录更新前的成熟状态
                const beforeUpdate = this.farm.tiles.map(tile => 
                    (tile.type === TILE_TYPES.MATURE_CROP && tile.crop && tile.crop.isMature)
                );
                
                // 更新作物生长状态
                this.farm.updateCrops();
                
                // 每3秒更新一次进度条显示，减少性能压力
                updateCounter++;
                if (updateCounter >= 3) {
                    this.updateProgressDisplay();
                    // 同时更新地块上的进度条
                    this.refreshCropTiles();
                    updateCounter = 0;
                }
                
                // 更新后检查新成熟的作物
                this.farm.tiles.forEach((tile, index) => {
                    // 如果一个作物刚刚成熟（之前不是成熟状态，现在是成熟状态）
                    if (tile.type === TILE_TYPES.MATURE_CROP && tile.crop && tile.crop.isMature && !beforeUpdate[index]) {
                        this.showMessage(`一个${tile.crop.quality}级作物已成熟，可以收获了！`, 'success');
                        // 添加一个视觉提示
                        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
                        if (tileElement) {
                            tileElement.classList.add('new-fruit');
                            setTimeout(() => {
                                tileElement.classList.remove('new-fruit');
                            }, 3000);
                        }
                        
                        // 触发作物成熟事件，用于新手引导
                        if (this.tutorialManager) {
                            this.tutorialManager.triggerAction('crop-matured', { index: index, quality: tile.crop.quality });
                        }
                    }
                });
            } catch (e) {
                console.error('更新作物生长时出错:', e);
            }
        }, 1000);
    }
    
    // 加速所有作物直接成熟（用于新手引导）
    accelerateCropGrowth() {
        try {
            let maturedCount = 0;
            
            // 遍历所有地块
            this.farm.tiles.forEach((tile, index) => {
                // 检查是否是生长中的作物
                if (tile.type === TILE_TYPES.GROWING_CROP && tile.crop && !tile.crop.isMature) {
                    // 将作物的当前生命值设置为总生命值，使其立即成熟
                    tile.crop.currentHealth = tile.crop.totalHealth;
                    tile.crop.isMature = true;
                    tile.type = TILE_TYPES.MATURE_CROP;
                    
                    // 计数成熟的作物数量
                    maturedCount++;
                    
                    // 添加视觉提示
                    const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
                    if (tileElement) {
                        tileElement.classList.add('new-fruit');
                        setTimeout(() => {
                            tileElement.classList.remove('new-fruit');
                        }, 3000);
                    }
                    
                    // 触发作物成熟事件，用于新手引导
                    if (this.tutorialManager) {
                        this.tutorialManager.triggerAction('crop-matured', { index: index, quality: tile.crop.quality });
                    }
                }
            });
            
            // 更新作物进度显示
            this.updateProgressDisplay();
            
            // 刷新作物地块的视觉显示
            this.refreshCropTiles();
            
            console.log(`加速成熟了 ${maturedCount} 个作物`);
            
            if (maturedCount > 0) {
                this.showMessage(`所有作物已立即成熟！`, 'success');
            }
            
            return maturedCount;
        } catch (e) {
            console.error('加速作物生长时出错:', e);
            return 0;
        }
    }

    // 更新作物生长, 野兽血量进度显示
    updateProgressDisplay() {
        const progressContainer = document.getElementById('crop-progress-container');
        if (!progressContainer) return;
        
        // 清空容器
        progressContainer.innerHTML = '';
        
        // 添加野兽进度显示
        if (this.farm.guarding && this.farm.beasts.size > 0) {
            const beastsArray = Array.from(this.farm.beasts.values());
            beastsArray.forEach(beast => {
                const beastProgress = document.createElement('div');
                beastProgress.className = 'progress-item beast-progress';
                
                let beastIcon = '🦊'; // 默认图标
                switch(beast.type) {
                    case '田鼠':
                        beastIcon = '🐭';
                        break;
                    case '野兔':
                        beastIcon = '🐰';
                        break;
                    case '狐狸':
                        beastIcon = '🦊';
                        break;
                    case '野猪':
                        beastIcon = '🐗';
                        break;
                    case '狼':
                        beastIcon = '🐺';
                        break;
                    case '蛇':
                        beastIcon = '🐍';
                        break;
                    case '熊':
                        beastIcon = '🐻';
                        break;
                    case '小狐狸': // 向后兼容
                        beastIcon = '🦊';
                        break;
                }
                
                const healthPercent = (beast.health / beast.maxHealth) * 100;
                
                beastProgress.innerHTML = `
                    <div class="progress-header">
                        <span class="beast-icon">${beastIcon}</span>
                        <span class="beast-type">${beast.type}</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill beast-health" style="width: ${Math.round(healthPercent)}%"></div>
                    </div>
                    <span class="progress-text">
                        ${Math.round(beast.health)}/${beast.maxHealth}
                    </span>
                `;
                
                progressContainer.appendChild(beastProgress);
            });
            
            // 如果有野兽，添加一个分隔线
            if (this.farm.beasts.size > 0 && this.farm.getCropProgresses().length > 0) {
                const divider = document.createElement('div');
                divider.className = 'progress-divider';
                progressContainer.appendChild(divider);
            }
        }
        
        // 显示作物生长进度
        this.farm.getCropProgresses().forEach(({ index, progress, isMature }) => {
            const progressBar = document.createElement('div');
            progressBar.className = 'crop-progress';
            
            // 获取当前作物的详细信息
            const crop = this.farm.tiles[index].crop;
            const currentHealth = crop ? crop.currentHealth : 0;
            const totalHealth = crop ? crop.totalHealth : 0;
            
            progressBar.innerHTML = `
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${Math.round(progress)}%"></div>
                </div>
                <span class="progress-text">
                    ${isMature ? '已成熟' : `${Math.round(progress)}%`}<br>
                    ${!isMature ? `(${Math.round(currentHealth)}/${totalHealth})` : ''}
                </span>
            `;
            progressContainer.appendChild(progressBar);
        });
    }

    // 刷新所有作物的图标显示
    refreshCropTiles() {
        this.farm.tiles.forEach((tile, index) => {
            if ((tile.type === TILE_TYPES.GROWING_CROP || tile.type === TILE_TYPES.MATURE_CROP) && tile.crop) {
                this.updateTileVisual(index);
            }
        });
    }

    updateSeedButton() {
        const button = document.getElementById('seed-btn');
        
        // 检查是否有种子
        const seeds = this.inventory.getItems().filter(item => item.name === '种子');
        
        if (seeds.length === 0 || seeds.reduce((sum, seed) => sum + seed.quantity, 0) <= 0) {
            // 没有种子时显示灰色按钮
            button.innerHTML = `<span class="tool-icon">${this.itemGuide['种子'].icon}</span>种子`;
            button.classList.add('no-seeds');
            this.selectedSeedQuality = null;
        } else {
            // 有种子，正常显示
            button.innerHTML = `<span class="tool-icon">${this.itemGuide['种子'].icon}</span>种子`;
            button.classList.remove('no-seeds');
            
            // 检查当前选择的种子是否还有剩余，如果没有则自动选择其他可用种子
            if (this.selectedSeedQuality) {
                const currentSelectedSeeds = seeds.filter(item => 
                    item.quality === this.selectedSeedQuality && item.quantity > 0
                );
                
                if (currentSelectedSeeds.length === 0) {
                    // 当前选择的种子已用完，尝试自动选择其他可用种子
                    const availableSeeds = seeds.filter(item => item.quantity > 0)
                        .sort((a, b) => b.quality - a.quality); // 按品质从高到低排序
                    
                    if (availableSeeds.length > 0) {
                        const newSeed = availableSeeds[0];
                        this.selectedSeedQuality = newSeed.quality;
                        this.showMessage(`${this.selectedSeedQuality}级种子已用完，自动选择${newSeed.quality}级种子`, 'info');
                    }
                }
            } else if (seeds.some(item => item.quantity > 0)) {
                // 如果没有选择种子但有可用种子，自动选择最高级别的
                const highestQualitySeed = seeds.filter(item => item.quantity > 0)
                    .sort((a, b) => b.quality - a.quality)[0];
                    
                if (highestQualitySeed) {
                    this.selectedSeedQuality = highestQualitySeed.quality;
                }
            }
        }
    }

    updateWaterButton() {
        const button = document.getElementById('water-btn');
        
        // 检查是否有水壶
        const waterPots = this.inventory.getItems().filter(item => item.name === '水壶');
        
        if (waterPots.length === 0 || waterPots.reduce((sum, pot) => sum + pot.quantity, 0) <= 0) {
            // 没有水壶时显示灰色按钮
            button.innerHTML = `<span class="tool-icon">${this.itemGuide['水壶'].icon}</span>水壶`;
            button.classList.add('no-waterpots');
            this.selectedWaterPotType = null;
            this.selectedWaterType = null;
        } else {
            // 有水壶，正常显示
            button.innerHTML = `<span class="tool-icon">${this.itemGuide['水壶'].icon}</span>水壶`;
            button.classList.remove('no-waterpots');
            
            // 检查当前选择的水壶是否还有剩余，如果没有则自动选择其他可用水壶
            if (this.selectedWaterPotType) {
                const currentSelectedWaterPots = waterPots.filter(item => 
                    item.type === this.selectedWaterPotType && item.quantity > 0
                );
                
                if (currentSelectedWaterPots.length === 0) {
                    // 当前选择的水壶已用完，尝试自动选择其他可用水壶
                    // 水壶类型优先级：超级水壶 > 大水壶 > 普通水壶
                    const waterPotRanking = {
                        '超级水壶': 3,
                        '大水壶': 2,
                        '普通水壶': 1
                    };
                    
                    const availableWaterPots = waterPots.filter(item => item.quantity > 0)
                        .sort((a, b) => {
                            // 按水壶等级排序（等级高的优先）
                            return (waterPotRanking[b.type] || 0) - (waterPotRanking[a.type] || 0);
                        });
                    
                    if (availableWaterPots.length > 0) {
                        const newWaterPot = availableWaterPots[0];
                        this.selectedWaterPotType = newWaterPot.type;
                        this.selectedWaterType = newWaterPot.type;
                        this.showMessage(`${this.selectedWaterPotType}已用完，自动选择${newWaterPot.type}`, 'info');
                    }
                }
            } else if (waterPots.some(item => item.quantity > 0)) {
                // 如果没有选择水壶但有可用水壶，自动选择最高级别的
                // 水壶类型优先级：超级水壶 > 大水壶 > 普通水壶
                const waterPotRanking = {
                    '超级水壶': 3,
                    '大水壶': 2,
                    '普通水壶': 1
                };
                
                const highestLevelWaterPot = waterPots.filter(item => item.quantity > 0)
                    .sort((a, b) => {
                        // 按水壶等级排序（等级高的优先）
                        return (waterPotRanking[b.type] || 0) - (waterPotRanking[a.type] || 0);
                    })[0];
                    
                if (highestLevelWaterPot) {
                    this.selectedWaterPotType = highestLevelWaterPot.type;
                    this.selectedWaterType = highestLevelWaterPot.type;
                }
            }
        }
    }

    showHelpPanel() {
        const panel = document.getElementById('help-panel');
        const itemsContainer = document.getElementById('help-items');
        const introContainer = document.getElementById('help-intro');
        const beastsContainer = document.getElementById('help-beasts');
        
        // 清空容器
        itemsContainer.innerHTML = '';
        introContainer.innerHTML = '';
        beastsContainer.innerHTML = '';
        
        // 添加关闭按钮
        const closeButton = document.createElement('button');
        closeButton.textContent = '×';
        closeButton.className = 'close-btn';
        closeButton.addEventListener('click', () => {
            panel.classList.remove('active');
        });
        panel.appendChild(closeButton);
        
        // 设置页签切换功能
        const tabs = panel.querySelectorAll('.help-tab');
        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                // 移除所有页签的active类
                tabs.forEach(t => t.classList.remove('active'));
                // 为当前页签添加active类
                tab.classList.add('active');
                
                // 获取目标内容区域
                const tabName = tab.getAttribute('data-tab');
                const tabContents = panel.querySelectorAll('.help-tab-content');
                
                // 隐藏所有内容区域
                tabContents.forEach(content => content.classList.remove('active'));
                
                // 显示当前页签对应的内容区域
                document.getElementById(`help-${tabName}`).classList.add('active');
            });
        });
        
        // 添加简介内容
        const introContent = `
            <div class="help-intro-content">
                <div class="help-intro-item">
                    <div class="help-intro-title">循环:</div>
                    <div class="help-intro-desc">种植作物 -> 收获果实 -> 提升地块等级 -> 地块等级高 -> 地块攻击和血量高 -> 冲层 -> 获得天赋点 -> 竞争赛季奖励</div>
                </div>
                <div class="help-intro-item">
                    <div class="help-intro-title">工人:</div>
                    <div class="help-intro-desc">清理杂草, 发现杂草下道具</div>
                </div>
                <div class="help-intro-item help-intro-indented">
                    <div class="help-intro-title">水壶:</div>
                    <div class="help-intro-desc">(种植模式)加快作物生长, (守卫模式)恢复作物血量</div>
                </div>
                <div class="help-intro-item help-intro-indented">
                    <div class="help-intro-title">种子:</div>
                    <div class="help-intro-desc">种植作物, 收获作物地块升级. (守卫模式)阻击5码内的野兽</div>
                </div>
                <div class="help-intro-item help-intro-indented">
                    <div class="help-intro-title">遗物:</div>
                    <div class="help-intro-desc">进入守卫模式, 每次胜利遗物层级+1, 层级决定了重生获得天赋点数</div>
                </div>
                <div class="help-intro-item help-intro-indented">
                    <div class="help-intro-title">宠物:</div>
                    <div class="help-intro-desc">各种独立的buff效果</div>
                </div>
                <div class="help-intro-item help-intro-indented">
                    <div class="help-intro-title">炸弹:</div>
                    <div class="help-intro-desc">清除中心点周围的杂草</div>
                </div>
                <div class="help-intro-item help-intro-indented">
                    <div class="help-intro-title">空地:</div>
                    <div class="help-intro-desc">可以用种子种植作物</div>
                </div>
                <div class="help-intro-item">
                    <div class="help-intro-title">急救:</div>
                    <div class="help-intro-desc">守卫模式中的主动技能</div>
                </div>
                <div class="help-intro-item">
                    <div class="help-intro-title">天赋:</div>
                    <div class="help-intro-desc">用天赋点进行各种强化</div>
                </div>
            </div>
        `;
        introContainer.innerHTML = introContent;
        
        // 添加物品图鉴信息
        for (const [itemName, info] of Object.entries(this.itemGuide)) {
            const itemElement = document.createElement('div');
            itemElement.className = 'help-item';
            
            itemElement.innerHTML = `
                <div class="help-item-icon">${info.icon}</div>
                <div class="help-item-info">
                    <div class="help-item-name">${itemName}</div>
                    <div class="help-item-desc">${info.description}</div>
                </div>
            `;
            
            itemsContainer.appendChild(itemElement);
        }
        
        // 添加野兽图鉴信息
        beastsContainer.innerHTML = `
            <div class="beast-guide-intro">
                <p>在守卫模式中，各种野兽会尝试攻击你的农场。了解它们的特性和弱点，可以更好地保护你的作物。</p>
            </div>
            <div class="beast-guide-container"></div>
        `;
        
        const beastGuideContainer = beastsContainer.querySelector('.beast-guide-container');
        
        for (const [beastName, info] of Object.entries(this.beastGuide)) {
            const beastElement = document.createElement('div');
            beastElement.className = 'beast-item';
            
            beastElement.innerHTML = `
                <div class="beast-item-header">
                    <div class="beast-item-icon">${info.icon}</div>
                    <div class="beast-item-title">
                        <div class="beast-item-name">${beastName}</div>
                        <div class="beast-item-type">${info.type}型</div>
                    </div>
                </div>
                <div class="beast-item-stats">
                    <div class="beast-stat">
                        <span class="stat-label">生命值:</span>
                        <span class="stat-value">${info.health}</span>
                    </div>
                    <div class="beast-stat">
                        <span class="stat-label">伤害:</span>
                        <span class="stat-value">${info.damage}</span>
                    </div>
                    <div class="beast-stat">
                        <span class="stat-label">速度:</span>
                        <span class="stat-value">${info.speed}</span>
                    </div>
                </div>
                <div class="beast-item-special">
                    <div class="special-title">特殊能力</div>
                    <div class="special-desc">${info.special}</div>
                </div>
                <div class="beast-item-strategy">
                    <div class="strategy-title">应对策略</div>
                    <div class="strategy-desc">${info.strategy}</div>
                </div>
            `;
            
            beastGuideContainer.appendChild(beastElement);
        }
        
        // 显示面板
        panel.classList.add('active');
    }

    showPetSelection() {
        // 防止频繁点击导致的重复执行
        if (this.isShowingPetPanel) {
            return;
        }
        
        this.isShowingPetPanel = true;
        
        const pets = this.inventory.getItems().filter(item => item.name === '宠物');
        if (pets.length === 0) {
            this.showMessage('背包中没有宠物！', 'error');
            this.isShowingPetPanel = false;
            return;
        }

        // 使用宠物选择面板
        const petPanel = document.getElementById('pet-panel');
        const petItems = document.getElementById('pet-items');
        petItems.innerHTML = '';
        
        // 获取当前激活的宠物
        const activePet = this.farm.getActivePet();

        if (pets.length === 0) {
            // 如果没有宠物，显示提示信息
            const emptyElement = document.createElement('div');
            emptyElement.className = 'pet-item empty';
            emptyElement.innerHTML = `
                <span class="empty-text">您还没有宠物</span>
                <div class="pet-info">
                    通过清理杂草有机会发现宠物
                </div>
            `;
            petItems.appendChild(emptyElement);
        } else {
            // 有宠物，正常显示
            pets.forEach(pet => {
                const petElement = document.createElement('div');
                petElement.className = 'pet-item';
                
                // 检查该动物是否已激活
                if (activePet === pet.type) {
                    petElement.classList.add('selected');
                }
                
                let buttonText = '启用';
                let buttonAction = `onclick="window.game.selectPet('${pet.type}')"`;
                
                // 如果已经激活，显示"已启用"
                if (activePet === pet.type) {
                    buttonText = '已启用';
                    buttonAction = '';
                }
                
                petElement.innerHTML = `
                    <span>${pet.type} (${pet.level}级)</span>
                    <div class="pet-info">
                        ${this.getPetDescription(pet.type)}
                    </div>
                    <button ${buttonAction}>${buttonText}</button>
                `;
                petItems.appendChild(petElement);
            });
        }
        
        petPanel.classList.add('active');
        
        // 添加关闭按钮
        const closeButton = document.createElement('button');
        closeButton.textContent = '关闭';
        closeButton.className = 'close-btn';
        closeButton.addEventListener('click', () => {
            petPanel.classList.remove('active');
            this.isShowingPetPanel = false;
        });
        petPanel.appendChild(closeButton);
        
        // 设置一个延时，确保panel关闭后才能再次打开
        setTimeout(() => {
            this.isShowingPetPanel = false;
        }, 300);
    }
    
    // 获取宠物的描述
    getPetDescription(type) {
        // 获取宠物的等级
        const petLevel = this.getPetLevel(type);

        switch(type) {
            case '兔子':
                // 基础效果：每60秒清理一块杂草
                // 每级额外增加10%几率清理额外的杂草，最高50%
                if (petLevel <= 1) {
                    return '每60秒自动清理一块杂草';
                } else {
                    const extraChance = Math.min(0.5, (petLevel - 1) * 0.1) * 100;
                    return `每60秒自动清理一块杂草，${extraChance.toFixed(0)}%几率清理额外杂草`;
                }
            case '看门狗':
                // 基础效果：减少30%的伤害
                // 每级额外增加3%减伤，最高60%
                const defenseRate = (0.3 + Math.min(0.3, (petLevel - 1) * 0.03)) * 100;
                if (petLevel <= 1) {
                    return '防御野兽攻击，减少30%的伤害';
                } else {
                    return `防御野兽攻击，减少${defenseRate.toFixed(0)}%的伤害`;
                }
            case '小鸡':
                // 基础效果：增加20%的生长速度
                // 每级额外增加4%生长速度，最高60%
                const growthBoost = (0.2 + Math.min(0.4, (petLevel - 1) * 0.04)) * 100;
                if (petLevel <= 1) {
                    return '增加作物生长速度20%';
                } else {
                    return `增加作物生长速度${growthBoost.toFixed(0)}%`;
                }
            default:
                return '';
        }
    }

    // 获取指定类型宠物的等级
    getPetLevel(type) {
        const pets = this.inventory.getItems().filter(item => item.name === '宠物' && item.type === type);
        return pets.length > 0 ? pets[0].level : 0;
    }

    // 获取当前激活宠物的等级
    getActivePetLevel() {
        const activePet = this.farm.getActivePet();
        return activePet ? this.getPetLevel(activePet) : 0;
    }

    // 修改Farm类的getActivePetLevel方法以使用Game类的方法
    overrideFarmPetLevelMethod() {
        // 使用闭包保留this引用
        const self = this;
        // 重写Farm类的getActivePetLevel方法
        this.farm.getActivePetLevel = function() {
            return self.getActivePetLevel();
        };
    }

    selectPet(type) {
        this.selectedPetType = type;
        this.farm.activatePet(type);
        
        // 获取宠物等级
        const petLevel = this.getPetLevel(type);
        this.showMessage(`已启用${type}(${petLevel}级)的辅助能力`);
        
        document.getElementById('pet-panel').classList.remove('active');
        this.updatePetButton();
        this.isShowingPetPanel = false;
    }

    updatePetButton() {
        const button = document.getElementById('pet-btn');
        const pets = this.inventory.getItems().filter(item => item.name === '宠物');
        const activePet = this.farm.getActivePet();
        
        if (pets.length === 0) {
            // 没有宠物时显示灰色按钮
            button.innerHTML = `<span class="tool-icon">${this.itemGuide['宠物'].icon}</span>宠物`;
            button.classList.add('no-pets');
        } else if (activePet) {
            // 有已激活的宠物
            const activePetLevel = this.getPetLevel(activePet);
            button.innerHTML = `<span class="tool-icon">${this.itemGuide['宠物'].icon}</span>${activePet} (${activePetLevel}级)`;
            button.classList.remove('no-pets');
        } else {
            // 有宠物但没有激活
            button.innerHTML = `<span class="tool-icon">${this.itemGuide['宠物'].icon}</span>宠物`;
            button.classList.remove('no-pets');
        }
    }

    // 刷新整个农场的显示
    refreshFarmDisplay() {
        for (let i = 0; i < this.farm.tiles.length; i++) {
            this.updateTileVisual(i);
        }
    }
    
    // 炸弹使用逻辑
    useExplosive(index) {
        const gridSize = 10;
        const row = Math.floor(index / gridSize);
        const col = index % gridSize;
        
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        tileElement.classList.add('explosion');
        this.showMessage('炸弹爆炸了！', 'warning');
        
        setTimeout(() => {
            this.farm.tiles[index].type = TILE_TYPES.EMPTY;
            this.farm.tiles[index].item = null;
            this.updateTileVisual(index);
            
            // 十字形爆炸范围（中心点上下左右各4格）
            // 向上4格
            for (let r = Math.max(0, row - 4); r < row; r++) {
                const targetIndex = r * gridSize + col;
                this.explodeTile(targetIndex);
            }
            // 向下4格
            for (let r = row + 1; r <= Math.min(gridSize - 1, row + 4); r++) {
                const targetIndex = r * gridSize + col;
                this.explodeTile(targetIndex);
            }
            // 向左4格
            for (let c = Math.max(0, col - 4); c < col; c++) {
                const targetIndex = row * gridSize + c;
                this.explodeTile(targetIndex);
            }
            // 向右4格
            for (let c = col + 1; c <= Math.min(gridSize - 1, col + 4); c++) {
                const targetIndex = row * gridSize + c;
                this.explodeTile(targetIndex);
            }
            
            // 爆炸效果结束后更新状态栏
            this.updateStatusBar();
        }, 500);
    }
    
    // 炸弹爆炸时处理单个地块
    explodeTile(targetIndex) {
        // 检查地块是否正在被清理
        const targetElement = document.querySelector(`.farm-tile[data-index="${targetIndex}"]`);
        if (targetElement && targetElement.classList.contains('cleaning')) {
            // 如果地块正在被清理，则跳过
            return;
        }
        
        if (this.farm.tiles[targetIndex].type === TILE_TYPES.WEED) {
            // 使用统一的杂草清理方法
            this.clearWeedTile(targetIndex, true);
        }
    }

    // 更新战斗计时器
    updateBattleTimer() {
        const now = Date.now();
        const elapsed = now - this.battleStartTime;
        const remaining = Math.max(0, 60 * 1000 - elapsed); // 60秒
        const seconds = Math.ceil(remaining / 1000);
        
        // 在状态栏显示倒计时
        const currentStatusElement = document.getElementById('current-status');
        if (currentStatusElement && this.farm.guarding) {
            currentStatusElement.textContent = `守卫模式 L${this.farm.level} - ${seconds}秒`;
            currentStatusElement.className = 'status-value guarding';
        }
        
        // 检查农场内是否只剩下遗物、作物或果实中的任意一种
        let hasOtherTiles = false;
        for (let i = 0; i < this.farm.tiles.length; i++) {
            const tile = this.farm.tiles[i];
            
            // 检查是否遗物 作物 果实
            if ((tile.type === TILE_TYPES.ITEM && tile.item && tile.item.name !== '遗物') 
                && (tile.type !== TILE_TYPES.GROWING_CROP) && (tile.type !== TILE_TYPES.MATURE_CROP)) {
                    hasOtherTiles = true;
                    break
            }
       }
        
        // 如果没有遗物 作物 果实 之外的其他类型的地块，则判定为失败
        if (!hasOtherTiles) {
            this.showBattleStatsPanel(false);
            this.endDefending(false);
            clearInterval(this.battleTimerInterval);
            return;
        }
        
        // 只有当时间到且还有野兽存活时才算失败
        if (remaining <= 0 && this.farm.beasts.size > 0) {
            this.showBattleStatsPanel(false);
            this.endDefending(false);
            clearInterval(this.battleTimerInterval);
        } else if (remaining <= 0) {
            // 如果时间到但没有野兽，算作成功
            this.showBattleStatsPanel(true);
            this.endDefending(true);
            clearInterval(this.battleTimerInterval);
        }
    }
    
    // 渲染野兽
    renderBeasts(beasts) {
        const farmGrid = document.getElementById('farm-grid');
        
        // 清除现有的野兽元素
        const existingBeasts = farmGrid.querySelectorAll('.beast');
        existingBeasts.forEach(beast => {
            beast.remove();
        });
        
        // 添加新的野兽元素
        beasts.forEach(beast => {
            // 初始化野兽行为状态
            if (!this.farm.beastBehaviorStates[beast.id]) {
                this.farm.initBeastBehaviorState(beast.id);
            }
            
            const beastElement = document.createElement('div');
            beastElement.className = `beast ${beast.type.toLowerCase()}-beast`;
            beastElement.dataset.id = beast.id; // 使用id而非索引
            
            // 设置野兽图标
            let beastIcon = '🦊'; // 默认为狐狸
            switch(beast.type) {
                case '田鼠':
                    beastIcon = '🐭';
                    break;
                case '野兔':
                    beastIcon = '🐰';
                    break;
                case '狐狸':
                    beastIcon = '🦊';
                    break;
                case '野猪':
                    beastIcon = '🐗';
                    break;
                case '狼':
                    beastIcon = '🐺';
                    break;
                case '蛇':
                    beastIcon = '🐍';
                    break;
                case '熊':
                    beastIcon = '🐻';
                    break;
                case '小狐狸': // 向后兼容
                    beastIcon = '🦊';
                    break;
            }
            
            // 创建野兽内容
            beastElement.innerHTML = `
                <div class="beast-icon">${beastIcon}</div>
                <div class="beast-health-bar">
                    <div class="beast-health" style="width: ${Math.round((beast.health / beast.maxHealth) * 100)}%"></div>
                </div>
            `;
            
            // 设置位置
            const gridSize = 10;
            const tileSize = 50; // 假设每个地块是50px
            const left = beast.position.col * tileSize;
            const top = beast.position.row * tileSize;
            
            beastElement.style.left = `${left}px`;
            beastElement.style.top = `${top}px`;
            
            // 添加到农场网格
            farmGrid.appendChild(beastElement);
        });
    }

    // 显示攻击动画
    showAttackAnimation(tileIndex, targetPosition) {
        const gridSize = 10;
        const tileRow = Math.floor(tileIndex / gridSize);
        const tileCol = tileIndex % gridSize;
        
        const attackElement = document.createElement('div');
        attackElement.className = 'attack-animation';
        
        // 设置攻击动画的起始位置（地块中心）
        const tileSize = 50; // 假设每个地块是50px
        const startLeft = tileCol * tileSize + tileSize / 2;
        const startTop = tileRow * tileSize + tileSize / 2;
        
        // 设置目标位置（野兽位置）
        const targetLeft = targetPosition.col * tileSize + tileSize / 2;
        const targetTop = targetPosition.row * tileSize + tileSize / 2;
        
        // 计算角度
        const angle = Math.atan2(targetTop - startTop, targetLeft - startLeft) * 180 / Math.PI;
        
        // 设置动画元素样式
        attackElement.style.left = `${startLeft}px`;
        attackElement.style.top = `${startTop}px`;
        attackElement.style.transform = `rotate(${angle}deg)`;
        
        // 添加到农场网格
        document.getElementById('farm-grid').appendChild(attackElement);
        
        // 动画结束后移除元素
        setTimeout(() => {
            if (attackElement.parentNode) {
                attackElement.parentNode.removeChild(attackElement);
            }
        }, 500);
    }
    
    // 显示野兽攻击动画
    showBeastAttackAnimation(beastId, targetIndex) {
        const beastElement = document.querySelector(`.beast[data-id="${beastId}"]`);
        const targetElement = document.querySelector(`.farm-tile[data-index="${targetIndex}"]`);
        
        if (!beastElement || !targetElement || !this.farm.beasts.has(beastId)) {
            return;
        }
        
        const beast = this.farm.beasts.get(beastId);
        
        // 添加攻击动画类
        beastElement.classList.add('attacking');
        targetElement.classList.add('under-attack');
        
        // 获取野兽元素的当前位置（考虑可能发生的移动）
        const beastRect = beastElement.getBoundingClientRect();
        const farmGridRect = document.getElementById('farm-grid').getBoundingClientRect();
        
        // 计算野兽元素中心相对于farm-grid的位置
        const beastLeft = beastRect.left - farmGridRect.left + beastRect.width / 2;
        const beastTop = beastRect.top - farmGridRect.top + beastRect.height / 2;
        
        // 获取目标地块位置
        const targetRect = targetElement.getBoundingClientRect();
        const targetLeft = targetRect.left - farmGridRect.left + targetRect.width / 2;
        const targetTop = targetRect.top - farmGridRect.top + targetRect.height / 2;
        
        // 计算攻击轨迹长度和角度
        const length = Math.sqrt(Math.pow(targetLeft - beastLeft, 2) + Math.pow(targetTop - beastTop, 2));
        const angle = Math.atan2(targetTop - beastTop, targetLeft - beastLeft) * 180 / Math.PI;
        
        // 根据野兽类型设置不同的攻击轨迹颜色和特效
        let attackColor = 'rgba(244, 67, 54, 0.8)'; // 默认红色
        let trailHeight = 6; // 增加轨迹高度
        let impactSize = 50;
        
        switch (beast.type) {
            case '野猪':
                attackColor = 'rgba(183, 28, 28, 0.8)'; // 深红色
                trailHeight = 8; // 野猪轨迹更粗
                impactSize = 60; // 野猪冲击更大
                break;
            case '狼':
                attackColor = 'rgba(26, 35, 126, 0.8)'; // 深蓝色
                trailHeight = 7;
                // 狼有双重攻击特效
                setTimeout(() => {
                    this.createSecondaryAttackEffect(targetLeft, targetTop, targetElement, 'rgba(26, 35, 126, 0.6)');
                }, 150);
                break;
            case '熊':
                attackColor = 'rgba(62, 39, 35, 0.8)'; // 褐色
                trailHeight = 10; // 熊轨迹最粗
                impactSize = 70; // 熊冲击最大
                break;
            case '蛇':
                attackColor = 'rgba(46, 125, 50, 0.8)'; // 绿色
                // 蛇有毒液特效
                setTimeout(() => {
                    this.createPoisonEffect(targetLeft, targetTop, targetElement);
                }, 200);
                break;
            case '野兔':
            case '狐狸':
                attackColor = 'rgba(255, 140, 0, 0.8)'; // 橙色
                // 速度型野兽有多重攻击
                setTimeout(() => {
                    this.createFastAttackEffect(targetLeft, targetTop, targetElement, attackColor);
                }, 100);
                break;
        }
        
        // 创建攻击轨迹元素
        const attackTrail = document.createElement('div');
        attackTrail.className = 'beast-attack-trail';
        attackTrail.style.position = 'absolute';
        attackTrail.style.left = `${beastLeft}px`;
        attackTrail.style.top = `${beastTop}px`;
        attackTrail.style.width = `${length}px`;
        attackTrail.style.height = `${trailHeight}px`;
        attackTrail.style.transformOrigin = 'left center';
        attackTrail.style.transform = `rotate(${angle}deg)`;
        attackTrail.style.background = attackColor;
        attackTrail.style.boxShadow = `0 0 15px ${attackColor}`;
        attackTrail.style.zIndex = '60';
        
        // 添加到农场网格
        const farmGrid = document.getElementById('farm-grid');
        farmGrid.appendChild(attackTrail);
        
        // 创建攻击效果元素（爆炸效果）
        const attackImpact = document.createElement('div');
        attackImpact.className = 'beast-attack-impact';
        attackImpact.style.position = 'absolute';
        attackImpact.style.left = `${targetLeft - impactSize/2}px`;
        attackImpact.style.top = `${targetTop - impactSize/2}px`;
        attackImpact.style.width = `${impactSize}px`;
        attackImpact.style.height = `${impactSize}px`;
        attackImpact.style.borderRadius = '50%';
        attackImpact.style.background = attackColor;
        attackImpact.style.boxShadow = `0 0 20px ${attackColor}`;
        attackImpact.style.animation = 'attack-impact-enhanced 0.6s ease-out';
        attackImpact.style.zIndex = '65';
        
        // 添加到农场网格
        farmGrid.appendChild(attackImpact);
        
        // 移除动画元素
        setTimeout(() => {
            beastElement.classList.remove('attacking');
            targetElement.classList.remove('under-attack');
            
            if (attackTrail.parentNode) {
                attackTrail.parentNode.removeChild(attackTrail);
            }
            
            if (attackImpact.parentNode) {
                attackImpact.parentNode.removeChild(attackImpact);
            }
        }, 600);
    }
    
    // 创建二次攻击效果（狼的特效）
    createSecondaryAttackEffect(x, y, targetElement, color) {
        // 获取目标地块的位置（确保特效始终跟随目标）
        const farmGrid = document.getElementById('farm-grid');
        const targetRect = targetElement.getBoundingClientRect();
        const farmGridRect = farmGrid.getBoundingClientRect();
        
        // 计算目标位置（使用传入的x、y作为备选）
        const targetLeft = targetRect ? (targetRect.left - farmGridRect.left + targetRect.width / 2) : x;
        const targetTop = targetRect ? (targetRect.top - farmGridRect.top + targetRect.height / 2) : y;
        
        const secondaryImpact = document.createElement('div');
        secondaryImpact.className = 'beast-attack-impact';
        secondaryImpact.style.position = 'absolute';
        secondaryImpact.style.left = `${targetLeft - 20}px`;
        secondaryImpact.style.top = `${targetTop - 20}px`;
        secondaryImpact.style.width = '40px';
        secondaryImpact.style.height = '40px';
        secondaryImpact.style.borderRadius = '50%';
        secondaryImpact.style.background = color;
        secondaryImpact.style.boxShadow = `0 0 15px ${color}`;
        secondaryImpact.style.animation = 'attack-impact-enhanced 0.5s ease-out';
        secondaryImpact.style.zIndex = '69';
        
        farmGrid.appendChild(secondaryImpact);
        
        // 动画结束后移除元素
        setTimeout(() => {
            if (secondaryImpact.parentNode) {
                secondaryImpact.parentNode.removeChild(secondaryImpact);
            }
        }, 500);
    }
    
    // 创建毒液效果（蛇的特效）
    createPoisonEffect(x, y, targetElement) {
        // 获取目标地块的位置（确保特效始终跟随目标）
        const farmGrid = document.getElementById('farm-grid');
        const targetRect = targetElement.getBoundingClientRect();
        const farmGridRect = farmGrid.getBoundingClientRect();
        
        // 计算目标位置（使用传入的x、y作为备选）
        const targetLeft = targetRect ? (targetRect.left - farmGridRect.left + targetRect.width / 2) : x;
        const targetTop = targetRect ? (targetRect.top - farmGridRect.top + targetRect.height / 2) : y;
        
        const poisonEffect = document.createElement('div');
        poisonEffect.className = 'poison-effect';
        poisonEffect.style.position = 'absolute';
        poisonEffect.style.left = `${targetLeft - 30}px`;
        poisonEffect.style.top = `${targetTop - 30}px`;
        poisonEffect.style.width = '60px';
        poisonEffect.style.height = '60px';
        poisonEffect.style.background = 'radial-gradient(circle, rgba(46, 125, 50, 0.6) 0%, rgba(46, 125, 50, 0.1) 70%)';
        poisonEffect.style.borderRadius = '50%';
        poisonEffect.style.boxShadow = '0 0 10px rgba(46, 125, 50, 0.5)';
        poisonEffect.style.animation = 'poison-pulse 1.5s ease-out';
        poisonEffect.style.zIndex = '68';
        
        farmGrid.appendChild(poisonEffect);
        
        // 添加毒液样式到目标元素
        targetElement.style.boxShadow = '0 0 15px rgba(46, 125, 50, 0.8)';
        targetElement.style.filter = 'hue-rotate(90deg) brightness(1.1)';
        
        // 动画结束后移除元素
        setTimeout(() => {
            if (poisonEffect.parentNode) {
                poisonEffect.parentNode.removeChild(poisonEffect);
            }
            targetElement.style.boxShadow = '';
            targetElement.style.filter = '';
        }, 1500);
    }
    
    // 创建快速攻击效果（狐狸/野兔特效）
    createFastAttackEffect(x, y, targetElement, color) {
        // 获取目标地块的位置（确保特效始终跟随目标）
        const farmGrid = document.getElementById('farm-grid');
        const targetRect = targetElement.getBoundingClientRect();
        const farmGridRect = farmGrid.getBoundingClientRect();
        
        // 计算目标位置（使用传入的x、y作为备选）
        const targetLeft = targetRect ? (targetRect.left - farmGridRect.left + targetRect.width / 2) : x;
        const targetTop = targetRect ? (targetRect.top - farmGridRect.top + targetRect.height / 2) : y;
        
        // 创建多个小冲击效果
        for (let i = 0; i < 3; i++) {
            const offsetX = (Math.random() - 0.5) * 30;
            const offsetY = (Math.random() - 0.5) * 30;
            
            setTimeout(() => {
                const fastImpact = document.createElement('div');
                fastImpact.className = 'fast-attack-impact';
                fastImpact.style.position = 'absolute';
                fastImpact.style.left = `${targetLeft + offsetX - 15}px`;
                fastImpact.style.top = `${targetTop + offsetY - 15}px`;
                fastImpact.style.width = '30px';
                fastImpact.style.height = '30px';
                fastImpact.style.borderRadius = '50%';
                fastImpact.style.background = color;
                fastImpact.style.boxShadow = `0 0 10px ${color}`;
                fastImpact.style.animation = 'fast-attack-impact 0.4s ease-out';
                fastImpact.style.zIndex = '67';
                
                farmGrid.appendChild(fastImpact);
                
                // 动画结束后移除元素
                setTimeout(() => {
                    if (fastImpact.parentNode) {
                        fastImpact.parentNode.removeChild(fastImpact);
                    }
                }, 400);
            }, i * 100);
        }
    }
    
    // 寻找最近的野兽
    findClosestBeast(tileIndex) {
        if (this.farm.beasts.size === 0) return null;
        
        const gridSize = 10;
        const tileRow = Math.floor(tileIndex / gridSize);
        const tileCol = tileIndex % gridSize;
        
        let closestBeast = null;
        let minDistance = Infinity;
        
        for (const [beastId, beast] of this.farm.beasts) {
            const distance = Math.sqrt(
                Math.pow(beast.position.row - tileRow, 2) +
                Math.pow(beast.position.col - tileCol, 2)
            );
            
            if (distance < minDistance) {
                minDistance = distance;
                // 确保返回currentTileIndex，方便后续计算
                closestBeast = {
                    id: beastId,
                    position: beast.position,
                    currentTileIndex: beast.position.row * gridSize + beast.position.col,
                    distance
                };
            }
        }
        
        return closestBeast;
    }

    // 处理战斗中点击地块
    handleBattleClick(event) {
        if (!this.farm.guarding) return;
        
        // 只处理点击野兽显示信息的逻辑
        if (event.target.classList.contains('beast') || event.target.closest('.beast')) {
            // 点击野兽，显示信息
            const beastElement = event.target.classList.contains('beast') ? 
                event.target : event.target.closest('.beast');
            const beastId = beastElement.dataset.id;
            
            if (this.farm.beasts.has(beastId)) {
                const beast = this.farm.beasts.get(beastId);
                this.showMessage(`${beast.type}: 生命值 ${beast.health}/${beast.maxHealth}, 攻击力 ${beast.attackPower}`, 'info');
            }
        }
    }
    
    // 更新野兽行动
    updateBeastActions() {
        // 如果不在战斗中，不处理野兽行为
        if (!this.farm.guarding) return;
        
        // 更新所有野兽的行为
        for (const [beastId, beast] of this.farm.beasts) {
            if (!beast) continue;
            
            // 获取当前行为状态
            let behaviorState = this.farm.beastBehaviorStates[beastId];
            if (!behaviorState) {
                behaviorState = this.farm.initBeastBehaviorState(beastId);
            }
            
            // 如果野兽被困住，跳过行动
            if (beast.trapped) {
                continue;
            }
            
            // 更新特殊能力冷却时间
            this.updateBeastSpecialAbilities(beastId, beast);
            
            // 获取当前位置
            const currentTileIndex = beast.currentTileIndex;
            
            // 获取野兽的下一步行动
            const nextMove = this.farm.getBeastNextMove(beastId);
            
            if (nextMove) {
                switch (nextMove.action) {
                    case 'move':
                        // 移动野兽
                        this.moveBeast(beastId, beast.currentTileIndex, nextMove.index);
                        break;
                        
                    case 'attack':
                        // 野兽攻击地块 - 使用applyBeastDamageToTile更新战斗统计
                        const attackResult = this.applyBeastDamageToTile(beastId, nextMove.targetIndex);
                        
                        if (attackResult && attackResult.success !== false) {
                            // 已经在applyBeastDamageToTile中处理了统计和动画，这里不需要重复
                            // 更新地块视觉效果
                            this.updateTileVisual(nextMove.targetIndex);
                            
                            // 如果地块被摧毁，更新UI
                            if (attackResult.destroyed) {
                                this.updateUI();
                            }
                        }
                        break;
                        
                    case 'trapped':
                        // 野兽被困住，不执行任何行动
                        break;
                }
            }
        }
        
        // 更新被困住的野兽状态
        this.farm.updateTrappedBeasts();
    }
    
    // 更新野兽特殊能力
    updateBeastSpecialAbilities(beastId, beast) {
        if (!beast) return;
        
        const behaviorState = this.farm.beastBehaviorStates[beastId];
        if (!behaviorState) return;
        
        // 更新各种冷却时间
        if (beast.type === '野兔' && behaviorState.jumpCooldown > 0) {
            behaviorState.jumpCooldown--;
        }
        
        if (beast.type === '野猪' && beast.chargeCooldown > 0) {
            beast.chargeCooldown--;
            if (beast.chargeCooldown <= 0) {
                beast.chargeReady = true;
            }
        }
        
        if (beast.type === '狼' && beast.specialAbility === 'howl') {
            // 更新嚎叫冷却
            if (beast.howlCooldown > 0) {
                beast.howlCooldown--;
            }
            
            // 更新嚎叫持续时间
            if (beast.howlActive && beast.howlDuration > 0) {
                beast.howlDuration--;
                if (beast.howlDuration <= 0) {
                    beast.howlActive = false;
                }
            }
            
            // 尝试使用嚎叫能力
            if (!beast.howlActive && beast.howlCooldown <= 0 && Math.random() < 0.1) { // 10%几率触发
                this.triggerWolfHowl(beastId);
            }
        }
    }

    // 显示伤害数字
    showDamageNumber(amount, tileIndex, color = '#ff4444') {
        const tileElement = document.querySelector(`.farm-tile[data-index="${tileIndex}"]`);
        if (!tileElement) return;

        // 添加受伤类名
        tileElement.classList.add('damaged');
        setTimeout(() => {
            tileElement.classList.remove('damaged');
        }, 500);

        // 增加伤害数字的大小与颜色，根据伤害大小调整
        let fontSize = 16;
        let displayColor = color;
        
        // 伤害越高，数字越大
        if (amount >= 20) {
            fontSize = 28;
            displayColor = '#ff0000'; // 红色
        } else if (amount >= 10) {
            fontSize = 24;
            displayColor = '#ff2222'; // 亮红色
        } else if (amount >= 5) {
            fontSize = 20;
            displayColor = '#ff3333'; // 红色
        }
        
        // 创建不止一个伤害数字，增加视觉效果
        const createDamageNumber = (offsetX = 0, offsetY = 0, delay = 0, scale = 1) => {
            const damageElement = document.createElement('div');
            damageElement.className = 'damage-number';
            damageElement.style.color = displayColor;
            damageElement.textContent = amount;
            
            // 设置初始位置
            damageElement.style.position = 'absolute';
            damageElement.style.top = `calc(50% + ${offsetY}px)`;
            damageElement.style.left = `calc(50% + ${offsetX}px)`;
            damageElement.style.transform = `translate(-50%, -50%) scale(${scale})`;
            damageElement.style.fontSize = `${fontSize}px`;
            damageElement.style.fontWeight = 'bold';
            damageElement.style.textShadow = '2px 2px 4px rgba(0,0,0,0.8), -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000';
            damageElement.style.zIndex = '1000';
            damageElement.style.pointerEvents = 'none';
            
            // 设置动画并添加延迟
            damageElement.style.animationDelay = `${delay}s`;
            damageElement.style.animation = 'damage-float-enhanced 1.2s ease-out forwards';
            
            tileElement.appendChild(damageElement);
            
            // 移除元素
            setTimeout(() => {
                if (damageElement.parentNode) {
                    damageElement.parentNode.removeChild(damageElement);
                }
            }, 1200 + delay * 1000);
        };
        
        // 创建主伤害数字
        createDamageNumber(0, 0, 0, 1);
        
        // 对于高伤害，创建额外的伤害数字
        if (amount >= 10) {
            createDamageNumber(5, -5, 0.1, 0.8);
        }
        
        if (amount >= 20) {
            createDamageNumber(-5, -8, 0.2, 0.7);
        }
    }
    
    // 选择野兽攻击目标
    selectBeastTarget(beast) {
        // 收集所有可能的目标（作物和物品，但排除遗物）
        const targets = [];
        
        this.farm.tiles.forEach((tile, index) => {
            // 排除空地、杂草作为目标
            if (tile.type === TILE_TYPES.EMPTY || tile.type === TILE_TYPES.WEED) {
                return; // 跳过空地和杂草
            }
            
            // 排除遗物地块
            if (tile.type === TILE_TYPES.ITEM && tile.item && tile.item.name === '遗物') {
                return; // 跳过遗物地块
            }
            
            // 添加其他有效目标（作物和非遗物物品）
            if (tile.type === TILE_TYPES.GROWING_CROP || 
                tile.type === TILE_TYPES.MATURE_CROP || 
                tile.type === TILE_TYPES.ITEM) {
                targets.push({
                    index: index,
                    row: Math.floor(index / 10),
                    col: index % 10,
                    type: tile.type,
                    // 如果是作物，优先级更高
                    priority: tile.type === TILE_TYPES.GROWING_CROP || tile.type === TILE_TYPES.MATURE_CROP ? 2 : 1
                });
            }
        });
        
        console.log(`找到 ${targets.length} 个可能的目标`);
        
        // 如果没有目标，返回null
        if (targets.length === 0) return null;
        
        // 如果没有提供野兽，则随机选择一个目标（兼容旧代码）
        if (!beast) {
            return targets[Math.floor(Math.random() * targets.length)].index;
        }

        const beastRow = Math.floor(beast.currentTileIndex / 10);
        const beastCol = beast.currentTileIndex % 10;
        
        // 检查是否已到达目标位置
        const atTargetPosition = targets.find(target => {
            return target.row === beastRow && target.col === beastCol;
        });
        
        // 如果已在目标位置，直接攻击
        if (atTargetPosition) {
            console.log(`野兽已在目标位置，直接攻击: ${atTargetPosition.index}`);
            return atTargetPosition.index;
        }
        
        // 计算每个目标与野兽的距离
        targets.forEach(target => {
            // 计算曼哈顿距离（比欧几里得距离更适合网格移动）
            target.manhattan = Math.abs(target.row - beastRow) + 
                             Math.abs(target.col - beastCol);
            
            // 同时保留欧几里得距离用于参考
            target.distance = Math.sqrt(
                Math.pow(target.row - beastRow, 2) + 
                Math.pow(target.col - beastCol, 2)
            );
            
            // 最终分数 = 优先级 - 距离（越近分数越高）
            target.score = target.priority * 10 - target.manhattan;
        });
        
        // 按得分排序（高分优先）
        targets.sort((a, b) => b.score - a.score);
        
        // 返回得分最高的目标
        console.log('选择目标:', targets[0]);
        return targets[0].index;
    }

    // 显示野兽移动轨迹
    showBeastMovementTrail(startPosition, endPosition, beastId) {
        if (!this.farm.beasts.has(beastId)) return;
        
        const beast = this.farm.beasts.get(beastId);
        const tileSize = 50; // 假设每个地块是50px
        const startLeft = startPosition.left || (startPosition.col * tileSize + tileSize / 2);
        const startTop = startPosition.top || (startPosition.row * tileSize + tileSize / 2);
        const endLeft = endPosition.left || (endPosition.col * tileSize + tileSize / 2);
        const endTop = endPosition.top || (endPosition.row * tileSize + tileSize / 2);
        
        // 计算轨迹长度和角度
        const length = Math.sqrt(Math.pow(endLeft - startLeft, 2) + Math.pow(endTop - startTop, 2));
        const angle = Math.atan2(endTop - startTop, endLeft - startLeft) * 180 / Math.PI;
        
        // 创建轨迹元素
        const trailElement = document.createElement('div');
        trailElement.className = 'beast-movement-trail';
        trailElement.style.position = 'absolute';
        trailElement.style.left = `${startLeft}px`;
        trailElement.style.top = `${startTop}px`;
        trailElement.style.width = `${length}px`;
        trailElement.style.height = '2px';
        trailElement.style.transformOrigin = 'left center';
        trailElement.style.transform = `rotate(${angle}deg)`;
        
        // 根据野兽类型设置不同的颜色
        let trailColor = 'rgba(255, 152, 0, 0.7)'; // 默认橙色
        
        switch (beast.type) {
            case '野猪':
                // 如果是冲撞状态，使用更明亮的颜色
                if (beast.isCharging) {
                    trailColor = 'rgba(255, 109, 0, 0.9)'; // 更亮的橙红色
                    trailElement.style.height = '4px'; // 更粗的轨迹
                } else {
                    trailColor = 'rgba(121, 85, 72, 0.7)'; // 棕色
                }
                break;
            case '狼':
                trailColor = 'rgba(96, 125, 139, 0.7)'; // 蓝灰色
                break;
            case '熊':
                trailColor = 'rgba(139, 69, 19, 0.7)'; // 深棕色
                break;
        }
        
        trailElement.style.background = trailColor;
        trailElement.style.boxShadow = `0 0 5px ${trailColor}`;
        trailElement.style.zIndex = '50';
        
        // 添加到农场网格
        const farmGrid = document.getElementById('farm-grid');
        farmGrid.appendChild(trailElement);
        
        // 设置动画
        trailElement.style.animation = 'trail-fade 0.5s ease-out';
        
        // 动画结束后移除元素
        setTimeout(() => {
            if (trailElement.parentNode) {
                trailElement.parentNode.removeChild(trailElement);
            }
        }, 500);
    }
    
    // 显示野猪冲撞动画
    showChargeAnimation(startPosition, endPosition, beastId) {
        if (!this.farm.beasts.has(beastId)) return;
        
        const beast = this.farm.beasts.get(beastId);
        const tileSize = 50; // 假设每个地块是50px
        const farmGrid = document.getElementById('farm-grid');
        
        // 创建冲撞动画元素
        const chargeEffect = document.createElement('div');
        chargeEffect.className = 'charge-effect';
        chargeEffect.style.position = 'absolute';
        chargeEffect.style.zIndex = '80';
        
        // 计算起点和终点
        const startLeft = startPosition.col * tileSize;
        const startTop = startPosition.row * tileSize;
        const endLeft = endPosition.col * tileSize;
        const endTop = endPosition.row * tileSize;
        
        // 设置初始位置
        chargeEffect.style.left = `${startLeft}px`;
        chargeEffect.style.top = `${startTop}px`;
        chargeEffect.style.width = `${tileSize}px`;
        chargeEffect.style.height = `${tileSize}px`;
        
        // 创建冲撞波浪效果
        for (let i = 0; i < 3; i++) {
            const wave = document.createElement('div');
            wave.className = 'charge-wave';
            wave.style.position = 'absolute';
            wave.style.width = '100%';
            wave.style.height = '100%';
            wave.style.borderRadius = '50%';
            wave.style.border = '2px solid #ff6d00';
            wave.style.boxShadow = '0 0 10px #ff6d00';
            wave.style.opacity = '0.8';
            wave.style.animation = `charge-wave-expand ${0.5 + i * 0.2}s ease-out forwards`;
            wave.style.animationDelay = `${i * 0.1}s`;
            
            chargeEffect.appendChild(wave);
        }
        
        // 添加到农场网格
        farmGrid.appendChild(chargeEffect);
        
        // 创建动画
        const animation = chargeEffect.animate([
            { transform: `translate(0, 0)` },
            { transform: `translate(${endLeft - startLeft}px, ${endTop - startTop}px)` }
        ], {
            duration: 500,
            easing: 'ease-in-out',
            fill: 'forwards'
        });
        
        // 动画结束后移除元素
        animation.onfinish = () => {
            setTimeout(() => {
                if (chargeEffect.parentNode) {
                    chargeEffect.parentNode.removeChild(chargeEffect);
                }
            }, 300);
        };
    }
    
    // 清理场上所有杂草
    clearAllWeeds() {
        let clearedCount = 0;
        
        // 遍历所有地块
        for (let i = 0; i < this.farm.tiles.length; i++) {
            // 如果是杂草地块，清理它
            if (this.farm.tiles[i].type === TILE_TYPES.WEED) {
                // 使用统一的杂草清理方法（不显示消息以避免大量提示）
                if (this.clearWeedTile(i, false)) {
                    clearedCount++;
                }
            }
        }
        
        // 显示清理结果
        if (clearedCount > 0) {
            this.showMessage(`开发者模式：已清理 ${clearedCount} 块杂草！`, 'success');
            
            // 更新状态栏和UI
            this.updateStatusBar();
            this.updateUI();
        } else {
            this.showMessage('场上已经没有杂草了！', 'info');
        }
    }
    
    // 切换开发者面板显示状态
    toggleDevPanel() {
        const devPanel = document.getElementById('dev-panel');
        
        // 如果面板已经有关闭按钮，不重复添加
        if (!devPanel.querySelector('.close-btn')) {
            // 添加关闭按钮
            const closeButton = document.createElement('button');
            closeButton.textContent = '×';
            closeButton.className = 'close-btn';
            closeButton.addEventListener('click', () => {
                devPanel.classList.remove('active');
            });
            devPanel.appendChild(closeButton);
        }
        
        // 显示面板
        devPanel.classList.add('active');
    }
    
    // 执行开发者功能
    executeDevFunction(functionName) {
        console.log(`执行开发者功能: ${functionName}`);
        
        switch (functionName) {
            case 'clearAllWeeds':
                this.clearAllWeeds();
                break;
                
            case 'addResources':
                // 添加资源
                this.inventory.addItem('种子', 10, 10); // 添加10个10级种子
                this.inventory.addItem('水壶', 20, null, '超级水壶'); // 添加20个超级水壶
                this.gold += 10000; // 增加10000金币
                this.showMessage('开发者模式：已添加资源！', 'success');
                this.updateUI();
                this.updateBackpackButton();
                break;
                
            case 'maxCrops':
                // 作物立即成熟
                for (let i = 0; i < this.farm.tiles.length; i++) {
                    const tile = this.farm.tiles[i];
                    if (tile.type === TILE_TYPES.GROWING_CROP && tile.crop) {
                        tile.crop.currentHealth = tile.crop.totalHealth;
                        tile.crop.isMature = true;
                        tile.type = TILE_TYPES.MATURE_CROP;
                        this.updateTileVisual(i);
                    }
                }
                this.showMessage('开发者模式：所有作物已立即成熟！', 'success');
                this.updateProgressDisplay();
                this.updateStatusBar();
                break;
                
            case 'winGuarding':
                // 如果当前不在守卫模式，则给出提示
                if (!this.farm.guarding) {
                    this.showMessage('请先进入守卫模式！', 'warning');
                    return;
                }
                // 直接结束守卫战斗并设为胜利
                this.endDefending(true);
                this.showMessage('开发者模式：强制获得守卫胜利！', 'success');
                break;
                
            case 'loseGuarding':
                // 如果当前不在守卫模式，则给出提示
                if (!this.farm.guarding) {
                    this.showMessage('请先进入守卫模式！', 'warning');
                    return;
                }
                // 直接结束守卫战斗并设为失败
                this.endDefending(false);
                this.showMessage('开发者模式：强制设置守卫失败！', 'error');
                break;
                
            case 'nextLevel':
                // 提升遗物层级
                this.farm.level++;
                this.showMessage(`开发者模式：遗物层级提升至 L${this.farm.level}！`, 'success');
                this.updateStatusBar();
                // 检查是否需要解锁新功能
                this.updateFeatureAvailability();
                break;
                
            case 'unlockAllPets':
                // 解锁所有动物
                const petTypes = ['兔子', '看门狗', '小鸡'];
                petTypes.forEach(type => {
                    this.inventory.addItem('宠物', 1, null, type);
                });
                this.showMessage('开发者模式：已解锁所有宠物！', 'success');
                this.updateBackpackButton();
                break;
                
            case 'resetGame':
                // 重置游戏
                if (confirm('确定要重置游戏吗？这将清除所有进度！')) {
                    location.reload();
                }
                break;
                
            default:
                this.showMessage(`未知的开发者功能: ${functionName}`, 'error');
                break;
        }
        
        // 不再自动关闭面板，让用户通过关闭按钮手动关闭
    }
    
    // 显示目标指示器
    showTargetIndicator(beast, targetIndex) {
        // 传入参数改为beastId
        const beastId = Object.keys(this.farm.beastBehaviorStates).find(id => 
            this.farm.beasts.get(id) === beast);
        
        if (!beastId) return;
            
        // 删除之前的指示器
        const oldIndicator = document.querySelector(`.target-indicator[data-beast-id="${beastId}"]`);
        if (oldIndicator && oldIndicator.parentNode) {
            oldIndicator.parentNode.removeChild(oldIndicator);
        }
        
        // 创建目标指示器
        const targetRow = Math.floor(targetIndex / 10);
        const targetCol = targetIndex % 10;
        const tileSize = 50; // 假设每个地块是50px
        
        const indicatorElement = document.createElement('div');
        indicatorElement.className = 'target-indicator';
        indicatorElement.dataset.beastId = beastId;
        indicatorElement.style.position = 'absolute';
        indicatorElement.style.width = `${tileSize}px`;
        indicatorElement.style.height = `${tileSize}px`;
        indicatorElement.style.left = `${targetCol * tileSize}px`;
        indicatorElement.style.top = `${targetRow * tileSize}px`;
        indicatorElement.style.pointerEvents = 'none'; // 不影响鼠标事件
        indicatorElement.style.zIndex = '40';
        
        // 根据野兽类型设置不同的颜色
        let borderColor = 'rgba(255, 152, 0, 0.7)'; // 默认橙色
        
        switch (beast.type) {
            case '野猪':
                borderColor = 'rgba(183, 28, 28, 0.7)'; // 深红色
                break;
            case '狼':
                borderColor = 'rgba(26, 35, 126, 0.7)'; // 深蓝色
                break;
            case '熊':
                borderColor = 'rgba(62, 39, 35, 0.7)'; // 褐色
                break;
        }
        
        indicatorElement.style.boxShadow = `inset 0 0 0 3px ${borderColor}`;
        indicatorElement.style.animation = 'target-pulse 1.5s infinite';
        
        // 添加到农场网格
        const farmGrid = document.getElementById('farm-grid');
        farmGrid.appendChild(indicatorElement);
    }
    
    // 清除所有目标指示器
    clearTargetIndicators() {
        const indicators = document.querySelectorAll('.target-indicator');
        indicators.forEach(indicator => {
            if (indicator.parentNode) {
                indicator.parentNode.removeChild(indicator);
            }
        });
    }

    // 显示战斗统计面板
    showBattleStatsPanel(victory) {
        // 创建面板容器
        const panel = document.createElement('div');
        panel.className = 'panel battle-stats-panel';
        panel.id = 'battle-stats-panel';
        
        // 设置标题
        const title = victory ? '守卫胜利！' : '守卫失败！';
        const titleColor = victory ? '#4caf50' : '#f44336';
        
        // 确保计数统计值不为NaN
        this.battleStats.totalPlayerDamage = this.battleStats.totalPlayerDamage || 0;
        this.battleStats.totalBeastDamage = this.battleStats.totalBeastDamage || 0;
        this.battleStats.totalHealing = this.battleStats.totalHealing || 0;
        this.battleStats.beatsDefeated = this.battleStats.beatsDefeated || 0;
        this.battleStats.tilesDestroyed = this.battleStats.tilesDestroyed || 0;
        
        // 计算胜率
        const defeatRate = this.battleStats.startBeasts > 0 ? 
            (this.battleStats.beatsDefeated / this.battleStats.startBeasts * 100) : 0;
        
        // 构建HTML内容
        let content = `
            <h2 style="color: ${titleColor}">${title}</h2>
            <div class="battle-summary">
                <div class="battle-stat">
                    <span class="stat-label">战斗时长:</span>
                    <span class="stat-value">${Math.floor((Date.now() - this.battleStartTime) / 1000)}秒</span>
                </div>
                <div class="battle-stat">
                    <span class="stat-label">击败野兽:</span>
                    <span class="stat-value">${this.battleStats.beatsDefeated}/${this.battleStats.startBeasts} (${defeatRate.toFixed(1)}%)</span>
                </div>
                <div class="battle-stat">
                    <span class="stat-label">地块被摧毁:</span>
                    <span class="stat-value">${this.battleStats.tilesDestroyed}个</span>
                </div>
            </div>
            
            <div class="battle-damage-stats">
                <h3>伤害统计</h3>
                <div class="damage-comparison">
                    <div class="player-damage">
                        <div class="damage-title">地块造成伤害</div>
                        <div class="damage-value">${this.battleStats.totalPlayerDamage}</div>
                    </div>
                    <div class="vs">VS</div>
                    <div class="beast-damage">
                        <div class="damage-title">野兽造成伤害</div>
                        <div class="damage-value">${this.battleStats.totalBeastDamage}</div>
                    </div>
                </div>
            </div>
            
            <div class="battle-detail-stats">
                <h3>详细统计</h3>
                <div class="stats-columns">
                    <div class="stats-column">
                        <h4>地块伤害分布</h4>
                        <ul class="damage-list">
        `;
        
        // 添加地块伤害分布
        if (this.battleStats.totalPlayerDamage > 0) {
            for (const [type, damage] of Object.entries(this.battleStats.tileDamageByType)) {
                const percentage = (damage / this.battleStats.totalPlayerDamage * 100).toFixed(1);
                content += `<li>${type}: ${damage} (${percentage}%)</li>`;
            }
        } else {
            content += `<li>无伤害</li>`;
        }
        
        content += `
                        </ul>
                    </div>
                    <div class="stats-column">
                        <h4>野兽伤害分布</h4>
                        <ul class="damage-list">
        `;
        
        // 添加野兽伤害分布
        if (this.battleStats.totalBeastDamage > 0) {
            for (const [type, stats] of Object.entries(this.battleStats.beastDamageByType)) {
                if (stats && typeof stats === 'object' && stats.damage !== undefined) {
                    // 新的数据结构，包含damage和count属性
                    const percentage = (stats.damage / this.battleStats.totalBeastDamage * 100).toFixed(1);
                    const countText = stats.count > 0 ? ` (已击败: ${stats.count}只)` : '';
                    content += `<li>${type}: ${stats.damage} (${percentage}%)${countText}</li>`;
                } else if (typeof stats === 'number') {
                    // 旧的数据结构，直接是伤害数值
                    const percentage = (stats / this.battleStats.totalBeastDamage * 100).toFixed(1);
                    content += `<li>${type}: ${stats} (${percentage}%)</li>`;
                }
            }
        } else {
            content += `<li>无伤害</li>`;
        }
        
        content += `
                        </ul>
                    </div>
                </div>
                
                <div class="healing-stats">
                    <h4>治疗统计</h4>
                    <div class="healing-value">总治疗量: ${this.battleStats.totalHealing}</div>
                </div>
            </div>
            
            <button class="close-btn">关闭</button>
        `;
        
        panel.innerHTML = content;
        
        // 添加到页面
        document.body.appendChild(panel);
        
        // 添加关闭按钮事件
        panel.querySelector('.close-btn').addEventListener('click', () => {
            panel.classList.add('closing');
            setTimeout(() => {
                if (panel.parentNode) {
                    panel.parentNode.removeChild(panel);
                }
            }, 300);
        });
        
        // 显示面板
        setTimeout(() => {
            panel.classList.add('active');
        }, 10);
    }

    healTile(index, amount) {
        const tile = this.farm.tiles[index];
        
        // 对不同类型的地块进行治疗
        if (tile) {
            if (tile.type === TILE_TYPES.GROWING_CROP || tile.type === TILE_TYPES.MATURE_CROP) {
                // 对作物进行治疗
                if (tile.crop) {
                    const oldHealth = tile.crop.currentHealth;
                    tile.crop.currentHealth = Math.min(tile.crop.currentHealth + amount, tile.crop.totalHealth);
                    const healed = tile.crop.currentHealth - oldHealth;
                    
                    this.updateTileVisual(index);
                    this.showMessage(`恢复了地块 ${index} 的作物血量 ${healed}`);
                    
                    // 更新战斗统计
                    this.battleStats.totalHealing += healed;
                }
            } else if (tile.type === TILE_TYPES.ITEM || tile.type === TILE_TYPES.BEAST) {
                // 对物品或野兽地块进行治疗
                const oldHealth = tile.health || 0;
                if (tile.maxHealth) {
                    tile.health = Math.min((tile.health || 0) + amount, tile.maxHealth);
                    const healed = tile.health - oldHealth;
                    
                    this.updateTileVisual(index);
                    this.showMessage(`恢复了地块 ${index} 的血量 ${healed}`);
                    
                    // 更新战斗统计
                    this.battleStats.totalHealing += healed;
                } else {
                    this.showMessage('此地块没有血量属性，无法恢复', 'warning');
                }
            } else {
                this.showMessage('此地块无法恢复血量', 'warning');
            }
            
            // 显示治疗动画，无论是否成功恢复
            this.showHealAnimation(index);
        } else {
            this.showMessage('无效的地块', 'warning');
        }
    }
    
    applyDefenseBoost() {
        // 应用防御增益效果，持续30秒
        this.farm.defenseBoostActive = true;
        this.farm.defenseBoostValue = 0.25; // 减少25%伤害
        
        this.showMessage('所有地块获得防御增益，持续30秒');
        
        // 显示防御特效
        document.getElementById('farm-grid').classList.add('defense-boosted');
        
        // 30秒后移除防御增益
        setTimeout(() => {
            this.farm.defenseBoostActive = false;
            this.farm.defenseBoostValue = 0;
            document.getElementById('farm-grid').classList.remove('defense-boosted');
            this.showMessage('防御增益效果已结束');
        }, 30000);
    }
    
    trapBeast(index) {
        const tile = this.farm.tiles[index];
        if (tile && tile.type === TILE_TYPES.BEAST) {
            // 处理实际的野兽地块
            if (tile.beast) {
                // 设置野兽被困住状态，持续15秒
                tile.beast.trapped = true;
                tile.beast.trappedTime = 15;
                
                // 更新野兽外观
                this.updateTileVisual(index);
                this.showMessage(`野兽已被困住，持续15秒`);
                
                // 显示陷阱动画
                this.showTrapAnimation(index);
                
                return true;
            }
        } else if (tile) {
            // 在野兽地块上应用陷阱的替代机制
            if (tile.health && tile.maxHealth) {
                // 如果地块有血量，可以当作"减速"效果，降低地块一部分血量
                const damageAmount = Math.floor(tile.health * 0.1); // 造成10%当前血量的伤害
                if (damageAmount > 0) {
                    tile.health = Math.max(1, tile.health - damageAmount);
                    this.updateTileVisual(index);
                    this.showMessage(`陷阱对地块造成了${damageAmount}点伤害`);
                    
                    // 显示陷阱动画
                    this.showTrapAnimation(index);
                    
                    return true;
                }
            }
            
            // 显示陷阱动画，但无实际效果
            this.showTrapAnimation(index);
            this.showMessage('陷阱已放置，但对此地块无效', 'warning');
            
            return false;
        }
        
        this.showMessage('无法在此地块使用陷阱', 'warning');
        return false;
    }
    
    healArea(index, amount) {
        const centerTile = this.farm.tiles[index];
        if (centerTile && centerTile.type !== TILE_TYPES.EMPTY && centerTile.type !== TILE_TYPES.WEED) {
            // 计算相邻地块
            const adjacentIndices = this.getAdjacentTileIndices(index);
            let totalHealed = 0;
            
            // 先恢复中心地块
            totalHealed += this.healSingleTile(index, amount);
            
            // 显示治疗动画
            this.showHealAnimation(index);
            
            // 恢复相邻地块并显示连线
            const centerElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
            if (centerElement) {
                const centerRect = centerElement.getBoundingClientRect();
                const centerX = centerRect.left + centerRect.width / 2;
                const centerY = centerRect.top + centerRect.height / 2;
                
                for (const adjIndex of adjacentIndices) {
                    const adjTile = this.farm.tiles[adjIndex];
                    if (adjTile && adjTile.type !== TILE_TYPES.EMPTY && adjTile.type !== TILE_TYPES.WEED) {
                        // 恢复相邻地块
                        totalHealed += this.healSingleTile(adjIndex, amount);
                        
                        // 显示治疗动画
                        this.showHealAnimation(adjIndex);
                        
                        // 显示连线
                        const adjElement = document.querySelector(`.farm-tile[data-index="${adjIndex}"]`);
                        if (adjElement) {
                            const adjRect = adjElement.getBoundingClientRect();
                            const adjX = adjRect.left + adjRect.width / 2;
                            const adjY = adjRect.top + adjRect.height / 2;
                            
                            // 计算连线长度和角度
                            const dx = adjX - centerX;
                            const dy = adjY - centerY;
                            const distance = Math.sqrt(dx * dx + dy * dy);
                            const angle = Math.atan2(dy, dx) * 180 / Math.PI;
                            
                            // 创建连线元素
                            const line = document.createElement('div');
                            line.className = 'area-heal-line';
                            document.body.appendChild(line);
                            
                            // 设置连线位置、长度和角度
                            line.style.width = `${distance}px`;
                            line.style.left = `${centerX}px`;
                            line.style.top = `${centerY}px`;
                            line.style.transform = `rotate(${angle}deg)`;
                            
                            // 3秒后移除连线
                            setTimeout(() => {
                                if (line.parentNode) line.parentNode.removeChild(line);
                            }, 3000);
                        }
                    }
                }
            }
            
            this.showMessage(`群体治疗恢复了 ${totalHealed} 点生命值`);
        } else {
            this.showMessage('无法对空地或野草使用群疗', 'warning');
        }
    }
    
    // 辅助方法：恢复单个地块的血量，并返回恢复的量
    healSingleTile(index, amount) {
        const tile = this.farm.tiles[index];
        let healed = 0;
        
        if (tile.type === TILE_TYPES.GROWING_CROP || tile.type === TILE_TYPES.MATURE_CROP) {
            // 对作物进行治疗
            if (tile.crop) {
                const oldHealth = tile.crop.currentHealth;
                tile.crop.currentHealth = Math.min(tile.crop.currentHealth + amount, tile.crop.totalHealth);
                healed = tile.crop.currentHealth - oldHealth;
            }
        } else if (tile.type === TILE_TYPES.ITEM || tile.type === TILE_TYPES.BEAST) {
            // 对物品或野兽地块进行治疗
            if (tile.maxHealth) {
                const oldHealth = tile.health || 0;
                tile.health = Math.min((tile.health || 0) + amount, tile.maxHealth);
                healed = tile.health - oldHealth;
            }
        }
        
        if (healed > 0) {
            this.updateTileVisual(index);
            this.battleStats.totalHealing += healed;
        }
        
        return healed;
    }
    
    // 获取相邻地块的索引
    getAdjacentTileIndices(index) {
        const row = Math.floor(index / 10);
        const col = index % 10;
        const adjacentIndices = [];
        
        // 上方地块
        if (row > 0) adjacentIndices.push(index - 10);
        
        // 下方地块
        if (row < 9) adjacentIndices.push(index + 10);
        
        // 左侧地块
        if (col > 0) adjacentIndices.push(index - 1);
        
        // 右侧地块
        if (col < 9) adjacentIndices.push(index + 1);
        
        return adjacentIndices;
    }
    
    // 显示治疗动画
    showHealAnimation(index) {
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        if (tileElement) {
            const healEffect = document.createElement('div');
            healEffect.className = 'heal-effect';
            tileElement.appendChild(healEffect);
            
            // 3秒后移除动画元素
            setTimeout(() => {
                if (healEffect.parentNode) {
                    healEffect.parentNode.removeChild(healEffect);
                }
            }, 3000);
        }
    }
    
    // 显示陷阱动画
    showTrapAnimation(index) {
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        if (tileElement) {
            const trapEffect = document.createElement('div');
            trapEffect.className = 'trap-effect';
            tileElement.appendChild(trapEffect);
            
            // 3秒后移除动画元素
            setTimeout(() => {
                if (trapEffect.parentNode) {
                    trapEffect.parentNode.removeChild(trapEffect);
                }
            }, 3000);
        }
    }

    showWaterPotSelection() {
        // 获取所有可用的水壶（数量大于0）
        const waterPots = this.inventory.getItems()
            .filter(item => item.name === '水壶' && item.quantity > 0);
            
        if (waterPots.length === 0) {
            this.showMessage('背包中没有可用的水壶！', 'error');
            return;
        }

        // 使用面板而不是创建新元素
        const waterPanel = document.getElementById('water-panel');
        const waterItems = document.getElementById('water-items');
        waterItems.innerHTML = '';
        
        // 水壶类型优先级：超级水壶 > 大水壶 > 普通水壶
        const waterPotRanking = {
            '超级水壶': 3,
            '大水壶': 2,
            '普通水壶': 1
        };
        
        // 获取所有不同类型的水壶并按等级排序
        const uniqueTypes = [...new Set(waterPots.map(pot => pot.type))]
            .sort((a, b) => (waterPotRanking[b] || 0) - (waterPotRanking[a] || 0));
        
        uniqueTypes.forEach(type => {
            const pot = waterPots.find(p => p.type === type);
            const waterElement = document.createElement('div');
            waterElement.className = 'seed-item'; // 使用与种子相同的样式
            
            if (type === this.selectedWaterPotType) {
                waterElement.classList.add('selected');
            }
            
            waterElement.innerHTML = `
                <span>${type} (${pot.quantity}个)</span>
                <button onclick="window.game.selectWaterPot('${type}')">选择</button>
            `;
            waterItems.appendChild(waterElement);
        });
        
        waterPanel.classList.add('active');
        
        // 添加关闭按钮
        const closeButton = document.createElement('button');
        closeButton.textContent = '关闭';
        closeButton.className = 'close-btn';
        closeButton.addEventListener('click', () => {
            waterPanel.classList.remove('active');
        });
        waterPanel.appendChild(closeButton);
    }
    
    selectWaterPot(type) {
        this.selectedWaterPotType = type;
        this.selectedWaterType = type; // 保持兼容性
        
        // 检查选择的水壶是否还有剩余
        const waterPots = this.inventory.getItems().filter(item => 
            item.name === '水壶' && item.type === this.selectedWaterPotType
        );
        
        if (waterPots.length === 0 || waterPots[0].quantity <= 0) {
            // 当前选择的水壶已用完，尝试自动选择其他可用水壶
            // 水壶类型优先级：超级水壶 > 大水壶 > 普通水壶
            const waterPotRanking = {
                '超级水壶': 3,
                '大水壶': 2,
                '普通水壶': 1
            };
            
            const availableWaterPots = this.inventory.getItems()
                .filter(item => item.name === '水壶' && item.quantity > 0)
                .sort((a, b) => {
                    // 按水壶等级排序（等级高的优先）
                    return (waterPotRanking[b.type] || 0) - (waterPotRanking[a.type] || 0);
                });
            
            if (availableWaterPots.length > 0) {
                const newWaterPot = availableWaterPots[0];
                this.selectedWaterPotType = newWaterPot.type;
                this.selectedWaterType = newWaterPot.type;
                this.showMessage(`选择的${type}已用完，自动选择${newWaterPot.type}`, 'success');
            } else {
                this.showMessage(`没有可用的水壶了！`, 'error');
                this.selectedWaterPotType = null;
                this.selectedWaterType = null;
            }
        } else {
            this.showMessage(`已选择${type}，点击作物浇水`);
        }
        
        document.getElementById('water-panel').classList.remove('active');
        this.updateWaterButton();
        
        // 触发水壶选择事件，用于新手引导
        if (this.tutorialManager) {
            this.tutorialManager.triggerAction('water-select', { type: type });
        }
    }

    createSkillSlotsPanel() {
        const panel = document.createElement('div');
        panel.id = 'skill-slots-panel';
        panel.innerHTML = `
            <h3 style="margin-bottom: 15px; text-align: center;">当前技能槽</h3>
            ${this.skillSlots.map((skill, index) => {
                // 根据槽位索引确定技能类别
                const categoryMap = ['single', 'area', 'control', 'support'];
                const categoryNamesMap = ['单体', '群体', '控制', '辅助'];
                const skillCategory = categoryMap[index];
                const categoryName = categoryNamesMap[index];
                
                return `
                <div class="skill-slot" data-slot="${index}" data-category="${skillCategory}">
                    <div class="skill-slot-number">${categoryName}</div>
                    <div class="skill-slot-content">
                        <div class="skill-slot-name">${this.firstAidBar.selectedSkills[index].name}</div>
                        <div class="skill-slot-description">${this.firstAidBar.selectedSkills[index].description}</div>
                    </div>
                    <div class="button-container">
                        <button class="slot-change-btn" data-slot="${index}" data-category="${skillCategory}">更换</button>
                    </div>
                </div>
                `;
            }).join('')}
            <button class="close-btn" onclick="document.getElementById('skill-slots-panel').classList.remove('active')">×</button>
        `;
        document.body.appendChild(panel);
        
        // 为每个槽位的更换按钮添加点击事件
        const changeButtons = panel.querySelectorAll('.slot-change-btn');
        changeButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                const slotIndex = parseInt(e.target.dataset.slot);
                const category = e.target.dataset.category;
                this.showSkillSelectionForSlot(slotIndex, category);
            });
        });
    }
    
    // 辅助方法：根据类别代码获取类别名称
    getCategoryName(category) {
        const categoryNames = {
            'single': '单体技能',
            'area': '群体技能',
            'control': '控制技能',
            'support': '辅助技能'
        };
        return categoryNames[category] || '未知类别';
    }

    updatePotionButton() {
        const button = document.getElementById('potion-btn');
        button.innerHTML = `<span class="tool-icon">🧪</span>急救`;
    }

    // 单体技能方法 ===================================================
    
    // 应用护盾效果
    applyShieldToTile(index, shieldAmount, duration) {
        const tile = this.farm.tiles[index];
        if (!tile || tile.type === TILE_TYPES.EMPTY) {
            this.showMessage('无法对空地施加护盾', 'warning');
            return false;
        }
        
        // 设置护盾
        this.activeEffects.shields[index] = {
            amount: shieldAmount,
            duration: duration,
            timestamp: Date.now()
        };
        
        // 添加视觉效果
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        if (tileElement) {
            const shieldEffect = document.createElement('div');
            shieldEffect.className = 'shield-effect';
            tileElement.appendChild(shieldEffect);
            
            // 持续时间结束后移除
            setTimeout(() => {
                if (shieldEffect.parentNode) {
                    shieldEffect.parentNode.removeChild(shieldEffect);
                }
                delete this.activeEffects.shields[index];
            }, duration * 1000);
        }
        
        this.showMessage(`为地块 ${index} 添加了${shieldAmount}点护盾，持续${duration}秒`);
        return true;
    }
    
    // 应用持续治疗效果
    applyHealOverTime(index, amountPerSecond, duration) {
        const tile = this.farm.tiles[index];
        if (!tile || tile.type === TILE_TYPES.EMPTY) {
            this.showMessage('无法对空地应用持续治疗', 'warning');
            return false;
        }
        
        // 设置持续治疗
        this.activeEffects.healOverTime[index] = {
            amountPerSecond: amountPerSecond,
            duration: duration,
            timestamp: Date.now(),
            totalHealed: 0
        };
        
        // 添加视觉效果
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        if (tileElement) {
            const hotEffect = document.createElement('div');
            hotEffect.className = 'hot-effect';
            tileElement.appendChild(hotEffect);
            
            // 持续治疗计时器
            let elapsed = 0;
            const intervalId = setInterval(() => {
                elapsed += 1;
                this.healTile(index, amountPerSecond);
                this.activeEffects.healOverTime[index].totalHealed += amountPerSecond;
                
                if (elapsed >= duration) {
                    clearInterval(intervalId);
                    if (hotEffect.parentNode) {
                        hotEffect.parentNode.removeChild(hotEffect);
                    }
                    delete this.activeEffects.healOverTime[index];
                    this.showMessage(`持续治疗效果已结束，总共恢复了${this.activeEffects.healOverTime[index].totalHealed}点生命值`);
                }
            }, 1000);
        }
        
        this.showMessage(`对地块 ${index} 施加了持续治疗效果，每秒恢复${amountPerSecond}点生命值，持续${duration}秒`);
        return true;
    }
    
    // 治疗场上血量最低的地块
    healLowestHealthTile(amount) {
        let lowestHealthIndex = -1;
        let lowestHealthPercentage = 1;
        
        // 寻找血量百分比最低的地块
        for (let i = 0; i < this.farm.tiles.length; i++) {
            const tile = this.farm.tiles[i];
            if (tile && tile.type !== TILE_TYPES.EMPTY && tile.type !== TILE_TYPES.WEED) {
                let currentHealth = 0;
                let maxHealth = 0;
                
                if (tile.type === TILE_TYPES.GROWING_CROP || tile.type === TILE_TYPES.MATURE_CROP) {
                    if (tile.crop) {
                        currentHealth = tile.crop.currentHealth;
                        maxHealth = tile.crop.totalHealth;
                    }
                } else if (tile.health && tile.maxHealth) {
                    currentHealth = tile.health;
                    maxHealth = tile.maxHealth;
                }
                
                if (maxHealth > 0) {
                    const healthPercentage = currentHealth / maxHealth;
                    if (healthPercentage < lowestHealthPercentage) {
                        lowestHealthPercentage = healthPercentage;
                        lowestHealthIndex = i;
                    }
                }
            }
        }
        
        if (lowestHealthIndex !== -1) {
            this.healTile(lowestHealthIndex, amount);
            this.showMessage(`紧急救治已对血量最低的地块 ${lowestHealthIndex} 恢复${amount}点生命值`);
            return true;
        } else {
            this.showMessage('没有找到可以治疗的地块', 'warning');
            return false;
        }
    }
    
    // 群体技能方法 ===================================================
    
    // 治疗一条直线上的地块
    healLineOfTiles(startIndex, amount, maxTiles) {
        const directions = [
            { dx: 0, dy: -1, name: '上' },  // 上
            { dx: 1, dy: 0, name: '右' },  // 右
            { dx: 0, dy: 1, name: '下' },  // 下
            { dx: -1, dy: 0, name: '左' }  // 左
        ];
        
        // 显示方向选择UI
        this.showDirectionSelector(startIndex, (direction) => {
            const startRow = Math.floor(startIndex / 10);
            const startCol = startIndex % 10;
            const dir = directions[direction];
            
            let healed = 0;
            let tilesHealed = 0;
            
            // 创建连线效果容器
            const lineEffectContainer = document.createElement('div');
            lineEffectContainer.className = 'line-effect-container';
            document.body.appendChild(lineEffectContainer);
            
            // 治疗开始位置
            this.healTile(startIndex, amount);
            this.showHealAnimation(startIndex);
            healed += amount;
            tilesHealed++;
            
            // 向选定方向治疗
            for (let i = 1; i < maxTiles; i++) {
                const row = startRow + i * dir.dy;
                const col = startCol + i * dir.dx;
                
                // 检查是否超出边界
                if (row < 0 || row >= 10 || col < 0 || col >= 10) {
                    break;
                }
                
                const index = row * 10 + col;
                const tile = this.farm.tiles[index];
                
                if (tile && tile.type !== TILE_TYPES.EMPTY && tile.type !== TILE_TYPES.WEED) {
                    this.healTile(index, amount);
                    this.showHealAnimation(index);
                    
                    // 显示连线效果
                    this.showHealingLine(startIndex, index, lineEffectContainer);
                    
                    healed += amount;
                    tilesHealed++;
                } else {
                    break; // 遇到空地或杂草停止
                }
            }
            
            // 3秒后移除连线效果
            setTimeout(() => {
                if (lineEffectContainer.parentNode) {
                    lineEffectContainer.parentNode.removeChild(lineEffectContainer);
                }
            }, 3000);
            
            this.showMessage(`连锁修复治疗了${tilesHealed}个地块，总共恢复了${healed}点生命值`);
        });
        
        return true;
    }
    
    // 显示方向选择器UI
    showDirectionSelector(centerIndex, callback) {
        const tileElement = document.querySelector(`.farm-tile[data-index="${centerIndex}"]`);
        if (!tileElement) return;
        
        const selectorContainer = document.createElement('div');
        selectorContainer.className = 'direction-selector';
        
        const directions = ['上', '右', '下', '左'];
        directions.forEach((dir, index) => {
            const dirButton = document.createElement('div');
            dirButton.className = `dir-button dir-${index}`;
            dirButton.textContent = dir;
            dirButton.addEventListener('click', () => {
                if (selectorContainer.parentNode) {
                    selectorContainer.parentNode.removeChild(selectorContainer);
                }
                callback(index);
            });
            selectorContainer.appendChild(dirButton);
        });
        
        tileElement.appendChild(selectorContainer);
    }
    
    // 显示治疗连线效果
    showHealingLine(fromIndex, toIndex, container) {
        const fromElement = document.querySelector(`.farm-tile[data-index="${fromIndex}"]`);
        const toElement = document.querySelector(`.farm-tile[data-index="${toIndex}"]`);
        
        if (!fromElement || !toElement) return;
        
        const fromRect = fromElement.getBoundingClientRect();
        const toRect = toElement.getBoundingClientRect();
        
        const fromX = fromRect.left + fromRect.width/2;
        const fromY = fromRect.top + fromRect.height/2;
        const toX = toRect.left + toRect.width/2;
        const toY = toRect.top + toRect.height/2;
        
        const lineElement = document.createElement('div');
        lineElement.className = 'healing-line';
        
        // 计算线段长度和角度
        const length = Math.sqrt(Math.pow(toX - fromX, 2) + Math.pow(toY - fromY, 2));
        const angle = Math.atan2(toY - fromY, toX - fromX) * 180 / Math.PI;
        
        // 设置线段样式
        lineElement.style.width = `${length}px`;
        lineElement.style.left = `${fromX}px`;
        lineElement.style.top = `${fromY}px`;
        lineElement.style.transform = `rotate(${angle}deg)`;
        
        container.appendChild(lineElement);
    }
    
    // 治疗十字形区域
    healCrossArea(centerIndex, amount) {
        const centerRow = Math.floor(centerIndex / 10);
        const centerCol = centerIndex % 10;
        
        // 定义十字形区域的偏移
        const offsets = [
            {dy: 0, dx: 0},  // 中心
            {dy: -1, dx: 0}, // 上
            {dy: 0, dx: 1},  // 右
            {dy: 1, dx: 0},  // 下
            {dy: 0, dx: -1}  // 左
        ];
        
        let healedTiles = 0;
        let totalHealed = 0;
        
        // 创建连线效果容器
        const crossEffectContainer = document.createElement('div');
        crossEffectContainer.className = 'cross-effect-container';
        document.body.appendChild(crossEffectContainer);
        
        for (const offset of offsets) {
            const row = centerRow + offset.dy;
            const col = centerCol + offset.dx;
            
            // 检查是否越界
            if (row >= 0 && row < 10 && col >= 0 && col < 10) {
                const index = row * 10 + col;
                const tile = this.farm.tiles[index];
                
                if (tile && tile.type !== TILE_TYPES.EMPTY && tile.type !== TILE_TYPES.WEED) {
                    const healed = this.healSingleTile(index, amount);
                    this.showHealAnimation(index);
                    
                    if (index !== centerIndex) {
                        // 显示连线效果
                        this.showHealingLine(centerIndex, index, crossEffectContainer);
                    }
                    
                    if (healed > 0) {
                        healedTiles++;
                        totalHealed += healed;
                    }
                }
            }
        }
        
        // 3秒后移除连线效果
        setTimeout(() => {
            if (crossEffectContainer.parentNode) {
                crossEffectContainer.parentNode.removeChild(crossEffectContainer);
            }
        }, 3000);
        
        this.showMessage(`十字修复治疗了${healedTiles}个地块，总共恢复了${totalHealed}点生命值`);
        return true;
    }
    
    // 治疗正在被攻击的地块和血量最低的地块
    healAttackedAndLowestTiles(attackedAmount, lowestAmount, numLowest) {
        let attackedTiles = [];
        let lowHealthTiles = [];
        
        // 查找正在被攻击的地块和所有有效地块
        for (let i = 0; i < this.farm.tiles.length; i++) {
            const tile = this.farm.tiles[i];
            if (!tile || tile.type === TILE_TYPES.EMPTY || tile.type === TILE_TYPES.WEED) continue;
            
            let currentHealth = 0;
            let maxHealth = 0;
            
            if (tile.type === TILE_TYPES.GROWING_CROP || tile.type === TILE_TYPES.MATURE_CROP) {
                if (tile.crop) {
                    currentHealth = tile.crop.currentHealth;
                    maxHealth = tile.crop.totalHealth;
                    
                    // 检查是否被攻击
                    if (tile.isUnderAttack) {
                        attackedTiles.push({index: i, health: currentHealth, maxHealth: maxHealth});
                    }
                    
                    lowHealthTiles.push({index: i, health: currentHealth, maxHealth: maxHealth, percentage: currentHealth/maxHealth});
                }
            } else if (tile.health && tile.maxHealth) {
                currentHealth = tile.health;
                maxHealth = tile.maxHealth;
                
                // 检查是否被攻击
                if (tile.isUnderAttack) {
                    attackedTiles.push({index: i, health: currentHealth, maxHealth: maxHealth});
                }
                
                lowHealthTiles.push({index: i, health: currentHealth, maxHealth: maxHealth, percentage: currentHealth/maxHealth});
            }
        }
        
        let healedTiles = 0;
        let totalHealed = 0;
        
        // 治疗被攻击的地块
        for (const tile of attackedTiles) {
            const healed = this.healSingleTile(tile.index, attackedAmount);
            this.showHealAnimation(tile.index);
            
            if (healed > 0) {
                healedTiles++;
                totalHealed += healed;
            }
        }
        
        // 按血量百分比升序排序
        lowHealthTiles.sort((a, b) => a.percentage - b.percentage);
        
        // 治疗血量最低的n个地块(排除已经治疗过的)
        let healedLowHealthCount = 0;
        for (const tile of lowHealthTiles) {
            // 跳过已经治疗过的地块
            if (attackedTiles.some(t => t.index === tile.index)) continue;
            
            const healed = this.healSingleTile(tile.index, lowestAmount);
            this.showHealAnimation(tile.index);
            
            if (healed > 0) {
                healedTiles++;
                totalHealed += healed;
                healedLowHealthCount++;
                
                if (healedLowHealthCount >= numLowest) break;
            }
        }
        
        this.showMessage(`抚慰治疗已治疗${attackedTiles.length}个被攻击的地块和${healedLowHealthCount}个血量最低的地块，总共恢复了${totalHealed}点生命值`);
        return true;
    }

    // 控制技能方法 ===================================================
    
    // 创建陷阱区域
    createTrapArea(centerIndex, duration) {
        const centerRow = Math.floor(centerIndex / 10);
        const centerCol = centerIndex % 10;
        
        // 3x3 陷阱区域
        for (let rowOffset = -1; rowOffset <= 1; rowOffset++) {
            for (let colOffset = -1; colOffset <= 1; colOffset++) {
                const row = centerRow + rowOffset;
                const col = centerCol + colOffset;
                
                // 检查是否越界
                if (row >= 0 && row < 10 && col >= 0 && col < 10) {
                    const index = row * 10 + col;
                    this.createTrapOnTile(index, duration);
                }
            }
        }
        
        this.showMessage(`在中心位置 ${centerIndex} 创建了3x3陷阱区域，持续${duration}秒`);
        return true;
    }
    
    // 在单个地块上创建陷阱
    createTrapOnTile(index, duration) {
        // 检查是否有野兽在此位置
        const tile = this.farm.tiles[index];
        if (!tile || tile.type !== TILE_TYPES.BEAST || !tile.beast) {
            this.showMessage('陷阱只能放置在野兽位置', 'warning');
            return false;
        }
        
        const beast = tile.beast;
        const beastId = beast.id;
        
        // 将野兽设为被困状态
        beast.trapped = true;
        
        // 记录陷阱
        this.activeEffects.traps[beastId] = {
            duration: duration,
            timestamp: Date.now()
        };
        
        // 更新野兽UI
        this.updateBeastUI(beastId);
        
        // 添加陷阱视觉效果
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        if (tileElement) {
            const trapEffect = document.createElement('div');
            trapEffect.className = 'trap-effect';
            tileElement.appendChild(trapEffect);
            
            // 持续时间结束后移除
            setTimeout(() => {
                // 解除野兽陷阱状态
                if (this.farm.beasts.has(beastId)) {
                    const beast = this.farm.beasts.get(beastId);
                    if (beast) {
                        beast.trapped = false;
                        
                        // 更新野兽UI
                        this.updateBeastUI(beastId);
                    }
                }
                
                if (trapEffect.parentNode) {
                    trapEffect.parentNode.removeChild(trapEffect);
                }
                delete this.activeEffects.traps[beastId];
            }, duration * 1000);
        }
        
        this.showMessage(`野兽被困住${duration}秒`);
        return true;
    }
    
    // 应用恐惧效果
    applyFearEffect(targetIndex, duration) {
        const tile = this.farm.tiles[targetIndex];
        if (!tile || tile.type !== TILE_TYPES.BEAST || !tile.beast) {
            this.showMessage('只能对野兽使用恐惧技能', 'warning');
            return false;
        }
        
        const beast = tile.beast;
        const beastId = beast.id;
        
        // 标记野兽为恐惧状态
        beast.feared = true;
        beast.fearDirection = this.calculateFearDirection(beastId);
        this.activeEffects.fears[beastId] = {
            duration: duration,
            timestamp: Date.now()
        };
        
        // 更新野兽UI
        this.updateBeastUI(beastId);
        
        // 添加恐惧效果
        const beastElement = document.querySelector(`.beast[data-id="${beastId}"]`);
        if (beastElement) {
            beastElement.classList.add('feared');
            
            // 持续时间结束后移除
            setTimeout(() => {
                if (beast && beast.feared) {
                    beast.feared = false;
                    beast.fearDirection = null;
                    delete this.activeEffects.fears[beastId];
                    
                    if (beastElement.classList.contains('feared')) {
                        beastElement.classList.remove('feared');
                    }
                }
            }, duration * 1000);
        }
        
        this.showMessage(`野兽被恐惧，逃跑${duration}秒`);
        return true;
    }
    
    // 计算野兽恐惧逃跑方向
    calculateFearDirection(beastId) {
        if (!this.farm.beasts.has(beastId)) return 'up'; // 默认向上
        
        const beast = this.farm.beasts.get(beastId);
        const row = beast.position.row;
        const col = beast.position.col;
        
        // 找出距离农场中心最远的方向 (远离中心)
        const centerRow = 4.5;
        const centerCol = 4.5;
        
        const rowOffset = row - centerRow;
        const colOffset = col - centerCol;
        
        // 根据野兽位置和中心的相对位置，选择逃跑方向
        if (Math.abs(rowOffset) > Math.abs(colOffset)) {
            // 横向逃跑
            return rowOffset > 0 ? 'down' : 'up'; // 如果在中心下方，往下逃；如果在中心上方，往上逃
        } else {
            // 纵向逃跑
            return colOffset > 0 ? 'right' : 'left'; // 如果在中心右侧，往右逃；如果在中心左侧，往左逃
        }
    }
    
    // 创建减速光环
    createSlowAura(centerIndex, slowFactor, duration) {
        const centerTile = document.querySelector(`.farm-tile[data-index="${centerIndex}"]`);
        if (!centerTile) return false;
        
        // 创建减速光环视觉效果
        const auraEffect = document.createElement('div');
        auraEffect.className = 'slow-aura-effect';
        document.body.appendChild(auraEffect);
        
        // 设置光环位置和大小
        const tileRect = centerTile.getBoundingClientRect();
        const auraRadius = 150; // 光环半径，可调整
        auraEffect.style.left = `${tileRect.left + tileRect.width/2 - auraRadius}px`;
        auraEffect.style.top = `${tileRect.top + tileRect.height/2 - auraRadius}px`;
        auraEffect.style.width = `${auraRadius * 2}px`;
        auraEffect.style.height = `${auraRadius * 2}px`;
        
        // 记录减速区域
        this.activeEffects.slows[centerIndex] = {
            position: {x: tileRect.left + tileRect.width/2, y: tileRect.top + tileRect.height/2},
            radius: auraRadius,
            factor: slowFactor,
            duration: duration,
            timestamp: Date.now(),
            effectElement: auraEffect
        };
        
        // 持续时间结束后移除
        setTimeout(() => {
            if (auraEffect.parentNode) {
                auraEffect.parentNode.removeChild(auraEffect);
            }
            delete this.activeEffects.slows[centerIndex];
        }, duration * 1000);
        
        this.showMessage(`在位置 ${centerIndex} 创建了减速光环，持续${duration}秒`);
        return true;
    }
    
    // 检查野兽是否在减速区域内
    isBeastInSlowArea(beastPosition) {
        for (const key in this.activeEffects.slows) {
            const slow = this.activeEffects.slows[key];
            const dx = beastPosition.x - slow.position.x;
            const dy = beastPosition.y - slow.position.y;
            const distance = Math.sqrt(dx*dx + dy*dy);
            
            if (distance <= slow.radius) {
                return slow.factor; // 返回减速因子
            }
        }
        return 1; // 不在减速区域内，返回1表示不减速
    }
    

    // 检查诱饵对野兽的吸引
    getDecoyAttractionForBeast(beastPosition) {
        for (const key in this.activeEffects.decoys) {
            const decoy = this.activeEffects.decoys[key];
            const dx = decoy.position.x - beastPosition.x;
            const dy = decoy.position.y - beastPosition.y;
            const distance = Math.sqrt(dx*dx + dy*dy);
            
            if (distance <= decoy.attractRadius) {
                // 返回吸引方向
                return {
                    attracted: true,
                    direction: {x: dx / distance, y: dy / distance},
                    position: decoy.position
                };
            }
        }
        return {attracted: false};
    }
    
    // 辅助技能方法 ===================================================
    
    // 应用伤害减免效果
    applyDamageReduction(index, percentage, duration) {
        const tile = this.farm.tiles[index];
        if (!tile || tile.type === TILE_TYPES.EMPTY) {
            this.showMessage('无法对空地应用护盾术', 'warning');
            return false;
        }
        
        // 设置伤害减免
        this.activeEffects.damageReduction[index] = {
            percentage: percentage,
            duration: duration,
            timestamp: Date.now()
        };
        
        // 添加视觉效果
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        if (tileElement) {
            const shieldEffect = document.createElement('div');
            shieldEffect.className = 'damage-reduction-effect';
            tileElement.appendChild(shieldEffect);
            
            // 持续时间结束后移除
            setTimeout(() => {
                if (shieldEffect.parentNode) {
                    shieldEffect.parentNode.removeChild(shieldEffect);
                }
                delete this.activeEffects.damageReduction[index];
            }, duration * 1000);
        }
        
        this.showMessage(`为地块 ${index} 应用了护盾术，减少${percentage*100}%受到的伤害，持续${duration}秒`);
        return true;
    }
    
    // 增加地块伤害输出
    increaseTileDamage(index, percentage, duration) {
        const tile = this.farm.tiles[index];
        if (!tile || tile.type === TILE_TYPES.EMPTY) {
            this.showMessage('无法对空地应用伤害增幅', 'warning');
            return false;
        }
        
        // 设置伤害增益
        this.activeEffects.damageBuff[index] = {
            percentage: percentage,
            duration: duration,
            timestamp: Date.now()
        };
        
        // 添加视觉效果
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        if (tileElement) {
            const buffEffect = document.createElement('div');
            buffEffect.className = 'damage-buff-effect';
            tileElement.appendChild(buffEffect);
            
            // 持续时间结束后移除
            setTimeout(() => {
                if (buffEffect.parentNode) {
                    buffEffect.parentNode.removeChild(buffEffect);
                }
                delete this.activeEffects.damageBuff[index];
            }, duration * 1000);
        }
        
        this.showMessage(`为地块 ${index} 应用了伤害增幅，提升${percentage*100}%攻击力，持续${duration}秒`);
        return true;
    }
    
    // 增加所有地块攻击速度
    increaseAllTilesAttackSpeed(percentage, duration) {
        // 遍历所有地块，应用攻击速度增益
        for (let i = 0; i < this.farm.tiles.length; i++) {
            const tile = this.farm.tiles[i];
            if (tile && tile.type !== TILE_TYPES.EMPTY && tile.type !== TILE_TYPES.WEED) {
                // 设置速度增益
                this.activeEffects.speedBuff[i] = {
                    percentage: percentage,
                    duration: duration,
                    timestamp: Date.now()
                };
                
                // 添加视觉效果
                const tileElement = document.querySelector(`.farm-tile[data-index="${i}"]`);
                if (tileElement) {
                    const speedEffect = document.createElement('div');
                    speedEffect.className = 'speed-buff-effect';
                    tileElement.appendChild(speedEffect);
                }
            }
        }
        
        // 整体效果
        document.getElementById('farm-grid').classList.add('global-speed-buff');
        
        // 持续时间结束后移除
        setTimeout(() => {
            document.getElementById('farm-grid').classList.remove('global-speed-buff');
            
            // 移除所有个体效果
            for (const index in this.activeEffects.speedBuff) {
                const tileElement = document.querySelector(`.farm-tile[data-index="${index}"] .speed-buff-effect`);
                if (tileElement && tileElement.parentNode) {
                    tileElement.parentNode.removeChild(tileElement);
                }
            }
            
            // 清空速度增益记录
            this.activeEffects.speedBuff = {};
        }, duration * 1000);
        
        this.showMessage(`狂暴之力已激活，所有地块攻击速度提升${percentage*100}%，持续${duration}秒`);
        return true;
    }

    moveBeast(beastId, fromIndex, toIndex) {
        if (!this.farm.beasts.has(beastId)) return;
        
        const beast = this.farm.beasts.get(beastId);
        
        // 更新野兽的位置数据
        beast.currentTileIndex = toIndex;
        beast.position = {
            row: Math.floor(toIndex / 10),
            col: toIndex % 10
        };
        
        // 获取或创建野兽元素
        let beastElement = document.querySelector(`.beast[data-id="${beastId}"]`);
        if (!beastElement) {
            beastElement = document.createElement('div');
            beastElement.className = 'beast';
            beastElement.dataset.id = beastId;
            document.getElementById('farm-grid').appendChild(beastElement);
        }
        
        // 获取目标地块的位置
        const toTile = document.querySelector(`.farm-tile[data-index="${toIndex}"]`);
        if (!toTile) return;
        
        // 获取目标地块相对于farm-grid的位置
        const gridRect = document.getElementById('farm-grid').getBoundingClientRect();
        const tileRect = toTile.getBoundingClientRect();
        
        // 计算相对位置
        const left = tileRect.left - gridRect.left;
        const top = tileRect.top - gridRect.top;
        
        // 设置过渡动画
        beastElement.style.transition = 'all 0.3s ease';
        
        // 更新野兽元素的位置
        requestAnimationFrame(() => {
            beastElement.style.left = left + 'px';
            beastElement.style.top = top + 'px';
        });
        
        // 删除野兽移动日志
    }

    destroyTile(index) {
        const tile = this.farm.tiles[index];
        if (!tile) return;

        // 保存原始类型用于统计
        const originalType = tile.type;

        // 重置地块为空地
        tile.type = TILE_TYPES.EMPTY;
        tile.item = null;
        tile.crop = null;
        tile.health = 0;
        tile.maxHealth = 0;
        tile.attackPower = 0;

        // 更新地块显示
        this.updateTileVisual(index);

        // 显示摧毁动画
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        if (tileElement) {
            tileElement.classList.add('destroyed');
            setTimeout(() => {
                tileElement.classList.remove('destroyed');
            }, 1000);
        }

        // 如果是作物，减少活跃作物计数
        if (originalType === TILE_TYPES.GROWING_CROP || originalType === TILE_TYPES.MATURE_CROP) {
            this.farm.activeCrops = Math.max(0, this.farm.activeCrops - 1);
        }

        // 更新UI
        this.updateUI();
    }

    // 野兽攻击地块时的处理
    applyBeastDamageToTile(beastId, targetIndex, baseDamage) {
        const targetTile = this.farm.tiles[targetIndex];
        if (!this.farm.beasts.has(beastId)) return;
        
        const beast = this.farm.beasts.get(beastId);
        
        if (!targetTile || !beast) return;
        
        // 随机产生10%的闪避概率
        if (Math.random() < 0.1) {
            return {
                success: false,
                damage: 0,
                dodged: true
            };
        }
        
        let damage = baseDamage || beast.attackPower;
        // 确保伤害值为整数
        damage = Math.ceil(damage);
        
        // 随机产生暴击伤害（20%概率）
        const criticalHit = Math.random() < 0.2;
        if (criticalHit) {
            damage = Math.ceil(damage * 1.5); // 向上取整暴击伤害
            console.log(`野兽 ${beastId} 暴击！伤害: ${damage}`);
        }
        
        // 应用防御增益
        if (this.farm.defenseBoostActive) {
            damage = Math.max(1, Math.ceil(damage * (1 - this.farm.defenseBoostValue))); // 向上取整
        }
        
        // 如果看门狗激活，减少伤害
        if (this.farm.activePet === '看门狗') {
            damage = this.farm.applyDogDefenseEffect(damage);
        }
        
        // 检查是否是遗物地块，遗物地块与空地一样，不能被攻击
        if (targetTile.type === TILE_TYPES.ITEM && targetTile.item && targetTile.item.name === '遗物') {
            return { 
                success: false, 
                message: '遗物不能被攻击',
                damage: 0
            };
        }
        
        // 应用实际伤害
        if (targetTile.type === TILE_TYPES.GROWING_CROP || targetTile.type === TILE_TYPES.MATURE_CROP) {
            if (targetTile.crop) {
                const oldHealth = targetTile.crop.currentHealth;
                targetTile.crop.takeDamage(damage);
                targetTile.health = targetTile.crop.currentHealth;
                
                // 更新战斗统计
                if (this.battleStats) {
                    this.battleStats.totalBeastDamage += damage;
                    
                    // 添加对野兽类型伤害的统计
                    const beastType = beast.type;
                    if (beastType) {
                        if (!this.battleStats.beastDamageByType[beastType]) {
                            this.battleStats.beastDamageByType[beastType] = {
                                count: 0,
                                damage: 0
                            };
                        }
                        this.battleStats.beastDamageByType[beastType].damage += damage;
                    }
                }
                
                // 记录攻击日志
                console.log(`野兽 ${beastId}(${beast.type}) 攻击了地块 ${targetIndex}，造成 ${damage} 点伤害`);
                
                // 检查作物是否被摧毁
                if (targetTile.crop.currentHealth <= 0) {
                    // 作物被摧毁
                    this.destroyTile(targetIndex);
                    if (this.battleStats) {
                        this.battleStats.tilesDestroyed++;
                    }
                    
                    // 显示伤害数字
                    this.showDamageNumber(damage, targetIndex, '#ff0000'); // 红色表示致命伤害
                    console.log(`野兽 ${beastId}(${beast.type}) 摧毁了地块 ${targetIndex} 的作物！`);
                } else {
                    // 更新健康条
                    this.updateTileVisual(targetIndex);
                    
                    // 显示伤害数字
                    this.showDamageNumber(damage, targetIndex);
                }
                
                // 显示攻击动画
                this.showBeastAttackAnimation(beastId, targetIndex);
                
                return {
                    success: true,
                    damage: damage,
                    target: targetIndex,
                    destroyed: targetTile.crop.currentHealth <= 0
                };
            }
        } else if (targetTile.type === TILE_TYPES.ITEM && targetTile.item) {
            // 对于物品地块
            const oldHealth = targetTile.health;
            targetTile.health = Math.max(0, targetTile.health - damage);
            
            // 更新战斗统计
            if (this.battleStats) {
                this.battleStats.totalBeastDamage += damage;
                
                // 添加对野兽类型伤害的统计
                const beastType = beast.type;
                if (beastType) {
                    if (!this.battleStats.beastDamageByType[beastType]) {
                        this.battleStats.beastDamageByType[beastType] = {
                            count: 0,
                            damage: 0
                        };
                    }
                    this.battleStats.beastDamageByType[beastType].damage += damage;
                }
            }
            
            // 检查物品是否被摧毁 - 确保血量为0的地块被立即销毁
            if (targetTile.health <= 0) {
                // 物品被摧毁
                this.destroyTile(targetIndex);
                if (this.battleStats) {
                    this.battleStats.tilesDestroyed++;
                }
                
                // 显示伤害数字
                this.showDamageNumber(damage, targetIndex, '#ff0000'); // 红色表示致命伤害
            } else {
                // 更新健康条
                this.updateTileVisual(targetIndex);
                
                // 显示伤害数字
                this.showDamageNumber(damage, targetIndex);
            }
            
            // 显示攻击动画
            this.showBeastAttackAnimation(beastId, targetIndex);
            
            return {
                success: true,
                damage: damage,
                target: targetIndex,
                destroyed: targetTile.health <= 0
            };
        } else if (targetTile.type === TILE_TYPES.WEED) {
            // 杂草受到伤害
            const oldHealth = targetTile.health;
            targetTile.health = Math.max(0, targetTile.health - damage);
            
            // 更新战斗统计
            if (this.battleStats) {
                this.battleStats.totalBeastDamage += damage;
                
                // 添加对野兽类型伤害的统计
                const beastType = beast.type;
                if (beastType) {
                    if (!this.battleStats.beastDamageByType[beastType]) {
                        this.battleStats.beastDamageByType[beastType] = {
                            count: 0,
                            damage: 0
                        };
                    }
                    this.battleStats.beastDamageByType[beastType].damage += damage;
                }
            }
            
            // 检查杂草是否被摧毁
            if (targetTile.health <= 0) {
                // 保存地块等级和经验值
                const tileLevel = targetTile.level || 1;
                const tileExp = targetTile.exp || 0;
                
                // 清除杂草，使用统一的方法，但不显示消息
                this.clearWeedTile(targetIndex, false);
                
                // 恢复地块等级和经验值
                this.farm.tiles[targetIndex].level = tileLevel;
                this.farm.tiles[targetIndex].exp = tileExp;
                
                // 更新地块显示
                this.updateTileVisual(targetIndex);
                
                // 显示伤害数字
                this.showDamageNumber(damage, targetIndex, '#ff0000');
                
                // 显示攻击动画
                this.showBeastAttackAnimation(beastId, targetIndex);
                
                if (this.battleStats) {
                    this.battleStats.tilesDestroyed++;
                }
                
                return {
                    success: true,
                    damage: damage,
                    target: targetIndex,
                    destroyed: true
                };
            } else {
                // 更新地块显示
                this.updateTileVisual(targetIndex);
                
                // 显示伤害数字
                this.showDamageNumber(damage, targetIndex);
                
                // 显示攻击动画
                this.showBeastAttackAnimation(beastId, targetIndex);
                
                return {
                    success: true,
                    damage: damage,
                    target: targetIndex,
                    destroyed: false
                };
            }
        }
        
        return {
            success: false,
            message: '无法攻击该地块',
            damage: 0
        };
    }

    // 野猪冲锋伤害
    applyChargeDamage(beastId, beast, startRow, startCol, direction, distance) {
        // 对冲锋路径上的所有地块造成小额伤害
        for (let d = 1; d <= distance; d++) {
            const targetRow = startRow + (direction.row * d);
            const targetCol = startCol + (direction.col * d);
            
            // 检查边界
            if (targetRow < 0 || targetRow >= 10 || targetCol < 0 || targetCol >= 10) {
                continue;
            }
            
            const targetIndex = targetRow * 10 + targetCol;
            const targetTile = this.farm.tiles[targetIndex];
            
            // 对路径上的地块造成较低伤害
            if (targetTile && targetTile.type !== TILE_TYPES.EMPTY && targetTile.type !== TILE_TYPES.WEED) {
                const chargeDamage = Math.floor(beast.attackPower * 0.5); // 50%伤害
                this.applyBeastDamageToTile(beastId, targetIndex, chargeDamage);
            }
        }
    }
    
    // 触发狼嚎叫
    triggerWolfHowl(beastId) {
        if (!this.farm.beasts.has(beastId)) return;
        
        const beast = this.farm.beasts.get(beastId);
        if (!beast || beast.type !== '狼') return;
        
        // 激活嚎叫效果
        beast.howlActive = true;
        beast.howlDuration = 10; // 持续10秒
        beast.howlCooldown = 20; // 20秒冷却
        
        // 显示嚎叫效果
        this.showWolfHowlEffect(beastId);
        
        // 对周围2格范围内的其他野兽提供攻击力加成
        const affectedBeasts = this.findNearbyBeasts(beast.position.row, beast.position.col, 2);
        for (const nearbyBeastId of affectedBeasts) {
            if (nearbyBeastId !== beastId) { // 不包括自己
                if (this.farm.beasts.has(nearbyBeastId)) {
                    const nearbyBeast = this.farm.beasts.get(nearbyBeastId);
                    if (nearbyBeast) {
                        // 嚎叫效果：攻击力提升25%
                        nearbyBeast.howlActive = true;
                        nearbyBeast.howlDuration = 10; // 持续10秒
                    }
                }
            }
        }
        
        console.log(`狼 ${beastId} 发出嚎叫，增强周围野兽攻击力！`);
    }
    
    // 查找附近的野兽
    findNearbyBeasts(row, col, range) {
        const nearbyBeasts = [];
        
        for (const [beastId, beast] of this.farm.beasts) {
            if (!beast) continue;
            
            const rowDiff = Math.abs(beast.position.row - row);
            const colDiff = Math.abs(beast.position.col - col);
            
            if (rowDiff <= range && colDiff <= range) {
                nearbyBeasts.push(beastId);
            }
        }
        
        return nearbyBeasts;
    }
    
    // 显示狼嚎叫效果
    showWolfHowlEffect(beastId) {
        if (!this.farm.beasts.has(beastId)) return;
        
        const beast = this.farm.beasts.get(beastId);
        if (!beast) return;
        
        const beastElement = document.querySelector(`.beast[data-id="${beastId}"]`);
        if (!beastElement) return;
        
        // 创建嚎叫效果元素
        const howlEffect = document.createElement('div');
        howlEffect.className = 'wolf-howl-effect';
        howlEffect.textContent = '🔊';
        
        // 添加到野兽元素
        beastElement.appendChild(howlEffect);
        
        // 添加动画类
        beastElement.classList.add('howling');
        
        // 持续2秒后移除效果
        setTimeout(() => {
            if (howlEffect.parentNode) {
                howlEffect.parentNode.removeChild(howlEffect);
            }
            beastElement.classList.remove('howling');
        }, 2000);
    }

    // 应用蛇毒液效果
    applyPoisonEffect(beastId, tileIndex, duration) {
        if (!this.farm.beasts.has(beastId)) return false;
        
        const beast = this.farm.beasts.get(beastId);
        
        // 设置中毒状态
        beast.poisoned = true;
        this.activeEffects.poisons[beastId] = {
            duration: duration,
            damage: Math.ceil(beast.maxHealth * 0.03), // 每次伤害为最大生命值的3%
            interval: 1, // 每秒造成一次伤害
            nextTickTime: Date.now() + 1000,
            tileIndex: tileIndex
        };
        
        // 更新野兽UI
        this.updateBeastUI(beastId);
        
        // 显示中毒效果
        this.showPoisonEffect(tileIndex);
        
        // 持续时间结束后移除
        setTimeout(() => {
            if (this.farm.beasts.has(beastId)) {
                const beast = this.farm.beasts.get(beastId);
                if (beast) {
                    beast.poisoned = false;
                    
                    // 更新野兽UI
                    this.updateBeastUI(beastId);
                }
                delete this.activeEffects.poisons[beastId];
                this.clearPoisonEffect(tileIndex);
            }
        }, duration * 1000);
        
        return true;
    }
    
    updatePoisonEffects() {
        const now = Date.now();
        
        for (const beastId in this.activeEffects.poisons) {
            const poison = this.activeEffects.poisons[beastId];
            
            // 检查是否到时间造成伤害
            if (now >= poison.nextTickTime) {
                // 确保野兽还存在
                if (this.farm.beasts.has(beastId)) {
                    const beast = this.farm.beasts.get(beastId);
                    
                    // 造成毒伤害
                    beast.health = Math.max(1, beast.health - poison.damage); // 留下1点生命值，毒不会杀死野兽
                    
                    // 更新野兽UI
                    this.updateBeastUI(beastId);
                    
                    // 显示毒伤害
                    this.showDamageNumber(poison.damage, beast.currentTileIndex, '#00ff00');
                    
                    // 更新下次伤害时间
                    poison.nextTickTime = now + poison.interval * 1000;
                } else {
                    // 如果野兽不存在了，移除毒效果
                    delete this.activeEffects.poisons[beastId];
                    this.clearPoisonEffect(poison.tileIndex);
                }
            }
        }
    }
    
    // 显示毒液视觉效果
    showPoisonEffect(tileIndex) {
        const tileElement = document.querySelector(`.farm-tile[data-index="${tileIndex}"]`);
        if (!tileElement) return;
        
        // 添加毒液类
        tileElement.classList.add('poisoned');
        
        // 创建毒液图标
        let poisonIcon = tileElement.querySelector('.poison-icon');
        if (!poisonIcon) {
            poisonIcon = document.createElement('div');
            poisonIcon.className = 'poison-icon';
            poisonIcon.textContent = '☠️';
            tileElement.appendChild(poisonIcon);
        }
    }
    
    // 清除毒液视觉效果
    clearPoisonEffect(tileIndex) {
        const tileElement = document.querySelector(`.farm-tile[data-index="${tileIndex}"]`);
        if (!tileElement) return;
        
        // 移除毒液类
        tileElement.classList.remove('poisoned');
        
        // 移除毒液图标
        const poisonIcon = tileElement.querySelector('.poison-icon');
        if (poisonIcon) {
            poisonIcon.parentNode.removeChild(poisonIcon);
        }
    }

    // 野兽随机移动
    moveRandomly(beastId, beast) {
        if (!beast) return;
        
        const currentTileIndex = beast.currentTileIndex;
        const currentRow = Math.floor(currentTileIndex / 10);
        const currentCol = currentTileIndex % 10;
        
        // 随机选择一个相邻的方向
        const directions = [
            {row: -1, col: 0}, {row: 1, col: 0},
            {row: 0, col: -1}, {row: 0, col: 1}
        ];
        
        // 随机打乱方向数组
        for (let i = directions.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [directions[i], directions[j]] = [directions[j], directions[i]];
        }
        
        // 尝试每个方向，直到找到一个有效的位置
        for (const dir of directions) {
            const newRow = currentRow + dir.row;
            const newCol = currentCol + dir.col;
            
            if (newRow >= 0 && newRow < 10 && newCol >= 0 && newCol < 10) {
                const newIndex = newRow * 10 + newCol;
                if (this.canBeastMoveTo(newIndex)) {
                    this.moveBeast(beastId, currentTileIndex, newIndex);
                    // 删除野兽随机移动日志
                    return;
                }
            }
        }
        
        // 删除野兽无法移动日志
    }
    
    // 检查野兽是否可以移动到指定位置
    canBeastMoveTo(index) {
        // 检查目标位置是否在地图范围内
        if (index < 0 || index >= 100) return false;
        
        // 检查目标位置是否已经有其他野兽
        for (const [beastId, beast] of this.farm.beasts) {
            if (beast && beast.currentTileIndex === index) {
                return false;
            }
        }
        
        // 在守卫模式下，野兽可以移动到任何地块
        return true;
    }

    // 显示技能选择面板，用于更改指定槽位的技能
    showSkillSelectionForSlot(slotIndex, category) {
        // 先移除可能已存在的选择面板
        const existingPanel = document.getElementById('skill-selection-panel');
        if (existingPanel) {
            existingPanel.remove();
        }
        
        const panel = document.createElement('div');
        panel.id = 'skill-selection-panel';
        panel.className = 'skill-selection-panel';
        
        // 获取类别的名称
        const categoryName = this.getCategoryName(category);
        // 映射简短的类别名
        const shortCategoryNames = {
            'single': '单体',
            'area': '群体',
            'control': '控制',
            'support': '辅助'
        };
        
        panel.innerHTML = `
            <h3 style="margin-bottom: 15px; text-align: center;">选择${shortCategoryNames[category]}技能</h3>
            <div class="skill-list-container">
                <div class="skill-list" data-category="${category}"></div>
            </div>
            <div class="tip-text">注意：每个技能只能被一个技能槽使用</div>
            <button class="close-btn" id="close-skill-selection">×</button>
        `;
        
        document.body.appendChild(panel);
        
        // 关闭按钮事件
        document.getElementById('close-skill-selection').addEventListener('click', () => {
            panel.remove();
        });
        
        // 填充指定类别的技能列表
        const container = panel.querySelector(`.skill-list[data-category="${category}"]`);
        const skillsInCategory = this.firstAidBar.skills.filter(s => s.category === category);
        
        skillsInCategory.forEach(skill => {
            const skillElement = document.createElement('div');
            skillElement.className = 'skill-option';
            skillElement.dataset.skillId = skill.id;
            
            // 检查这个技能是否已经被某个槽位使用
            const selectedIndex = this.firstAidBar.selectedSkills.findIndex(s => s.id === skill.id);
            const isUsedByCurrentSlot = selectedIndex === slotIndex;
            const isUsedByOtherSlot = selectedIndex !== -1 && selectedIndex !== slotIndex;
            
            // 如果技能已经被其他槽位使用，禁用该技能
            if (isUsedByOtherSlot) {
                skillElement.classList.add('already-selected', 'disabled');
                const slotCategoryName = shortCategoryNames[['single', 'area', 'control', 'support'][selectedIndex]];
                skillElement.setAttribute('title', `已在${slotCategoryName}槽位中使用`);
            } else if (isUsedByCurrentSlot) {
                skillElement.classList.add('already-selected', 'current-slot');
                skillElement.setAttribute('title', `当前已选择此技能`);
            }
            
            skillElement.innerHTML = `
                <div class="skill-name">${skill.name}</div>
                <div class="skill-description">${skill.description}</div>
                ${isUsedByOtherSlot ? '<div class="used-by-slot">已在' + shortCategoryNames[['single', 'area', 'control', 'support'][selectedIndex]] + '槽位使用</div>' : ''}
            `;
            
            skillElement.addEventListener('click', () => {
                // 如果技能已被其他槽位使用，则不允许选择
                if (isUsedByOtherSlot) {
                    this.showMessage(`该技能已在${shortCategoryNames[['single', 'area', 'control', 'support'][selectedIndex]]}槽位使用，每个技能只能被一个槽位使用`, 'warning');
                    return;
                }
                
                // 找到当前槽位中的技能
                const currentSkill = this.firstAidBar.selectedSkills[slotIndex];
                
                // 更新技能
                this.firstAidBar.selectedSkills[slotIndex] = skill;
                
                // 更新UI
                this.firstAidBar.updateSkillButtons();
                
                // 关闭技能选择面板
                panel.remove();
                
                // 更新技能槽面板显示
                this.createSkillSlotsPanel();
                document.getElementById('skill-slots-panel').classList.add('active');
                
                this.showMessage(`${shortCategoryNames[category]}技能已更换为 ${skill.name}`, 'success');
            });
            
            container.appendChild(skillElement);
        });
    }

    updateBeastMovementTrail(beastId) {
        if (!this.farm.beasts.has(beastId)) return;
        
        const beast = this.farm.beasts.get(beastId);
        // ... existing code ...
    }

    // 显示天赋面板
    showTalentPanel() {
        this.talentSystem.show();
    }

    // 显示杂草清理完成的特效
    showClearingCompletionEffect(index) {
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        if (!tileElement) return;
        
        // 创建特效容器
        const effectContainer = document.createElement('div');
        effectContainer.className = 'clearing-completion-effect';
        
        // 创建闪光效果
        const flashEffect = document.createElement('div');
        flashEffect.className = 'clearing-flash';
        effectContainer.appendChild(flashEffect);
        
        // 创建粒子效果
        for (let i = 0; i < 15; i++) {
            const particle = document.createElement('div');
            particle.className = 'clearing-particle';
            
            // 随机位置和方向
            const angle = Math.random() * Math.PI * 2;
            const distance = Math.random() * 25;
            const delay = Math.random() * 0.3;
            
            // 设置动画结束位置 (注意：必须在添加到DOM之前设置CSS变量)
            particle.style.setProperty('--end-x', `${Math.cos(angle) * distance}px`);
            particle.style.setProperty('--end-y', `${Math.sin(angle) * distance}px`);
            
            // 添加飞出动画 (确保设置了CSS变量后再设置动画)
            particle.style.animation = `clearingParticle 0.8s ${delay}s ease-out forwards`;
            
            effectContainer.appendChild(particle);
        }
        
        // 确保添加到地块元素之前先清理之前的特效
        const oldEffect = tileElement.querySelector('.clearing-completion-effect');
        if (oldEffect) {
            tileElement.removeChild(oldEffect);
        }
        
        // 添加到地块元素
        tileElement.appendChild(effectContainer);
        
        // 播放音效（如果有的话）
        this.playSound('clearing');
        
        // 添加一个短暂的放大效果 (先移除再添加类，确保动画重新触发)
        tileElement.classList.remove('cleared-tile');
        // 强制重绘
        void tileElement.offsetWidth;
        tileElement.classList.add('cleared-tile');
        
        // 设置z-index确保特效可见
        tileElement.style.zIndex = '100';
        
        setTimeout(() => {
            tileElement.classList.remove('cleared-tile');
            // 重置z-index
            tileElement.style.zIndex = '';
        }, 300);
        
        // 一定时间后删除特效
        setTimeout(() => {
            if (effectContainer.parentNode === tileElement) {
                tileElement.removeChild(effectContainer);
            }
        }, 1500);
    }
    
    // 播放音效的方法（如果游戏中有音效系统）
    playSound(soundName) {
        // 如果没有音效系统，这个方法可以是空的
        // 如果有音效系统，可以在这里调用相关方法
    }

    // 创建诱导陷阱 - 让所有野兽立刻重新选择目标，但不能是当前目标
    createDecoyTrap() {
        // 创建全屏特效容器
        const effectContainer = document.createElement('div');
        effectContainer.className = 'global-decoy-effect';
        document.body.appendChild(effectContainer);
        
        // 创建多个星星状光点效果
        for (let i = 0; i < 12; i++) {
            const sparkle = document.createElement('div');
            sparkle.className = 'decoy-sparkle';
            
            // 随机位置
            const randomX = Math.floor(Math.random() * 100);
            const randomY = Math.floor(Math.random() * 100);
            sparkle.style.left = `${randomX}%`;
            sparkle.style.top = `${randomY}%`;
            
            // 随机大小
            const randomSize = 8 + Math.floor(Math.random() * 12);
            sparkle.style.width = `${randomSize}px`;
            sparkle.style.height = `${randomSize}px`;
            
            // 随机动画延迟
            const randomDelay = Math.random() * 0.5;
            sparkle.style.animationDelay = `${randomDelay}s`;
            
            effectContainer.appendChild(sparkle);
        }
        
        // 创建脉冲波效果
        const pulseWave = document.createElement('div');
        pulseWave.className = 'decoy-pulse-wave';
        effectContainer.appendChild(pulseWave);
        
        // 让所有野兽重新选择目标，但不能是当前目标(除非当前目标是唯一目标)
        for (const [beastId, beast] of this.farm.beasts) {
            if (!beast || beast.trapped) continue;
            
            // 获取当前行为状态
            let behaviorState = this.farm.beastBehaviorStates[beastId];
            if (!behaviorState) continue;
            
            // 保存当前目标
            const currentTarget = behaviorState.targetTile;
            
            // 获取可用目标
            let availableTargets = this.getAvailableTargetsForBeast(beast, currentTarget);
            
            // 如果没有其他可用目标，就保持当前目标
            if (availableTargets.length === 0) {
                console.log(`野兽 ${beastId} 没有找到其他可用目标，保持当前目标`);
                continue;
            }
            
            // 重置为探索状态，强制重新选择目标
            behaviorState.state = 'exploring';
            behaviorState.targetTile = null;
            behaviorState.lastStateChange = Date.now();
            behaviorState.attackCount = 0;
            
            // 选择新目标：随机选择一个可用目标 (不是当前目标)
            const newTargetIndex = Math.floor(Math.random() * availableTargets.length);
            const newTarget = availableTargets[newTargetIndex];
            
            // 立即锁定新目标
            behaviorState.state = 'locked';
            behaviorState.targetTile = newTarget;
            behaviorState.lockTime = Date.now();
            behaviorState.lastStateChange = Date.now();
            
            console.log(`野兽 ${beastId} 重新选择目标: ${behaviorState.targetTile}（原目标: ${currentTarget}）`);
        }
        
        // 3秒后移除视觉效果
        setTimeout(() => {
            if (effectContainer.parentNode) {
                effectContainer.parentNode.removeChild(effectContainer);
            }
        }, 3000);
        
        this.showMessage(`诱导陷阱已启动，所有野兽正在重新选择目标！`);
        return true;
    }
    
    // 获取野兽的可用目标（排除当前目标）
    getAvailableTargetsForBeast(beast, currentTarget) {
        const availableTargets = [];
        
        this.farm.tiles.forEach((tile, index) => {
            // 排除空地、杂草作为目标
            if (tile.type === TILE_TYPES.EMPTY || tile.type === TILE_TYPES.WEED) {
                return; // 跳过空地和杂草
            }
            
            // 排除遗物地块
            if (tile.type === TILE_TYPES.ITEM && tile.item && tile.item.name === '遗物') {
                return; // 跳过遗物地块
            }
            
            // 排除当前目标 
            if (index === currentTarget) {
                return;
            }
            
            // 添加其他有效目标（作物和非遗物物品）
            if (tile.type === TILE_TYPES.GROWING_CROP || 
                tile.type === TILE_TYPES.MATURE_CROP || 
                tile.type === TILE_TYPES.ITEM) {
                availableTargets.push(index);
            }
        });
        
        return availableTargets;
    }

    // 清除战斗相关计时器
    clearBattleIntervals() {
        if (this.beastActionInterval) {
            clearInterval(this.beastActionInterval);
            this.beastActionInterval = null;
        }
        
        if (this.tileAttackInterval) {
            clearInterval(this.tileAttackInterval);
            this.tileAttackInterval = null;
        }
        
        if (this.battleTimerInterval) {
            clearInterval(this.battleTimerInterval);
            this.battleTimerInterval = null;
        }
        
        // 清除遗物倒计时
        if (this.relicCountdownInterval) {
            clearInterval(this.relicCountdownInterval);
            this.relicCountdownInterval = null;
        }
    }

    // 更新地块攻击野兽
    updateTileAttacks() {
        // 如果不在战斗中，不处理地块攻击
        if (!this.farm.guarding) return;
        
        // 遍历所有地块，检查是否有野兽在攻击范围内
        for (let tileIndex = 0; tileIndex < this.farm.tiles.length; tileIndex++) {
            const tile = this.farm.tiles[tileIndex];
            
            // 跳过没有攻击力的地块
            const attackPower = this.farm.getTileAttackPower(tileIndex);
            if (attackPower <= 0) continue;
            
            // 检查这个地块是否已经具备攻击时间间隔
            const now = Date.now();
            if (!tile.lastAttackTime) {
                tile.lastAttackTime = now;
            }
            
            // 每个地块有2秒的攻击冷却
            if (now - tile.lastAttackTime < 2000) continue;
            
            // 找到最近的野兽作为攻击目标
            const nearestBeast = this.findClosestBeast(tileIndex);
            if (nearestBeast) {
                // 确保野兽有有效的位置信息
                if (typeof nearestBeast.currentTileIndex !== 'number') {
                    console.warn('野兽位置信息无效:', nearestBeast);
                    continue;
                }
                
                // 计算地块和野兽的距离
                const tileRow = Math.floor(tileIndex / 10);
                const tileCol = tileIndex % 10;
                const beastRow = Math.floor(nearestBeast.currentTileIndex / 10);
                const beastCol = nearestBeast.currentTileIndex % 10;
                
                // 计算曼哈顿距离
                const distance = Math.abs(tileRow - beastRow) + Math.abs(tileCol - beastCol);
                
                // 日志记录距离计算（调试用）
                // console.log(`地块[${tileIndex}]: (${tileRow},${tileCol}) 野兽: (${beastRow},${beastCol}) 距离: ${distance}`);
                
                // 攻击范围为5格
                if (distance <= 5) {
                    // 攻击野兽
                    const attackResult = this.farm.attackBeast(nearestBeast.id, attackPower);
                    
                    // 更新最后攻击时间
                    tile.lastAttackTime = now;
                    
                    // 如果攻击成功，显示视觉效果
                    if (attackResult.success) {
                        // 显示攻击动画
                        this.showAttackAnimation(tileIndex, {
                            row: beastRow,
                            col: beastCol
                        });
                        
                        // 显示伤害数字
                        if (attackResult.damage > 0) {
                            this.showDamageNumber(attackResult.damage, nearestBeast.currentTileIndex, '#00ff00');
                            
                            // 更新战斗统计数据
                            if (this.battleStats) {
                                // 增加总伤害统计
                                this.battleStats.totalPlayerDamage += attackResult.damage;
                                
                                // 根据地块类型统计伤害
                                const tileType = tile.type === TILE_TYPES.ITEM && tile.item ? tile.item.name : 
                                                (tile.type === TILE_TYPES.GROWING_CROP || tile.type === TILE_TYPES.MATURE_CROP ? '作物' : tile.type);
                                
                                if (!this.battleStats.tileDamageByType[tileType]) {
                                    this.battleStats.tileDamageByType[tileType] = 0;
                                }
                                this.battleStats.tileDamageByType[tileType] += attackResult.damage;
                            }
                            
                            // 更新野兽UI
                            this.updateBeastUI(nearestBeast.id);
                        } else if (attackResult.evaded) {
                            // 显示闪避文本
                            this.showDodgeText(nearestBeast.currentTileIndex);
                        }
                        
                        // 如果野兽被击杀，更新UI
                        if (attackResult.killed) {
                            // 记录击败的野兽
                            if (this.battleStats) {
                                this.battleStats.beatsDefeated++;
                                
                                // 更新野兽类型击杀统计
                                const beastType = attackResult.beast.type;
                                if (beastType) {
                                    if (!this.battleStats.beastDamageByType[beastType]) {
                                        this.battleStats.beastDamageByType[beastType] = {
                                            count: 0,
                                            damage: 0
                                        };
                                    }
                                    this.battleStats.beastDamageByType[beastType].count++;
                                }
                            }
                            
                            // 移除野兽元素
                            const beastElement = document.querySelector(`.beast[data-id="${nearestBeast.id}"]`);
                            if (beastElement) {
                                beastElement.classList.add('defeated');
                                setTimeout(() => {
                                    if (beastElement.parentNode) {
                                        beastElement.parentNode.removeChild(beastElement);
                                    }
                                }, 500);
                            }
                            
                            // 如果所有野兽都被击败，结束战斗
                            if (this.farm.beasts.size === 0) {
                                this.showBattleStatsPanel(true);
                                this.endDefending(true);
                            }
                        }
                    }
                }
            }
        }
    }
    
    // 显示闪避文本
    showDodgeText(tileIndex) {
        const beastElement = document.querySelector(`.beast[data-id="${this.farm.beasts.keys().next().value}"]`);
        if (!beastElement) return;
        
        const dodgeElement = document.createElement('div');
        dodgeElement.className = 'dodge-text';
        dodgeElement.textContent = '闪避';
        dodgeElement.style.position = 'absolute';
        dodgeElement.style.top = '0';
        dodgeElement.style.left = '50%';
        dodgeElement.style.transform = 'translateX(-50%)';
        dodgeElement.style.color = '#ffffff';
        dodgeElement.style.fontSize = '16px';
        dodgeElement.style.fontWeight = 'bold';
        dodgeElement.style.textShadow = '2px 2px 4px rgba(0,0,0,0.8)';
        dodgeElement.style.zIndex = '1000';
        dodgeElement.style.pointerEvents = 'none';
        dodgeElement.style.animation = 'float-up 1s ease-out forwards';
        
        beastElement.appendChild(dodgeElement);
        
        // 移除元素
        setTimeout(() => {
            if (dodgeElement.parentNode) {
                dodgeElement.parentNode.removeChild(dodgeElement);
            }
        }, 1000);
    }

    // 更新野兽UI，包括血条
    updateBeastUI(beastId) {
        if (!this.farm.beasts.has(beastId)) return;
        
        const beast = this.farm.beasts.get(beastId);
        const beastElement = document.querySelector(`.beast[data-id="${beastId}"]`);
        
        if (!beastElement) return;
        
        // 更新血条宽度
        const healthBar = beastElement.querySelector('.beast-health');
        if (healthBar) {
            const healthPercent = (beast.health / beast.maxHealth) * 100;
            healthBar.style.width = `${Math.max(0, Math.min(100, Math.round(healthPercent)))}%`;
        }
    }

    // 更新功能可用性
    updateFeatureAvailability() {
        const talentBtn = document.getElementById('talent-btn');
        const seasonBtn = document.getElementById('season-btn');
        
        // 默认显示天赋和赛季按钮，不再检查层级
        if (talentBtn && this.featureUnlocks.talent) {
            talentBtn.style.display = 'flex';
        }
        
        if (seasonBtn && this.featureUnlocks.season) {
            seasonBtn.style.display = 'flex';
        }
    }

    // 开始遗物倒计时
    startRelicCountdown(index) {
        // 清除可能已存在的遗物倒计时
        if (this.relicCountdownInterval) {
            clearInterval(this.relicCountdownInterval);
            this.relicCountdownInterval = null;
        }
        
        // 在状态栏显示遗物倒计时
        const currentStatusElement = document.getElementById('current-status');
        let remainingTime = 30; // 30秒倒计时
        
        if (currentStatusElement) {
            currentStatusElement.textContent = `发现遗物！${remainingTime}秒后开始战斗`;
            currentStatusElement.className = 'status-value warning';
        }
        
        // 在发现遗物的地块上显示倒计时
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        if (tileElement) {
            // 添加倒计时元素
            const relicCountdown = document.createElement('div');
            relicCountdown.className = 'relic-countdown';
            relicCountdown.textContent = remainingTime + 's';
            relicCountdown.style.position = 'absolute';
            relicCountdown.style.top = '5px';
            relicCountdown.style.right = '5px';
            relicCountdown.style.backgroundColor = 'rgba(255, 87, 34, 0.8)';
            relicCountdown.style.color = 'white';
            relicCountdown.style.borderRadius = '50%';
            relicCountdown.style.width = '25px';
            relicCountdown.style.height = '25px';
            relicCountdown.style.display = 'flex';
            relicCountdown.style.justifyContent = 'center';
            relicCountdown.style.alignItems = 'center';
            relicCountdown.style.fontSize = '12px';
            relicCountdown.style.fontWeight = 'bold';
            relicCountdown.style.zIndex = '10';
            tileElement.appendChild(relicCountdown);
            
            // 添加一个脉冲动画效果
            tileElement.classList.add('relic-pulse');
            
            this.showMessage('发现遗物！30秒后将自动开始守卫模式', 'warning');
            
            // 开始倒计时
            this.relicCountdownInterval = setInterval(() => {
                remainingTime--;
                
                // 更新状态栏和地块上的倒计时显示
                if (currentStatusElement) {
                    currentStatusElement.textContent = `发现遗物！${remainingTime}秒后开始战斗`;
                }
                
                if (relicCountdown.parentNode) {
                    relicCountdown.textContent = remainingTime + 's';
                }
                
                // 倒计时结束，自动进入守卫模式
                if (remainingTime <= 0) {
                    clearInterval(this.relicCountdownInterval);
                    this.relicCountdownInterval = null;
                    
                    // 移除倒计时元素和脉冲效果
                    if (relicCountdown.parentNode) {
                        relicCountdown.parentNode.removeChild(relicCountdown);
                    }
                    tileElement.classList.remove('relic-pulse');
                    
                    // 自动开始守卫模式
                    this.startDefending(index);
                }
            }, 1000);
        }
    }
}

// 初始化游戏
window.game = new Game(); 