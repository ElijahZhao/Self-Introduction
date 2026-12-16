<p align="center">
  <a href="https://elijahzhao.github.io/Self-Introduction/">
    <img src="docs/readme-banner-en.jpg" alt="Interactive 3D portfolio: chibi characters, orbiting objects and four shareable sections" width="100%" />
  </a>
</p>

<h1 align="center">🪐 Interactive 3D Avatar Portfolio</h1>

<p align="center">
  <strong>✨ A hand-crafted 3D portfolio that turns a résumé into a star-orbit stage — visitors can even steer a corgi around it.</strong><br />
  🧭 Four shareable sections · 🌍 six languages (中 / EN / ES / DE / FR / AR) · 🎮 third-person roam on desktop and phone<br />
  🛟 graceful WebGL2 fallback · 📴 PWA offline shell · ⚡ zero backend
</p>

<p align="center">
  <a href="https://github.com/ElijahZhao/Self-Introduction/actions/workflows/deploy.yml">
    <img src="https://github.com/ElijahZhao/Self-Introduction/actions/workflows/deploy.yml/badge.svg?branch=main" alt="Deploy to GitHub Pages" />
  </a>
  <img src="https://img.shields.io/badge/license-MIT-2ea44f?style=flat-square" alt="MIT License" />
  <img src="https://img.shields.io/badge/PWA-offline--ready-5ba8ff?style=flat-square" alt="PWA offline ready" />
  <img src="https://img.shields.io/badge/stack-React%2018%20%7C%20Three.js%20r160-111827?style=flat-square" alt="React 18 + Three.js r160" />
</p>

<p align="center">
  <a href="https://elijahzhao.github.io/Self-Introduction/"><strong>🚀 Live Demo</strong></a> ·
  <a href="https://elijahzhao.github.io/Self-Introduction/?p=about">About</a> ·
  <a href="https://elijahzhao.github.io/Self-Introduction/?p=projects">Projects</a> ·
  <a href="https://elijahzhao.github.io/Self-Introduction/?p=hobbies">Skills</a> ·
  <a href="https://elijahzhao.github.io/Self-Introduction/?p=contact">Contact</a>
</p>

<p align="center">
  <a href="README.zh-CN.md">简体中文</a> | English
</p>

---

## 🧭 Contents

