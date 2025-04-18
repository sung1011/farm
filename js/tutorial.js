/**
 * 《农场主》新手引导系统
 * 基于文档实现的引导流程
 */

// 教程步骤状态枚举
const TutorialState = {
    NOT_STARTED: 'not_started',
    IN_PROGRESS: 'in_progress',
    PAUSED: 'paused',
    COMPLETED: 'completed'
};

// 引导类型枚举
const TutorialType = {
    REQUIRED: 'required',  // 必须完成的基础引导
    TRIGGERED: 'triggered', // 触发式引导
    MILESTONE: 'milestone'  // 里程碑引导
};

/**
 * 教程管理器类
 * 负责管理和控制游戏中的所有教程流程
 */
export class TutorialManager {
    constructor(game) {
        this.game = game;
        this.state = TutorialState.NOT_STARTED;
        this.currentStep = null;
        this.currentTutorial = null;
        this.tutorialSteps = {};
        this.completedTutorials = new Set();
        this.triggers = new Map();
        this.milestones = new Map();
        
        // UI元素
        this.overlay = null;
        this.dialog = null;
        this.highlight = null;
        this.arrow = null;
        
        // 初始化
        this.initTutorials();
        this.createUIElements();
    }
    
    /**
     * 初始化所有教程步骤
     */
    initTutorials() {
        // 基础引导 - 初次进入游戏（必要引导）
        this.tutorialSteps.welcome = {
            id: 'welcome',
            type: TutorialType.REQUIRED,
            title: '欢迎来到农场',
            text: '欢迎来到你的农场！我是你的助手小麦，让我来教你如何经营这片土地吧！',
            position: 'center',
            nextStep: 'basicOperation',
            showSkip: false
        };
        
        this.tutorialSteps.basicOperation = {
            id: 'basicOperation',
            type: TutorialType.REQUIRED,
            title: '基础操作',
            text: '这是你的资源面板，显示了你的工人数量、金币和积分',
            highlightSelector: '#resources',
            arrowPosition: {direction: 'top', target: '#resources'},
            nextStep: 'clearWasteland',
            showSkip: false
        };
        
        this.tutorialSteps.clearWasteland = {
            id: 'clearWasteland',
            type: TutorialType.REQUIRED,
            title: '清理荒地',
            text: '点击任意杂草地块开始清理。当工人开始清理时，引导将会自动完成。',
            highlightSelector: null, // 不指定特定元素
            position: 'center', // 使用中心定位
            waitForAction: ['wasteland-click', 'wasteland-cleared', 'wasteland-clearing'],
            onStart: () => {
                console.log('清理荒地引导开始');
                // 延迟一下自动触发wasteland-clearing事件，确保引导能继续
                setTimeout(() => {
                    if (this.currentStep && this.currentStep.id === 'clearWasteland') {
                        console.log('自动触发wasteland-clearing事件');
                        this.nextStep();
                    }
                }, 2000);
            },
            onComplete: () => {
                console.log('清理荒地引导完成');
            },
            nextStep: 'tutorialComplete',
            showSkip: false
        };
        
        this.tutorialSteps.plantingTutorial = {
            id: 'plantingTutorial',
            type: TutorialType.TRIGGERED,
            title: '种植教学',
            text: '恭喜！你获得了第一个种子！让我们把刚获得的种子种下吧，点击【种子】按钮',
            highlightSelector: '#seed-btn',
            arrowPosition: {direction: 'top', target: '#seed-btn'},
            waitForAction: 'seed-button-click',
            nextStep: 'selectSeed',
            showSkip: true
        };
        
        this.tutorialSteps.selectSeed = {
            id: 'selectSeed',
            type: TutorialType.TRIGGERED,
            title: '选择种子',
            text: '选择你想种植的种子',
            highlightSelector: '.seed-item',
            arrowPosition: {direction: 'right', target: '.seed-item'},
            waitForAction: 'seed-select',
            nextStep: 'clickEmptyLand',
            showSkip: true
        };
        
        this.tutorialSteps.clickEmptyLand = {
            id: 'clickEmptyLand',
            type: TutorialType.TRIGGERED,
            title: '种植种子',
            text: '现在点击刚清理的空地，将种子种下',
            highlightSelector: '.tile[data-type="empty"]',
            arrowPosition: {direction: 'bottom', target: '.tile[data-type="empty"]'},
            waitForAction: 'empty-land-click',
            nextStep: null,
            showSkip: true
        };
        
        this.tutorialSteps.wateringTutorial = {
            id: 'wateringTutorial',
            type: TutorialType.TRIGGERED,
            title: '浇水教学',
            text: '你获得了第一个水壶！植物需要水才能生长，点击【水壶】按钮，选择水壶',
            highlightSelector: '#water-btn',
            arrowPosition: {direction: 'top', target: '#water-btn'},
            waitForAction: 'water-button-click',
            nextStep: 'selectWater',
            showSkip: true
        };
        
        this.tutorialSteps.selectWater = {
            id: 'selectWater',
            type: TutorialType.TRIGGERED,
            title: '选择水壶',
            text: '选择一个水壶',
            highlightSelector: '.water-item',
            arrowPosition: {direction: 'right', target: '.water-item'},
            waitForAction: 'water-select',
            nextStep: 'waterCrop',
            showSkip: true
        };
        
        this.tutorialSteps.waterCrop = {
            id: 'waterCrop',
            type: TutorialType.TRIGGERED,
            title: '浇水',
            text: '点击你种植的作物，给它浇水吧',
            highlightSelector: '.tile[data-type="crop"]',
            arrowPosition: {direction: 'bottom', target: '.tile[data-type="crop"]'},
            waitForAction: 'crop-watered',
            nextStep: 'harvestTutorial',
            showSkip: true
        };
        
        this.tutorialSteps.harvestTutorial = {
            id: 'harvestTutorial',
            type: TutorialType.TRIGGERED,
            title: '收获教学',
            text: '等待片刻，作物即将成熟...',
            onStart: () => this.accelerateGrowth(),
            waitForAction: 'crop-matured',
            nextStep: 'clickMatureCrop',
            showSkip: true
        };
        
        this.tutorialSteps.clickMatureCrop = {
            id: 'clickMatureCrop',
            type: TutorialType.TRIGGERED,
            title: '收获作物',
            text: '你的作物已经成熟了！点击它进行收获',
            highlightSelector: '.tile[data-type="mature"]',
            arrowPosition: {direction: 'bottom', target: '.tile[data-type="mature"]'},
            waitForAction: 'crop-harvested',
            nextStep: null,
            showSkip: true
        };
        
        this.tutorialSteps.tutorialComplete = {
            id: 'tutorialComplete',
            type: TutorialType.REQUIRED,
            title: '引导完成',
            text: '恭喜！你已经完成了农场的基本引导！现在你可以继续探索更多农场功能了。当你获得第一个种子或水壶时，会触发相应的教学引导。',
            position: 'center',
            highlightSelector: null,
            nextStep: null,
            onStart: () => {
                console.log('显示引导完成页面');
                // 确保引导完成页面显示足够的时间
                setTimeout(() => {
                    if (this.currentStep && this.currentStep.id === 'tutorialComplete') {
                        console.log('自动完成教程');
                        this.completeTutorial();
                    }
                }, 5000);
            },
            onComplete: () => {
                console.log('执行基础教程完成回调');
                this.onBasicTutorialComplete();
            },
            showSkip: false
        };
        
        // 触发式引导
        this.tutorialSteps.beastDefense = {
            id: 'beastDefense',
            type: TutorialType.TRIGGERED,
            title: '野兽防御',
            text: '小心！野兽正在接近你的农场！点击【宠物】按钮，选择一个宠物来保护你的农场',
            highlightSelector: '#pet-btn',
            arrowPosition: {direction: 'top', target: '#pet-btn'},
            waitForAction: 'pet-button-click',
            nextStep: 'selectPet',
            showSkip: true
        };
        
        this.tutorialSteps.selectPet = {
            id: 'selectPet',
            type: TutorialType.TRIGGERED,
            title: '选择宠物',
            text: '选择一个宠物',
            highlightSelector: '.pet-item',
            arrowPosition: {direction: 'right', target: '.pet-item'},
            waitForAction: 'pet-select',
            nextStep: 'placePet',
            showSkip: true
        };
        
        this.tutorialSteps.placePet = {
            id: 'placePet',
            type: TutorialType.TRIGGERED,
            title: '放置宠物',
            text: '将宠物放置在野兽可能经过的路径上',
            highlightSelector: '.tile:not([data-type="crop"])',
            waitForAction: 'pet-placed',
            nextStep: 'petDefenseComplete',
            showSkip: true
        };
        
        this.tutorialSteps.petDefenseComplete = {
            id: 'petDefenseComplete',
            type: TutorialType.TRIGGERED,
            title: '防御完成',
            text: '做得好！宠物成功保护了你的农场。记住定期派出宠物巡逻，保护你的作物',
            position: 'center',
            nextStep: null,
            showSkip: true
        };
        
        // 多样化种植引导
        this.tutorialSteps.diversifiedCrops = {
            id: 'diversifiedCrops',
            type: TutorialType.TRIGGERED,
            title: '多样化种植',
            text: '你已经获得了多种种子！不同的种子有不同的特性',
            position: 'center',
            nextStep: 'checkSeedDetails',
            showSkip: true
        };
        
        this.tutorialSteps.checkSeedDetails = {
            id: 'checkSeedDetails',
            type: TutorialType.TRIGGERED,
            title: '查看种子详情',
            text: '点击种子可以查看详细信息，包括生长时间、产出和特殊效果',
            highlightSelector: '.seed-item',
            arrowPosition: {direction: 'right', target: '.seed-item'},
            nextStep: 'plantingAdvice',
            showSkip: true
        };
        
        this.tutorialSteps.plantingAdvice = {
            id: 'plantingAdvice',
            type: TutorialType.TRIGGERED,
            title: '种植建议',
            text: '尝试种植不同种类的作物，可以提高你的农场效率',
            position: 'center',
            nextStep: null,
            showSkip: true
        };
        
        // 工人资源管理引导
        this.tutorialSteps.workerManagement = {
            id: 'workerManagement',
            type: TutorialType.TRIGGERED,
            title: '工人管理',
            text: '你的工人数量不足了！需要合理安排工作',
            highlightSelector: '#stamina',
            arrowPosition: {direction: 'top', target: '#stamina'},
            nextStep: 'workerRecovery',
            showSkip: true
        };
        
        this.tutorialSteps.workerRecovery = {
            id: 'workerRecovery',
            type: TutorialType.TRIGGERED,
            title: '工人恢复',
            text: '工人会随时间自动恢复，你也可以使用特殊道具加速恢复',
            position: 'center',
            nextStep: 'workerAdvice',
            showSkip: true
        };
        
        this.tutorialSteps.workerAdvice = {
            id: 'workerAdvice',
            type: TutorialType.TRIGGERED,
            title: '工人管理建议',
            text: '合理安排种植和收获的时间，避免工人短缺',
            position: 'center',
            nextStep: null,
            showSkip: true
        };
        
        // 遗物系统引导
        this.tutorialSteps.relicSystem = {
            id: 'relicSystem',
            type: TutorialType.TRIGGERED,
            title: '遗物系统',
            text: '你已经解锁了遗物守卫模式！',
            position: 'center',
            nextStep: 'enterGuardianMode',
            showSkip: true
        };
        
        this.tutorialSteps.enterGuardianMode = {
            id: 'enterGuardianMode',
            type: TutorialType.TRIGGERED,
            title: '进入守卫模式',
            text: '点击农场中央的遗物，进入守卫模式',
            highlightSelector: '.tile[data-type="relic"]',
            arrowPosition: {direction: 'bottom', target: '.tile[data-type="relic"]'},
            waitForAction: 'relic-click',
            nextStep: 'guardianRules',
            showSkip: true
        };
        
        this.tutorialSteps.guardianRules = {
            id: 'guardianRules',
            type: TutorialType.TRIGGERED,
            title: '守卫规则',
            text: '在守卫模式中，你需要保护中央的遗物不被野兽摧毁',
            position: 'center',
            nextStep: 'setDefense',
            showSkip: true
        };
        
        this.tutorialSteps.setDefense = {
            id: 'setDefense',
            type: TutorialType.TRIGGERED,
            title: '布置防御',
            text: '合理布置你的防御，拦截野兽的进攻路线',
            position: 'center',
            nextStep: null,
            showSkip: true
        };
        
        // 里程碑引导 - 天赋系统
        this.tutorialSteps.talentSystem = {
            id: 'talentSystem',
            type: TutorialType.MILESTONE,
            title: '天赋系统',
            text: '恭喜！你已经解锁了天赋系统！',
            position: 'center',
            nextStep: 'openTalentPanel',
            showSkip: true
        };
        
        this.tutorialSteps.openTalentPanel = {
            id: 'openTalentPanel',
            type: TutorialType.MILESTONE,
            title: '打开天赋面板',
            text: '点击【天赋】按钮，查看可用的天赋点数和天赋树',
            highlightSelector: '#talent-btn',
            arrowPosition: {direction: 'top', target: '#talent-btn'},
            waitForAction: 'talent-button-click',
            nextStep: 'allocateTalentPoints',
            showSkip: true
        };
        
        this.tutorialSteps.allocateTalentPoints = {
            id: 'allocateTalentPoints',
            type: TutorialType.MILESTONE,
            title: '分配天赋点',
            text: '你可以将天赋点分配到不同的能力上，增强你的农场',
            highlightSelector: '.talent-node',
            arrowPosition: {direction: 'right', target: '.talent-node'},
            nextStep: 'talentAdvice',
            showSkip: true
        };
        
        this.tutorialSteps.talentAdvice = {
            id: 'talentAdvice',
            type: TutorialType.MILESTONE,
            title: '天赋建议',
            text: '根据你的游戏风格，选择适合你的天赋路线',
            position: 'center',
            nextStep: null,
            showSkip: true
        };
        
        // 里程碑引导 - 赛季系统
        this.tutorialSteps.seasonSystem = {
            id: 'seasonSystem',
            type: TutorialType.MILESTONE,
            title: '赛季系统',
            text: '恭喜！你已经解锁了赛季排行榜系统！',
            position: 'center',
            nextStep: 'openSeasonPanel',
            showSkip: true
        };
        
        this.tutorialSteps.openSeasonPanel = {
            id: 'openSeasonPanel',
            type: TutorialType.MILESTONE,
            title: '打开赛季面板',
            text: '点击【赛季】按钮，查看当前赛季信息和排名',
            highlightSelector: '#season-btn',
            arrowPosition: {direction: 'top', target: '#season-btn'},
            waitForAction: 'season-button-click',
            nextStep: 'seasonRules',
            showSkip: true
        };
        
        this.tutorialSteps.seasonRules = {
            id: 'seasonRules',
            type: TutorialType.MILESTONE,
            title: '赛季规则',
            text: '每个赛季都有特定的规则和奖励，在排行榜上获得高名次可以赢取丰厚奖励',
            position: 'center',
            nextStep: 'seasonRewards',
            showSkip: true
        };
        
        this.tutorialSteps.seasonRewards = {
            id: 'seasonRewards',
            type: TutorialType.MILESTONE,
            title: '赛季奖励',
            text: '查看赛季奖励，制定你的目标',
            highlightSelector: '.rewards-section',
            arrowPosition: {direction: 'right', target: '.rewards-section'},
            nextStep: null,
            showSkip: true
        };
        
        // 注册触发条件
        this.registerTrigger('first-beast-encounter', 'beastDefense');
        this.registerTrigger('seed-variety-unlocked', 'diversifiedCrops');
        this.registerTrigger('worker-shortage', 'workerManagement');
        this.registerTrigger('guardian-mode-unlocked', 'relicSystem');
        this.registerTrigger('first-seed-obtained', 'plantingTutorial');
        this.registerTrigger('first-watering-can-obtained', 'wateringTutorial');
        
        // 注册里程碑条件
        this.registerMilestone('relic-level-2', 'talentSystem');
        this.registerMilestone('relic-level-3', 'seasonSystem');
    }
    
