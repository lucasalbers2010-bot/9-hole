/**
 * Unified Audio Manager - Apple-grade audio experience
 * Handles music, SFX, haptics with performance optimization
 */

interface AudioAsset {
  buffer: AudioBuffer | null;
  url: string;
  loaded: boolean;
}

interface AudioSettings {
  musicEnabled: boolean;
  soundsEnabled: boolean;
  musicVolume: number;
  soundVolume: number;
}

export class AudioManager {
  private context: AudioContext | null = null;
  private musicNode: AudioBufferSourceNode | null = null;
  private musicGainNode: GainNode | null = null;
  private sfxGainNode: GainNode | null = null;
  private assets = new Map<string, AudioAsset>();
  private settings: AudioSettings;
  private unlocked = false;

  // Audio asset URLs
  private readonly ASSETS = {
    cardFlip: '/sounds/card-flip.mp3',
    cardShuffle: '/sounds/card-shuffle.mp3',
    cardPlace: '/sounds/card-place.mp3',
    victory: '/sounds/victory.mp3',
    background: '/sounds/background-music.mp3',
  };

  constructor(initialSettings?: Partial<AudioSettings>) {
    this.settings = {
      musicEnabled: true,
      soundsEnabled: true,
      musicVolume: 0.3,
      soundVolume: 0.5,
      ...initialSettings,
    };

    this.loadFromStorage();
  }

  /**
   * Initialize audio context (iOS requires user interaction)
   */
  async unlock(): Promise<void> {
    if (this.unlocked) return;

    try {
      this.context = new AudioContext({ sampleRate: 48000 });
      
      // Create gain nodes
      this.musicGainNode = this.context.createGain();
      this.musicGainNode.connect(this.context.destination);
      this.musicGainNode.gain.value = this.settings.musicVolume;

      this.sfxGainNode = this.context.createGain();
      this.sfxGainNode.connect(this.context.destination);
      this.sfxGainNode.gain.value = this.settings.soundVolume;

      // Resume context (iOS requirement)
      await this.context.resume();

      // Preload assets
      await this.preloadAssets();

      this.unlocked = true;
      console.log('Audio system unlocked');
    } catch (error) {
      console.error('Failed to unlock audio:', error);
    }
  }

  /**
   * Preload all audio assets
   */
  private async preloadAssets(): Promise<void> {
    const promises = Object.entries(this.ASSETS).map(async ([key, url]) => {
      this.assets.set(key, { buffer: null, url, loaded: false });
      
      try {
        const response = await fetch(url);
        const arrayBuffer = await response.arrayBuffer();
        const audioBuffer = await this.context!.decodeAudioData(arrayBuffer);
        
        this.assets.set(key, { buffer: audioBuffer, url, loaded: true });
      } catch (error) {
        console.warn(`Failed to load audio: ${key}`, error);
      }
    });

    await Promise.all(promises);
  }

  /**
   * Play sound effect
   */
  playSound(assetKey: string): void {
    if (!this.unlocked || !this.context || !this.settings.soundsEnabled) return;

    const asset = this.assets.get(assetKey);
    if (!asset?.buffer) return;

    try {
      const source = this.context.createBufferSource();
      source.buffer = asset.buffer;
      source.connect(this.sfxGainNode!);
      source.start(0);
    } catch (error) {
      console.error(`Error playing sound: ${assetKey}`, error);
    }
  }

  /**
   * Start background music (looping)
   */
  playBackgroundMusic(): void {
    if (!this.unlocked || !this.context || !this.settings.musicEnabled) return;
    if (this.musicNode) return; // Already playing

    const asset = this.assets.get('background');
    if (!asset?.buffer) return;

    try {
      this.musicNode = this.context.createBufferSource();
      this.musicNode.buffer = asset.buffer;
      this.musicNode.loop = true;
      this.musicNode.connect(this.musicGainNode!);
      this.musicNode.start(0);
    } catch (error) {
      console.error('Error playing background music:', error);
    }
  }

  /**
   * Stop background music with fade
   */
  stopBackgroundMusic(fadeDuration = 1000): void {
    if (!this.musicNode || !this.musicGainNode) return;

    const currentTime = this.context!.currentTime;
    this.musicGainNode.gain.setValueAtTime(this.settings.musicVolume, currentTime);
    this.musicGainNode.gain.linearRampToValueAtTime(0, currentTime + fadeDuration / 1000);

    setTimeout(() => {
      this.musicNode?.stop();
      this.musicNode = null;
      if (this.musicGainNode) {
        this.musicGainNode.gain.value = this.settings.musicVolume;
      }
    }, fadeDuration);
  }

  /**
   * Update settings with smooth transitions
   */
  updateSettings(newSettings: Partial<AudioSettings>): void {
    this.settings = { ...this.settings, ...newSettings };

    if (this.context) {
      const currentTime = this.context.currentTime;

      if (this.musicGainNode && newSettings.musicVolume !== undefined) {
        this.musicGainNode.gain.setValueAtTime(this.musicGainNode.gain.value, currentTime);
        this.musicGainNode.gain.linearRampToValueAtTime(newSettings.musicVolume, currentTime + 0.1);
      }

      if (this.sfxGainNode && newSettings.soundVolume !== undefined) {
        this.sfxGainNode.gain.setValueAtTime(this.sfxGainNode.gain.value, currentTime);
        this.sfxGainNode.gain.linearRampToValueAtTime(newSettings.soundVolume, currentTime + 0.1);
      }

      if (newSettings.musicEnabled === false && this.musicNode) {
        this.stopBackgroundMusic();
      } else if (newSettings.musicEnabled === true && !this.musicNode) {
        this.playBackgroundMusic();
      }
    }

    this.saveToStorage();
  }

  /**
   * Get current settings
   */
  getSettings(): AudioSettings {
    return { ...this.settings };
  }

  /**
   * Save settings to localStorage
   */
  private saveToStorage(): void {
    try {
      localStorage.setItem('audioSettings', JSON.stringify(this.settings));
    } catch (error) {
      console.warn('Failed to save audio settings:', error);
    }
  }

  /**
   * Load settings from localStorage
   */
  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem('audioSettings');
      if (stored) {
        this.settings = { ...this.settings, ...JSON.parse(stored) };
      }
    } catch (error) {
      console.warn('Failed to load audio settings:', error);
    }
  }

  /**
   * Cleanup
   */
  destroy(): void {
    this.stopBackgroundMusic(0);
    this.context?.close();
    this.assets.clear();
  }
}

// Convenience functions
export const audioManager = new AudioManager();

export const playCardFlip = () => audioManager.playSound('cardFlip');
export const playCardShuffle = () => audioManager.playSound('cardShuffle');
export const playCardPlace = () => audioManager.playSound('cardPlace');
export const playVictory = () => audioManager.playSound('victory');
