import { globalEventBus, EVENTS } from './eventBus';

export type SoundName = 
  | 'click_light' 
  | 'notification' 
  | 'alarm_long' 
  | 'app_open'
  | 'cell_click'
  | 'flag'
  | 'bomb'
  | 'win'
  | 'game_over'
  | 'stone_drop'
  | 'lose'
  | 'flap_jump'
  | 'bgm_loop'
  | 'crash'
  | 'note_a'
  | 'note_b'
  | 'note_c'
  | 'note_d'
  | 'boot_sound';

class SoundManager {
  private static instance: SoundManager;
  private ctx: AudioContext | null = null;
  private initialized = false;
  private activeLoops: Map<string, { stop: () => void }> = new Map();
  
  // Custom audio elements for specific sounds provided by the user
  private customAudio: {
    bgm_loop: HTMLAudioElement | null;
    alarm_long: HTMLAudioElement | null;
  } = {
    bgm_loop: null,
    alarm_long: null,
  };

  // URL for the custom flappy bird BGM. 
  public customBgmUrl: string = '/headempty.mp3';
  
  // URL for the custom alarm sound.
  public customAlarmUrl: string = '/doodle.mp3';

  private constructor() {
    // Listen for global sound events
    globalEventBus.subscribe(EVENTS.PLAY_SOUND, (name: SoundName) => this.play(name));
    globalEventBus.subscribe(EVENTS.STOP_SOUND, (name: SoundName) => this.stop(name));
    globalEventBus.subscribe(EVENTS.APP_OPENED, () => this.play('app_open'));
    globalEventBus.subscribe(EVENTS.UI_CLICK, () => this.play('click_light'));
    globalEventBus.subscribe(EVENTS.NEW_MESSAGE, () => this.play('notification'));

    // Unlock audio context on first user interaction (Browser Autoplay Policy)
    const unlock = () => {
      if (!this.ctx) {
        try {
          this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        } catch (e) {
          console.warn('Web Audio API not supported');
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
  }

  static getInstance() {
    if (!SoundManager.instance) {
      SoundManager.instance = new SoundManager();
    }
    return SoundManager.instance;
  }

  init() {
    if (this.initialized) return;
    this.initialized = true;
    // console.log('[SoundManager] Initialized with Web Audio API Synth.');
  }

  private getCtx(): AudioContext | null {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      } catch (e) {
        console.warn('Web Audio API not supported');
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  play(name: SoundName) {
    const ctx = this.getCtx();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);

    // Default volume
    gain.gain.setValueAtTime(0.1, t);

    switch (name) {
      case 'click_light':
        osc.type = 'square';
        osc.frequency.setValueAtTime(800, t);
        osc.frequency.exponentialRampToValueAtTime(1200, t + 0.05);
        gain.gain.setValueAtTime(0.05, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        osc.start(t);
        osc.stop(t + 0.05);
        break;
      case 'cell_click':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, t);
        gain.gain.setValueAtTime(0.05, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        osc.start(t);
        osc.stop(t + 0.05);
        break;
      case 'stone_drop':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150, t);
        osc.frequency.exponentialRampToValueAtTime(50, t + 0.1);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.start(t);
        osc.stop(t + 0.1);
        break;
      case 'flag':
        osc.type = 'square';
        osc.frequency.setValueAtTime(600, t);
        osc.frequency.setValueAtTime(800, t + 0.05);
        gain.gain.setValueAtTime(0.05, t);
        gain.gain.linearRampToValueAtTime(0, t + 0.1);
        osc.start(t);
        osc.stop(t + 0.1);
        break;
      case 'bomb':
      case 'crash':
        // Explosion sound using low frequency sawtooth and fast modulation
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(100, t);
        osc.frequency.exponentialRampToValueAtTime(10, t + 0.5);
        gain.gain.setValueAtTime(0.1, t); // Lowered volume from 0.3 to 0.1
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        osc.start(t);
        osc.stop(t + 0.5);
        break;
      case 'notification':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, t); // C5
        osc.frequency.setValueAtTime(659.25, t + 0.15); // E5
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.1, t + 0.02);
        gain.gain.linearRampToValueAtTime(0, t + 0.3);
        osc.start(t);
        osc.stop(t + 0.3);
        break;
      case 'app_open':
        osc.type = 'square';
        osc.frequency.setValueAtTime(300, t);
        osc.frequency.exponentialRampToValueAtTime(600, t + 0.15);
        gain.gain.setValueAtTime(0.05, t);
        gain.gain.linearRampToValueAtTime(0, t + 0.15);
        osc.start(t);
        osc.stop(t + 0.15);
        break;
      case 'win':
        osc.type = 'square';
        [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
          osc.frequency.setValueAtTime(freq, t + i * 0.1);
        });
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.linearRampToValueAtTime(0, t + 0.4);
        osc.start(t);
        osc.stop(t + 0.4);
        break;
      case 'game_over':
      case 'lose':
        osc.type = 'sawtooth';
        [349.23, 329.63, 311.13, 293.66].forEach((freq, i) => {
          osc.frequency.setValueAtTime(freq, t + i * 0.2);
        });
        gain.gain.setValueAtTime(0.05, t); // Lowered volume from 0.1 to 0.05
        gain.gain.linearRampToValueAtTime(0, t + 0.8);
        osc.start(t);
        osc.stop(t + 0.8);
        break;
      case 'flap_jump':
        osc.type = 'square';
        osc.frequency.setValueAtTime(300, t);
        osc.frequency.exponentialRampToValueAtTime(600, t + 0.1);
        gain.gain.setValueAtTime(0.05, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.start(t);
        osc.stop(t + 0.1);
        break;
      case 'note_a':
        this.playTone(ctx, 261.63, 'square'); // C4
        break;
      case 'note_b':
        this.playTone(ctx, 329.63, 'square'); // E4
        break;
      case 'note_c':
        this.playTone(ctx, 392.00, 'square'); // G4
        break;
      case 'note_d':
        this.playTone(ctx, 523.25, 'square'); // C5
        break;
      case 'alarm_long':
        if (this.activeLoops.has('alarm_long')) return; // Already playing
        
        if (this.customAlarmUrl) {
          if (!this.customAudio.alarm_long) {
            this.customAudio.alarm_long = new Audio(this.customAlarmUrl);
            this.customAudio.alarm_long.loop = true;
            this.customAudio.alarm_long.volume = 0.2; // Lowered volume
          }
          
          const audioEl = this.customAudio.alarm_long;
          audioEl.play().catch(e => {});
          
          this.activeLoops.set('alarm_long', { 
            stop: () => {
              audioEl.pause();
              audioEl.currentTime = 0;
            } 
          });
        } else {
          const alarmInterval = setInterval(() => {
            const tNow = ctx.currentTime;
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.connect(g);
            g.connect(ctx.destination);
            o.type = 'square';
            o.frequency.setValueAtTime(800, tNow);
            o.frequency.setValueAtTime(600, tNow + 0.2);
            g.gain.setValueAtTime(0.05, tNow); // Lowered volume
            g.gain.linearRampToValueAtTime(0, tNow + 0.4);
            o.start(tNow);
            o.stop(tNow + 0.4);
          }, 500);
          this.activeLoops.set('alarm_long', { stop: () => clearInterval(alarmInterval) });
        }
        break;
      case 'bgm_loop':
        if (this.activeLoops.has('bgm_loop')) return;

        // If a custom BGM URL is provided, use HTMLAudioElement
        if (this.customBgmUrl) {
          if (!this.customAudio.bgm_loop) {
            this.customAudio.bgm_loop = new Audio(this.customBgmUrl);
            this.customAudio.bgm_loop.loop = true;
            this.customAudio.bgm_loop.volume = 0.25; // Adjust volume as needed
          }
          
          const audioEl = this.customAudio.bgm_loop;
          audioEl.play().catch(e => {});
          
          this.activeLoops.set('bgm_loop', { 
            stop: () => {
              audioEl.pause();
              audioEl.currentTime = 0;
            } 
          });
        } else {
          // Fallback to synthesized 8-bit loop
          let step = 0;
          const notes = [220, 220, 330, 220, 261.63, 220, 196, 220];
          const bgmInterval = setInterval(() => {
            const tNow = ctx.currentTime;
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.connect(g);
            g.connect(ctx.destination);
            o.type = 'triangle';
            o.frequency.setValueAtTime(notes[step % notes.length], tNow);
            g.gain.setValueAtTime(0.05, tNow);
            g.gain.exponentialRampToValueAtTime(0.001, tNow + 0.15);
            o.start(tNow);
            o.stop(tNow + 0.15);
            step++;
          }, 150);
          this.activeLoops.set('bgm_loop', { stop: () => clearInterval(bgmInterval) });
        }
        break;
      case 'boot_sound': {
        // Relaxed, warm Cmaj7 slow strum with delay/reverb effect
        const masterGain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        
        // Low-pass filter for warmth
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1000, t); // Warm cutoff
        
        // Delay effect for space
        const delay = ctx.createDelay();
        const delayGain = ctx.createGain();
        delay.delayTime.value = 0.4; // 400ms echo
        delayGain.gain.value = 0.2; // Echo volume
        
        // Routing
        filter.connect(masterGain);
        masterGain.connect(ctx.destination);
        
        // Delay routing (Feedback loop)
        masterGain.connect(delay);
        delay.connect(delayGain);
        delayGain.connect(delay); // Feedback
        delayGain.connect(ctx.destination); // Output delay

        // Envelope for master gain
        masterGain.gain.setValueAtTime(0, t);
        masterGain.gain.linearRampToValueAtTime(0.08, t + 0.1); // Low volume
        masterGain.gain.setValueAtTime(0.08, t + 1.0);
        masterGain.gain.exponentialRampToValueAtTime(0.001, t + 4.0); // Long fade out

        // Cmaj7 slow strum: C5, E5, G5, B5
        const notes = [523.25, 659.25, 783.99, 987.77];
        notes.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const oscGain = ctx.createGain();
          
          osc.type = 'sine'; // Round, warm sound
          osc.frequency.setValueAtTime(freq, t);
          
          // Each note has its own gentle envelope
          const noteStart = t + i * 0.12; // Slow strum
          oscGain.gain.setValueAtTime(0, noteStart);
          oscGain.gain.linearRampToValueAtTime(0.2, noteStart + 0.1);
          oscGain.gain.exponentialRampToValueAtTime(0.001, noteStart + 3.5);
          
          osc.connect(oscGain);
          oscGain.connect(filter);
          
          osc.start(noteStart);
          osc.stop(noteStart + 3.5);
        });
        break;
      }
      default:
        // Fallback cleanup
        osc.start(t);
        osc.stop(t + 0.1);
        break;
    }
  }

  private playTone(ctx: AudioContext, freq: number, type: OscillatorType) {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.05, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  stop(name: SoundName) {
    const loop = this.activeLoops.get(name);
    if (loop) {
      loop.stop();
      this.activeLoops.delete(name);
    }
  }
}

export const soundManager = SoundManager.getInstance();