    /**
     * 创建UI元素
     */
    createUIElements() {
        // 创建遮罩层
        this.overlay = document.createElement('div');
        this.overlay.className = 'tutorial-overlay';
        this.overlay.style.display = 'none';
        
        // 创建对话框
        this.dialog = document.createElement('div');
        this.dialog.className = 'tutorial-dialog';
        
        // 创建高亮元素
        this.highlight = document.createElement('div');
        this.highlight.className = 'tutorial-highlight';
        this.highlight.style.display = 'none';
        
        // 创建箭头元素
        this.arrow = document.createElement('div');
        this.arrow.className = 'tutorial-arrow';
        this.arrow.style.display = 'none';
        
        // 添加到DOM
        this.overlay.appendChild(this.dialog);
        document.body.appendChild(this.overlay);
        document.body.appendChild(this.highlight);
        document.body.appendChild(this.arrow);
    }
    
    /**
     * 开始基础引导
     */
    startBasicTutorial() {
        if (this.hasCompletedTutorial('welcome')) {
            return; // 已完成引导
        }
        
        this.startTutorial('welcome');
    }
    
    /**
     * 开始特定引导
     * @param {string} stepId 步骤ID
     */
    startTutorial(stepId) {
        const step = this.tutorialSteps[stepId];
        if (!step) {
            console.error(`Tutorial step not found: ${stepId}`);
            return;
        }
        
        this.currentStep = step;
        this.state = TutorialState.IN_PROGRESS;
        
        // 显示引导UI
        this.showTutorialStep(step);
        
        // 执行步骤开始回调
        if (step.onStart) {
            step.onStart();
        }
    }
    
