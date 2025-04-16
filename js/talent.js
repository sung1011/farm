// 导入必要的常量
import { TILE_TYPES } from './classes.js';

// 天赋系统
export class TalentSystem {
    constructor(game) {
        this.game = game;
        this.talentPoints = 0; // 初始化为0，稍后会通过历史最高遗物层级计算
        this.usedTalentPoints = 0;
        this.highestRelicLevel = 1; // 历史最高遗物层级
        this.talentTrees = {
            planting: this.createPlantingTree(),
            firstAid: this.createFirstAidTree(),
            pet: this.createPetTree()
        };
        this.selectedTree = 'planting'; // 默认选中种植系
        
        // 从本地存储加载历史最高遗物层级
        this.loadHighestRelicLevel();
        
        // 计算初始天赋点
        this.calculateTalentPoints();
    }
    
    // 加载历史最高遗物层级
    loadHighestRelicLevel() {
        const savedLevel = localStorage.getItem('highestRelicLevel');
        if (savedLevel) {
            this.highestRelicLevel = parseInt(savedLevel, 10);
        }
    }
    
    // 保存历史最高遗物层级
    saveHighestRelicLevel() {
        localStorage.setItem('highestRelicLevel', this.highestRelicLevel.toString());
    }
    
    // 更新历史最高遗物层级
    updateHighestRelicLevel(currentLevel) {
        if (currentLevel > this.highestRelicLevel) {
            this.highestRelicLevel = currentLevel;
            this.saveHighestRelicLevel();
        }
    }
    
    // 计算天赋点（基于当前遗物层级）
    calculateTalentPoints() {
        const currentRelicLevel = this.game.farm.level;
        // 更新历史最高记录
        this.updateHighestRelicLevel(currentRelicLevel);
        // 计算天赋点: 当前层级-1（即层级1没有天赋点）
        const newPoints = Math.max(0, currentRelicLevel - 1);
        // 如果有已使用的天赋点，保留已使用的点数
        this.talentPoints = newPoints + this.usedTalentPoints;
    }
    
    // 执行重生操作
    rebirth() {
        // 更新历史最高遗物层级（在重生前）
        this.updateHighestRelicLevel(this.game.farm.level);
        
        // 重置遗物层级为1
        this.game.farm.level = 1;
        
        // 重新生成所有杂草和物品
        this.game.farm.initWeeds();
        
        // 清空所有当前作物
        for (let i = 0; i < this.game.farm.tiles.length; i++) {
            if (this.game.farm.tiles[i].type === TILE_TYPES.CROP) {
                this.game.farm.tiles[i].type = TILE_TYPES.EMPTY;
                this.game.farm.tiles[i].crop = null;
            }
        }
        
        // 重置当前活跃作物数量
        this.game.farm.activeCrops = 0;
        
        // 计算新的天赋点数
        this.calculateTalentPoints();
        
        // 更新UI
        this.game.updateUI();
        this.updateTalentUI();
        
        // 显示重生成功消息
        this.game.showMessage(`重生成功！遗物层级重置为1，当前可用天赋点：${this.getAvailableTalentPoints()}`, 'success');
    }

    // 获取剩余可用天赋点
    getAvailableTalentPoints() {
        return this.talentPoints - this.usedTalentPoints;
    }

    // 检查是否可以添加天赋点到指定天赋
    canAddTalentPoint(treeType, talentId) {
        // 检查是否有可用天赋点
        if (this.getAvailableTalentPoints() <= 0) return false;

        const tree = this.talentTrees[treeType];
        const talent = tree.talents.find(t => t.id === talentId);
        
        if (!talent) return false;

        // 检查当前等级是否已达最高级
        if (talent.currentLevel >= talent.maxLevel) return false;

        // 检查是否满足前置条件
        if (talent.tier > 1) {
            // 计算当前层级以下总共投入的点数
            let pointsInLowerTiers = 0;
            tree.talents.forEach(t => {
                if (t.tier < talent.tier) {
                    pointsInLowerTiers += t.currentLevel;
                }
            });
            
            // 每层需要至少4点才能解锁高层级
            if (pointsInLowerTiers < (talent.tier - 1) * 4) return false;
            
            // 检查特定前置天赋的要求
            if (talent.prerequisite) {
                const prereq = tree.talents.find(t => t.id === talent.prerequisite.id);
                if (!prereq || prereq.currentLevel < talent.prerequisite.points) return false;
            }
        }
        
        return true;
    }

    // 添加天赋点
    addTalentPoint(treeType, talentId) {
        if (!this.canAddTalentPoint(treeType, talentId)) return false;
        
        const tree = this.talentTrees[treeType];
        const talent = tree.talents.find(t => t.id === talentId);
        
        talent.currentLevel += 1;
        this.usedTalentPoints += 1;
        
        // 更新天赋的当前效果显示
        this.updateTalentEffect(treeType, talentId);
        
        // 更新UI显示
        this.updateTalentUI();
        
        return true;
    }

