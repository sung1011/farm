/**
 * 市场模块
 * 负责游戏中的物品买卖系统
 */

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
    
    // 出售果实获得金币
    sellFruit(quality, quantity = 1) {
        // 果实的基础价格为品质的2倍
        const basePrice = quality * 2;
        return {
            success: true,
            gold: basePrice * quantity
        };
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
        
        // 添加卖出果实的选项
        const fruitElement = document.createElement('div');
        fruitElement.className = 'market-item sell-fruit';
        fruitElement.innerHTML = `
            <span>卖出果实</span>
            <span>按品质计价</span>
            <button onclick="window.game.showSellFruitPanel()">卖出</button>
        `;
        itemsContainer.appendChild(fruitElement);
        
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