/**
 * 急救栏模块
 * 负责战斗中的各种治疗和辅助技能
 */

export class FirstAidBar {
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