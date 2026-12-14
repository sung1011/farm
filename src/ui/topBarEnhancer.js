/**
 * 方案 A：顶部雕花木梁 HUD 轻量微交互增强器
 * 保留温和的点击微粒反馈与可选木琴音效，绝不篡改内联 transform/background 或注入伪造提示框。
 */
class TopBarEnhancer {
  constructor() {
    this.soundEnabled = localStorage.getItem('topBarSounds') === 'true';
    this.animationsEnabled = localStorage.getItem('topBarAnimations') !== 'false';
    this.audioContext = null;
    this.init();
  }

  init() {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.enhanceTopBar());
    } else {
      this.enhanceTopBar();
    }

    const observer = new MutationObserver(() => {
      const topBar = document.querySelector('.top-bar');
      if (topBar && !topBar.dataset.enhanced) {
        this.enhanceTopBar();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    this.observer = observer;
  }

  enhanceTopBar() {
    const topBar = document.querySelector('.top-bar');
    if (!topBar || topBar.dataset.enhanced) return;
    topBar.dataset.enhanced = 'true';

    const avatar = topBar.querySelector('.player-avatar');
    if (avatar && this.animationsEnabled) {
      avatar.classList.add('avatar-breath');
    }

    const resources = topBar.querySelectorAll('.resource');
    resources.forEach((resource, index) => {
      resource.addEventListener('click', () => {
        if (this.soundEnabled) {
          this.playResourceSound(index);
        }
        if (this.animationsEnabled) {
          this.spawnWarmSparkles(resource, index);
        }
      });
    });
  }

  spawnWarmSparkles(element, resourceType = 0) {
    const rect = element.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const palette = ['#FFE082', '#9AE66E', '#FFD54F'];
    const color = palette[resourceType % palette.length];

    for (let i = 0; i < 5; i++) {
      const dot = document.createElement('div');
      const angle = (Math.PI * 2 * i) / 5 + Math.random() * 0.4;
      const dist = 16 + Math.random() * 14;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist - 6;

      dot.style.cssText = `
        position: fixed;
        left: ${cx}px;
        top: ${cy}px;
        width: 5px;
        height: 5px;
        border-radius: 50%;
        background: ${color};
        box-shadow: 0 0 6px ${color};
        pointer-events: none;
        z-index: 9999;
        transition: transform 0.48s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.48s ease;
      `;
      document.body.appendChild(dot);

      requestAnimationFrame(() => {
        dot.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(0.3)`;
        dot.style.opacity = '0';
      });

      setTimeout(() => dot.remove(), 500);
    }
  }

  ensureAudioContext() {
    if (!this.soundEnabled) return null;
    if (!this.audioContext) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        try {
          this.audioContext = new Ctx();
        } catch (_e) {
          this.soundEnabled = false;
        }
      }
    }
    return this.audioContext;
  }

  playResourceSound(resourceType = 0) {
    const ctx = this.ensureAudioContext();
    if (!ctx) return;
    try {
      const freqs = [523.25, 659.25, 783.99];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(freqs[resourceType % freqs.length], ctx.currentTime);
      gain.gain.setValueAtTime(0.035, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.12);
    } catch (_e) {
      // 忽略音频限制
    }
  }

  toggleSound() {
    this.soundEnabled = !this.soundEnabled;
    localStorage.setItem('topBarSounds', this.soundEnabled.toString());
  }

  toggleAnimations() {
    this.animationsEnabled = !this.animationsEnabled;
    localStorage.setItem('topBarAnimations', this.animationsEnabled.toString());
  }

  destroy() {
    if (this.observer) {
      this.observer.disconnect();
    }
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }
}

window.topBarEnhancer = new TopBarEnhancer();
