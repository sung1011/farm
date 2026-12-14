/**
 * 方案 A：底部五连雕花木牌导航栏轻量微交互增强器
 * 提供温和星屑粒子与触觉反馈，绝不覆盖 .nav-btn-farm / .active 的 CSS 立体位移，也不注入生硬长按文字。
 */
class BottomNavEnhancer {
  constructor() {
    this.isInitialized = false;
    this.observeForChanges();
  }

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

  enhanceNavButtons(container = document) {
    if (!container.querySelectorAll) return;
    const navButtons = container.querySelectorAll('.nav-btn');
    navButtons.forEach((button) => {
      if (!button.dataset.enhanced) {
        this.enhanceButton(button);
        button.dataset.enhanced = 'true';
      }
    });
  }

  enhanceButton(button) {
    button.addEventListener('click', (e) => {
      this.createParticles(e.currentTarget);
      if ('vibrate' in navigator) {
        try {
          navigator.vibrate(15);
        } catch (_err) {
          // 忽略部分浏览器振动权限限制
        }
      }
    });
  }

  createParticles(button) {
    const rect = button.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + 14;

    for (let i = 0; i < 5; i++) {
      const particle = document.createElement('div');
      const angle = -Math.PI * 0.85 + (Math.PI * 0.7 * i) / 4;
      const dist = 16 + Math.random() * 14;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist;

      particle.style.cssText = `
        position: fixed;
        left: ${cx}px;
        top: ${cy}px;
        width: 5px;
        height: 5px;
        border-radius: 50%;
        background: #FFE58F;
        box-shadow: 0 0 6px rgba(255, 218, 102, 0.85);
        pointer-events: none;
        z-index: 1200;
        transition: transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.42s ease;
      `;
      document.body.appendChild(particle);

      requestAnimationFrame(() => {
        particle.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(0.25)`;
        particle.style.opacity = '0';
      });

      setTimeout(() => particle.remove(), 450);
    }
  }

  init() {
    if (this.isInitialized) return;
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.enhanceNavButtons());
    } else {
      this.enhanceNavButtons();
    }
    this.isInitialized = true;
  }
}

const navEnhancer = new BottomNavEnhancer();
navEnhancer.init();
window.BottomNavEnhancer = BottomNavEnhancer;
