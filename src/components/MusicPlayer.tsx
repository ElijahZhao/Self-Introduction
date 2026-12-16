import React, { useEffect, useRef, useState } from 'react';
import { useLang } from '../i18n';
import {
  OFFICIAL_TRACKS,
  neteaseEmbedUrl,
  neteaseSongUrl,
  OfficialTrack,
} from '../data/officialMusic';
import { ThemeMode } from '../types';

interface MusicPlayerProps {
  themeMode: ThemeMode;
  immersive: boolean;
}

const readSavedIndex = (): number => {
  try {
    const saved = Number(localStorage.getItem('avatar_portfolio_official_track'));
    if (Number.isInteger(saved) && saved >= 0 && saved < OFFICIAL_TRACKS.length) return saved;
  } catch {
    /* storage may be unavailable */
  }
  return 0;
};

/**
 * Official music dock. It embeds NetEase Cloud Music's outchain player for the
 * three requested commercial tracks; the audio never enters this repository.
 * The dock itself is opt-in and only opens the official player on click.
 */
export const MusicPlayer: React.FC<MusicPlayerProps> = ({ themeMode, immersive }) => {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState(readSavedIndex);
  const rootRef = useRef<HTMLDivElement>(null);
  const isDark = themeMode === 'dark';
  const track: OfficialTrack = OFFICIAL_TRACKS[active] ?? OFFICIAL_TRACKS[0];

  useEffect(() => {
    try {
      localStorage.setItem('avatar_portfolio_official_track', String(active));
    } catch {
      /* optional */
    }
  }, [active]);


  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const setTrack = (index: number) => {
    setActive((index + OFFICIAL_TRACKS.length) % OFFICIAL_TRACKS.length);
  };

  const openPanel = () => {
    setMounted(true);
    setOpen(true);
  };

  const togglePanel = () => {
    if (open) setOpen(false);
    else openPanel();
  };

  const navButton = `w-7 h-7 rounded-full flex items-center justify-center text-[11px] transition cursor-pointer ${
    isDark
      ? 'text-slate-300 hover:bg-white/10 hover:text-white'
      : 'text-slate-600 hover:bg-white/80 hover:text-slate-900'
  }`;

  return (
    <div
      ref={rootRef}
      className={`music-player-root fixed right-3 z-30 bottom-[calc(env(safe-area-inset-bottom)+8.5rem)] sm:bottom-24 transition-opacity duration-300 ${
        immersive ? 'opacity-0 pointer-events-none' : ''
      }`}
    >
      <div
        id="official-music-panel"
        aria-hidden={!open}
        className={`absolute bottom-full right-0 mb-2 w-[calc(100vw-1.5rem)] max-w-[360px] glass-panel rounded-2xl shadow-2xl overflow-hidden transition-all duration-200 ${
          isDark ? 'text-slate-100' : 'text-slate-800'
        } ${
          open ? 'opacity-100 translate-y-0' : 'opacity-0 pointer-events-none translate-y-1'
        }`}
      >
          <div className="flex items-start justify-between px-3 pt-2.5 pb-1.5">
            <div>
              <div className="text-xs font-bold">🎧 {t('player.panelTitle')}</div>
              <div className={`text-[9px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {t('player.panelSub')}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className={`w-6 h-6 rounded-full flex items-center justify-center text-sm cursor-pointer ${
                isDark ? 'hover:bg-white/10' : 'hover:bg-white/80'
              }`}
              aria-label={t('player.close')}
            >
              ×
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1 px-2 pb-2">
            {OFFICIAL_TRACKS.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTrack(index)}
                className={`rounded-lg px-1.5 py-1.5 text-start transition cursor-pointer ${
                  index === active
                    ? 'bg-sky-500 text-white shadow-sm'
                    : isDark
                    ? 'bg-white/5 text-slate-300 hover:bg-white/10'
                    : 'bg-white/60 text-slate-600 hover:bg-white/90'
                }`}
                aria-pressed={index === active}
                title={`${item.title} — ${item.artist}`}
              >
                <span className="block text-[10px] font-semibold truncate">{item.title}</span>
                <span className={`block text-[9px] truncate ${index === active ? 'text-white/80' : 'opacity-60'}`}>
                  {item.artist}
                </span>
              </button>
            ))}
          </div>

          <div className="px-3 pb-1 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold truncate">{track.title}</div>
              <div className={`text-[9px] truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {track.artist}
              </div>
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setTrack(active - 1)}
                className={navButton}
                aria-label={t('player.prev')}
                title={t('player.prev')}
              >
                ⏮
              </button>
              <button
                type="button"
                onClick={() => setTrack(active + 1)}
                className={navButton}
                aria-label={t('player.next')}
                title={t('player.next')}
              >
                ⏭
              </button>
            </div>
          </div>

          <div className="px-2 pb-1">
            {mounted && (
              <iframe
                key={track.id}
                src={neteaseEmbedUrl(track)}
                title={`${track.title} — ${track.artist} · ${t('player.iframe')}`}
                width="100%"
                height={66}
                frameBorder="0"
                allow="autoplay; encrypted-media"
                className="w-full rounded-lg"
              />
            )}
          </div>

          <div className={`px-3 pb-2.5 text-[9px] leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {t('player.panelNote')}{' '}
            <a
              href={neteaseSongUrl(track)}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-sky-500 hover:text-sky-400"
            >
              {t('player.openIn')} ↗
            </a>
          </div>
        </div>

      <button
        id="btn-music-open"
        type="button"
        onClick={togglePanel}
        aria-expanded={open}
        aria-label={t('player.open')}
        title={t('player.tip')}
        className={`glass-panel rounded-full px-3 py-2 flex items-center gap-1.5 shadow-lg cursor-pointer transition ${
          open ? 'ring-1 ring-sky-400/60' : ''
        }`}
      >
        <span className="text-sm">🎧</span>
        <span className={`text-[11px] font-semibold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
          {t('player.open')}
        </span>
        {open ? <span className="text-[10px] opacity-60">▾</span> : <span className="text-[10px] opacity-60">▴</span>}
      </button>
    </div>
  );
};
