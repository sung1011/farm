/**
 * 库存管理模块
 * 负责物品的添加、移除和查询
 */

export class Inventory {
    constructor() {
        this.items = {};
        this.onItemsUpdated = null; // 添加回调函数
    }

    addItem(name, quantity = 1, quality = null, type = null) {
        // 检查是否是首次获得该类型物品
        const isFirstTimeGetting = !this.items[name] || 
            (name === '种子' && Object.keys(this.items[name]).length === 0) ||
            (name === '水壶' && (!this.items[name].types || Object.keys(this.items[name].types).length === 0)) ||
            (name === '宠物' && (!this.items[name].types || Object.keys(this.items[name].types).length === 0));
        
        if (!this.items[name]) {
            this.items[name] = {};
        }
        
        // 记录当前类型物品的首次获得状态
        const isFirstSpecificItem = (name === '种子' && quality !== null && !this.items[name][quality]) ||
                                    (name === '水壶' && type !== null && (!this.items[name].types || !this.items[name].types[type])) ||
                                    (name === '宠物' && type !== null && (!this.items[name].types || !this.items[name].types[type]));
        
        if (name === '种子' && quality !== null) {
            if (!this.items[name][quality]) {
                this.items[name][quality] = 0;
            }
            this.items[name][quality] += quantity;
        } else if (name === '水壶' && type !== null) {
            if (!this.items[name].types) {
                this.items[name].types = {};
            }
            if (!this.items[name].types[type]) {
                this.items[name].types[type] = 0;
            }
            this.items[name].types[type] += quantity;
        } else if (name === '宠物' && type !== null) {
            if (!this.items[name].types) {
                this.items[name].types = {};
            }
            if (!this.items[name].types[type]) {
                // 第一次获得宠物时，设置为1级
                this.items[name].types[type] = {
                    level: 1,
                    quantity: 1
                };
            } else {
                // 之后再获得相同宠物时，等级+1
                this.items[name].types[type].level += 1;
                this.items[name].types[type].quantity += 1;
            }
        } else {
            if (!this.items[name].quantity) {
                this.items[name].quantity = 0;
            }
            this.items[name].quantity += quantity;
        }
        
        // 如果是首次获得特定物品且数量为正（真正添加物品，不是消耗），记录自动激活信息
        const shouldAutoActivate = (isFirstTimeGetting || isFirstSpecificItem) && quantity > 0;
        const autoActivateInfo = shouldAutoActivate ? {
            name: name,
            quality: quality,
            type: type
        } : null;
        
        // 如果有回调函数，则调用它
        if (this.onItemsUpdated && typeof this.onItemsUpdated === 'function') {
            this.onItemsUpdated(name, autoActivateInfo);
        }
    }

    getTotalItems() {
        let total = 0;
        for (const itemName in this.items) {
            if (itemName === '种子') {
                for (const quality in this.items[itemName]) {
                    total += this.items[itemName][quality];
                }
            } else {
                total += this.items[itemName].quantity || 0;
            }
        }
        return total;
    }

    getItems() {
        const items = [];
        for (const itemName in this.items) {
            if (itemName === '种子') {
                // 按品质从高到低排序
                const qualities = Object.keys(this.items[itemName]).sort((a, b) => b - a);
                for (const quality of qualities) {
                    items.push({
                        name: itemName,
                        quantity: this.items[itemName][quality],
                        quality: parseInt(quality)
                    });
                }
            } else if (itemName === '水壶') {
                // 按类型分组
                if (this.items[itemName].types) {
                    for (const type in this.items[itemName].types) {
                        items.push({
                            name: itemName,
                            quantity: this.items[itemName].types[type],
                            type: type
                        });
                    }
                } else if (this.items[itemName].quantity) {
                    items.push({
                        name: itemName,
                        quantity: this.items[itemName].quantity,
                    });
                }
            } else if (itemName === '宠物') {
                // 宠物按类型分组，但返回等级而不是数量
                if (this.items[itemName].types) {
                    for (const type in this.items[itemName].types) {
                        items.push({
                            name: itemName,
                            level: this.items[itemName].types[type].level,
                            quantity: 1, // 为了兼容旧代码，保留quantity字段但值恒为1
                            type: type
                        });
                    }
                } else if (this.items[itemName].quantity) {
                    items.push({
                        name: itemName,
                        quantity: this.items[itemName].quantity,
                    });
                }
            } else {
                items.push({
                    name: itemName,
                    quantity: this.items[itemName].quantity || 0
                });
            }
        }
        return items;
    }
} 