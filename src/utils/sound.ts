// Hybrid Comedy Sound Engine:
// Uses the 15 user-provided custom SFX clips (/assets/sfx/sfx_01.mp3 .. sfx_15.mp3)
// paired with instant Web Audio API arcade feedback & automatic fallback.

export interface MemeClip {
  id: number;
  label: string;
  src: string;
}

export const MEME_CLIPS: MemeClip[] = [
  { id: 1, label: 'Clip 01 · Mahavirwa', src: '/assets/sfx/sfx_01.mp3' },
  { id: 2, label: 'Clip 02 · Bengali Rage', src: '/assets/sfx/sfx_02.mp3' },
  { id: 3, label: 'Clip 03 · Sochna Padta Hai', src: '/assets/sfx/sfx_03.mp3' },
  { id: 4, label: 'Clip 04 · Panic Reaction', src: '/assets/sfx/sfx_04.mp3' },
  { id: 5, label: 'Clip 05 · Gamer Rage', src: '/assets/sfx/sfx_05.mp3' },
  { id: 6, label: 'Clip 06 · Unlimited Chaos', src: '/assets/sfx/sfx_06.mp3' },
  { id: 7, label: 'Clip 07 · Angrezi Roast', src: '/assets/sfx/sfx_07.mp3' },
  { id: 8, label: 'Clip 08 · Brutal Question', src: '/assets/sfx/sfx_08.mp3' },
  { id: 9, label: 'Clip 09 · Punjabi Shout 1', src: '/assets/sfx/sfx_09.mp3' },
  { id: 10, label: 'Clip 10 · Punjabi Shout 2', src: '/assets/sfx/sfx_10.mp3' },
  { id: 11, label: 'Clip 11 · Loud Outburst', src: '/assets/sfx/sfx_11.mp3' },
  { id: 12, label: 'Clip 12 · Heavy Roast', src: '/assets/sfx/sfx_12.mp3' },
  { id: 13, label: 'Clip 13 · Punjabi Classic', src: '/assets/sfx/sfx_13.mp3' },
  { id: 14, label: 'Clip 14 · Ultimate Meltdown', src: '/assets/sfx/sfx_14.mp3' },
  { id: 15, label: 'Clip 15 · Group Surupo', src: '/assets/sfx/sfx_15.mp3' },
];

// Each of the 5 friends gets 3 signature clips from the 15-clip pack
const FRIEND_CLIP_GROUPS: number[][] = [
  [0, 5, 11], // Bishal
  [3, 8, 9],  // Bhaskar
  [1, 10, 14], // Arnab
  [2, 6, 12], // Abhilash
  [4, 7, 13], // Devid
];

const HURT_CLIPS = [0, 3, 4, 7, 13];
const SUPER_CLIPS = [2, 5, 6, 11, 14];
const BOSS_CLIPS = [1, 8, 9, 10, 12];
const GAMEOVER_CLIPS = [2, 6, 7, 13, 14];

class ComedySoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private activeVoice: HTMLAudioElement | null = null;
  private audioCache: Map<string, HTMLAudioElement> = new Map();
  private lastVoiceStartMs = 0;
  private lastClipIndex = -1;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopVoice();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public stopVoice() {
    if (this.activeVoice) {
      try {
        this.activeVoice.pause();
        this.activeVoice.currentTime = 0;
      } catch {
        // ignore audio reset error
      }
      this.activeVoice = null;
    }
  }

  private getAudioElement(src: string): HTMLAudioElement {
    let el = this.audioCache.get(src);
    if (!el) {
      el = new Audio(src);
      el.preload = 'auto';
      this.audioCache.set(src, el);
    }
    return el;
  }

  public playClipByIndex(index: number, opts?: { force?: boolean; volume?: number }) {
    if (this.muted || typeof window === 'undefined') return;
    const clip = MEME_CLIPS[index % MEME_CLIPS.length];
    if (!clip) return;

    const nowMs = Date.now();
    const force = opts?.force ?? false;
    // Prevent rapid-fire spam from cutting off a clip after 100ms unless forced
    if (!force && this.activeVoice && !this.activeVoice.paused && nowMs - this.lastVoiceStartMs < 950) {
      return;
    }

    this.stopVoice();
    const audio = this.getAudioElement(clip.src);
    audio.volume = opts?.volume ?? 0.9;
    audio.currentTime = 0;
    this.activeVoice = audio;
    this.lastVoiceStartMs = nowMs;
    this.lastClipIndex = index;

    audio.play().catch(() => {
      // Browser autoplay restriction or missing clip — synth fallback already plays
    });
  }

  private pickDifferentClip(pool: number[]): number {
    if (pool.length <= 1) return pool[0] ?? 0;
    const candidates = pool.filter((i) => i !== this.lastClipIndex);
    const list = candidates.length > 0 ? candidates : pool;
    return list[Math.floor(Math.random() * list.length)];
  }

  // Cartoon springy bonk + random meme clip from all 15
  public playBonk(pitchBoost = 0) {
    const ctx = this.ensureContext();
    if (ctx) {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const base = 185 + pitchBoost * 16;
      osc.frequency.setValueAtTime(base * 1.9, now);
      osc.frequency.exponentialRampToValueAtTime(base * 0.6, now + 0.06);
      osc.frequency.exponentialRampToValueAtTime(base * 1.4, now + 0.14);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    }

    const allIndices = MEME_CLIPS.map((_, i) => i);
    this.playClipByIndex(this.pickDifferentClip(allIndices), { force: false });
  }

  // Crisp snack catch chime (keeps fast catches snappy without interrupting voice clips)
  public playCatch(combo = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const semitone = Math.min(combo, 14);
    const freq = 420 * Math.pow(1.06, semitone);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.38, now + 0.11);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);

    // Every 8th combo streak pops a celebratory meme clip!
    if (combo > 0 && combo % 8 === 0) {
      this.playClipByIndex(this.pickDifferentClip(SUPER_CLIPS), { force: false });
    }
  }

  // Bhaskar mega-yawn / feed event
  public playYawn() {
    this.playClipByIndex(this.pickDifferentClip(FRIEND_CLIP_GROUPS[1]), { force: true });
  }

  // Chappal slap / hazard hit / waking sleeping bro
  public playHurt() {
    const ctx = this.ensureContext();
    if (ctx) {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.22);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    }

    this.playClipByIndex(this.pickDifferentClip(HURT_CLIPS), { force: true });
  }

  // Super activation
  public playSuper() {
    this.playClipByIndex(this.pickDifferentClip(SUPER_CLIPS), { force: true });
  }

  // Quick laser zap for Devid's 3AM super
  public playLaser() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.08);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  // Boss wave arrival
  public playBossAlert() {
    this.playClipByIndex(this.pickDifferentClip(BOSS_CLIPS), { force: true });
  }

  // Clicking one of the 5 friends on the character select screen
  public playSelect(friendIndex = 0) {
    const group = FRIEND_CLIP_GROUPS[friendIndex % FRIEND_CLIP_GROUPS.length];
    this.playClipByIndex(this.pickDifferentClip(group), { force: true });
  }

  // Game Over roast sound
  public playGameOver() {
    this.playClipByIndex(this.pickDifferentClip(GAMEOVER_CLIPS), { force: true });
  }
}

export const soundFX = new ComedySoundEngine();
