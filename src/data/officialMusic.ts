/**
 * Official music links.
 *
 * The three recordings below are commercial, copyrighted releases. They are
 * NOT bundled into this repository. Instead, the site embeds NetEase Cloud
 * Music's official outchain player, so the audio is streamed and controlled by
 * NetEase. The repo only stores song IDs and official URLs.
 *
 * IDs are chosen from playable official NetEase versions in the target region;
 * the original album editions of Billie Jean / Runaway Baby are VIP-locked.
 * Do not replace `neteaseId` with a downloaded file or a third-party mirror:
 * that would turn a link into public redistribution. See `docs/ASSETS.md`.
 */

export interface OfficialTrack {
  id: string;
  title: string;
  artist: string;
  /** NetEase Cloud Music song id, used only by the official outchain player. */
  neteaseId: number;
}

export const OFFICIAL_TRACKS: OfficialTrack[] = [
  {
    id: 'billie-jean',
    title: 'Billie Jean',
    artist: 'Michael Jackson',
    neteaseId: 1697567,
  },
  {
    id: 'runaway-baby',
    title: 'Runaway Baby',
    artist: 'Bruno Mars',
    neteaseId: 27600462,
  },
  {
    id: 'i-will-survive',
    title: 'I Will Survive',
    artist: 'Gloria Gaynor',
    neteaseId: 1431908755,
  },
];

export const neteaseEmbedUrl = (track: OfficialTrack): string =>
  `https://music.163.com/outchain/player?type=2&id=${track.neteaseId}&auto=0&height=66`;

export const neteaseSongUrl = (track: OfficialTrack): string =>
  `https://music.163.com/#/song?id=${track.neteaseId}`;
