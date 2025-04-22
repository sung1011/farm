interface ResourceItem {
  id: string;
  url: string;
}

interface ResourceConfig {
  images: ResourceItem[];
  sounds: ResourceItem[];
}

export class ResourceManager {
  private images: Map<string, HTMLImageElement> = new Map();
  private sounds: Map<string, HTMLAudioElement> = new Map();
  private loadedCount: number = 0;
  private totalCount: number = 0;
  private onProgress?: (percent: number) => void;
  private onComplete?: () => void;
  
  // 加载所有资源
  loadResources(resources: ResourceConfig, onProgress?: (percent: number) => void, onComplete?: () => void): void {
    this.onProgress = onProgress;
    this.onComplete = onComplete;
    
    this.totalCount = resources.images.length + resources.sounds.length;
    this.loadedCount = 0;
    
    // 如果没有资源需要加载，直接完成
    if (this.totalCount === 0) {
      if (this.onComplete) {
        this.onComplete();
      }
      return;
    }
    
    resources.images.forEach(img => this.loadImage(img.id, img.url));
    resources.sounds.forEach(sound => this.loadSound(sound.id, sound.url));
  }
  
  // 加载图片资源
  private loadImage(id: string, url: string): void {
    const img = new Image();
    img.onload = () => this.handleResourceLoaded();
    img.onerror = (err) => {
      console.error(`Failed to load image: ${id}`, err);
      this.handleResourceLoaded(); // 即使失败也计数，以避免阻塞加载流程
    };
    img.src = url;
    this.images.set(id, img);
  }
  
  // 加载音频资源
  private loadSound(id: string, url: string): void {
    const audio = new Audio();
    audio.oncanplaythrough = () => this.handleResourceLoaded();
    audio.onerror = (err) => {
      console.error(`Failed to load sound: ${id}`, err);
      this.handleResourceLoaded();
    };
    audio.src = url;
    this.sounds.set(id, audio);
  }
  
  // 资源加载完成处理
  private handleResourceLoaded(): void {
    this.loadedCount++;
    const percent = (this.loadedCount / this.totalCount) * 100;
    
    if (this.onProgress) {
      this.onProgress(percent);
    }
    
    if (this.loadedCount === this.totalCount && this.onComplete) {
      this.onComplete();
    }
  }
  
  // 获取图片资源
  getImage(id: string): HTMLImageElement | undefined {
    return this.images.get(id);
  }
  
  // 获取音频资源
  getSound(id: string): HTMLAudioElement | undefined {
    return this.sounds.get(id);
  }
  
  // 预加载游戏所需的所有资源
  preloadGameResources(onProgress?: (percent: number) => void, onComplete?: () => void): void {
    const resources: ResourceConfig = {
      images: [
        // 游戏所需的所有图片资源
        { id: 'crop_1', url: '/assets/images/crop_1.png' },
        { id: 'crop_2', url: '/assets/images/crop_2.png' },
        { id: 'crop_3', url: '/assets/images/crop_3.png' },
        { id: 'beast_wolf', url: '/assets/images/beast_wolf.png' },
        { id: 'beast_bear', url: '/assets/images/beast_bear.png' },
        { id: 'beast_spider', url: '/assets/images/beast_spider.png' },
        { id: 'beast_snake', url: '/assets/images/beast_snake.png' },
        { id: 'pet_dog', url: '/assets/images/pet_dog.png' },
        { id: 'pet_cat', url: '/assets/images/pet_cat.png' },
        { id: 'pet_rabbit', url: '/assets/images/pet_rabbit.png' },
        { id: 'pet_bird', url: '/assets/images/pet_bird.png' },
        { id: 'item_seed', url: '/assets/images/item_seed.png' },
        { id: 'item_water', url: '/assets/images/item_water.png' },
        { id: 'item_potion', url: '/assets/images/item_potion.png' },
        { id: 'effect_heal', url: '/assets/images/effect_heal.png' },
        { id: 'effect_shield', url: '/assets/images/effect_shield.png' }
      ],
      sounds: [
        // 游戏所需的所有音频资源
        { id: 'plant', url: '/assets/sounds/plant.mp3' },
        { id: 'harvest', url: '/assets/sounds/harvest.mp3' },
        { id: 'attack', url: '/assets/sounds/attack.mp3' },
        { id: 'beast_attack', url: '/assets/sounds/beast_attack.mp3' },
        { id: 'level_up', url: '/assets/sounds/level_up.mp3' },
        { id: 'item_collect', url: '/assets/sounds/item_collect.mp3' },
        { id: 'battle_start', url: '/assets/sounds/battle_start.mp3' },
        { id: 'battle_victory', url: '/assets/sounds/battle_victory.mp3' },
        { id: 'battle_defeat', url: '/assets/sounds/battle_defeat.mp3' }
      ]
    };
    
    this.loadResources(resources, onProgress, onComplete);
  }
  
  // 播放音效
  playSound(id: string, volume: number = 1.0, loop: boolean = false): void {
    const sound = this.sounds.get(id);
    if (sound) {
      sound.volume = volume;
      sound.loop = loop;
      sound.currentTime = 0;
      sound.play().catch(err => console.warn('Error playing sound:', err));
    }
  }
} 