    // 更新天赋效果
    updateTalentEffect(treeType, talentId) {
        const tree = this.talentTrees[treeType];
        const talent = tree.talents.find(t => t.id === talentId);
        
        if (!talent) return;
        
        // 根据天赋ID计算当前效果
        switch (talentId) {
            // 种植系天赋
            case 1: // 肥沃土壤: 每级+5%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 5}%`;
                break;
            case 2: // 高产栽培: 每级+4%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 4}%`;
                break;
            case 3: // 节约种植: 每级+3%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 3}%几率`;
                break;
            case 4: // 强健根系: 每级+6%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 6}%`;
                break;
            case 5: // 优质灌溉: 每级+10%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 10}%`;
                break;
            case 6: // 田间管理: 每级+8%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 8}%`;
                break;
            case 7: // 种子鉴定: 每级+4%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 4}%几率`;
                break;
            case 8: // 抗性培育: 每级-5%
                talent.currentEffect = `当前效果: -${talent.currentLevel * 5}%`;
                break;
            case 9: // 丰收季节: 每级+10%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 10}%`;
                break;
            case 10: // 速效肥料: 每级+5%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 5}%成长度`;
                break;
            case 11: // 种子保存: 每级+4%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 4}%几率`;
                break;
            case 12: // 生命循环: 每级+3%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 3}%几率`;
                break;
            case 13: // 农业革新: 每级减少8%
                talent.currentEffect = `当前效果: -${talent.currentLevel * 8}%冷却时间`;
                break;
            case 14: // 果实催熟: 每级+5%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 5}%几率`;
                break;
            case 15: // 生物多样性: 每级每种类型+2%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 2}%/种类`;
                break;
            case 16: // 强韧枝叶: 每级+6%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 6}%`;
                break;
            case 17: // 丰收祝福: 每级+3%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 3}%几率`;
                break;
            case 18: // 共生关系: 每级+4%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 4}%增益`;
                break;
            case 19: // 自然平衡: 每级+8%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 8}%攻击力`;
                break;
            case 20: // 工人万岁: 每级+1
                talent.currentEffect = `当前效果: +${talent.currentLevel}工人`;
                break;
                
            // 急救系天赋
            case 101: // 急救浓度: 每级+5%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 5}%`;
                break;
            case 102: // 魔力储备: 每级+8%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 8}%`;
                break;
            case 103: // 魔力再生: 每级+6%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 6}%`;
                break;
            case 104: // 持久配方: 每级+5%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 5}%`;
                break;
            case 105: // 急救精通: 每级+10%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 10}%`;
                break;
            case 106: // 节能施法: 每级-4%
                talent.currentEffect = `当前效果: -${talent.currentLevel * 4}%`;
                break;
            case 107: // 冷却缩减: 每级-5%
                talent.currentEffect = `当前效果: -${talent.currentLevel * 5}%`;
                break;
            case 108: // 药效扩散: 每级+8%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 8}%`;
                break;
            case 109: // 生命之触: 每级+5%几率
                talent.currentEffect = `当前效果: +${talent.currentLevel * 5}%几率`;
                break;
            case 110: // 魔力共鸣: 每级+3%几率
                talent.currentEffect = `当前效果: +${talent.currentLevel * 3}%几率`;
                break;
            case 111: // 急救强化: 每级+4%几率
                talent.currentEffect = `当前效果: +${talent.currentLevel * 4}%几率`;
                break;
            case 112: // 连锁反应: 每级+4%几率
                talent.currentEffect = `当前效果: +${talent.currentLevel * 4}%几率`;
                break;
            case 113: // 再生精华: 每级+15%持续时间
                talent.currentEffect = `当前效果: +${talent.currentLevel * 15}%持续时间`;
                break;
            case 114: // 魔力迸发: 每级+5%效果
                talent.currentEffect = `当前效果: +${talent.currentLevel * 5}%效果`;
                break;
            case 115: // 催化剂: 每级-5%
                talent.currentEffect = `当前效果: -${talent.currentLevel * 5}%`;
                break;
            case 116: // 元素融合: 每级+5%几率
                talent.currentEffect = `当前效果: +${talent.currentLevel * 5}%几率`;
                break;
            case 117: // 生命绽放: 每级+10%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 10}%`;
                break;
            case 118: // 魔力洪流: 每级+3%叠加效果
                talent.currentEffect = `当前效果: +${talent.currentLevel * 3}%/叠加`;
                break;
            case 119: // 炼金大师: 每级+3%几率
                talent.currentEffect = `当前效果: +${talent.currentLevel * 3}%几率`;
                break;
            case 120: // 元素风暴: 每级+15%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 15}%效果`;
                break;
                
            // 宠物系天赋
            case 201: // 宠物亲和力: 每级+5%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 5}%`;
                break;
            case 202: // 宠物活力: 每级+8%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 8}%`;
                break;
            case 203: // 宠物喂养: 每级+10%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 10}%`;
                break;
            case 204: // 宠物忠诚: 每级+6%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 6}%`;
                break;
            case 205: // 兔子训练: 每级+10%
                talent.currentEffect = `当前效果: +${talent.currentLevel * 10}%`;
                break;
            case 206: // 看门狗训练: 每级+5%减伤
                talent.currentEffect = `当前效果: +${talent.currentLevel * 5}%减伤`;
                break;
            case 207: // 小鸡训练: 每级+4%生长加速
                talent.currentEffect = `当前效果: +${talent.currentLevel * 4}%加速`;
                break;
            case 208: // 宠物协作: 每级+8%效率
                talent.currentEffect = `当前效果: +${talent.currentLevel * 8}%效率`;
                break;
            case 209: // 兔子繁殖: 每级+5%几率
                talent.currentEffect = `当前效果: +${talent.currentLevel * 5}%几率`;
                break;
            case 210: // 警戒本能: 每级+3%几率
                talent.currentEffect = `当前效果: +${talent.currentLevel * 3}%几率`;
                break;
            case 211: // 孵化加速: 每级+4%几率
                talent.currentEffect = `当前效果: +${talent.currentLevel * 4}%几率`;
                break;
            case 212: // 宠物感知: 每级+1秒
                talent.currentEffect = `当前效果: +${talent.currentLevel}秒`;
                break;
            case 213: // 群体觅食: 每级+5%几率
                talent.currentEffect = `当前效果: +${talent.currentLevel * 5}%几率`;
                break;
            case 214: // 守护之魂: 每级+6%反击伤害
                talent.currentEffect = `当前效果: +${talent.currentLevel * 6}%伤害`;
                break;
            case 215: // 生长轮回: 每级+3%几率
                talent.currentEffect = `当前效果: +${talent.currentLevel * 3}%几率`;
                break;
            case 216: // 动物交流: 每级+4%共享效果
                talent.currentEffect = `当前效果: +${talent.currentLevel * 4}%共享`;
                break;
            case 217: // 自然之友: 每级+5%生长速度
                talent.currentEffect = `当前效果: +${talent.currentLevel * 5}%速度`;
                break;
            case 218: // 无畏守护: 每级+10%攻击力和减伤
                talent.currentEffect = `当前效果: +${talent.currentLevel * 10}%`;
                break;
            case 219: // 生命催化: 每级每30秒恢复2%生命
                talent.currentEffect = `当前效果: ${talent.currentLevel * 2}%生命`;
                break;
            case 220: // 野性呼唤: 每级+3%几率
                talent.currentEffect = `当前效果: +${talent.currentLevel * 3}%几率`;
                break;
            default:
                break;
        }
    }

