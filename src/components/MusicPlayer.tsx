import React, { useEffect, useState } from 'react';
import { useLang } from '../i18n';
import { musicPlayer, MusicPlayerState } from '../services/musicPlayer';
import { ThemeMode } from '../types';

interface MusicPlayerProps {
  themeMode: ThemeMode;
  immersive: boolean;
}

/**
 * Small, always-visible opt-in music dock. It sits above the bottom portfolio
 * nav so the controls do not add another row to the already dense header.
 * Default state is paused: no autoplay, no surprise audio on first click.
 */
export const MusicPlayer: React.FC<MusicPlayerProps> = ({ themeMode, immersive }) => {
  const { t } = useLang();
  const [state, setState] = useState<MusicPlayerState>(() => musicPlayer.getSnapshot());
  const isDark = themeMode === 'dark';

  useEffect(() => musicPlayer.subscribe(setState), []);

  const progress =
    state.duration > 0
      ? Math.min(100, Math.max(0, (state.currentTime / state.duration) * 100))
      : 0;

  const buttonClass = `w-7 h-7 rounded-full flex items-center justify-center text-[11px] transition cursor-pointer ${
    isDark
      ? 'text-slate-300 hover:bg-white/10 hover:text-white'
      : 'text-slate-600 hover:bg-white/80 hover:text-slate-900'
  }`;

  return (
    <div
      id="music-player"
      role="group"
      aria-label={t('player.label')}
      className={`fixed right-3 z-30 bottom-[calc(env(safe-area-inset-bottom)+8.5rem)] sm:bottom-24 glass-panel rounded-2xl px-1.5 py-1.5 flex items-center gap-0.5 shadow-lg pointer-events-auto transition-opacity duration-300 ${
        immersive ? 'opacity-0 pointer-events-none' : ''
      }`}
      title={t('player.tip')}
    >
      <div className="hidden sm:block min-w-0 pl-1.5 pr-1.5">
        <div
          id="music-title"
          className={`text-[11px] font-semibold truncate max-w-[138px] ${
            isDark ? 'text-slate-100' : 'text-slate-800'
          }`}
        >
          {state.playing ? '🎶' : '🎵'} {state.track.title}
        </div>
        <div
          id="music-artist"
          className={`text-[9px] truncate max-w-[138px] ${
            isDark ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          {state.track.artist} · {state.track.license}
        </div>
      </div>

      <button
        id="btn-music-prev"
        type="button"
        onClick={() => musicPlayer.prev()}
        className={buttonClass}
        aria-label={t('player.prev')}
        title={t('player.prev')}
      >
        ⏮
      </button>
      <button
        id="btn-music-toggle"
        type="button"
        onClick={() => void musicPlayer.toggle()}
        className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white shadow-sm transition cursor-pointer ${
          state.playing
            ? 'bg-sky-500 hover:bg-sky-400'
            : isDark
            ? 'bg-indigo-500 hover:bg-indigo-400'
            : 'bg-sky-500 hover:bg-sky-400'
        }`}
        aria-label={state.playing ? t('player.pause') : t('player.play')}
        title={state.playing ? t('player.pause') : t('player.play')}
      >
        {state.playing ? '❚❚' : '▶'}
      </button>
      <button
        id="btn-music-next"
        type="button"
        onClick={() => musicPlayer.next()}
        className={buttonClass}
        aria-label={t('player.next')}
        title={t('player.next')}
      >
        ⏭
      </button>

      <div className="absolute left-2 right-2 bottom-1 h-px overflow-hidden rounded-full bg-slate-400/20">
        <div
          className="h-full bg-sky-400/80 transition-[width] duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
};
