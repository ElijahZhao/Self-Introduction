import { MUSIC_TRACKS, MusicTrack } from '../data/musicPlaylist';
import { resolveAssetUrl } from '../utils/assetUrl';

export interface MusicPlayerState {
  track: MusicTrack;
  index: number;
  playing: boolean;
  currentTime: number;
  duration: number;
}

const STORAGE_TRACK = 'avatar_portfolio_music_track';
const DEFAULT_VOLUME = 0.72;

const clampIndex = (value: number): number => {
  if (!Number.isFinite(value)) return 0;
  return Math.min(Math.max(Math.trunc(value), 0), MUSIC_TRACKS.length - 1);
};

const readSavedIndex = (): number => {
  try {
    return clampIndex(Number(localStorage.getItem(STORAGE_TRACK)));
  } catch {
    return 0;
  }
};

/**
 * Opt-in HTMLAudio playlist for the site's vocal BGM.
 *
 * Why not Tone.js: the previous "BGM" was a procedural arpeggio, not a song.
 * This service plays real recordings, exposes play/pause/prev/next, remembers
 * only the selected track (never auto-plays on load), and gets out of the way
 * while the recorded voice intro is speaking.
 */
class MusicPlayerService {
  private audio: HTMLAudioElement | null = null;
  private index: number = readSavedIndex();
  private playing = false;
  private currentTime = 0;
  private duration = 0;
  private voiceActive = false;
  private resumeAfterVoice = false;
  private failureCount = 0;
  private listeners = new Set<(state: MusicPlayerState) => void>();

  public getSnapshot(): MusicPlayerState {
    return {
      track: MUSIC_TRACKS[this.index] ?? MUSIC_TRACKS[0],
      index: this.index,
      playing: this.playing,
      currentTime: Number.isFinite(this.currentTime) ? this.currentTime : 0,
      duration: Number.isFinite(this.duration) ? this.duration : 0,
    };
  }

  public subscribe(listener: (state: MusicPlayerState) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public async play(): Promise<void> {
    // If a recorded voice intro is talking, remember the intent and let
    // `setVoiceActive(false)` resume afterwards. Never talk over the voice.
    if (this.voiceActive) {
      this.resumeAfterVoice = true;
      this.emit();
      return;
    }

    const audio = this.ensureAudio();
    if (audio.dataset.trackId !== this.track.id || !audio.src) {
      this.loadCurrentTrack();
    }

    try {
      await audio.play();
    } catch (err) {
      // A blocked autoplay is a browser-policy outcome, not a broken track.
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        this.playing = false;
        this.emit();
        return;
      }
      this.handleTrackFailure();
    }
  }

  public pause(): void {
    this.resumeAfterVoice = false;
    this.audio?.pause();
    this.playing = false;
    this.emit();
  }

  public async toggle(): Promise<void> {
    if (this.playing) {
      this.pause();
    } else {
      await this.play();
    }
  }

  public next(): void {
    this.advance(1, this.playing);
  }

  public prev(): void {
    if (this.audio && this.audio.currentTime > 3) {
      this.audio.currentTime = 0;
      this.currentTime = 0;
      this.emit();
      return;
    }
    this.advance(-1, this.playing);
  }

  /** Pause while the recorded intro speaks, then resume only if it was playing. */
  public setVoiceActive(active: boolean): void {
    this.voiceActive = active;
    if (active) {
      if (this.playing) {
        this.resumeAfterVoice = true;
        this.audio?.pause();
      }
      return;
    }

    if (this.resumeAfterVoice) {
      this.resumeAfterVoice = false;
      void this.play();
    }
  }

  public getTrack(): MusicTrack {
    return MUSIC_TRACKS[this.index] ?? MUSIC_TRACKS[0];
  }

  private get track(): MusicTrack {
    return this.getTrack();
  }

  private ensureAudio(): HTMLAudioElement {
    if (this.audio) return this.audio;

    const audio = new Audio();
    audio.preload = 'metadata';
    audio.volume = DEFAULT_VOLUME;
    audio.addEventListener('play', () => {
      this.playing = true;
      this.failureCount = 0;
      this.emit();
    });
    audio.addEventListener('pause', () => {
      this.playing = false;
      this.emit();
    });
    audio.addEventListener('ended', () => {
      this.advance(1, true);
    });
    audio.addEventListener('loadedmetadata', () => {
      this.duration = Number.isFinite(audio.duration) ? audio.duration : 0;
      this.emit();
    });
    audio.addEventListener('timeupdate', () => {
      this.currentTime = audio.currentTime;
      this.emit();
    });
    audio.addEventListener('error', () => {
      if (this.audio?.error) this.handleTrackFailure();
    });
    audio.addEventListener('canplay', () => {
      this.failureCount = 0;
    });

    this.audio = audio;
    this.bindMediaSession();
    return audio;
  }

  private loadCurrentTrack(): void {
    const audio = this.ensureAudio();
    const track = this.track;
    audio.src = resolveAssetUrl(track.file);
    audio.dataset.trackId = track.id;
    audio.load();
    this.currentTime = 0;
    this.duration = 0;
    this.updateMediaSession();
    this.emit();
  }

  private advance(delta: number, autoplay: boolean): void {
    this.index = clampIndex(
      (this.index + delta + MUSIC_TRACKS.length) % MUSIC_TRACKS.length
    );
    try {
      localStorage.setItem(STORAGE_TRACK, String(this.index));
    } catch {
      /* storage can be unavailable in private mode */
    }

    if (this.audio) this.loadCurrentTrack();
    else this.emit();

    if (autoplay) void this.play();
  }

  private handleTrackFailure(): void {
    const wasPlaying = this.playing || this.resumeAfterVoice;
    this.playing = false;
    this.failureCount += 1;
    this.emit();

    if (this.failureCount >= MUSIC_TRACKS.length) {
      console.warn('Music playlist failed to load any track.');
      this.failureCount = 0;
      return;
    }

    // Skip the broken track. If the visitor had pressed play, continue; if the
    // playlist was idle, just move the selection without starting audio.
    this.advance(1, wasPlaying);
  }

  private bindMediaSession(): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.setActionHandler('play', () => void this.play());
      navigator.mediaSession.setActionHandler('pause', () => this.pause());
      navigator.mediaSession.setActionHandler('previoustrack', () => this.prev());
      navigator.mediaSession.setActionHandler('nexttrack', () => this.next());
    } catch {
      /* Media Session is optional (Safari private mode, older browsers) */
    }
  }

  private updateMediaSession(): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      if (typeof MediaMetadata !== 'undefined') {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: this.track.title,
          artist: this.track.artist,
          album: 'Self-Introduction',
        });
      }
    } catch {
      /* optional metadata */
    }
  }

  private emit(): void {
    const snapshot = this.getSnapshot();
    this.listeners.forEach((listener) => listener(snapshot));
  }
}

export const musicPlayer = new MusicPlayerService();
