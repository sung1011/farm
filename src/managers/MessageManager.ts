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
          top: calc(var(--topbar-height, 58px) + 8px);
          left: 50%;
          transform: translateX(-50%);
          width: auto;
          max-width: min(380px, calc(100vw - 24px));
          z-index: 2400;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          pointer-events: none;
        }

        .ghibli-toast-item {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 7px 14px;
          border-radius: 999px;
          background: rgba(252, 249, 242, 0.96);
          border: 1.5px solid #B7A489;
          box-shadow: 0 6px 18px rgba(58, 45, 34, 0.18);
          font-size: 12px;
          font-weight: 700;
          color: #4A3C33;
          animation: ghibliToastIn 0.24s cubic-bezier(0.32, 0.72, 0, 1);
          transition: opacity 0.25s ease, transform 0.25s ease;
        }

        .ghibli-toast-item.toast-success {
          border-color: #679A73;
          background: rgba(244, 250, 243, 0.96);
          color: #365C3F;
        }

        .ghibli-toast-item.toast-warning {
          border-color: #D8A24A;
          background: rgba(255, 249, 235, 0.96);
          color: #7A5112;
        }

        .ghibli-toast-item.toast-error {
          border-color: #D16B58;
          background: rgba(253, 243, 240, 0.96);
          color: #873223;
        }

        .ghibli-toast-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #5E8C6A;
          flex-shrink: 0;
        }

        .toast-warning .ghibli-toast-dot { background: #D8A24A; }
        .toast-error .ghibli-toast-dot { background: #D16B58; }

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
    toast.innerHTML = `<span class="ghibli-toast-dot"></span><span>${content}</span>`;

    this.messagesContainer.appendChild(toast);
    this.messages.push({ id, type, content, timestamp: Date.now() });

    // 最多同时展示 2 条浮动笺条，保持画面清爽
    while (this.messagesContainer.children.length > 2) {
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