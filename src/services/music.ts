/**
 * music.ts — the user's own music, played locally.
 *
 * IMPORTANT: this is NOT background music shipped with the product. SOUND-SFX.md
 * forbids that, and we do not ship a single audio file. This is the couple's own
 * library, chosen from their device, played back locally.
 *
 * Nothing is uploaded. Nothing is stored in the database. Files are read through
 * object URLs that live only for the session, and every one is revoked on
 * teardown so no blob leaks.
 */

import { create } from 'zustand';

export interface Track {
  id: string;
  name: string;
  url: string;
  duration: number;
}

interface MusicState {
  tracks: Track[];
  index: number;
  playing: boolean;
  volume: number;
  /** Loop the whole queue rather than stopping at the end. */
  loop: boolean;
  /** True once the user has added at least one track. */
  active: boolean;
  progress: number;
  duration: number;

  addFiles(files: FileList | File[]): Promise<void>;
  play(): void;
  pause(): void;
  toggle(): void;
  next(): void;
  prev(): void;
  select(i: number): void;
  remove(id: string): void;
  setVolume(v: number): void;
  toggleLoop(): void;
  seek(seconds: number): void;
  clear(): void;
  /** Wire the singleton <audio> element. Called once by the provider. */
  attach(el: HTMLAudioElement): void;
}

let audio: HTMLAudioElement | null = null;

const AUDIO_TYPES = /\.(mp3|m4a|aac|ogg|opus|wav|flac|webm)$/i;

function cleanName(fileName: string): string {
  return fileName.replace(AUDIO_TYPES, '').replace(/[_-]+/g, ' ').trim();
}

/** Read duration without decoding the whole file. */
function probeDuration(url: string): Promise<number> {
  return new Promise((resolve) => {
    const probe = new Audio();
    probe.preload = 'metadata';
    const done = (d: number) => {
      probe.removeAttribute('src');
      resolve(Number.isFinite(d) ? d : 0);
    };
    probe.addEventListener('loadedmetadata', () => done(probe.duration), { once: true });
    probe.addEventListener('error', () => done(0), { once: true });
    probe.src = url;
  });
}

export const useMusic = create<MusicState>((set, get) => ({
  tracks: [],
  index: 0,
  playing: false,
  volume: 0.5,
  loop: true,
  active: false,
  progress: 0,
  duration: 0,

  attach(el) {
    audio = el;
    el.volume = get().volume;

    el.addEventListener('timeupdate', () => {
      set({ progress: el.currentTime, duration: el.duration || 0 });
    });
    el.addEventListener('ended', () => {
      const { tracks, index, loop } = get();
      const last = index >= tracks.length - 1;
      if (last && !loop) {
        set({ playing: false });
        return;
      }
      get().select(last ? 0 : index + 1);
    });
    el.addEventListener('play', () => set({ playing: true }));
    el.addEventListener('pause', () => set({ playing: false }));
  },

  async addFiles(files) {
    const list = Array.from(files).filter(
      (f) => f.type.startsWith('audio/') || AUDIO_TYPES.test(f.name),
    );
    if (!list.length) return;

    const added: Track[] = [];
    for (const file of list) {
      const url = URL.createObjectURL(file);
      added.push({
        id: `${file.name}-${file.size}-${file.lastModified}`,
        name: cleanName(file.name),
        url,
        duration: await probeDuration(url),
      });
    }

    const wasEmpty = get().tracks.length === 0;
    set((s) => ({ tracks: [...s.tracks, ...added], active: true }));
    if (wasEmpty) get().select(0);
  },

  select(i) {
    const { tracks } = get();
    const track = tracks[i];
    if (!track || !audio) return;
    set({ index: i });
    audio.src = track.url;
    void audio.play().catch(() => set({ playing: false }));
  },

  play() {
    if (!audio) return;
    if (!audio.src) {
      const t = get().tracks[get().index];
      if (t) audio.src = t.url;
    }
    void audio.play().catch(() => set({ playing: false }));
  },

  pause() {
    audio?.pause();
  },

  toggle() {
    get().playing ? get().pause() : get().play();
  },

  next() {
    const { index, tracks } = get();
    if (!tracks.length) return;
    get().select((index + 1) % tracks.length);
  },

  prev() {
    const { index, tracks } = get();
    if (!tracks.length) return;
    // Restart the current track if we are more than three seconds in.
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    get().select((index - 1 + tracks.length) % tracks.length);
  },

  remove(id) {
    const { tracks, index } = get();
    const i = tracks.findIndex((t) => t.id === id);
    if (i === -1) return;
    URL.revokeObjectURL(tracks[i]!.url);
    const next = tracks.filter((t) => t.id !== id);

    if (!next.length) {
      audio?.pause();
      if (audio) audio.removeAttribute('src');
      set({ tracks: [], index: 0, active: false, playing: false, progress: 0 });
      return;
    }
    const nextIndex = i < index ? index - 1 : Math.min(index, next.length - 1);
    set({ tracks: next, index: nextIndex });
    if (i === index) get().select(nextIndex);
  },

  setVolume(v) {
    const vol = Math.max(0, Math.min(1, v));
    if (audio) audio.volume = vol;
    set({ volume: vol });
  },

  toggleLoop() {
    set((s) => ({ loop: !s.loop }));
  },

  seek(seconds) {
    if (audio) audio.currentTime = seconds;
  },

  clear() {
    get().tracks.forEach((t) => URL.revokeObjectURL(t.url));
    audio?.pause();
    if (audio) audio.removeAttribute('src');
    set({ tracks: [], index: 0, active: false, playing: false, progress: 0, duration: 0 });
  },
}));

export function formatTime(s: number): string {
  if (!Number.isFinite(s) || s < 0) return '0:00';
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}