    /**
     * 显示当前引导步骤
     * @param {Object} step 当前步骤对象
     */
    showTutorialStep(step) {
        console.log(`显示步骤: ${step.id}`);
        
        // 如果是tutorialComplete步骤，使用中心定位
        if (step.id === 'tutorialComplete') {
            // 显示遮罩层
            this.overlay.style.display = 'block';
            
            // 更新对话框内容
            this.updateDialogContent(step);
            
            // 明确隐藏高亮和箭头
            this.highlight.style.display = 'none';
            this.arrow.style.display = 'none';
            return;
        }
        
        // 显示遮罩层
        this.overlay.style.display = 'block';
        
        // 更新对话框内容
        this.updateDialogContent(step);
        
        // 处理高亮元素
        this.updateHighlight(step);
        
        // 处理箭头指示
        this.updateArrow(step);
    }
    
    /**
     * 更新对话框内容
     * @param {Object} step 当前步骤对象
     */
    updateDialogContent(step) {
        // 清空对话框
        this.dialog.innerHTML = '';
        
        // 创建标题
        const title = document.createElement('h3');
        title.className = 'tutorial-title';
        title.textContent = step.title;
        this.dialog.appendChild(title);
        
        // 创建跳过按钮(如果允许)
        if (step.showSkip) {
            const skipBtn = document.createElement('button');
            skipBtn.className = 'tutorial-skip-btn';
            skipBtn.textContent = '跳过';
            skipBtn.addEventListener('click', () => this.skipCurrentTutorial());
            this.dialog.appendChild(skipBtn);
        }
        
        // 创建内容区域
        const content = document.createElement('div');
        content.className = 'tutorial-content';
        
        const text = document.createElement('p');
        text.className = 'tutorial-text';
        text.textContent = step.text;
        content.appendChild(text);
        
        this.dialog.appendChild(content);
        
        // 创建底部区域(进度指示器和下一步按钮)
        const footer = document.createElement('div');
        footer.className = 'tutorial-footer';
        
        // 只有等待用户执行操作的步骤不显示下一步按钮
        if (!step.waitForAction) {
            const nextBtn = document.createElement('button');
            nextBtn.className = 'tutorial-next-btn';
            nextBtn.textContent = step.nextStep ? '下一步' : '完成';
            nextBtn.addEventListener('click', () => this.nextStep());
            footer.appendChild(nextBtn);
        }
        
        this.dialog.appendChild(footer);
        
        // 设置对话框位置
        this.setDialogPosition(step.position || 'bottom');
    }
    
