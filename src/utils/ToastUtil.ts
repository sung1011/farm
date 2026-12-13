/**
 * Toast工具类
 * 用于显示Toast消息，替代alert
 */
export class ToastUtil {
  /**
   * 显示成功Toast
   * @param message 消息内容
   */
  public static success(message: string): void {
    this.showToast('success', message);
  }

  /**
   * 显示信息Toast
   * @param message 消息内容
   */
  public static info(message: string): void {
    this.showToast('info', message);
  }

  /**
   * 显示警告Toast
   * @param message 消息内容
   */
  public static warning(message: string): void {
    this.showToast('warning', message);
  }

  /**
   * 显示错误Toast
   * @param message 消息内容
   */
  public static error(message: string): void {
    this.showToast('error', message);
  }

  /**
   * 显示Toast消息
   * @param type 消息类型
   * @param message 消息内容
   */
  private static showToast(type: string, message: string): void {
    // 获取全局game对象
    const game = (window as any).game;

    const bus = game && (game.events || game.eventSystem);
    if (bus) {
      // 通过事件系统发送消息
      bus.emit('message:show', {
        type,
        content: message
      });
    } else {
      // 如果无法获取eventSystem，回退到console
      switch (type) {
        case 'success':
          console.log(`✅ ${message}`);
          break;
        case 'info':
          console.info(`ℹ️ ${message}`);
          break;
        case 'warning':
          console.warn(`⚠️ ${message}`);
          break;
        case 'error':
          console.error(`❌ ${message}`);
          break;
      }
    }
  }
}
