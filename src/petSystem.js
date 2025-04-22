export const PetSystem = {
    // 显示宠物选择面板
    showPetSelection() {
        // 获取宠物选择面板
        const petPanel = document.getElementById('pet-selection-panel');
        petPanel.innerHTML = '';
        petPanel.classList.add('active');
        
        // 标题
        const title = document.createElement('h3');
        title.textContent = '选择宠物';
        petPanel.appendChild(title);
        
        // 获取所有宠物物品
        const petItems = this.inventory.getItems().filter(item => item.name === '宠物');
        const petsByType = {};
        
        // 按类型分组
        petItems.forEach(item => {
            if (!petsByType[item.type]) {
                petsByType[item.type] = 0;
            }
            petsByType[item.type] += item.count;
        });
        
        // 如果没有宠物，显示提示
        if (Object.keys(petsByType).length === 0) {
            const noPetsMessage = document.createElement('div');
            noPetsMessage.className = 'no-pets-message';
            noPetsMessage.textContent = '你还没有宠物，可以在商店购买或通过清理杂草获得。';
            petPanel.appendChild(noPetsMessage);
        } else {
            // 创建宠物选择列表
            const petList = document.createElement('div');
            petList.className = 'pet-list';
            
            // 创建"不使用宠物"选项
            const noPetOption = document.createElement('div');
            noPetOption.className = 'pet-option';
            if (!this.selectedPetType) {
                noPetOption.classList.add('selected');
            }
            
            noPetOption.innerHTML = `
                <div class="pet-icon">❌</div>
                <div class="pet-info">
                    <div class="pet-name">不使用宠物</div>
                    <div class="pet-description">不激活任何宠物能力</div>
                </div>
            `;
            
            noPetOption.addEventListener('click', () => {
                this.selectPet(null);
                petPanel.classList.remove('active');
            });
            
            petList.appendChild(noPetOption);
            
            // 添加各类宠物选项
            for (const petType in petsByType) {
                const petOption = document.createElement('div');
                petOption.className = 'pet-option';
                if (petType === this.selectedPetType) {
                    petOption.classList.add('selected');
                }
                
                // 获取宠物图标
                let petIcon = '🐾';
                if (petType === '看门狗') petIcon = '🐕';
                else if (petType === '兔子') petIcon = '🐇';
                else if (petType === '小鸡') petIcon = '🐤';
                
                const petLevel = this.getPetLevel(petType);
                const petDescription = this.getPetDescription(petType);
                
                petOption.innerHTML = `
                    <div class="pet-icon">${petIcon}</div>
                    <div class="pet-info">
                        <div class="pet-name">${petType} <span class="pet-level">Lv.${petLevel}</span></div>
                        <div class="pet-description">${petDescription}</div>
                    </div>
                `;
                
                petOption.addEventListener('click', () => {
                    this.selectPet(petType);
                    petPanel.classList.remove('active');
                });
                
                petList.appendChild(petOption);
            }
            
            petPanel.appendChild(petList);
        }
        
        // 关闭按钮
        const closeBtn = document.createElement('button');
        closeBtn.className = 'close-panel-btn';
        closeBtn.textContent = '关闭';
        closeBtn.addEventListener('click', () => {
            petPanel.classList.remove('active');
        });
        petPanel.appendChild(closeBtn);
    },
    
    // 获取宠物描述
    getPetDescription(type) {
        switch (type) {
            case '看门狗':
                return '减少野兽对地块造成的伤害，降低被野兽攻击的概率。';
            case '兔子':
                return '自动清理随机杂草，并有几率额外发现物品。';
            case '小鸡':
                return '加速作物生长，有几率提供额外鸡蛋（恢复生命值物品）。';
            default:
                return '未知宠物类型';
        }
    },
    
    // 获取宠物等级（基于拥有数量）
    getPetLevel(type) {
        // 统计该类型宠物的数量
        const petCount = this.inventory.getItems().filter(item => 
            item.name === '宠物' && item.type === type).length;
        
        // 等级计算：每2个相同宠物提升1级，最高5级
        const level = Math.min(Math.floor(petCount / 2) + 1, 5);
        return level;
    },
    
    // 获取当前激活宠物的等级
    getActivePetLevel() {
        if (!this.selectedPetType) return 0;
        return this.getPetLevel(this.selectedPetType);
    },
    
    // 重写Farm类的getActivePetLevel方法
    overrideFarmPetLevelMethod() {
        // 使Farm类使用Game类的宠物等级计算逻辑
        this.farm.getActivePetLevel = () => this.getActivePetLevel();
    },
    
    // 选择宠物
    selectPet(type) {
        if (type === null) {
            // 停用所有宠物
            this.selectedPetType = null;
            this.farm.deactivateAllPets();
            this.showMessage('已停用所有宠物', 'info');
        } else {
            // 检查是否有这个宠物
            const petItems = this.inventory.getItems().filter(item => 
                item.name === '宠物' && item.type === type);
            
            if (petItems.length === 0) {
                this.showMessage(`你没有${type}宠物！`, 'error');
                return;
            }
            
            // 激活宠物
            this.selectedPetType = type;
            this.farm.activatePet(type);
            this.showMessage(`已启用${type}的辅助能力`, 'success');
        }
        
        this.updatePetButton();
    },
    
    // 更新宠物按钮
    updatePetButton() {
        const petBtn = document.getElementById('pet-btn');
        const petItems = this.inventory.getItems().filter(item => item.name === '宠物');
        
        // 更新宠物按钮显示
        if (petItems.length > 0) {
            // 按类型分组统计宠物数量
            const petsByType = {};
            petItems.forEach(item => {
                if (!petsByType[item.type]) {
                    petsByType[item.type] = 0;
                }
                petsByType[item.type] += item.count;
            });
            
            // 更新按钮内容
            let buttonContent = '';
            
            // 添加宠物图标
            let petIcon = '🐾';
            if (this.selectedPetType === '看门狗') petIcon = '🐕';
            else if (this.selectedPetType === '兔子') petIcon = '🐇';
            else if (this.selectedPetType === '小鸡') petIcon = '🐤';
            
            buttonContent += `<div class="tool-icon">${petIcon}</div>`;
            
            // 添加已选宠物类型
            buttonContent += `<div class="selected-pet">`;
            if (this.selectedPetType) {
                const petLevel = this.getPetLevel(this.selectedPetType);
                buttonContent += `${this.selectedPetType} Lv.${petLevel}`;
            } else {
                buttonContent += '无宠物';
            }
            buttonContent += `</div>`;
            
            // 添加宠物数量显示
            buttonContent += '<div class="tool-count">';
            for (const type in petsByType) {
                buttonContent += `<div class="pet-count">${type}: ${petsByType[type]}</div>`;
            }
            buttonContent += '</div>';
            
            petBtn.innerHTML = buttonContent;
            petBtn.classList.remove('disabled');
        } else {
            // 没有宠物时显示禁用状态
            petBtn.innerHTML = '<div class="tool-icon">🐾</div><div class="tool-label">宠物</div><div class="tool-count">无</div>';
            petBtn.classList.add('disabled');
        }
    },
    
    // 刷新农场显示（用于宠物效果）
    refreshFarmDisplay() {
        // 循环遍历所有地块，更新其视觉效果
        for (let i = 0; i < this.farm.tiles.length; i++) {
            this.updateTileVisual(i);
        }
    }
}; 