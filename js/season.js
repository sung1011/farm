// 赛季系统
class SeasonSystem {
    constructor() {
        this.seasonPanel = document.getElementById('season-panel');
        this.rankingsList = document.getElementById('rankings-list');
        this.seasonCountdown = document.getElementById('season-countdown');
        this.seasonBtn = document.getElementById('season-btn');
        this.closeBtn = this.seasonPanel.querySelector('.close-btn');
        
        // 初始化赛季数据（仅UI演示）
        this.players = this.generateRandomPlayers(30);
        this.currentPlayer = {
            id: 'player1',
            name: '农场主',
            avatar: '👨‍🌾',
            level: 15,
            reward: '500金币'
        };
        
        // 初始化倒计时
        this.countdownTime = {
            hours: 21,
            minutes: 30,
            seconds: 45
        };
        
        this.init();
    }
    
    init() {
        // 绑定事件
        this.seasonBtn.addEventListener('click', () => this.showSeasonPanel());
        this.closeBtn.addEventListener('click', () => this.hideSeasonPanel());
        
        // 渲染排行榜
        this.renderRankings();
        
        // 启动倒计时
        this.startCountdown();
        
        // 启动排名变化模拟
        this.startRankingSimulation();
    }
    
    showSeasonPanel() {
        this.seasonPanel.classList.add('active');
        this.renderRankings(); // 刷新排行榜
    }
    
    hideSeasonPanel() {
        this.seasonPanel.classList.remove('active');
    }
    
    renderRankings() {
        // 先清空排行榜
        this.rankingsList.innerHTML = '';
        
        // 按照层级排序玩家
        this.players.sort((a, b) => b.level - a.level);
        
        // 为玩家设置排名和奖励
        this.players.forEach((player, index) => {
            const rank = index + 1;
            player.rank = rank;
            
            // 根据排名设置奖励
            if (rank === 1) {
                player.reward = '10000金币';
            } else if (rank === 2) {
                player.reward = '5000金币';
            } else if (rank === 3) {
                player.reward = '3000金币';
            } else if (rank <= 10) {
                player.reward = '1000金币';
            } else if (rank <= 20) {
                player.reward = '500金币';
            } else if (rank <= 50) {
                player.reward = '200金币';
            } else {
                player.reward = '50金币';
            }
        });
        
        // 将当前玩家加入并排序
        const playerIndex = this.findCurrentPlayerPosition();
        if (playerIndex !== -1) {
            // 更新当前玩家的排名和奖励
            this.currentPlayer.rank = playerIndex + 1;
            this.currentPlayer.reward = this.players[playerIndex].reward;
        }

        // 渲染排行榜（只显示前20名）
        const playersToShow = this.players.slice(0, 20);
        
        // 检查当前玩家是否在前20名中
        const isCurrentPlayerInTop20 = playerIndex < 20 && playerIndex !== -1;
        
        // 渲染前20名
        playersToShow.forEach((player, index) => {
            const rank = index + 1;
            
            // 为当前玩家创建特殊的排名项
            if (player.id === this.currentPlayer.id) {
                const rankingItem = this.createRankingItem(player, rank, true);
                this.rankingsList.appendChild(rankingItem);
            } else {
                const rankingItem = this.createRankingItem(player, rank, false);
                this.rankingsList.appendChild(rankingItem);
            }
        });
        
        // 如果当前玩家不在前20名，添加一个分隔线和当前玩家的条目
        if (!isCurrentPlayerInTop20 && playerIndex !== -1) {
            const separator = document.createElement('div');
            separator.className = 'ranking-item';
            separator.innerHTML = '<div colspan="4" style="text-align: center; grid-column: 1 / span 4;">...</div>';
            this.rankingsList.appendChild(separator);
            
            const currentPlayerItem = this.createRankingItem(
                this.currentPlayer, 
                this.currentPlayer.rank, 
                true
            );
            this.rankingsList.appendChild(currentPlayerItem);
        }
    }
    
    createRankingItem(player, rank, isCurrentPlayer) {
        const item = document.createElement('div');
        item.className = 'ranking-item';
        if (isCurrentPlayer) {
            item.classList.add('current-player');
        }
        
        // 排名
        const rankDiv = document.createElement('div');
        rankDiv.className = 'rank';
        if (rank <= 3) {
            rankDiv.classList.add(`rank-${rank}`);
        }
        rankDiv.textContent = rank;
        item.appendChild(rankDiv);
        
        // 玩家信息
        const playerInfo = document.createElement('div');
        playerInfo.className = 'player-info';
        
        const avatar = document.createElement('div');
        avatar.className = 'player-avatar';
        avatar.textContent = player.avatar;
        playerInfo.appendChild(avatar);
        
        const name = document.createElement('div');
        name.className = 'player-name';
        name.textContent = player.name;
        playerInfo.appendChild(name);
        
        item.appendChild(playerInfo);
        
        // 层级
        const level = document.createElement('div');
        level.className = 'level';
        level.textContent = `${player.level}层`;
        item.appendChild(level);
        
        // 奖励
        const reward = document.createElement('div');
        reward.className = 'reward';
        reward.textContent = player.reward;
        item.appendChild(reward);
        
        return item;
    }
    
