/**
 * 作物模块
 * 负责作物的生长、收获和浇水等功能
 */

export class Crop {
    constructor(quality, slotLevel = 1) {
        this.quality = quality; // 种子品质 1-10
        this.slotLevel = slotLevel; // 槽位等级
        // 基础血量为品质 × 50，每级额外增加50点
        this.totalHealth = (quality * 50) + ((slotLevel - 1) * 50);
        this.currentHealth = 0; // 当前血量
        this.isMature = false; // 是否成熟
        this.plantTime = Date.now(); // 种植时间
        this.growthRate = 1.0; // 每秒生长点数，调整为1.0，这样3级种子需要150秒成熟
        this.lastUpdateTime = Date.now(); // 添加上次更新时间
    }

    update() {
        if (this.isMature) return;

        const now = Date.now();
        const elapsedSeconds = (now - this.lastUpdateTime) / 1000;
        const healthIncrease = elapsedSeconds * this.growthRate;
        const newHealth = Math.min(this.totalHealth, this.currentHealth + healthIncrease);
        
        this.currentHealth = newHealth;
        this.lastUpdateTime = now;

        // 检查是否成熟
        if (this.currentHealth >= this.totalHealth) {
            this.isMature = true;
            this.currentHealth = this.totalHealth; // 确保不会超过总血量
        }
    }

    getGrowthProgress() {
        if (this.totalHealth === 0) return 0;
        return (this.currentHealth / this.totalHealth) * 100;
    }

    getScore() {
        return this.quality;
    }

    water(waterType) {
        let timeReduction = 0;
        switch (waterType) {
            case '普通水壶':
                timeReduction = 0.05; // 减少5%成熟时间
                break;
            case '大水壶':
                timeReduction = 0.10; // 减少10%成熟时间
                break;
            case '超级水壶':
                timeReduction = 0.15; // 减少15%成熟时间
                break;
        }
        
        // 直接增加当前健康值，而不是调整种植时间
        const remainingHealth = this.totalHealth - this.currentHealth;
        const addedHealth = remainingHealth * timeReduction;
        this.currentHealth = Math.min(this.totalHealth, this.currentHealth + addedHealth);
        
        // 检查是否成熟
        if (this.currentHealth >= this.totalHealth) {
            this.isMature = true;
            this.currentHealth = this.totalHealth;
        }
    }

    takeDamage(damage) {
        // 正在生长中的作物最低血量为1，确保不会被完全摧毁
        if (!this.isMature) {
            this.currentHealth = Math.max(1, this.currentHealth - damage);
        } else {
            // 成熟作物可以被完全摧毁
            this.currentHealth = Math.max(0, this.currentHealth - damage);
            
            // 如果血量为0，则作物不再成熟
            if (this.currentHealth <= 0) {
                this.isMature = false;
            }
        }
    }
} 