    // 创建种植系天赋树
    createPlantingTree() {
        return {
            name: "种植系",
            talents: [
                // 第一层 (基础种植)
                { id: 1, name: "肥沃土壤", description: "作物生长速度提升", tier: 1, currentLevel: 0, maxLevel: 5, effect: "每级+5%，最高+25%" },
                { id: 2, name: "高产栽培", description: "收获作物时获得额外产量", tier: 1, currentLevel: 0, maxLevel: 5, effect: "每级+4%，最高+20%" },
                { id: 3, name: "节约种植", description: "种植作物时有几率不消耗种子", tier: 1, currentLevel: 0, maxLevel: 5, effect: "每级+3%，最高+15%" },
                { id: 4, name: "强健根系", description: "作物地块生命值提升", tier: 1, currentLevel: 0, maxLevel: 5, effect: "每级+6%，最高+30%" },
                
                // 第二层 (进阶种植)
                { id: 5, name: "优质灌溉", description: "浇水效果提升", tier: 2, currentLevel: 0, maxLevel: 5, effect: "每级+10%，最高+50%", prerequisite: { id: 1, points: 2 } },
                { id: 6, name: "田间管理", description: "清理杂草速度提升", tier: 2, currentLevel: 0, maxLevel: 5, effect: "每级+8%，最高+40%", prerequisite: { id: 2, points: 2 } },
                { id: 7, name: "种子鉴定", description: "提高获得高品质种子的几率", tier: 2, currentLevel: 0, maxLevel: 5, effect: "每级+4%，最高+20%", prerequisite: { id: 3, points: 2 } },
                { id: 8, name: "抗性培育", description: "作物受到野兽攻击的伤害减少", tier: 2, currentLevel: 0, maxLevel: 5, effect: "每级-5%，最高-25%", prerequisite: { id: 4, points: 2 } },
                
                // 第三层 (专家种植)
                { id: 9, name: "丰收季节", description: "收获作物时获得的经验值提升", tier: 3, currentLevel: 0, maxLevel: 5, effect: "每级+10%，最高+50%", prerequisite: { id: 5, points: 3 } },
                { id: 10, name: "速效肥料", description: "新种植的作物立即获得成长进度", tier: 3, currentLevel: 0, maxLevel: 5, effect: "每级+5%，最高+25%初始成长度", prerequisite: { id: 6, points: 3 } },
                { id: 11, name: "种子保存", description: "收获作物时有几率同时获得种子", tier: 3, currentLevel: 0, maxLevel: 5, effect: "每级+4%，最高+20%", prerequisite: { id: 7, points: 3 } },
                { id: 12, name: "生命循环", description: "作物受到伤害时有几率自我恢复", tier: 3, currentLevel: 0, maxLevel: 5, effect: "每级+3%恢复几率，恢复5%生命值", prerequisite: { id: 8, points: 3 } },
                
                // 第四层 (大师种植)
                { id: 13, name: "农业革新", description: "同时种植多个作物的效率提升", tier: 4, currentLevel: 0, maxLevel: 5, effect: "每级减少8%工人冷却时间，最高40%", prerequisite: { id: 9, points: 3 } },
                { id: 14, name: "果实催熟", description: "成熟作物的品质提升几率增加", tier: 4, currentLevel: 0, maxLevel: 5, effect: "每级+5%几率获得更高品质，最高+25%", prerequisite: { id: 10, points: 3 } },
                { id: 15, name: "生物多样性", description: "每种植不同类型作物，所有作物生命值增加", tier: 4, currentLevel: 0, maxLevel: 5, effect: "每级每种类型+2%，最高+10%", prerequisite: { id: 11, points: 3 } },
                { id: 16, name: "强韧枝叶", description: "作物攻击力提升", tier: 4, currentLevel: 0, maxLevel: 5, effect: "每级+6%，最高+30%", prerequisite: { id: 12, points: 3 } },
                
                // 第五层 (传奇种植)
                { id: 17, name: "丰收祝福", description: "有几率收获双倍产量", tier: 5, currentLevel: 0, maxLevel: 5, effect: "每级+3%几率，最高+15%", prerequisite: { id: 13, points: 4 } },
                { id: 18, name: "共生关系", description: "作物与宠物互相增强效果", tier: 5, currentLevel: 0, maxLevel: 5, effect: "每级+4%互相增益，最高+20%", prerequisite: { id: 15, points: 4 } },
                { id: 19, name: "自然平衡", description: "作物生命值低时，攻击力大幅提升", tier: 5, currentLevel: 0, maxLevel: 5, effect: "每级+8%攻击力(生命值低于30%)，最高+40%", prerequisite: { id: 16, points: 4 } },
                { id: 20, name: "工人万岁", description: "工人数量提升", tier: 5, currentLevel: 0, maxLevel: 5, effect: "每级+1，最高+5", prerequisite: { id: 19, points: 4 } }
            ]
        };
    }

