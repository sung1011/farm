import { EventSystem } from '../systems/EventSystem';
import { MessageType } from '../constants/UIConstants';

/**
 * 消息管理器
 * 以吉卜力绘本风轻量化顶部浮动笺条展示实时反馈，不遮挡操作区
 */
export class MessageManager {
  private eventSystem: EventSystem;
  private messagesContainer: HTMLElement | null = null;
  private messages: { id: string; type: MessageType; content: string; timestamp: number }[] = [];

  constructor(eventSystem: EventSystem) {
    this.eventSystem = eventSystem;

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        this.initializeDOM();
      });
    } else {
      this.initializeDOM();
    }

    this.setupEventListeners();
  }

  private initializeDOM(): void {
    let existing = document.getElementById('messagesContainer');
    if (existing) {
      existing.innerHTML = '';
      this.messagesContainer = existing;
    } else {
      this.messagesContainer = document.createElement('div');
      this.messagesContainer.className = 'messages-container';
      this.messagesContainer.id = 'messagesContainer';
      document.body.appendChild(this.messagesContainer);
    }

    if (!document.getElementById('ghibli-toast-styles')) {
      const style = document.createElement('style');
      style.id = 'ghibli-toast-styles';
      style.textContent = `
        .messages-container {
          position: fixed;
          top: 6px;
          left: 50%;
          transform: translateX(-50%);
          width: auto;
          max-width: min(336px, calc(100vw - 24px));
          z-index: 12000;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 5px;
          pointer-events: none;
        }

        .ghibli-toast-item {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          max-width: 100%;
          padding: 4px 12px;
          border-radius: 999px;
          background: linear-gradient(180deg, #FBF0D9 0%, #E5CB9E 100%);
          border: 1.8px solid #5D381B;
          border-bottom-width: 2.8px;
          box-shadow: 0 4px 12px rgba(20, 12, 4, 0.38);
          font-size: 11px;
          line-height: 1.25;
          font-weight: 800;
          color: #3E230E;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          animation: ghibliToastIn 0.2s cubic-bezier(0.32, 0.72, 0, 1);
          transition: opacity 0.22s ease, transform 0.22s ease;
        }

        .ghibli-toast-item.toast-success {
          border-color: #3F6E1D;
          background: linear-gradient(180deg, #F7FCEB 0%, #DFEEC5 100%);
          color: #2D5412;
        }

        .ghibli-toast-item.toast-warning {
          border-color: #9A6112;
          background: linear-gradient(180deg, #FFF8DF 0%, #F5DFA0 100%);
          color: #5C3608;
        }

        .ghibli-toast-item.toast-error {
          border-color: #8F2B1C;
          background: linear-gradient(180deg, #FFF1EC 0%, #F4CBBF 100%);
          color: #782012;
        }

        .ghibli-toast-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #5E9E34;
          flex-shrink: 0;
        }

        .toast-warning .ghibli-toast-dot { background: #D9921E; }
        .toast-error .ghibli-toast-dot { background: #D14A36; }

        @keyframes ghibliToastIn {
          from { opacity: 0; transform: translateY(-8px) scale(0.96); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `;
      document.head.appendChild(style);
    }
  }

  private setupEventListeners(): void {
    this.eventSystem.on('message:show', (data: { type: string; content: string }) => {
      if (!data || !data.content) return;
      let messageType = MessageType.INFO;
      if (data.type === 'success') messageType = MessageType.SUCCESS;
      else if (data.type === 'warning') messageType = MessageType.WARNING;
      else if (data.type === 'error') messageType = MessageType.ERROR;
      this.showMessage(messageType, data.content);
    });

    this.eventSystem.on('action:failed', (data: any) => {
      this.showMessage(MessageType.ERROR, data?.message || '操作失败');
    });

    this.eventSystem.on('farm:levelup', (data: any) => {
      this.showMessage(MessageType.SUCCESS, `晨曦果园已升级至 Lv.${data.level}！`);
    });
  }

  public showMessage(type: MessageType, content: string): void {
    if (!this.messagesContainer) return;

    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const toast = document.createElement('div');
    toast.className = `ghibli-toast-item toast-${type}`;
    toast.id = `message-${id}`;
    toast.innerHTML = `<span class="ghibli-toast-dot"></span><span style="overflow:hidden;text-overflow:ellipsis;">${content}</span>`;

    this.messagesContainer.appendChild(toast);
    this.messages.push({ id, type, content, timestamp: Date.now() });

    // 同时仅保留最新 1 条单行精简浮条，绝不下延遮挡天象胶囊或新手目标栏
    while (this.messagesContainer.children.length > 1) {
      this.messagesContainer.firstElementChild?.remove();
    }

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-6px)';
      setTimeout(() => {
        toast.remove();
      }, 260);
    }, 2400);

    if (this.messages.length > 30) {
      this.messages.shift();
    }

    this.eventSystem.emit('message:new', { type, content });
  }

  public clearAllMessages(): void {
    if (!this.messagesContainer) return;
    this.messagesContainer.innerHTML = '';
    this.messages = [];
    this.eventSystem.emit('message:clear', null);
  }
}