- [📖 What is this](#what-is-this)
- [🖼️ Screens](#screens)
- [✨ Selected work](#selected-work)
- [🧩 What it does](#what-it-does)
- [🎮 Visitor roam](#roam)
- [🏗️ Architecture](#architecture)
- [🚀 Quick start](#quick-start)
- [✅ Quality gates](#quality-gates)
- [🗂️ Content as configuration](#content-as-configuration)
- [🌐 Deployment and offline](#deployment-and-offline)
- [⚠️ Known limits](#known-limits)
- [🛠️ Maintenance status](#maintenance-status)
- [📄 License and assets](#license-and-assets)

<a id="what-is-this"></a>

## 📖 What is this

🎬 A 3D portfolio you can open, drag and click through. Instead of another wall of text, it is a star-orbit stage: five chibi characters make a staggered entrance, Saturn, a paper plane, Earth & Moon and an energy orb orbit the stage, and opening any orbiting object reveals the matching section. Around them live six CC0 mascot animals, a patrolling knight and mage, and a **corgi avatar that visitors can drive themselves** — hit “🎮 Enter roam” to walk and jump around the stage in third person.

- 🧭 **Four sections** — About, Projects, Skills, Contact — each with its own shareable URL (`?p=about`, etc.).
- 🗂️ **Seven project pages, six languages** — beyond the in-scene cards, the build generates a static, crawlable page per project at `/work/<slug>.html` (Chinese) and `/work/{en,es,de,fr,ar}/<slug>.html`, with Arabic rendered right-to-left.
- 🌍 **Six languages** — Chinese, English, Spanish, German, French and Arabic switch at runtime, `<html lang>` follows, and every static project page carries localized `lang` / `hreflang` metadata.
- 🔎 **Localized home snapshots** — besides the Chinese root, the build emits JS-free `en.html` / `es.html` / `de.html` / `fr.html` / `ar.html` landing snapshots (RTL for Arabic), each with canonical/hreflang tags and a sitemap entry; opening one boots the SPA in that language.
- 🎮 **Visitor roam** — desktop: WASD / arrows to move, Space to jump, Esc to exit; phone: an on-screen stick and jump button with a portrait-tuned chase camera.
- ⚡ **No backend** — no server, database or third-party UI service; the build output is static and hosted on GitHub Pages.

👀 It is for developers who want to see how a 3D interaction is engineered, and for anyone who wants the short version of the author's background without reading a long document.

> [!TIP]
> 🚀 **First visit?** Open the [live stage](https://elijahzhao.github.io/Self-Introduction/) and click Saturn, the paper plane, the orb or the Moon — or hit “🎮 Enter roam” to wander around. This repo is the engine room; the demo is the tour.

> 🛠️ Stack: React 18 · TypeScript 5.6 · Vite 6 · Three.js r160 · Tone.js · Tailwind CSS v4 · GSAP.

<a id="screens"></a>

## 🖼️ Screens

<p align="center">
  <a href="https://elijahzhao.github.io/Self-Introduction/">
    <img src="docs/screenshots/gallery.jpg" alt="Desktop orbit stage with entry name tags and animals, phone home and touch roam controls" width="100%" />
  </a>
</p>

<p align="center">
  <sub>🖥️ Left: desktop orbit stage (four entry name tags + animal ecosystem) · 📱 Middle: phone home with language switcher · 🎮 Right: phone roam with virtual stick and jump button</sub>
</p>

<p align="center">
  <img src="docs/screenshots/about-card-en.jpg" alt="About card: undergraduate exploration, projects, preprints and internship" width="64%" />
</p>

<p align="center">
  <sub>🪐 <strong>About is the CV, not a second résumé</strong> — education, preprints, an algorithm internship and campus work live inside one scrollable card, with research interests honestly framed as undergraduate exploration.</sub>
</p>

<p align="center">
  <img src="docs/screenshots/about-card-es.jpg" alt="Spanish About card: undergraduate exploration, projects, preprints and internship" width="64%" />
</p>

<p align="center">
  <sub>🇪🇸 The same card in Spanish — the interface, three-persona copy (Explorer / Creator / Lifestyle) and static project pages all switch without leaving the stage.</sub>
</p>

<a id="selected-work"></a>

## ✨ Selected work

Four cases from the seven project pages. Each link opens a zero-JS, crawlable detail page generated at build time.

| Project | One-line | Case page |
|---|---|---|
| 🎬 **CineRec** | Multimodal movie recommender; eight models under one protocol on MovieLens 100K and Amazon Video_Games | [Open →](https://elijahzhao.github.io/Self-Introduction/work/en/cinerec.html) |
| ✈️ **AeroRec** | Travel recommendation platform with Oracle ground truth and IPS/SNIPS evaluation | [Open →](https://elijahzhao.github.io/Self-Introduction/work/en/aerorec.html) |
| 🥗 **MetaNutri** | Precision-nutrition digital twin with PPGR glucose prediction and conformal intervals | [Open →](https://elijahzhao.github.io/Self-Introduction/work/en/metanutri.html) |
| 🖼️ **PixelForge** | Super-resolution and low-light restoration pipeline with paired evaluation | [Open →](https://elijahzhao.github.io/Self-Introduction/work/en/pixelforge.html) |

🔎 [See all seven project pages →](https://elijahzhao.github.io/Self-Introduction/?p=projects)

<a id="what-it-does"></a>

## 🧩 What it does

| 🧩 Feature | ⚙️ How it works | 🔬 How it is verified |
|---|---|---|
| 🎛️ 3D stage | A Three.js scene with `OrbitControls`; idle breathing driven by `characterPivot`; four interactive objects plus nine decorative ones on concentric orbits | Three canvases (stage, aurora backdrop, fluid cursor) and zero `pageerror` |
| 🏷️ Entry name tags | The four clickable orbiters (Saturn, paper plane, orb, Earth & Moon) carry always-visible floating name tags — each frame projects the 3D anchor into screen space, lifts the tag above the protagonist when occluded, and hides it while roaming | DOM positions checked by screenshots at 1440×900 and 390×844 |
| 🐿️ Stage ecosystem | Six gobkit CC0 rigged animals: hare, squirrel, hedgehog and fox amble on the ground while a rockhopper penguin and a peacock circle low overhead — roughly 70% of the time on the outer ring, 30% near the centre; the KayKit knight and mage patrol expanded outer paths | Repeated screenshots confirm they spread out instead of crowding the centre |
| 🎮 Visitor roam | Corgi avatar (`idle` / `walk` clips), third-person chase camera, WASD / arrows / Space jump / Esc; phone virtual stick + jump button; gives way to clickable entries and wandering characters | Enter, move, jump, exit and orientation change tested at 1440×900 and 390×844 |
| 🧑‍🚀 Characters | Five GLB characters switched from the bottom dock; the other four are prefetched once the active one is ready | The choice persists in `localStorage`; switching avoids a second network round-trip |
| 🔊 Sound | Tone.js drives UI SFX; a 🎧 **Listen** dock embeds NetEase Cloud Music's official player for **Billie Jean**, **Runaway Baby** and **I Will Survive**. Audio is streamed by NetEase and never bundled into the repo; playback stays opt-in and closing the listening panel does not stop playback (the player stays mounted) | The dock loads the official iframe only on click; `dist` contains no commercial audio files, and the panel/iframe was verified in headless Chromium |
| 🛟 Failure | `ErrorBoundary` + `StageFallback` for four reasons (no WebGL2, context lost, model failure, component error), with retry and a text-only entry | WebGL2 disabled, `WEBGL_lose_context`, and model 404 all produce a readable card |
| 📱 Mobile | A separate portrait framing (`orbitWorld` + 0.6 scale), scroll hint in modals, phone back button closes the card, and in roam the button, touch stick and jump button appear while the dock and music button step aside | Screenshot comparison at 390×844 and 1440×900 |
| 🔎 Discovery | A visually hidden but crawlable intro in `index.html`, `Person` / `WebSite` JSON-LD, robots, sitemap, six-language static pages for all seven projects, and `en/es/de/fr/ar.html` home snapshots | Crawlers see text; `/work/**/*.html` and the language snapshots all return 200 |
| 📡 Offline | Manifest plus a hand-written Service Worker; analytics stay silent until `VITE_ANALYTICS_ENDPOINT` is set, with no cookies and DNT respected | Offline reload of the home and project pages returns 200; the default build contains no endpoint string |

<a id="roam"></a>

## 🎮 Visitor roam

The protagonist in the middle of the pedestal belongs to the author; what visitors control is a separate **visitor avatar** — a corgi from the gobkit CC0 pack (`public/models/visitor/Corgi.glb`, ~104 KB, with `idle` / `walk` skeletal clips). On first load it pops a greeting bubble telling you to tap “🎮 Enter roam” to take it over; after the first roam the bubble stays away for the rest of the session.

| 🎮 Platform | Enter / exit | Move | Jump |
|---|---|---|---|
| 🖥️ Desktop | “🎮 Enter roam” / “🚪 Exit roam” at the bottom right, or `Esc` | `WASD` or arrow keys (camera-relative) | `Space` |
| 📱 Phone / touch | “🎮 Enter roam” bottom left; “🚪 Exit roam” above the jump button | 128px virtual stick bottom left (push lightly to walk slowly, release to recentre) | Round jump button bottom right |

- 🎥 **Third-person chase camera** — sits 3.95 units behind the corgi at height 1.86 (pulled back to 5.1 / 2.35 in portrait), lifts or temporarily hides the knight and mage when they would block the lens.
- 🦘 **Jump feel** — the corgi pack ships no jump clip, so the hop is a small physics arc (initial velocity 4.05, gravity 13.5) plus squash-and-stretch and a nose tilt, with a short squash pulse on landing.
- 🚧 **Bounds and avoidance** — roaming radius 8.4; the corgi is pushed away from the four clickable entries, and the knight and mage step aside; exiting restores the camera, pose and every scene character.
- 📱 **Phone details** — the dock and music button fade out while roaming, URL-bar resizes and orientation changes no longer snap the camera back to the stage view, and the interface returns intact on exit.

<p align="center">
  <img src="docs/screenshots/roam-desktop.jpg" alt="Desktop third-person roam: corgi avatar, chase camera and keyboard hint" width="62%" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/roam-mobile.jpg" alt="Phone roam: stick bottom left, jump button bottom right and exit button" width="20%" />
</p>

<a id="architecture"></a>

## 🏗️ Architecture

```mermaid
flowchart LR
  subgraph UI["React 18 + TypeScript"]
    App["App<br/>routing·deep links·theme"]
    Dock["PortfolioDock<br/>section navigation"]
    Modal["InfoModal<br/>four sections"]
    Stage["ThreeCanvas<br/>3D stage + visitor roam"]
    Music["MusicPlayer<br/>NetEase listening dock"]
    App --> Dock
    App --> Modal
    App --> Stage
    App --> Music
  end

  Data[("profileConfig.ts<br/>projects.json<br/>seoIntro.json")] --> App
  Data --> Gen["build-work-pages.mjs<br/>build-seo-pages.mjs"]
  Stage --> Three["Three.js r160<br/>GLTFLoader + DRACO<br/>OrbitControls + AnimationMixer"]
  Stage --> Sound["Tone.js SFX"]
  Music --> Embed["NetEase outchain<br/>official iframe player"]
  Build["vite build"] --> Gen
  Gen --> Pages["dist/work/{,en,es,de,fr,ar}/*.html<br/>en/es/de/fr/ar.html<br/>sitemap.xml"]
  Build --> SW["sw.js<br/>manifest.webmanifest"]
```

🧱 The build order is fixed:

```text
tsc → vite build → build-work-pages → build-seo-pages → build-pwa → size budget
```

🚦 If any step fails, GitHub Actions does not deploy.

<a id="quick-start"></a>

## 🚀 Quick start

📦 Node.js 20+ is required. No environment variables are needed.

```bash
git clone https://github.com/ElijahZhao/Self-Introduction.git
cd Self-Introduction
npm ci
npm run dev
```

🌐 Open `http://localhost:3000`. To build and preview the production output:

```bash
npm run build
npm run preview          # http://localhost:3000
# or the fixed port used by e2e:
npm run preview:e2e      # http://127.0.0.1:4173
```

⌨️ Common commands:

| ⌨️ Command | 🎯 Purpose |
|---|---|
| `npm run dev` | Dev server with HMR (port 3000) |
| `npm run build` | Typecheck, build, generate project pages, localized home snapshots and `sw.js` |
| `npm run preview` | Preview the production build (port 3000) |
| `npm run typecheck` | `tsc --noEmit` only |
| `npm run lint` | ESLint with `--max-warnings 0` |
| `npm run format` | Prettier for source and docs |
| `npm run test` | Vitest unit tests for pure logic |
| `npm run test:e2e` | Playwright smoke (10 tests): stage, deep links, back button, theme, six-language switching, localized home snapshots and static project pages (including Arabic RTL) |
| `npm run check:content` | Validate `projects.json` schema and unique slugs |
| `npm run check:size` | Bundle-size budget; fails when exceeded |

> 🧪 To reuse a system Chromium locally, run `PLAYWRIGHT_CHROMIUM_PATH=/path/to/chromium npm run test:e2e`; CI installs Playwright Chromium itself.

<a id="quality-gates"></a>

## ✅ Quality gates

📊 Numbers below are from the 2026-12-16 build. CI re-runs every step:

| 🚦 Gate | 📈 Current result |
|---|---|
| TypeScript | `tsc --noEmit` passes |
| ESLint | 0 errors / 0 warnings (`--max-warnings 0`) |
| Unit tests | 17 passed (`vitest`, 4 files) |
| End-to-end | 10 tests passed (`playwright`, zh-CN; one automatic CI retry on failure) |
| Content schema | `projects.json OK.` (7 projects, unique slugs) |
| Bundle size | 11.22 MiB total · 1277 KiB app JS · 646 KiB largest chunk · 51 KiB CSS |
| Deployment | `Deploy to GitHub Pages` runs automatically on `main` |

🛡️ The budget lives in `scripts/check-dist-size.mjs`: total ≤ 12 MiB, app JS ≤ 1.25 MiB, largest chunk ≤ 0.65 MiB, CSS ≤ 60 KiB. A single overshoot fails the build, so "optimise later" cannot quietly become "never".

<a id="content-as-configuration"></a>

## 🗂️ Content as configuration

🧱 Project cards are not hard-coded in components. They live in [`src/data/projects.json`](src/data/projects.json):

```json
{
  "version": 2,
  "updatedAt": "2026-12-11",
  "projects": [
    {
      "slug": "cinerec",
      "name": "CineRec",
      "tagline": "Multimodal movie recommender",
      "desc": "...",
      "tech": ["Python", "PyTorch", "FastAPI"],
      "highlights": ["..."],
      "repoUrl": "https://github.com/ElijahZhao/cinerec",
      "papers": [
        { "title": "CineRec: A Practical Multi-Modal Recommender Study...", "url": "https://doi.org/..." }
      ]
    }
  ]
}
```

- 🔗 `slug` is unique (kebab-case) and defines the static page URLs `/work/<slug>.html` and `/work/{en,es,de,fr,ar}/<slug>.html`. Editing this one file rebuilds all detail pages and `sitemap.xml`.
- 📝 Optional `papers` renders a “Preprint” entry and adds the DOI to the page's `CreativeWork` `citation`.
- 🧪 `npm run check:content` runs before the build in CI; a bad field, duplicate slug or invalid URL fails the deploy.

<a id="deployment-and-offline"></a>

## 🌐 Deployment and offline

- 🚀 **Deployment**: pushing to `main` triggers typecheck → lint → unit → content schema → build → size budget → static work pages check → e2e, then uploads the Pages artifact and deploys. See [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).
- 📴 **PWA**: the build emits `manifest.webmanifest` and `sw.js` (a new cache id per build; old caches are removed on activate). Navigations are network-first so an old HTML shell never hides a new deploy; `/assets/`, `/models/`, `/draco/` and `/audio/` are stale-while-revalidate. The Service Worker is registered in production only. The NetEase listening dock is online-only and is not cached locally.
- 📊 **Analytics (off by default)**: only enabled when `VITE_ANALYTICS_ENDPOINT` is set at build time. The payload contains `event / path / lang / ts / detail` — no cookies, no visitor IDs — and Do Not Track is respected. Events: `page_view`, `module_open`, `persona_switch`, `project_page_open`.
- 🔗 **Deep links**: `?p=about`, `?p=projects`, `?p=hobbies`, `?p=contact`. `Esc` or the phone back button closes the card without leaving the page.

<a id="known-limits"></a>

## ⚠️ Known limits

- 🌐 **WebGL2 is required**: without it the site does not go blank, but only the text fallback remains.
- 📦 **Models cost bytes on first load**: `dist` is about 11 MiB. On a normal link the overlay waits for the character, Saturn, Earth & Moon and the energy orb; on a constrained link it waits only for the character and the orb, with decorations streaming in the background; the visitor corgi and the six animals also load asynchronously in the background and never block the first stage frame.
- 🔄 **Content changes need a rebuild**: there is no CMS or backend; edit `projects.json` and redeploy.
- 🧍 **The protagonists are static GLBs**: the five chibi characters have no skeletal animation; breathing and entrances are transform/tween driven. The rigged ones are the visitor corgi, the six animals and the knight / mage. Replacing a protagonist means re-running decimation, WebP textures and Draco compression.
- 🎮 **Roam is walk and jump only**: no run, double jump or sprint; the corgi pack has no jump clip, so the hop is simulated with physics and squash-and-stretch.
- 👤 **Single maintainer**: update cadence depends on the author's time, but CI keeps every commit from breaking the build or the smoke tests.

<a id="maintenance-status"></a>

## 🛠️ Maintenance status

| 📌 Status | 🧾 Items |
|---|---|
| ✅ Shipped | Deep links and back button, crawlable static content and localized home snapshots, PWA offline shell, project pages, content schema, opt-in analytics, e2e and size budget, four entry name tags, stage animals and patrolling characters, visitor corgi third-person roam (desktop keyboard + phone stick / jump), uninterrupted playback after closing the listening panel |
| ⏸️ Deferred | Résumé PDF entry (explicitly dropped by the author), protagonist GLB replacement, dual lockfile cleanup, long-term expansion (all explicitly out of scope for now) |
| 💬 Welcome | Bug reports, copy fixes, accessibility suggestions — please open an [Issue](https://github.com/ElijahZhao/Self-Introduction/issues) |

<a id="license-and-assets"></a>

## 📄 License and assets

- 💻 **Code**: MIT, see [LICENSE](LICENSE).
- 🎨 **Third-party assets**: not covered by MIT. Full sources, sizes, triangle counts and licence obligations are in [`docs/ASSETS.md`](docs/ASSETS.md).
- 🏷️ **Attribution that must be kept**: `Wolf.glb` is **CC-BY 4.0** — credit [vinceyanez](https://sketchfab.com/vinceyanez) when redistributing or deriving from it. Quaternius / Kenney / KayKit / gobkit assets (including the visitor corgi and the six stage animals) are CC0-1.0; the five character models and voice files are copyright the author.

<p align="center">
  <sub>✨ Built with React, Three.js and too many orbit calculations.</sub>
</p>

> [!TIP]
> ⭐ **If this project gives you ideas for your own portfolio, a star helps more people find it.**