    // 创建急救系天赋树
    createFirstAidTree() {
        return {
            name: "急救系",
            talents: [
                // 第一层 (基础急救学)
                { id: 101, name: "急救浓度", description: "所有技能效果提升", tier: 1, currentLevel: 0, maxLevel: 5, effect: "每级+5%，最高+25%", currentEffect: "当前效果: +0%" },
                { id: 102, name: "魔力储备", description: "最大魔力值提升", tier: 1, currentLevel: 0, maxLevel: 5, effect: "每级+8%，最高+40%", currentEffect: "当前效果: +0%" },
                { id: 103, name: "魔力再生", description: "魔力恢复速度提升", tier: 1, currentLevel: 0, maxLevel: 5, effect: "每级+6%，最高+30%", currentEffect: "当前效果: +0%" },
                { id: 104, name: "持久配方", description: "技能持续时间延长", tier: 1, currentLevel: 0, maxLevel: 5, effect: "每级+5%，最高+25%", currentEffect: "当前效果: +0%" },
                
                // 第二层 (进阶急救学)
                { id: 105, name: "急救精通", description: "治疗技能效果提升", tier: 2, currentLevel: 0, maxLevel: 5, effect: "每级+10%，最高+50%", currentEffect: "当前效果: +0%", prerequisite: { id: 101, points: 2 } },
                { id: 106, name: "节能施法", description: "技能魔力消耗降低", tier: 2, currentLevel: 0, maxLevel: 5, effect: "每级-4%，最高-20%", currentEffect: "当前效果: -0%", prerequisite: { id: 102, points: 2 } },
                { id: 107, name: "冷却缩减", description: "技能冷却时间缩短", tier: 2, currentLevel: 0, maxLevel: 5, effect: "每级-5%，最高-25%", currentEffect: "当前效果: -0%", prerequisite: { id: 103, points: 2 } },
                { id: 108, name: "药效扩散", description: "范围技能作用范围扩大", tier: 2, currentLevel: 0, maxLevel: 5, effect: "每级+8%，最高+40%", currentEffect: "当前效果: +0%", prerequisite: { id: 104, points: 2 } },
                
                // 第三层 (专家急救学)
                { id: 109, name: "生命之触", description: "治疗技能有几率额外恢复生命值", tier: 3, currentLevel: 0, maxLevel: 5, effect: "每级+5%几率，恢复额外20%", currentEffect: "当前效果: +0%几率", prerequisite: { id: 105, points: 3 } },
                { id: 110, name: "魔力共鸣", description: "使用技能时有几率不消耗魔力", tier: 3, currentLevel: 0, maxLevel: 5, effect: "每级+3%几率，最高+15%", currentEffect: "当前效果: +0%几率", prerequisite: { id: 106, points: 3 } },
                { id: 111, name: "急救强化", description: "所有急救效果有几率暴击（翻倍效果）", tier: 3, currentLevel: 0, maxLevel: 5, effect: "每级+4%几率，最高+20%", currentEffect: "当前效果: +0%几率", prerequisite: { id: 107, points: 3 } },
                { id: 112, name: "连锁反应", description: "范围技能有几率触发连锁反应，影响更多目标", tier: 3, currentLevel: 0, maxLevel: 5, effect: "每级+4%几率，最高+20%", currentEffect: "当前效果: +0%几率", prerequisite: { id: 108, points: 3 } },
                
                // 第四层 (大师急救学)
                { id: 113, name: "再生精华", description: "治疗效果持续时间延长", tier: 4, currentLevel: 0, maxLevel: 5, effect: "每级+15%持续时间，最高+75%", currentEffect: "当前效果: +0%持续时间", prerequisite: { id: 109, points: 3 } },
                { id: 114, name: "魔力迸发", description: "魔力值低时技能效果增强", tier: 4, currentLevel: 0, maxLevel: 5, effect: "每级+5%效果(魔力低于30%)，最高+25%", currentEffect: "当前效果: +0%效果", prerequisite: { id: 110, points: 3 } },
                { id: 115, name: "催化剂", description: "降低技能暴击所需的魔力消耗", tier: 4, currentLevel: 0, maxLevel: 5, effect: "每级-5%，最高-25%", currentEffect: "当前效果: -0%", prerequisite: { id: 111, points: 3 } },
                { id: 116, name: "元素融合", description: "范围技能同时附加额外效果(减速、灼烧或易伤)", tier: 4, currentLevel: 0, maxLevel: 5, effect: "每级+5%几率附加效果，最高+25%", currentEffect: "当前效果: +0%几率", prerequisite: { id: 112, points: 3 } },
                
                // 第五层 (传奇急救学)
                { id: 117, name: "生命绽放", description: "治疗技能对生命值低的目标效果大幅提升", tier: 5, currentLevel: 0, maxLevel: 5, effect: "每级+10%(目标生命低于30%)，最高+50%", currentEffect: "当前效果: +0%", prerequisite: { id: 113, points: 4 } },
                { id: 118, name: "魔力洪流", description: "短时间内连续使用技能使后续技能威力提升", tier: 5, currentLevel: 0, maxLevel: 5, effect: "每级+3%叠加效果，最高可叠加5次", currentEffect: "当前效果: +0%/叠加", prerequisite: { id: 114, points: 4 } },
                { id: 119, name: "炼金大师", description: "有几率在使用技能的同时不触发冷却", tier: 5, currentLevel: 0, maxLevel: 5, effect: "每级+3%几率，最高+15%", currentEffect: "当前效果: +0%几率", prerequisite: { id: 115, points: 4 } },
                { id: 120, name: "元素风暴", description: "范围技能在中心区域造成额外效果", tier: 5, currentLevel: 0, maxLevel: 5, effect: "每级+15%中心伤害/效果，最高+75%", currentEffect: "当前效果: +0%效果", prerequisite: { id: 116, points: 4 } }
            ]
        };
    }

