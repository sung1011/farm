import { v4 as uuidv4 } from 'uuid';

// 物品类型
export enum ItemType {
  SEED = 'seed',
  FERTILIZER = 'fertilizer',
  TOOL = 'tool',
  WATER_POT = 'waterPot',
  PET = 'pet',
  EXPLOSIVE = 'explosive',
  POTION = 'potion',
  RELIC = 'relic',
  FRUIT = 'fruit',
}

export class Item {
  id: string;
  name: string;
  type: ItemType;
  quality: number;
  quantity: number;
  value: number;
  effect?: string;
  usable: boolean;
  icon: string;
  description: string;

  constructor(
    name: string,
    type: ItemType,
    quality: number = 1,
    quantity: number = 1,
    usable: boolean = true
  ) {
    this.id = uuidv4();
    this.name = name;
    this.type = type;
    this.quality = quality;
    this.quantity = quantity;
    this.usable = usable;
    
    // 根据品质和类型计算物品价值
    this.value = this.calculateValue();
    
    // 设置图标和描述
    this.icon = this.getItemIcon();
    this.description = this.getItemDescription();
  }

  // 使用物品
  use(): { success: boolean; effect?: string; message?: string } {
    if (!this.usable || this.quantity <= 0) {
      return { success: false, message: "物品不可用或数量不足" };
    }

    this.quantity--;
    
    // 根据物品类型执行不同的效果
    switch (this.type) {
      case ItemType.FERTILIZER:
        return {
          success: true,
          effect: "growthBoost",
          message: `使用了${this.name}，加速作物生长`
        };
      case ItemType.POTION:
        return {
          success: true,
          effect: "healing",
          message: `使用了${this.name}，恢复了地块生命值`
        };
      case ItemType.EXPLOSIVE:
        return {
          success: true,
          effect: "explosion",
          message: `使用了${this.name}，清除了野兽`
        };
      default:
        return {
          success: true,
          message: `使用了${this.name}`
        };
    }
  }

  // 添加数量
  addQuantity(amount: number): void {
    this.quantity += amount;
  }

  // 计算物品价值
  private calculateValue(): number {
    let baseValue = 10;
    
    // 根据类型调整基础价值
    switch (this.type) {
      case ItemType.SEED:
        baseValue = 5;
        break;
      case ItemType.FERTILIZER:
        baseValue = 15;
        break;
      case ItemType.TOOL:
        baseValue = 30;
        break;
      case ItemType.WATER_POT:
        baseValue = 25;
        break;
      case ItemType.PET:
        baseValue = 100;
        break;
      case ItemType.EXPLOSIVE:
        baseValue = 20;
        break;
      case ItemType.POTION:
        baseValue = 20;
        break;
      case ItemType.RELIC:
        baseValue = 50;
        break;
      case ItemType.FRUIT:
        baseValue = 8;
        break;
    }
    
    // 品质影响价值
    return baseValue * Math.pow(1.5, this.quality - 1);
  }

  // 获取物品图标
  private getItemIcon(): string {
    switch (this.type) {
      case ItemType.SEED:
        return '🌰';
      case ItemType.FERTILIZER:
        return '💩';
      case ItemType.TOOL:
        return '🔧';
      case ItemType.WATER_POT:
        return '🚰';
      case ItemType.PET:
        return '🐰';
      case ItemType.EXPLOSIVE:
        return '💣';
      case ItemType.POTION:
        return '🧪';
      case ItemType.RELIC:
        return '🏺';
      case ItemType.FRUIT:
        return '🍎';
      default:
        return '❓';
    }
  }

  // 获取物品描述
  private getItemDescription(): string {
    let qualityText = '';
    
    switch (this.quality) {
      case 1:
        qualityText = '普通的';
        break;
      case 2:
        qualityText = '优质的';
        break;
      case 3:
        qualityText = '稀有的';
        break;
      case 4:
        qualityText = '史诗的';
        break;
      case 5:
        qualityText = '传说的';
        break;
      default:
        qualityText = '';
    }
    
    switch (this.type) {
      case ItemType.SEED:
        return `${qualityText}种子，种植后可收获品质${this.quality}的果实`;
      case ItemType.FERTILIZER:
        return `${qualityText}肥料，使用后可加速作物生长`;
      case ItemType.TOOL:
        return `${qualityText}工具，提高操作效率`;
      case ItemType.WATER_POT:
        return `${qualityText}水壶，可以给作物浇水`;
      case ItemType.PET:
        return `${qualityText}宠物，可以帮助你防御或收集资源`;
      case ItemType.EXPLOSIVE:
        return `${qualityText}炸弹，可以快速清除野兽`;
      case ItemType.POTION:
        return `${qualityText}药水，可以恢复地块生命值`;
      case ItemType.RELIC:
        return `${qualityText}遗物，提高农场等级`;
      case ItemType.FRUIT:
        return `品质${this.quality}的果实，可以卖出获得金币`;
      default:
        return `${qualityText}未知物品`;
    }
  }
} 