    /**
     * 设置对话框位置
     * @param {string} position 位置标识 (center, top, bottom, left, right)
     */
    setDialogPosition(position) {
        // 重置对话框样式
        this.dialog.style.top = '';
        this.dialog.style.bottom = '';
        this.dialog.style.left = '50%';
        this.dialog.style.transform = 'translateX(-50%)';
        
        switch (position) {
            case 'center':
                this.dialog.style.top = '50%';
                this.dialog.style.transform = 'translate(-50%, -50%)';
                break;
            case 'top':
                this.dialog.style.top = '100px';
                break;
            case 'bottom':
                this.dialog.style.bottom = '100px';
                break;
            // 可以根据需要添加更多位置
        }
    }
    
    /**
     * 更新高亮元素
     * @param {Object} step 当前步骤对象
     */
    updateHighlight(step) {
        if (!step.highlightSelector) {
            this.highlight.style.display = 'none';
            return;
        }
        
        const targetElement = document.querySelector(step.highlightSelector);
        if (!targetElement) {
            console.warn(`Highlight target not found: ${step.highlightSelector}`);
            this.highlight.style.display = 'none';
            
            // 如果找不到目标元素，且当前步骤是clearWasteland
            if (step.id === 'clearWasteland') {
                console.log('找不到杂草地块，直接进入下一步');
                // 延迟执行，确保UI已完全加载
                setTimeout(() => {
                    if (this.currentStep && this.currentStep.id === 'clearWasteland') {
                        // 直接触发wasteland-clearing事件
                        this.triggerAction('wasteland-clearing');
                    }
                }, 500);
            }
            return;
        }
        
        const rect = targetElement.getBoundingClientRect();
        this.highlight.style.display = 'block';
        this.highlight.style.top = `${rect.top - 5}px`;
        this.highlight.style.left = `${rect.left - 5}px`;
        this.highlight.style.width = `${rect.width + 10}px`;
        this.highlight.style.height = `${rect.height + 10}px`;
    }
    
