/**
 * 底部导航栏增强功能
 * 提供额外的动画效果和交互体验
 */

class BottomNavEnhancer {
  constructor() {
    this.isInitialized = false;
    this.observeForChanges();
  }

  /**
   * 观察DOM变化，自动增强新的导航按钮
   */
  observeForChanges() {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              this.enhanceNavButtons(node);
            }
          });
        }
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  /**
   * 增强导航按钮
   */
  enhanceNavButtons(container = document) {
    const navButtons = container.querySelectorAll('.nav-btn');
    
    navButtons.forEach(button => {
      if (!button.dataset.enhanced) {
        this.enhanceButton(button);
        button.dataset.enhanced = 'true';
      }
    });
  }

  /**
   * 增强单个按钮
   */
  enhanceButton(button) {
    // 添加长按效果
    this.addLongPressEffect(button);
    
    // 添加粒子效果
    this.addParticleEffect(button);
    
    // 添加声音反馈（如果支持）
    this.addAudioFeedback(button);
    
    // 添加触觉反馈增强
    this.enhanceHapticFeedback(button);
    
    // 添加鼠标追踪效果
    this.addMouseTrackingEffect(button);
  }

  /**
   * 添加长按效果
   */
  addLongPressEffect(button) {
    let pressTimer;
    
    const startPress = () => {
      pressTimer = setTimeout(() => {
        button.classList.add('long-press');
        this.showButtonTooltip(button);
        
        // 添加长按震动反馈
        if ('vibrate' in navigator) {
          navigator.vibrate([50, 50, 50]);
        }
      }, 500);
    };
    
    const endPress = () => {
      clearTimeout(pressTimer);
      button.classList.remove('long-press');
      this.hideButtonTooltip(button);
    };
    
    button.addEventListener('mousedown', startPress);
    button.addEventListener('touchstart', startPress);
    button.addEventListener('mouseup', endPress);
    button.addEventListener('mouseleave', endPress);
    button.addEventListener('touchend', endPress);
  }

  /**
   * 显示按钮提示
   */
  showButtonTooltip(button) {
    const tooltip = document.createElement('div');
    tooltip.className = 'nav-tooltip';
    tooltip.textContent = `长按${button.querySelector('span').textContent}`;
    
    button.appendChild(tooltip);
    
    setTimeout(() => {
      tooltip.classList.add('show');
    }, 10);
  }

  /**
   * 隐藏按钮提示
   */
  hideButtonTooltip(button) {
    const tooltip = button.querySelector('.nav-tooltip');
    if (tooltip) {
      tooltip.classList.remove('show');
      setTimeout(() => {
        tooltip.remove();
      }, 300);
    }
  }

  /**
   * 添加粒子效果
   */
  addParticleEffect(button) {
    button.addEventListener('click', (e) => {
      this.createParticles(e.currentTarget);
    });
  }

  /**
   * 创建粒子
   */
  createParticles(button) {
    const rect = button.getBoundingClientRect();
    const particles = [];
    
    for (let i = 0; i < 6; i++) {
      const particle = document.createElement('div');
      particle.className = 'nav-particle';
      
      const angle = (Math.PI * 2 * i) / 6;
      const velocity = 2 + Math.random() * 2;
      
      particle.style.left = rect.left + rect.width / 2 + 'px';
      particle.style.top = rect.top + rect.height / 2 + 'px';
      
      document.body.appendChild(particle);
      particles.push(particle);
      
      // 动画粒子
      this.animateParticle(particle, angle, velocity);
    }
  }

  /**
   * 动画粒子
   */
  animateParticle(particle, angle, velocity) {
    let distance = 0;
    const maxDistance = 50;
    
    const animate = () => {
      distance += velocity;
      
      const x = Math.cos(angle) * distance;
      const y = Math.sin(angle) * distance;
      
      particle.style.transform = `translate(${x}px, ${y}px) scale(${1 - distance / maxDistance})`;
      particle.style.opacity = 1 - distance / maxDistance;
      
      if (distance < maxDistance) {
        requestAnimationFrame(animate);
      } else {
        particle.remove();
      }
    };
    
    requestAnimationFrame(animate);
  }

  /**
   * 添加声音反馈
   */
  addAudioFeedback(button) {
    // 创建音频上下文（如果支持）
    if (typeof AudioContext !== 'undefined' || typeof webkitAudioContext !== 'undefined') {
      button.addEventListener('click', () => {
        this.playClickSound();
      });
    }
  }

  /**
   * 播放点击声音
   */
  playClickSound() {
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(400, audioContext.currentTime + 0.1);
      
      gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.1);
    } catch (e) {
      // 静默处理音频错误
    }
  }

  /**
   * 增强触觉反馈
   */
  enhanceHapticFeedback(button) {
    button.addEventListener('click', () => {
      if ('vibrate' in navigator) {
        const page = button.getAttribute('data-page');
        
        // 不同页面不同震动模式
        const vibrationPatterns = {
          'seed': [30],
          'pet': [20, 20, 20],
          'farm': [50],
          'rescue': [30, 10, 30],
          'talent': [10, 10, 10, 10, 10]
        };
        
        navigator.vibrate(vibrationPatterns[page] || [20]);
      }
    });
  }

  /**
   * 添加鼠标追踪效果
   */
  addMouseTrackingEffect(button) {
    button.addEventListener('mousemove', (e) => {
      const rect = button.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      
      const deltaX = (x - centerX) / centerX;
      const deltaY = (y - centerY) / centerY;
      
      button.style.transform = `perspective(100px) rotateY(${deltaX * 5}deg) rotateX(${-deltaY * 5}deg)`;
    });
    
    button.addEventListener('mouseleave', () => {
      button.style.transform = '';
    });
  }

  /**
   * 初始化增强功能
   */
  init() {
    if (this.isInitialized) return;
    
    // 等待DOM加载完成
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        this.enhanceNavButtons();
      });
    } else {
      this.enhanceNavButtons();
    }
    
    this.isInitialized = true;
  }
}

// 自动初始化
const navEnhancer = new BottomNavEnhancer();
navEnhancer.init();

// 导出供其他模块使用
window.BottomNavEnhancer = BottomNavEnhancer;
