/**
 * Opt-in vocal background-music playlist.
 *
 * All three files are 88-second excerpts of CC0 1.0 recordings by HoliznaCC0,
 * sourced from Free Music Archive and trimmed/faded locally. CC0 does not
 * require attribution, but the source is kept here so the provenance stays
 * auditable and the tracks can be replaced without hunting through the code.
 *
 * To swap in your own music: drop an `.m4a`/`.mp3` into `public/audio/music/`,
 * add an entry below, and keep the licence/source fields honest. Do not commit
 * a commercial track unless you hold the right to redistribute it from a public
 * repository. See `docs/ASSETS.md`.
 */

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  /** Path relative to `public/`; resolved through `resolveAssetUrl`. */
  file: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
}

export const MUSIC_TRACKS: MusicTrack[] = [
  {
    id: 'georgia',
    title: 'Georgia',
    artist: 'HoliznaCC0',
    file: 'audio/music/georgia.m4a',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    sourceUrl: 'https://freemusicarchive.org/music/holiznacc0/music-from-the-vault/georgia',
  },
  {
    id: 'hard-to-love',
    title: 'Hard To Love',
    artist: 'HoliznaCC0',
    file: 'audio/music/hard-to-love.m4a',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    sourceUrl:
      'https://freemusicarchive.org/music/holiznacc0/music-from-the-vault/hard-to-love',
  },
  {
    id: 'golden-woman',
    title: 'Golden Woman From A Dream V2',
    artist: 'HoliznaCC0',
    file: 'audio/music/golden-woman.m4a',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    sourceUrl:
      'https://freemusicarchive.org/music/holiznacc0/music-from-the-vault/golden-woman-from-a-dream-v2',
  },
];