    /**
     * 更新箭头指示
     * @param {Object} step 当前步骤对象
     */
    updateArrow(step) {
        if (!step.arrowPosition) {
            this.arrow.style.display = 'none';
            return;
        }
        
        const target = document.querySelector(step.arrowPosition.target);
        if (!target) {
            console.warn(`Arrow target not found: ${step.arrowPosition.target}`);
            this.arrow.style.display = 'none';
            return;
        }
        
        const rect = target.getBoundingClientRect();
        this.arrow.style.display = 'block';
        
        // 根据方向设置箭头位置和旋转
        switch (step.arrowPosition.direction) {
            case 'top':
                this.arrow.style.top = `${rect.top - 60}px`;
                this.arrow.style.left = `${rect.left + rect.width / 2 - 24}px`;
                this.arrow.style.transform = 'rotate(90deg)';
                break;
            case 'bottom':
                this.arrow.style.top = `${rect.bottom + 10}px`;
                this.arrow.style.left = `${rect.left + rect.width / 2 - 24}px`;
                this.arrow.style.transform = 'rotate(-90deg)';
                break;
            case 'left':
                this.arrow.style.top = `${rect.top + rect.height / 2 - 24}px`;
                this.arrow.style.left = `${rect.left - 60}px`;
                this.arrow.style.transform = 'rotate(0deg)';
                break;
            case 'right':
                this.arrow.style.top = `${rect.top + rect.height / 2 - 24}px`;
                this.arrow.style.left = `${rect.right + 10}px`;
                this.arrow.style.transform = 'rotate(180deg)';
                break;
        }
    }
    
