export class Inventory {
    constructor() {
        this.items = {};
    }

    addItem(name, quantity = 1) {
        if (!this.items[name]) {
            this.items[name] = 0;
        }
        this.items[name] += quantity;
    }

    getTotalItems() {
        return Object.values(this.items).reduce((sum, quantity) => sum + quantity, 0);
    }

    getItems() {
        return Object.entries(this.items).map(([name, quantity]) => ({
            name,
            quantity
        }));
    }
}

export class Market {
    constructor() {
        this.items = [
            { name: '种子', price: 10 },
            { name: '肥料', price: 20 },
            { name: '工具', price: 30 }
        ];
    }

    buyItem(name, quantity = 1) {
        const item = this.items.find(i => i.name === name);
        if (item) {
            return {
                name: item.name,
                quantity,
                cost: item.price * quantity
            };
        }
        return null;
    }
    
    show() {
        const panel = document.getElementById('market-panel');
        const itemsContainer = document.getElementById('market-items');
        itemsContainer.innerHTML = '';
        
        this.items.forEach((item, index) => {
            const itemElement = document.createElement('div');
            itemElement.className = 'market-item';
            itemElement.innerHTML = `
                <span>${item.name}</span>
                <span>${item.price} 金币</span>
                <button onclick="window.game.buyFromMarket('${item.name}')">购买</button>
            `;
            itemsContainer.appendChild(itemElement);
        });
        
        panel.classList.add('active');
        
        // 添加关闭按钮
        const closeButton = document.createElement('button');
        closeButton.textContent = '关闭';
        closeButton.className = 'close-btn';
        closeButton.addEventListener('click', () => {
            panel.classList.remove('active');
        });
        panel.appendChild(closeButton);
    }
}

export class Farm {
    constructor() {
        this.tiles = Array(100).fill().map(() => ({
            type: 'empty',
            growth: 0,
            item: null
        }));
        this.initWeeds();
    }

    initWeeds() {
        // 初始化时，将所有地块都设置为杂草
        this.tiles = this.tiles.map(() => ({
            type: 'weed',
            growth: 0,
            item: null
        }));
    }

    clearTile(index) {
        if (this.tiles[index].type === 'weed') {
            const random = Math.random();
            
            if (random < 0.1) { // 10% 概率获得种子
                this.tiles[index].type = 'item';
                this.tiles[index].item = {
                    name: '种子',
                    quantity: 1,
                    quality: Math.floor(Math.random() * 10) + 1 // 1-10级品质
                };
            } else if (random < 0.102) { // 0.2% 概率获得小动物
                this.tiles[index].type = 'item';
                this.tiles[index].item = {
                    name: '小动物',
                    quantity: 1,
                    type: ['兔子', '猎狗', '小鸟'][Math.floor(Math.random() * 3)]
                };
            } else if (random < 0.112) { // 1% 概率获得炸弹
                this.tiles[index].type = 'item';
                this.tiles[index].item = {
                    name: '炸弹',
                    quantity: 1
                };
            } else if (random < 0.262) { // 15% 概率获得陷阱
                this.tiles[index].type = 'item';
                this.tiles[index].item = {
                    name: '陷阱',
                    quantity: 1,
                    uses: 3
                };
            } else if (random < 0.462) { // 20% 概率获得水壶
                this.tiles[index].type = 'item';
                this.tiles[index].item = {
                    name: '水壶',
                    quantity: 1,
                    type: ['普通水壶', '大水壶', '超级水壶'][Math.floor(Math.random() * 3)]
                };
            } else {
                // 剩余概率为空白地块
                this.tiles[index].type = 'empty';
            }
            
            return true;
        }
        return false;
    }

    collectItem(index) {
        if (this.tiles[index].type === 'item' && this.tiles[index].item) {
            const item = this.tiles[index].item;
            this.tiles[index].type = 'empty';
            this.tiles[index].item = null;
            return item;
        }
        return null;
    }
    
    plantCrop(index) {
        // 只能在空地上种植
        if (this.tiles[index].type === 'empty') {
            this.tiles[index].type = 'crop';
            this.tiles[index].growth = 0;
            return true;
        }
        return false;
    }
    
    waterCrop(index) {
        // 只能浇水作物
        if (this.tiles[index].type === 'crop') {
            this.tiles[index].growth += 10;
            if (this.tiles[index].growth >= 100) {
                // 作物成熟逻辑可以在这里添加
            }
            return true;
        }
        return false;
    }
} 