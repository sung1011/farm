import { EventSystem } from '../systems/EventSystem';
import { UIConfig, MessageType } from '../constants/UIConstants';
import { GameEvents } from '../constants/EventConstants';

/**
 * 消息管理器
 * 负责显示游戏中的各种消息通知
 */
export class MessageManager {
  private eventSystem: EventSystem;
  private messagesContainer: HTMLElement | null = null;
  private messages: { id: string; type: MessageType; content: string; timestamp: number }[] = [];

  /**
   * 构造函数
   * @param eventSystem 事件系统
   */
  constructor(eventSystem: EventSystem) {
    this.eventSystem = eventSystem;

    // 在document加载完成后初始化DOM
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        this.initializeDOM();
      });
    } else {
      this.initializeDOM();
    }

    // 设置事件监听器
    this.setupEventListeners();
  }

  /**
   * 初始化DOM元素
   */
  private initializeDOM(): void {
    // 创建消息容器
    this.messagesContainer = document.createElement('div');
    this.messagesContainer.className = 'messages-container';
    this.messagesContainer.id = 'messagesContainer';
    document.body.appendChild(this.messagesContainer);

    // 添加样式
    const style = document.createElement('style');
    style.textContent = `
      .messages-container {
        position: fixed;
        bottom: 60px; /* 留出底部导航栏的空间 */
        left: 50%;
        transform: translateX(-50%);
        width: 90%;
        max-width: 400px;
        max-height: 300px;
        overflow-y: auto;
        z-index: ${UIConfig.Z_INDEX.MESSAGES};
        display: flex;
        flex-direction: column-reverse; /* 新消息显示在底部 */
        gap: 8px;
        background-color: rgba(255, 255, 255, 0.9);
        border-radius: 8px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
        padding: 12px;
        display: none; /* 默认隐藏 */
      }

      .messages-container.visible {
        display: flex;
      }

      .messages-container .empty-message {
        text-align: center;
        padding: 20px;
        color: #666;
        font-style: italic;
      }

      .message {
        padding: 10px;
        border-radius: 8px;
        animation: messageEnter 0.3s;
        display: flex;
        align-items: center;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        margin-bottom: 8px;
      }

      .message-icon {
        margin-right: 8px;
        font-size: 1.2em;
      }

      .message-content {
        flex: 1;
      }

      .message-info {
        background-color: ${UIConfig.COLORS.INFO};
        color: white;
      }

      .message-success {
        background-color: ${UIConfig.COLORS.SUCCESS};
        color: white;
      }

      .message-warning {
        background-color: ${UIConfig.COLORS.WARNING};
        color: #333;
      }

      .message-error {
        background-color: ${UIConfig.COLORS.DANGER};
        color: white;
      }

      .message-clear-btn {
        text-align: center;
        margin-top: 10px;
        padding: 8px;
        background-color: #e0e0e0;
        border-radius: 4px;
        cursor: pointer;
        font-weight: bold;
      }

      .message-clear-btn:hover {
        background-color: #d0d0d0;
      }

      @keyframes messageEnter {
        from { opacity: 0; transform: translateY(20px); }
        to { opacity: 1; transform: translateY(0); }
      }
    `;
    document.head.appendChild(style);

    // 添加清除按钮
    const clearButton = document.createElement('div');
    clearButton.className = 'message-clear-btn';
    clearButton.textContent = '清除所有消息';
    clearButton.addEventListener('click', () => this.clearAllMessages());
    this.messagesContainer.appendChild(clearButton);

    // 添加空消息提示
    this.updateEmptyMessageIndicator();
  }

  /**
   * 更新空消息提示
   */
  private updateEmptyMessageIndicator(): void {
    if (!this.messagesContainer) return;

    // 移除旧的空消息提示
    const oldEmptyIndicator = this.messagesContainer.querySelector('.empty-message');
    if (oldEmptyIndicator) {
      oldEmptyIndicator.remove();
    }

    // 如果没有消息，则显示空消息提示
    if (this.messages.length === 0) {
      const emptyMessage = document.createElement('div');
      emptyMessage.className = 'empty-message';
      emptyMessage.textContent = '暂无消息';

      // 将空消息提示添加到容器中，但位于清除按钮之前
      const clearButton = this.messagesContainer.querySelector('.message-clear-btn');
      if (clearButton) {
        this.messagesContainer.insertBefore(emptyMessage, clearButton);
      } else {
        this.messagesContainer.appendChild(emptyMessage);
      }
    }
  }

  /**
   * 设置事件监听器
   */
  private setupEventListeners(): void {
    // 监听显示消息事件
    this.eventSystem.on('message:show', (data: { type: string, content: string }) => {
      if (data && data.content) {
        let messageType: MessageType;

        switch (data.type) {
          case 'success':
            messageType = MessageType.SUCCESS;
            break;
          case 'warning':
            messageType = MessageType.WARNING;
            break;
          case 'error':
            messageType = MessageType.ERROR;
            break;
          case 'info':
          default:
            messageType = MessageType.INFO;
            break;
        }

        this.showMessage(messageType, data.content);

        // 添加漂字效果
        this.showFloatingMessage(messageType, data.content);
      }
    });

    // 监听资源变化事件
    this.eventSystem.on(GameEvents.RESOURCE_UPDATED, (data: any) => {
      if (data.type === 'increase' && data.amount > 0) {
        this.showMessage(MessageType.SUCCESS, `获得 ${data.amount} ${this.getResourceName(data.resource)}`);
        // 添加漂字效果
        this.showFloatingMessage(MessageType.SUCCESS, `+${data.amount} ${this.getResourceName(data.resource)}`);
      } else if (data.type === 'decrease' && data.amount > 0) {
        this.showMessage(MessageType.INFO, `消耗 ${data.amount} ${this.getResourceName(data.resource)}`);
        // 添加漂字效果
        this.showFloatingMessage(MessageType.INFO, `-${data.amount} ${this.getResourceName(data.resource)}`);
      }
    });

    // 监听收获事件
    this.eventSystem.on(GameEvents.CROP_HARVESTED, (data: any) => {
      this.showMessage(MessageType.SUCCESS, `收获了${data.cropName || '作物'}`);
      // 添加漂字效果
      this.showFloatingMessage(MessageType.SUCCESS, `收获 ${data.cropName || '作物'}`);
    });

    // 监听操作失败事件
    this.eventSystem.on('action:failed', (data: any) => {
      this.showMessage(MessageType.ERROR, data.message || '操作失败');
      // 添加漂字效果
      this.showFloatingMessage(MessageType.ERROR, data.message || '操作失败');
    });

    // 监听农场升级事件
    this.eventSystem.on('farm:levelup', (data: any) => {
      this.showMessage(MessageType.SUCCESS, `农场等级提升到 ${data.level}`);
      // 添加漂字效果
      this.showFloatingMessage(MessageType.SUCCESS, `农场等级 ${data.level}`);
    });

    // 监听宠物事件
    this.eventSystem.on('pet:action', (data: any) => {
      this.showMessage(MessageType.INFO, `${data.petName}: ${data.message}`);
      // 添加漂字效果
      this.showFloatingMessage(MessageType.INFO, `${data.petName}: ${data.message}`);
    });

    // 监听种子获取事件
    this.eventSystem.on(GameEvents.SEED_OBTAINED, (data: any) => {
      this.showMessage(MessageType.SUCCESS, `获得种子: ${data.seedName || '新种子'}`);
      // 添加漂字效果
      this.showFloatingMessage(MessageType.SUCCESS, `获得种子: ${data.seedName || '新种子'}`);
    });
  }

  /**
   * 显示消息
   * @param type 消息类型
   * @param content 消息内容
   */
  public showMessage(type: MessageType, content: string): void {
    if (!this.messagesContainer) return;

    // 生成唯一ID
    const id = Date.now().toString();

    // 创建消息元素
    const messageElement = document.createElement('div');
    messageElement.className = `message message-${type}`;
    messageElement.id = `message-${id}`;

    // 根据消息类型添加图标
    const iconElement = document.createElement('div');
    iconElement.className = 'message-icon';

    switch (type) {
      case MessageType.INFO:
        iconElement.textContent = 'ℹ️';
        break;
      case MessageType.SUCCESS:
        iconElement.textContent = '✅';
        break;
      case MessageType.WARNING:
        iconElement.textContent = '⚠️';
        break;
      case MessageType.ERROR:
        iconElement.textContent = '❌';
        break;
    }

    // 创建消息内容元素
    const contentElement = document.createElement('div');
    contentElement.className = 'message-content';
    contentElement.textContent = content;

    // 将图标和内容添加到消息元素
    messageElement.appendChild(iconElement);
    messageElement.appendChild(contentElement);

    // 将消息添加到容器，位于清除按钮之前
    const clearButton = this.messagesContainer.querySelector('.message-clear-btn');
    if (clearButton) {
      this.messagesContainer.insertBefore(messageElement, clearButton);
    } else {
      this.messagesContainer.appendChild(messageElement);
    }

    // 记录消息
    this.messages.push({
      id,
      type,
      content,
      timestamp: Date.now()
    });

    // 更新空消息提示
    this.updateEmptyMessageIndicator();

    // 限制消息数量
    if (this.messages.length > 50) {
      const oldestMessageId = this.messages[0].id;
      const oldestMessageElement = document.getElementById(`message-${oldestMessageId}`);
      if (oldestMessageElement) {
        oldestMessageElement.remove();
      }
      this.messages.shift();
    }

    // 触发新消息事件
    this.eventSystem.emit('message:new', { type, content });
  }

  /**
   * 获取资源名称
   * @param resource 资源类型
   * @returns 资源名称
   */
  private getResourceName(resource: string): string {
    switch (resource) {
      case 'water':
        return '水';
      case 'seeds':
        return '种子';
      case 'coins':
        return '金币';
      case 'mana':
        return '魔力';
      default:
        return resource;
    }
  }

  /**
   * 清除所有消息
   */
  public clearAllMessages(): void {
    if (!this.messagesContainer) return;

    // 移除所有消息元素（保留清除按钮）
    const messageElements = this.messagesContainer.querySelectorAll('.message');
    messageElements.forEach(element => {
      element.remove();
    });

    // 清空消息列表
    this.messages = [];

    // 更新空消息提示
    this.updateEmptyMessageIndicator();

    // 触发消息清除事件
    this.eventSystem.emit('message:clear', null);
  }

  /**
   * 显示漂浮消息
   * 在屏幕中央显示一个向上漂浮的消息
   * @param type 消息类型
   * @param content 消息内容
   */
  public showFloatingMessage(type: MessageType, content: string): void {
    // 创建漂浮消息容器
    const floatingContainer = document.createElement('div');
    floatingContainer.className = 'floating-message-container';
    floatingContainer.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      z-index: ${UIConfig.Z_INDEX.MESSAGES + 10};
      pointer-events: none;
      width: 100%;
      height: 100%;
      display: flex;
      justify-content: center;
      align-items: center;
    `;

    // 创建漂浮消息元素
    const floatingMessage = document.createElement('div');
    floatingMessage.className = `floating-message floating-message-${type}`;
    floatingMessage.style.cssText = `
      font-size: 24px;
      font-weight: bold;
      padding: 10px 20px;
      border-radius: 8px;
      animation: floatUp 2s forwards;
      text-shadow: 0 0 3px rgba(0, 0, 0, 0.5);
      opacity: 0.9;
    `;

    // 根据消息类型设置样式
    switch (type) {
      case MessageType.SUCCESS:
        floatingMessage.style.color = 'white';
        floatingMessage.style.backgroundColor = UIConfig.COLORS.SUCCESS;
        break;
      case MessageType.WARNING:
        floatingMessage.style.color = '#333';
        floatingMessage.style.backgroundColor = UIConfig.COLORS.WARNING;
        break;
      case MessageType.ERROR:
        floatingMessage.style.color = 'white';
        floatingMessage.style.backgroundColor = UIConfig.COLORS.DANGER;
        break;
      case MessageType.INFO:
      default:
        floatingMessage.style.color = 'white';
        floatingMessage.style.backgroundColor = UIConfig.COLORS.INFO;
        break;
    }

    // 设置消息内容
    floatingMessage.textContent = content;

    // 添加到容器
    floatingContainer.appendChild(floatingMessage);
    document.body.appendChild(floatingContainer);

    // 2秒后移除
    setTimeout(() => {
      if (document.body.contains(floatingContainer)) {
        document.body.removeChild(floatingContainer);
      }
    }, 2000);
  }
}