    /**
     * 进入下一步
     */
    nextStep() {
        if (!this.currentStep) {
            console.log('没有当前步骤，无法进入下一步');
            return;
        }
        
        console.log(`从步骤 ${this.currentStep.id} 进入下一步`);
        
        // 执行完成回调
        if (this.currentStep.onComplete) {
            console.log(`执行 ${this.currentStep.id} 的完成回调`);
            this.currentStep.onComplete();
        }
        
        // 标记当前步骤为已完成
        this.completedTutorials.add(this.currentStep.id);
        console.log(`标记步骤 ${this.currentStep.id} 为已完成`);
        
        // 如果有下一步，进入下一步
        if (this.currentStep.nextStep) {
            const nextStepId = this.currentStep.nextStep;
            console.log(`进入下一步: ${nextStepId}`);
            this.startTutorial(nextStepId);
        } else {
            // 否则结束当前教程
            console.log(`没有下一步，结束当前教程`);
            this.completeTutorial();
        }
    }
    
    /**
     * 完成当前教程
     */
    completeTutorial() {
        if (this.currentStep) {
            console.log(`完成教程: ${this.currentStep.id}`);
        } else {
            console.log('完成教程: 没有当前步骤');
        }
        
        this.hideAllElements();
        this.state = TutorialState.COMPLETED;
        console.log('教程状态设置为已完成');
        this.currentStep = null;
    }
    
