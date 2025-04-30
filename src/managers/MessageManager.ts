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
      }
      
      .message {
        padding: 10px;
        border-radius: 8px;
        animation: fadeIn 0.3s, fadeOut 0.5s ${UIConfig.MESSAGE_DURATION / 1000 - 0.5}s forwards;
        display: flex;
        align-items: center;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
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
      
      @keyframes fadeIn {
        from { opacity: 0; transform: translateY(20px); }
        to { opacity: 1; transform: translateY(0); }
      }
      
      @keyframes fadeOut {
        from { opacity: 1; }
        to { opacity: 0; }
      }
    `;
    document.head.appendChild(style);
  }
  
  /**
   * 设置事件监听器
   */
  private setupEventListeners(): void {
    // 监听资源变化事件
    this.eventSystem.on(GameEvents.RESOURCE_UPDATED, (data: any) => {
      if (data.type === 'increase' && data.amount > 0) {
        this.showMessage(MessageType.SUCCESS, `获得 ${data.amount} ${this.getResourceName(data.resource)}`);
      } else if (data.type === 'decrease' && data.amount > 0) {
        this.showMessage(MessageType.INFO, `消耗 ${data.amount} ${this.getResourceName(data.resource)}`);
      }
    });
    
    // 监听收获事件
    this.eventSystem.on(GameEvents.CROP_HARVESTED, (data: any) => {
      this.showMessage(MessageType.SUCCESS, `收获了${data.cropName || '作物'}`);
    });
    
    // 监听操作失败事件
    this.eventSystem.on('action:failed', (data: any) => {
      this.showMessage(MessageType.ERROR, data.message || '操作失败');
    });
    
    // 监听农场升级事件
    this.eventSystem.on('farm:levelup', (data: any) => {
      this.showMessage(MessageType.SUCCESS, `农场等级提升到 ${data.level}`);
    });
    
    // 监听宠物事件
    this.eventSystem.on('pet:action', (data: any) => {
      this.showMessage(MessageType.INFO, `${data.petName}: ${data.message}`);
    });
    
    // 监听种子获取事件
    this.eventSystem.on(GameEvents.SEED_OBTAINED, (data: any) => {
      this.showMessage(MessageType.SUCCESS, `获得种子: ${data.seedName || '新种子'}`);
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
    
    // 将消息添加到容器
    this.messagesContainer.appendChild(messageElement);
    
    // 记录消息
    this.messages.push({
      id,
      type,
      content,
      timestamp: Date.now()
    });
    
    // 限制消息数量
    if (this.messages.length > 20) {
      const oldestMessageId = this.messages[0].id;
      const oldestMessageElement = document.getElementById(`message-${oldestMessageId}`);
      if (oldestMessageElement) {
        oldestMessageElement.remove();
      }
      this.messages.shift();
    }
    
    // 自动移除消息
    setTimeout(() => {
      const messageToRemove = document.getElementById(`message-${id}`);
      if (messageToRemove && messageToRemove.parentNode) {
        messageToRemove.parentNode.removeChild(messageToRemove);
        
        // 从消息列表中移除
        const index = this.messages.findIndex(msg => msg.id === id);
        if (index !== -1) {
          this.messages.splice(index, 1);
        }
      }
    }, UIConfig.MESSAGE_DURATION);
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
    
    // 移除所有消息元素
    while (this.messagesContainer.firstChild) {
      this.messagesContainer.removeChild(this.messagesContainer.firstChild);
    }
    
    // 清空消息列表
    this.messages = [];
  }
} 