    // 创建宠物系天赋树
    createPetTree() {
        return {
            name: "宠物系",
            talents: [
                // 第一层 (基础驯养)
                { id: 201, name: "宠物亲和力", description: "所有宠物效果提升", tier: 1, currentLevel: 0, maxLevel: 5, effect: "每级+5%，最高+25%", currentEffect: "当前效果: +0%" },
                { id: 202, name: "宠物活力", description: "宠物生命值提升", tier: 1, currentLevel: 0, maxLevel: 5, effect: "每级+8%，最高+40%", currentEffect: "当前效果: +0%" },
                { id: 203, name: "宠物喂养", description: "宠物经验获取提升", tier: 1, currentLevel: 0, maxLevel: 5, effect: "每级+10%，最高+50%", currentEffect: "当前效果: +0%" },
                { id: 204, name: "宠物忠诚", description: "宠物每次行动效果提升", tier: 1, currentLevel: 0, maxLevel: 5, effect: "每级+6%，最高+30%", currentEffect: "当前效果: +0%" },
                
                // 第二层 (进阶驯养)
                { id: 205, name: "兔子训练", description: "兔子清理杂草的速度提升", tier: 2, currentLevel: 0, maxLevel: 5, effect: "每级+10%，最高+50%", currentEffect: "当前效果: +0%", prerequisite: { id: 201, points: 2 } },
                { id: 206, name: "看门狗训练", description: "看门狗减伤效果提升", tier: 2, currentLevel: 0, maxLevel: 5, effect: "每级+5%减伤，最高+25%", currentEffect: "当前效果: +0%减伤", prerequisite: { id: 202, points: 2 } },
                { id: 207, name: "小鸡训练", description: "小鸡加速生长效果提升", tier: 2, currentLevel: 0, maxLevel: 5, effect: "每级+4%生长加速，最高+20%", currentEffect: "当前效果: +0%加速", prerequisite: { id: 203, points: 2 } },
                { id: 208, name: "宠物协作", description: "同时激活多个宠物的效率提升", tier: 2, currentLevel: 0, maxLevel: 5, effect: "每级+8%效率，最高+40%", currentEffect: "当前效果: +0%效率", prerequisite: { id: 204, points: 2 } },
                
                // 第三层 (专家驯养)
                { id: 209, name: "兔子繁殖", description: "兔子有几率同时清理多块杂草", tier: 3, currentLevel: 0, maxLevel: 5, effect: "每级+5%几率，最高+25%", currentEffect: "当前效果: +0%几率", prerequisite: { id: 205, points: 3 } },
                { id: 210, name: "警戒本能", description: "看门狗有几率使野兽暂时退却", tier: 3, currentLevel: 0, maxLevel: 5, effect: "每级+3%几率，最高+15%", currentEffect: "当前效果: +0%几率", prerequisite: { id: 206, points: 3 } },
                { id: 211, name: "孵化加速", description: "小鸡加速的作物有几率品质提升", tier: 3, currentLevel: 0, maxLevel: 5, effect: "每级+4%几率，最高+20%", currentEffect: "当前效果: +0%几率", prerequisite: { id: 207, points: 3 } },
                { id: 212, name: "宠物感知", description: "宠物能预警即将到来的野兽", tier: 3, currentLevel: 0, maxLevel: 5, effect: "每级+1秒预警时间，最高+5秒", currentEffect: "当前效果: +0秒", prerequisite: { id: 208, points: 3 } },
                
                // 第四层 (大师驯养)
                { id: 213, name: "群体觅食", description: "兔子清理杂草时有几率发现额外物品", tier: 4, currentLevel: 0, maxLevel: 5, effect: "每级+5%几率，最高+25%", currentEffect: "当前效果: +0%几率", prerequisite: { id: 209, points: 3 } },
                { id: 214, name: "守护之魂", description: "看门狗在野兽攻击时有几率反击", tier: 4, currentLevel: 0, maxLevel: 5, effect: "每级+6%反击伤害，最高+30%", currentEffect: "当前效果: +0%伤害", prerequisite: { id: 210, points: 3 } },
                { id: 215, name: "生长轮回", description: "小鸡加速作物有几率收获后自动再生", tier: 4, currentLevel: 0, maxLevel: 5, effect: "每级+3%几率，最高+15%", currentEffect: "当前效果: +0%几率", prerequisite: { id: 211, points: 3 } },
                { id: 216, name: "动物交流", description: "所有宠物能同时发挥部分其他宠物的能力", tier: 4, currentLevel: 0, maxLevel: 5, effect: "每级+4%共享效果，最高+20%", currentEffect: "当前效果: +0%共享", prerequisite: { id: 212, points: 3 } },
                
                // 第五层 (传奇驯养)
                { id: 217, name: "自然之友", description: "兔子活动能促进周围植物生长", tier: 5, currentLevel: 0, maxLevel: 5, effect: "每级+5%生长速度(兔子周围2格)，最高+25%", currentEffect: "当前效果: +0%速度", prerequisite: { id: 213, points: 4 } },
                { id: 218, name: "无畏守护", description: "看门狗在农场受到大量伤害时获得狂化状态", tier: 5, currentLevel: 0, maxLevel: 5, effect: "每级+10%攻击力和减伤(农场生命值低于30%)，最高+50%", currentEffect: "当前效果: +0%", prerequisite: { id: 214, points: 4 } },
                { id: 219, name: "生命催化", description: "小鸡能使受伤的植物恢复生命", tier: 5, currentLevel: 0, maxLevel: 5, effect: "每级每30秒恢复2%生命，最高10%", currentEffect: "当前效果: 0%生命", prerequisite: { id: 215, points: 4 } },
                { id: 220, name: "野性呼唤", description: "战斗开始时有几率召唤野生动物协助防御", tier: 5, currentLevel: 0, maxLevel: 5, effect: "每级+3%几率，最高+15%", currentEffect: "当前效果: +0%几率", prerequisite: { id: 216, points: 4 } }
            ]
        };
    }