    findCurrentPlayerPosition() {
        // 查找当前玩家在排名中的位置
        for (let i = 0; i < this.players.length; i++) {
            if (this.players[i].id === this.currentPlayer.id) {
                return i;
            }
            
            // 如果找到一个层级小于当前玩家的玩家，则将当前玩家插入到这个位置
            if (this.players[i].level < this.currentPlayer.level) {
                this.players.splice(i, 0, this.currentPlayer);
                return i;
            }
        }
        
        // 如果没有找到合适的位置，将当前玩家添加到末尾
        this.players.push(this.currentPlayer);
        return this.players.length - 1;
    }
    
    generateRandomPlayers(count) {
        const avatars = ['👨‍🌾', '👩‍🌾', '👨‍🔧', '👩‍🔧', '🧙‍♂️', '🧙‍♀️', '👨‍💼', '👩‍💼', '👸', '🤴', '🧝‍♂️', '🧝‍♀️'];
        const namePrefix = ['小', '大', '老', '阿', '天', '地', '风', '火', '水', '电', '光', '暗'];
        const nameSuffix = ['明', '强', '勇', '丽', '花', '叶', '雨', '风', '雪', '雷', '电', '火', '狐', '虎', '龙', '蛇'];
        
        const players = [];
        
        // 先将当前玩家添加到列表中
        players.push({
            id: 'player1',
            name: '农场主',
            avatar: '👨‍🌾',
            level: 15
        });
        
        // 随机生成其他玩家
        for (let i = 2; i <= count; i++) {
            const prefix = namePrefix[Math.floor(Math.random() * namePrefix.length)];
            const suffix = nameSuffix[Math.floor(Math.random() * nameSuffix.length)];
            const name = prefix + suffix;
            
            const avatar = avatars[Math.floor(Math.random() * avatars.length)];
            
            // 随机层级，让层级分布在5-25之间，确保有些玩家比当前玩家强，有些比当前玩家弱
            const level = Math.max(5, Math.floor(Math.random() * 25));
            
            players.push({
                id: `player${i}`,
                name,
                avatar,
                level
            });
        }
        
        return players;
    }
    
    startCountdown() {
        // 更新倒计时显示
        this.updateCountdown();
        
        // 每秒更新一次倒计时
        setInterval(() => {
            // 减少一秒
            this.countdownTime.seconds--;
            
            // 处理时间进位
            if (this.countdownTime.seconds < 0) {
                this.countdownTime.seconds = 59;
                this.countdownTime.minutes--;
                
                if (this.countdownTime.minutes < 0) {
                    this.countdownTime.minutes = 59;
                    this.countdownTime.hours--;
                    
                    if (this.countdownTime.hours < 0) {
                        // 当倒计时结束时，重置为24小时
                        this.countdownTime.hours = 23;
                        this.countdownTime.minutes = 59;
                        this.countdownTime.seconds = 59;
                        
                        // 模拟赛季结算，重新生成排名
                        this.simulateSeasonSettlement();
                    }
                }
            }
            
            // 更新显示
            this.updateCountdown();
        }, 1000);
    }
    
    updateCountdown() {
        // 格式化时间，确保显示两位数
        const hours = String(this.countdownTime.hours).padStart(2, '0');
        const minutes = String(this.countdownTime.minutes).padStart(2, '0');
        const seconds = String(this.countdownTime.seconds).padStart(2, '0');
        
        // 更新倒计时显示
        this.seasonCountdown.textContent = `${hours}:${minutes}:${seconds}`;
    }
    
    simulateSeasonSettlement() {
        // 模拟赛季结算，重新生成玩家数据
        this.players = this.generateRandomPlayers(30);
        
        // 随机调整当前玩家的层级（仅UI演示）
        this.currentPlayer.level = Math.max(5, Math.floor(Math.random() * 25));
        
        // 更新排行榜
        if (this.seasonPanel.classList.contains('active')) {
            this.renderRankings();
        }
    }
    
    startRankingSimulation() {
        // 模拟排名变化，每隔一段时间随机调整玩家层级
        setInterval(() => {
            // 随机选择1-3个玩家调整层级
            const numPlayersToChange = Math.floor(Math.random() * 3) + 1;
            
            for (let i = 0; i < numPlayersToChange; i++) {
                const playerIndex = Math.floor(Math.random() * this.players.length);
                const player = this.players[playerIndex];
                
                // 随机增加或减少层级（1-3层）
                const change = (Math.floor(Math.random() * 3) + 1) * (Math.random() < 0.6 ? 1 : -1);
                player.level = Math.max(1, player.level + change);
            }
            
            // 如果赛季面板正在显示，则更新排行榜
            if (this.seasonPanel.classList.contains('active')) {
                this.renderRankings();
            }
        }, 5000); // 每5秒变化一次
    }
}

// 初始化赛季系统
document.addEventListener('DOMContentLoaded', () => {
    const seasonSystem = new SeasonSystem();
}); 