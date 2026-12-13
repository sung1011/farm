/**
 * 顶部信息栏增强功能
 * 提供丰富的交互体验和动画效果
 */

class TopBarEnhancer {
    constructor() {
        this.soundEnabled = localStorage.getItem('topBarSounds') !== 'false';
        this.animationsEnabled = localStorage.getItem('topBarAnimations') !== 'false';
        this.particles = [];
        this.lastFrameTime = 0;
        this.isAnimating = false;
        
        this.init();
    }

    /**
     * 初始化增强功能
     */
    init() {
        this.bindEvents();
        this.createParticleSystem();
        this.createAudioContext();
        this.initializePerformanceMonitor();
        console.log('TopBarEnhancer: 增强功能已初始化');
    }

    /**
     * 绑定事件监听器
     */
    bindEvents() {
        document.addEventListener('DOMContentLoaded', () => {
            this.enhanceTopBar();
        });

        // 监听顶部栏重新渲染
        this.observeTopBarChanges();
    }

    /**
     * 观察顶部栏变化
     */
    observeTopBarChanges() {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'childList') {
                    const topBar = document.querySelector('.top-bar');
                    if (topBar && !topBar.dataset.enhanced) {
                        this.enhanceTopBar();
                    }
                }
            });
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    /**
     * 增强顶部信息栏
     */
    enhanceTopBar() {
        const topBar = document.querySelector('.top-bar');
        if (!topBar || topBar.dataset.enhanced) return;

        // 标记为已增强
        topBar.dataset.enhanced = 'true';

        this.enhancePlayerInfo(topBar);
        this.enhanceResources(topBar);
        this.addMouseTracking(topBar);
        this.addBreathingEffect(topBar);
        
        console.log('TopBarEnhancer: 顶部信息栏增强完成');
    }

    /**
     * 增强农场主信息
     */
    enhancePlayerInfo(topBar) {
        const playerInfo = topBar.querySelector('.player-info');
        const avatar = topBar.querySelector('.player-avatar');
        
        if (!playerInfo || !avatar) return;

        // 添加长按效果
        let longPressTimer;
        let isLongPress = false;

        playerInfo.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return; // 只处理左键
            
            longPressTimer = setTimeout(() => {
                isLongPress = true;
                this.showPlayerTooltip(playerInfo);
                this.triggerHapticFeedback();
            }, 500);
        });

        playerInfo.addEventListener('mouseup', () => {
            clearTimeout(longPressTimer);
            if (!isLongPress) {
                this.playClickSound();
                this.createClickParticles(playerInfo);
            }
            isLongPress = false;
        });

        playerInfo.addEventListener('mouseleave', () => {
            clearTimeout(longPressTimer);
            isLongPress = false;
            this.hidePlayerTooltip();
        });

        // 添加3D倾斜效果
        this.add3DTiltEffect(avatar);
    }

    /**
     * 增强资源显示
     */
    enhanceResources(topBar) {
        const resources = topBar.querySelectorAll('.resource');
        
        resources.forEach((resource, index) => {
            // 添加悬停动画
            resource.addEventListener('mouseenter', (e) => {
                if (!this.animationsEnabled) return;
                
                e.target.style.transform = 'translateY(-3px) scale(1.05)';
                e.target.style.transition = 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)';
                
                // 添加光泽效果
                this.addShineEffect(e.target);
            });

            resource.addEventListener('mouseleave', (e) => {
                e.target.style.transform = 'translateY(0) scale(1)';
                this.removeShineEffect(e.target);
            });

            // 添加点击反馈
            resource.addEventListener('click', (e) => {
                this.playResourceSound(index);
                this.createResourceParticles(e.target, index);
                
                // 添加点击动画
                if (this.animationsEnabled) {
                    e.target.classList.add('animate__pulse');
                    setTimeout(() => {
                        e.target.classList.remove('animate__pulse');
                    }, 600);
                }
            });

            // 添加双击效果
            let clickCount = 0;
            resource.addEventListener('click', () => {
                clickCount++;
                setTimeout(() => {
                    if (clickCount === 2) {
                        this.triggerResourceBoost(resource, index);
                    }
                    clickCount = 0;
                }, 300);
            });
        });
    }

    /**
     * 添加鼠标追踪效果
     */
    addMouseTracking(topBar) {
        topBar.addEventListener('mousemove', (e) => {
            if (!this.animationsEnabled) return;
            
            const rect = topBar.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            // 创建跟随鼠标的光点
            this.createMouseTrail(x, y);
        });
    }

    /**
     * 添加呼吸动画效果
     */
    addBreathingEffect(topBar) {
        const avatar = topBar.querySelector('.player-avatar');
        if (avatar && this.animationsEnabled) {
            avatar.classList.add('avatar-breath');
        }
        
        // 为整个顶部栏添加渐变动画
        if (this.animationsEnabled) {
            topBar.classList.add('top-bar-gradient');
        }
    }

    /**
     * 添加3D倾斜效果
     */
    add3DTiltEffect(element) {
        element.addEventListener('mousemove', (e) => {
            if (!this.animationsEnabled) return;
            
            const rect = element.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            
            const rotateX = (y - centerY) / centerY * 10;
            const rotateY = (centerX - x) / centerX * 10;
            
            element.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.1)`;
        });
        
        element.addEventListener('mouseleave', () => {
            element.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)';
        });
    }

    /**
     * 显示玩家提示框
     */
    showPlayerTooltip(playerInfo) {
        const tooltip = document.createElement('div');
        tooltip.className = 'ghibli-tooltip player-tooltip';
        tooltip.innerHTML = `
            <div class="tooltip-content">
                <h4>🌱 农场主信息</h4>
                <p>等级: <span class="highlight">初级农夫</span></p>
                <p>经验: <span class="highlight">125/200</span></p>
                <p>技能点: <span class="highlight">3</span></p>
                <small>点击查看详细信息</small>
            </div>
        `;
        
        document.body.appendChild(tooltip);
        
        // 定位提示框
        const rect = playerInfo.getBoundingClientRect();
        tooltip.style.position = 'fixed';
        tooltip.style.top = `${rect.bottom + 8}px`;
        tooltip.style.left = `${rect.left}px`;
        tooltip.style.zIndex = '10000';
        
        // 添加出现动画
        setTimeout(() => {
            tooltip.classList.add('show');
        }, 10);
    }

    /**
     * 隐藏玩家提示框
     */
    hidePlayerTooltip() {
        const tooltip = document.querySelector('.player-tooltip');
        if (tooltip) {
            tooltip.classList.add('hide');
            setTimeout(() => {
                tooltip.remove();
            }, 200);
        }
    }

    /**
     * 添加光泽效果
     */
    addShineEffect(element) {
        const shine = document.createElement('div');
        shine.className = 'shine-effect';
        element.style.position = 'relative';
        element.appendChild(shine);
        
        // 触发光泽动画
        setTimeout(() => {
            shine.style.transform = 'translateX(100%)';
        }, 10);
    }

    /**
     * 移除光泽效果
     */
    removeShineEffect(element) {
        const shine = element.querySelector('.shine-effect');
        if (shine) {
            shine.remove();
        }
    }

    /**
     * 创建点击粒子效果
     */
    createClickParticles(element) {
        if (!this.animationsEnabled) return;
        
        const rect = element.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        
        // 创建多个粒子
        for (let i = 0; i < 8; i++) {
            this.createParticle(centerX, centerY, 'click');
        }
    }

    /**
     * 创建资源粒子效果
     */
    createResourceParticles(element, resourceType) {
        if (!this.animationsEnabled) return;
        
        const rect = element.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        
        const colors = ['#6A8D73', '#AEC3B0', '#E8C07D'];
        const color = colors[resourceType % colors.length];
        
        for (let i = 0; i < 6; i++) {
            this.createParticle(centerX, centerY, 'resource', color);
        }
    }

    /**
     * 创建鼠标轨迹
     */
    createMouseTrail(x, y) {
        if (this.particles.length > 20) return; // 限制粒子数量
        
        const trail = document.createElement('div');
        trail.className = 'mouse-trail';
        trail.style.left = `${x}px`;
        trail.style.top = `${y}px`;
        
        const topBar = document.querySelector('.top-bar');
        if (topBar) {
            topBar.appendChild(trail);
            
            setTimeout(() => {
                trail.remove();
            }, 1000);
        }
    }

    /**
     * 创建粒子系统
     */
    createParticleSystem() {
        // 创建粒子容器
        const container = document.createElement('div');
        container.id = 'top-bar-particles';
        container.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            z-index: 9999;
        `;
        document.body.appendChild(container);
    }

    /**
     * 创建单个粒子
     */
    createParticle(x, y, type = 'default', color = '#6A8D73') {
        const particle = document.createElement('div');
        particle.className = `particle particle-${type}`;
        particle.style.cssText = `
            position: fixed;
            left: ${x}px;
            top: ${y}px;
            width: 4px;
            height: 4px;
            background: ${color};
            border-radius: 50%;
            pointer-events: none;
            z-index: 10000;
        `;
        
        document.body.appendChild(particle);
        
        // 粒子动画
        const angle = Math.random() * Math.PI * 2;
        const velocity = 2 + Math.random() * 3;
        const life = 1000 + Math.random() * 500;
        
        const vx = Math.cos(angle) * velocity;
        const vy = Math.sin(angle) * velocity - 2; // 向上的偏移
        
        let currentX = x;
        let currentY = y;
        let opacity = 1;
        
        const animate = () => {
            currentX += vx;
            currentY += vy;
            opacity -= 0.02;
            
            particle.style.left = `${currentX}px`;
            particle.style.top = `${currentY}px`;
            particle.style.opacity = opacity;
            
            if (opacity > 0) {
                requestAnimationFrame(animate);
            } else {
                particle.remove();
            }
        };
        
        requestAnimationFrame(animate);
    }

    /**
     * 创建音频上下文
     */
    createAudioContext() {
        if (!this.soundEnabled) return;
        
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.warn('TopBarEnhancer: 无法创建音频上下文');
            this.soundEnabled = false;
        }
    }

    /**
     * 播放点击声音
     */
    playClickSound() {
        if (!this.soundEnabled || !this.audioContext) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        oscillator.frequency.setValueAtTime(800, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(400, this.audioContext.currentTime + 0.1);
        
        gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.1);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.1);
    }

    /**
     * 播放资源声音
     */
    playResourceSound(resourceType) {
        if (!this.soundEnabled || !this.audioContext) return;
        
        const frequencies = [600, 750, 900]; // 不同资源的音频频率
        const frequency = frequencies[resourceType % frequencies.length];
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
        gainNode.gain.setValueAtTime(0.05, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.15);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.15);
    }

    /**
     * 触发触觉反馈
     */
    triggerHapticFeedback() {
        if ('vibrate' in navigator) {
            navigator.vibrate(50);
        }
    }

    /**
     * 触发资源提升效果
     */
    triggerResourceBoost(resource, index) {
        if (!this.animationsEnabled) return;
        
        // 添加提升动画
        resource.classList.add('animate__bounceIn');
        resource.style.background = 'linear-gradient(45deg, #FFD700, #FFA500)';
        
        // 创建提升粒子
        for (let i = 0; i < 12; i++) {
            const rect = resource.getBoundingClientRect();
            this.createParticle(
                rect.left + rect.width / 2,
                rect.top + rect.height / 2,
                'boost',
                '#FFD700'
            );
        }
        
        setTimeout(() => {
            resource.classList.remove('animate__bounceIn');
            resource.style.background = '';
        }, 1000);
        
        console.log(`TopBarEnhancer: 资源 ${index} 获得提升效果`);
    }

    /**
     * 初始化性能监控
     */
    initializePerformanceMonitor() {
        let frameCount = 0;
        let lastTime = performance.now();
        
        const monitor = () => {
            const currentTime = performance.now();
            frameCount++;
            
            if (currentTime - lastTime >= 1000) {
                const fps = Math.round(frameCount * 1000 / (currentTime - lastTime));
                
                // 如果FPS过低，禁用动画
                if (fps < 30 && this.animationsEnabled) {
                    console.warn('TopBarEnhancer: FPS过低，禁用动画以提升性能');
                    this.animationsEnabled = false;
                }
                
                frameCount = 0;
                lastTime = currentTime;
            }
            
            requestAnimationFrame(monitor);
        };
        
        requestAnimationFrame(monitor);
    }

    /**
     * 切换声音开关
     */
    toggleSound() {
        this.soundEnabled = !this.soundEnabled;
        localStorage.setItem('topBarSounds', this.soundEnabled.toString());
        console.log(`TopBarEnhancer: 声音${this.soundEnabled ? '已开启' : '已关闭'}`);
    }

    /**
     * 切换动画开关
     */
    toggleAnimations() {
        this.animationsEnabled = !this.animationsEnabled;
        localStorage.setItem('topBarAnimations', this.animationsEnabled.toString());
        console.log(`TopBarEnhancer: 动画${this.animationsEnabled ? '已开启' : '已关闭'}`);
    }

    /**
     * 销毁增强功能
     */
    destroy() {
        // 清理粒子容器
        const container = document.getElementById('top-bar-particles');
        if (container) {
            container.remove();
        }
        
        // 关闭音频上下文
        if (this.audioContext) {
            this.audioContext.close();
        }
        
        console.log('TopBarEnhancer: 增强功能已销毁');
    }
}

// 创建全局实例
window.topBarEnhancer = new TopBarEnhancer();

// 导出供其他模块使用
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TopBarEnhancer;
}