    /**
     * 跳过当前教程
     */
    skipCurrentTutorial() {
        // 找到当前教程系列的最后一步
        let step = this.currentStep;
        while (step && step.nextStep) {
            step = this.tutorialSteps[step.nextStep];
        }
        
        // 如果有最后一步的完成回调，执行它
        if (step && step.onComplete) {
            step.onComplete();
        }
        
        this.hideAllElements();
        this.state = TutorialState.COMPLETED;
        this.currentStep = null;
    }
    
    /**
     * 隐藏所有引导元素
     */
    hideAllElements() {
        this.overlay.style.display = 'none';
        this.highlight.style.display = 'none';
        this.arrow.style.display = 'none';
    }
    
    /**
     * 触发游戏事件，推进教程流程
     * @param {string} actionType 动作类型
     * @param {Object} data 相关数据
     */
    triggerAction(actionType, data = {}) {
        console.log(`触发事件: ${actionType}`, data);
        
        if (!this.currentStep || this.state !== TutorialState.IN_PROGRESS) {
            console.log(`当前没有活动步骤或状态不是进行中: ${this.state}`);
            // 检查触发式教程
            this.checkTriggers(actionType, data);
            return;
        }
        
        console.log(`当前步骤: ${this.currentStep.id}, 等待动作: ${JSON.stringify(this.currentStep.waitForAction)}`);
        
        // 如果当前步骤正在等待这个动作
        if (this.currentStep.waitForAction === actionType || 
            (Array.isArray(this.currentStep.waitForAction) && 
             this.currentStep.waitForAction.includes(actionType))) {
            console.log(`匹配成功，进入下一步`);
            this.nextStep();
        } else {
            console.log(`动作不匹配当前步骤需要的动作`);
        }
        
        // 检查触发式教程
        this.checkTriggers(actionType, data);
    }
    
    /**
     * 检查是否满足触发式教程的条件
     * @param {string} trigger 触发器名称
     * @param {Object} data 相关数据
     */
    checkTriggers(trigger, data = {}) {
        // 如果当前有教程在进行，不处理新的触发
        if (this.state === TutorialState.IN_PROGRESS) return;
        
        const tutorialId = this.triggers.get(trigger);
        if (tutorialId && !this.hasCompletedTutorial(tutorialId)) {
            this.startTutorial(tutorialId);
        }
    }
    