    // 显示天赋树面板
    show() {
        // 先更新天赋点数（确保最新）
        this.calculateTalentPoints();
        
        // 创建天赋树面板
        this.createTalentPanel();
        
        // 显示面板
        const panel = document.getElementById('talent-panel');
        panel.classList.add('active');
    }

    // 创建天赋树面板
    createTalentPanel() {
        // 检查面板是否已存在
        let panel = document.getElementById('talent-panel');
        
        // 如果面板已存在，则清除内容重新创建
        if (panel) {
            panel.innerHTML = '';
        } else {
            // 创建面板
            panel = document.createElement('div');
            panel.id = 'talent-panel';
            panel.className = 'panel talent-panel';
            document.body.appendChild(panel);
        }
        
        // 创建标题
        const title = document.createElement('h3');
        title.textContent = '天赋树';
        panel.appendChild(title);
        
        // 创建天赋点和遗物层级信息
        const pointsInfo = document.createElement('div');
        pointsInfo.className = 'talent-points-info';
        pointsInfo.innerHTML = `
            <div class="talent-info-row">
                <span>可用天赋点: <strong>${this.getAvailableTalentPoints()}</strong></span>
            </div>
            <div class="talent-info-row">
                <span>当前遗物层级: <strong>L${this.game.farm.level}</strong></span>
                <span>历史最高层级: <strong>L${this.highestRelicLevel}</strong></span>
            </div>
        `;
        panel.appendChild(pointsInfo);
        
        // 添加重生按钮
        const rebirthContainer = document.createElement('div');
        rebirthContainer.className = 'rebirth-container';
        
        const rebirthButton = document.createElement('button');
        rebirthButton.textContent = '重生';
        rebirthButton.className = 'rebirth-btn';
        rebirthButton.addEventListener('click', () => {
            // 显示确认对话框
            if (confirm('确定要重生吗？遗物层级将重置为1，但天赋树将保留。')) {
                this.rebirth();
            }
        });
        
        rebirthContainer.appendChild(rebirthButton);
        
        // 重生说明
        const rebirthInfo = document.createElement('div');
        rebirthInfo.className = 'rebirth-info';
        rebirthInfo.textContent = `重生后遗物层级回到1层，天赋树不重置。获得的天赋点 = 本次重生遗物层级 - 历史最高遗物层级. 即 ${this.game.farm.level} - ${this.highestRelicLevel} = ${this.game.farm.level - this.highestRelicLevel} 点`;
        rebirthContainer.appendChild(rebirthInfo);
        
        panel.appendChild(rebirthContainer);
        
        // 创建天赋系统标签页
        const tabsContainer = document.createElement('div');
        tabsContainer.className = 'talent-tabs';
        
        // 添加三个主要类别的标签
        const treeTypes = ['planting', 'firstAid', 'pet'];
        const treeNames = ['种植系', '急救系', '宠物系'];
        
        treeTypes.forEach((type, index) => {
            const tab = document.createElement('div');
            tab.className = `talent-tab ${type === this.selectedTree ? 'active' : ''}`;
            tab.textContent = treeNames[index];
            tab.dataset.tree = type;
            
            tab.addEventListener('click', () => {
                // 切换选中的天赋树
                this.selectedTree = type;
                
                // 更新标签页样式
                document.querySelectorAll('.talent-tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                
                // 更新天赋树显示
                this.updateTalentTreeDisplay();
            });
            
            tabsContainer.appendChild(tab);
        });
        
        panel.appendChild(tabsContainer);
        
        // 创建天赋树容器
        const treeContainer = document.createElement('div');
        treeContainer.className = 'talent-tree-container';
        treeContainer.id = 'talent-tree-container';
        panel.appendChild(treeContainer);
        
        // 添加关闭按钮
        const closeButton = document.createElement('button');
        closeButton.textContent = '关闭';
        closeButton.className = 'close-btn';
        closeButton.addEventListener('click', () => {
            panel.classList.remove('active');
        });
        panel.appendChild(closeButton);
        
        // 显示当前选中的天赋树
        this.updateTalentTreeDisplay();
    }

    // 更新天赋树显示
    updateTalentTreeDisplay() {
        const container = document.getElementById('talent-tree-container');
        if (!container) return;
        
        container.innerHTML = '';
        
        const tree = this.talentTrees[this.selectedTree];
        if (!tree) return;
        
        // 按层级分组天赋
        const tierGroups = {};
        tree.talents.forEach(talent => {
            if (!tierGroups[talent.tier]) {
                tierGroups[talent.tier] = [];
            }
            tierGroups[talent.tier].push(talent);
        });
        
        // 创建每个层级的天赋
        for (let tier = 1; tier <= 5; tier++) {
            const talents = tierGroups[tier] || [];
            
            // 创建层级容器
            const tierContainer = document.createElement('div');
            tierContainer.className = `talent-tier tier-${tier}`;
            
            // 添加层级标题
            const tierTitle = document.createElement('div');
            tierTitle.className = 'tier-title';
            tierTitle.textContent = `第${tier}层`;
            tierContainer.appendChild(tierTitle);
            
            // 创建天赋容器
            const talentsContainer = document.createElement('div');
            talentsContainer.className = 'tier-talents';
            
            // 添加天赋按钮
            talents.forEach(talent => {
                const talentButton = document.createElement('div');
                talentButton.className = 'talent-button';
                talentButton.dataset.id = talent.id;
                talentButton.dataset.tier = talent.tier;
                
                // 如果天赋当前等级大于0，添加激活样式
                if (talent.currentLevel > 0) {
                    talentButton.classList.add('active');
                }
                
                // 检查是否可以添加点数
                const canAdd = this.canAddTalentPoint(this.selectedTree, talent.id);
                if (!canAdd) {
                    talentButton.classList.add('disabled');
                }
                
                // 创建天赋图标
                const icon = document.createElement('div');
                icon.className = 'talent-icon';
                icon.textContent = '🌟'; // 可以根据不同天赋设置不同图标
                talentButton.appendChild(icon);
                
                // 创建天赋级别显示
                const level = document.createElement('div');
                level.className = 'talent-level';
                level.textContent = `${talent.currentLevel}/${talent.maxLevel}`;
                talentButton.appendChild(level);
                
                // 创建天赋名称
                const name = document.createElement('div');
                name.className = 'talent-name';
                name.textContent = talent.name;
                talentButton.appendChild(name);
                
                // 获取前置条件信息
                let prerequisiteText = '';
                let prerequisiteStatus = '';
                if (talent.prerequisite) {
                    const prereqTalent = tree.talents.find(t => t.id === talent.prerequisite.id);
                    if (prereqTalent) {
                        const isFulfilled = prereqTalent.currentLevel >= talent.prerequisite.points;
                        prerequisiteText = `需要 ${prereqTalent.name} ${talent.prerequisite.points}级`;
                        prerequisiteStatus = isFulfilled ? 'fulfilled' : '';
                    }
                }
                
                // 创建天赋描述提示
                const tooltip = document.createElement('div');
                tooltip.className = 'talent-tooltip';
                tooltip.innerHTML = `
                    <div class="tooltip-header">${talent.name}</div>
                    <div class="tooltip-description">${talent.description}</div>
                    <div class="tooltip-effect">${talent.effect}</div>
                    <div class="tooltip-level">当前等级: ${talent.currentLevel}/${talent.maxLevel}</div>
                    <div class="tooltip-current-effect">${talent.currentEffect || '当前效果: +0%'}</div>
                    ${talent.prerequisite ? `<div class="tooltip-prerequisite ${prerequisiteStatus}">前置条件: ${prerequisiteText}</div>` : ''}
                `;
                talentButton.appendChild(tooltip);
                
                // 添加点击事件
                talentButton.addEventListener('click', () => {
                    if (canAdd) {
                        this.addTalentPoint(this.selectedTree, talent.id);
                    }
                });
                
                talentsContainer.appendChild(talentButton);
            });
            
            tierContainer.appendChild(talentsContainer);
            container.appendChild(tierContainer);
        }
    }

    // 更新天赋UI
    updateTalentUI() {
        // 更新可用天赋点显示
        const pointsInfo = document.querySelector('.talent-points-info');
        if (pointsInfo) {
            pointsInfo.innerHTML = `
                <div class="talent-info-row">
                    <span>可用天赋点: <strong>${this.getAvailableTalentPoints()}</strong></span>
                </div>
                <div class="talent-info-row">
                    <span>当前遗物层级: <strong>L${this.game.farm.level}</strong></span>
                    <span>历史最高层级: <strong>L${this.highestRelicLevel}</strong></span>
                </div>
            `;
        }
        
        // 更新天赋树显示
        this.updateTalentTreeDisplay();
    }
} 