    /**
     * 注册触发条件
     * @param {string} trigger 触发器名称
     * @param {string} tutorialId 要触发的教程ID
     */
    registerTrigger(trigger, tutorialId) {
        this.triggers.set(trigger, tutorialId);
    }
    
    /**
     * 加速作物生长（仅在教程中使用）
     */
    accelerateGrowth() {
        // 这里应该调用游戏对象中的方法来加速当前作物生长
        if (this.game) {
            // 假设game对象有一个加速生长的方法
            this.game.accelerateCropGrowth();
        }
    }
    
    /**
     * 基础教程完成后的回调
     */
    onBasicTutorialComplete() {
        // 可以在这里解锁更多功能或显示成就等
        console.log('基础教程已完成');
    }
    
    /**
     * 检查教程是否已完成
     * @param {string} tutorialId 教程ID
     * @returns {boolean} 是否已完成
     */
    hasCompletedTutorial(tutorialId) {
        return this.completedTutorials.has(tutorialId);
    }
    
    /**
     * 暂停当前教程
     */
    pauseTutorial() {
        if (this.state === TutorialState.IN_PROGRESS) {
            this.state = TutorialState.PAUSED;
            this.hideAllElements();
        }
    }
    
    /**
     * 恢复暂停的教程
     */
    resumeTutorial() {
        if (this.state === TutorialState.PAUSED && this.currentStep) {
            this.state = TutorialState.IN_PROGRESS;
            this.showTutorialStep(this.currentStep);
        }
    }
    
    /**
     * 注册里程碑条件
     * @param {string} milestone 里程碑名称
     * @param {string} tutorialId 对应的教程ID
     */
    registerMilestone(milestone, tutorialId) {
        this.milestones.set(milestone, tutorialId);
    }
    
    /**
     * 触发里程碑
     * @param {string} milestone 里程碑名称
     * @param {Object} data 相关数据
     */
    triggerMilestone(milestone, data = {}) {
        // 如果当前有教程在进行，暂时不处理新的里程碑
        if (this.state === TutorialState.IN_PROGRESS) return;
        
        const tutorialId = this.milestones.get(milestone);
        if (tutorialId && !this.hasCompletedTutorial(tutorialId)) {
            // 延迟一点时间启动引导，避免与其他UI操作冲突
            setTimeout(() => {
                this.startTutorial(tutorialId);
            }, 500);
        }
    }
    
    /**
     * 检查种子多样性
     * @param {Array} seeds 玩家拥有的种子列表
     */
    checkSeedVariety(seeds) {
        // 如果玩家有3种或以上不同种类的种子，触发多样化种植引导
        if (new Set(seeds.map(seed => seed.type)).size >= 3) {
            this.triggerAction('seed-variety-unlocked');
        }
    }
    
    /**
     * 检查工人数量
     * @param {number} currentWorkers 当前工人数量
     * @param {number} maxWorkers 最大工人数量
     */
    checkWorkerShortage(currentWorkers, maxWorkers) {
        // 如果工人低于30%触发工人管理引导
        if (currentWorkers < maxWorkers * 0.3) {
            this.triggerAction('worker-shortage');
        }
    }
    
    /**
     * 检查遗物级别
     * @param {number} relicLevel 当前遗物级别
     */
    checkRelicLevel(relicLevel) {
        if (relicLevel === 2) {
            this.triggerMilestone('relic-level-2');
        } else if (relicLevel === 3) {
            this.triggerMilestone('relic-level-3');
        }
    }
}

/**
 * 创建手势点击动画
 * @param {number} x 横坐标
 * @param {number} y 纵坐标
 */
export function createTapAnimation(x, y) {
    const tap = document.createElement('div');
    tap.className = 'tutorial-tap';
    tap.style.left = `${x - 20}px`;
    tap.style.top = `${y - 20}px`;
    
    document.body.appendChild(tap);
    
    // 动画结束后删除元素
    setTimeout(() => {
        tap.remove();
    }, 2000);
} 