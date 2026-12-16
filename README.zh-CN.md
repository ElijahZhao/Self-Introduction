<p align="center">
  <a href="https://elijahzhao.github.io/Self-Introduction/">
    <img src="docs/readme-banner.jpg" alt="3D 互动个人星轨展台：手办主角、星轨环绕物与四个可分享板块" width="100%" />
  </a>
</p>

<h1 align="center">🪐 3D 互动个人星轨展台</h1>

<p align="center">
  <strong>✨ 把手办角色、星轨环绕物、访客柯基漫游和语音讲解放进一个纯前端的 3D 作品集。</strong><br />
  🧭 四个板块可深链分享 · 🌍 中英西德法阿六语 · 🎮 第三人称漫游（桌面 + 手机）<br />
  🛟 WebGL2 失败可降级 · 📴 PWA 离线壳 · ⚡ 零后端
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
  <a href="https://elijahzhao.github.io/Self-Introduction/"><strong>🚀 在线展台</strong></a> ·
  <a href="https://elijahzhao.github.io/Self-Introduction/?p=about">关于我</a> ·
  <a href="https://elijahzhao.github.io/Self-Introduction/?p=projects">代表作品</a> ·
  <a href="https://elijahzhao.github.io/Self-Introduction/?p=hobbies">技能图谱</a> ·
  <a href="https://elijahzhao.github.io/Self-Introduction/?p=contact">联络交流</a>
</p>

<p align="center">
  简体中文 | <a href="README.md">English</a>
</p>

---

## 🧭 目录

- [📖 这是什么](#what-is-this)
- [🖼️ 界面一览](#screens)
- [✨ 精选作品](#selected-work)
- [🧩 核心能力](#what-it-does)
- [🎮 访客漫游](#roam)
- [🏗️ 架构](#architecture)
- [🚀 快速开始](#quick-start)
- [✅ 质量门禁](#quality-gates)
- [🗂️ 内容即配置](#content-as-configuration)
- [🌐 部署与离线能力](#deployment-and-offline)
- [⚠️ 已知限制](#known-limits)
- [🛠️ 维护状态](#maintenance-status)
- [📄 许可与资产](#license-and-assets)

<a id="what-is-this"></a>

## 📖 这是什么

🎬 一个可以直接打开、拖拽、点开的 3D 个人主页。它不把经历排成又一篇纯文本简历，而是做成一座绕轴运行的「星轨展台」：五个手办角色依次出场，土星、纸飞机、地月与能量球沿轨道运行，点开任一环绕物就进入对应板块；场景里还有六只 CC0 吉祥物动物、巡逻的骑士与法师，以及一只**可以被访客亲手操控的柯基化身**——点「🎮 进入漫游」就能以第三人称在展台上四处走动、跳跃。

- 🧭 **四个板块**：关于我、代表作品、技能图谱、联络交流，每个都能单独分享（`?p=about` 等）。
- 🗂️ **七个作品档案、六种语言**：项目卡之外，构建时会为每个项目生成可被搜索引擎读取的静态详情页：中文 `/work/<slug>.html`、英文 `/work/en/<slug>.html`、西语 `/work/es/<slug>.html`、德语 `/work/de/<slug>.html`、法语 `/work/fr/<slug>.html`、阿语 `/work/ar/<slug>.html`（RTL）。
- 🌍 **六种语言**：界面文案中英西德法阿切换，`<html lang>` 同步更新，阿语还会把 `<html dir>` 切到 `rtl`；每个静态作品页都带本地化 `lang` / `hreflang` 标记。语言按钮是下拉菜单，六种语言在 390px 下也能放下。
- 🔎 **六语首页快照**：除中文根页外，构建还生成 `en.html` / `es.html` / `de.html` / `fr.html` / `ar.html` 五个无需 JS 的可读首页（阿语为 RTL），各自带 canonical 与 hreflang 并写入 sitemap；访客打开快照后，SPA 会以对应语言启动。
- 🎮 **访客漫游**：桌面端 WASD / 方向键 + 空格跳跃 + Esc 退出；手机端虚拟摇杆 + 跳跃键，镜头为竖屏单独调过。
- ⚡ **零后端**：没有服务器、数据库或第三方 UI 依赖；构建产物直接托管在 GitHub Pages。

👀 适合想看「3D 交互怎么落地」的开发者，也适合只想快速了解作者经历、不想读长文的人。

> [!TIP]
> 🚀 **第一次来？** 打开[线上展台](https://elijahzhao.github.io/Self-Introduction/)，点土星、纸飞机、能量球或地月；想四处逛逛就点「🎮 进入漫游」。仓库是机房，线上才是展厅。

> 🛠️ 技术细节：React 18 · TypeScript 5.6 · Vite 6 · Three.js r160 · Tone.js · Tailwind CSS v4 · GSAP。

<a id="screens"></a>

## 🖼️ 界面一览

<p align="center">
  <a href="https://elijahzhao.github.io/Self-Introduction/">
    <img src="docs/screenshots/gallery.jpg" alt="桌面星轨舞台（入口名牌与动物）、手机首页与手机触屏漫游" width="100%" />
  </a>
</p>

<p align="center">
  <sub>🖥️ 左：桌面端星轨舞台（四入口名牌 + 动物生态） · 📱 中：手机首页与六语切换 · 🎮 右：手机漫游（虚拟摇杆 + 跳跃键）</sub>
</p>

<p align="center">
  <img src="docs/screenshots/about-card-zh.jpg" alt="关于我卡片：本科探索、项目、预印本与实习经历" width="64%" />
</p>

<p align="center">
  <sub>🪐 <strong>关于我不是第二份简历</strong>：教育、预印本、算法实习与校园经历都在这一张可滚动卡片里，研究方向如实写成「本科探索阶段」。</sub>
</p>

<p align="center">
  <img src="docs/screenshots/about-card-es.jpg" alt="西语关于我卡片：本科探索、项目、预印本与实习经历" width="64%" />
</p>

<p align="center">
  <sub>🇪🇸 同一张卡片的西语版——界面、三种身份（探索者 / 创造者 / 生活家）文案与静态作品页都能在不离开展台的情况下切换。</sub>
</p>

<a id="selected-work"></a>

## ✨ 精选作品

从 7 个作品页里挑 4 个。每条链接都打开构建时生成、零 JS、可爬取的静态详情页。

| 项目 | 一句话 | 作品页 |
|---|---|---|
| 🎬 **CineRec** | 多模态电影推荐；8 个模型统一协议，MovieLens 100K 与 Amazon Video_Games | [打开 →](https://elijahzhao.github.io/Self-Introduction/work/cinerec.html) |
| ✈️ **AeroRec** | 出行智能推荐中台；Oracle 真值 + IPS/SNIPS 评估 | [打开 →](https://elijahzhao.github.io/Self-Introduction/work/aerorec.html) |
| 🥗 **MetaNutri** | 精准营养代谢数字孪生；PPGR 血糖预测与 conformal intervals | [打开 →](https://elijahzhao.github.io/Self-Introduction/work/metanutri.html) |
| 🖼️ **PixelForge** | 图像超分与低光增强全流程；配对数据评估 | [打开 →](https://elijahzhao.github.io/Self-Introduction/work/pixelforge.html) |

🔎 [查看全部 7 个作品页 →](https://elijahzhao.github.io/Self-Introduction/?p=projects)

<a id="what-it-does"></a>

## 🧩 核心能力

| 🧩 能力 | ⚙️ 实现 | 🔬 怎么验证 |
|---|---|---|
| 🎛️ 3D 舞台 | Three.js 场景 + `OrbitControls` 视角漫游；角色待机呼吸由 `characterPivot` 位移驱动；四个可交互环绕物 + 九个装饰环绕物沿同心轨道运行 | 同时渲染 3 个 canvas（舞台 / 极光背景 / 流体光标），无 `pageerror` |
| 🏷️ 入口名牌 | 四个可交互入口（土星 / 纸飞机 / 能量球 / 地月）头顶常驻常显悬浮名牌，每帧把 3D 坐标投影成屏幕坐标，被主角挡住时抬到头顶，漫游时隐藏 | 1440×900 与 390×844 截图检查 DOM 位置 |
| 🐿️ 场景生态 | 6 只 gobkit CC0 骨骼动画动物：野兔 / 松鼠 / 刺猬 / 狐狸在地面漫步，跳岩企鹅 / 孔雀低空盘旋，约 70% 时间在外围、30% 在内圈；KayKit 骑士与法师沿外扩路径巡逻 | 多轮截图确认分布不再挤在中心 |
| 🎮 访客漫游 | 柯基化身（`idle` / `walk` 剪辑）、第三人称跟随镜头、WASD / 方向键 / 空格跳跃 / Esc；手机端虚拟摇杆 + 跳跃键；与入口和巡逻角色自动避让 | 1440×900 与 390×844 两档实测进入、移动、跳跃、退出、横竖屏切换 |
| 🧑‍🚀 角色切换 | 5 个 GLB 主角、底部导航坞切换；其余角色在当前主角加载完成后后台预取，切换不再二次请求 | 切换后 `localStorage` 记住选择，模型秒切 |
| 🔊 声音 | Tone.js 只负责 UI 音效；🎧 **试听** 坞嵌入网易云官方播放器，收录 **Billie Jean**、**Runaway Baby**、**I Will Survive**。音频由网易云提供，仓库不打包任何商业音频；默认不自动播放，合上试听面板播放不中断（播放器保持挂载） | 点击后才加载官方 iframe；`dist` 中没有这三首歌的音频文件，且已在无头 Chromium 验证面板与播放器加载 |
| 🛟 失败兜底 | `ErrorBoundary` + `StageFallback` 四种原因（无 WebGL2 / 上下文丢失 / 模型失败 / 组件异常），带重试与文字介绍入口 | 禁用 WebGL2、注入 `WEBGL_lose_context`、模型 404 三种场景均有可读卡片 |
| 📱 移动端 | 竖屏单独缩放取景（`orbitWorld` + 0.6 缩放）；弹窗正文滚动提示；手机返回键关闭卡片而不是退出站点；漫游时显示按钮、触屏摇杆与跳跃键，Dock 与音乐按钮自动收起 | 390×844 与 1440×900 两档截图比对 |
| 🔎 可发现 | `index.html` 内置视觉隐藏但可爬取的正文、`Person` / `WebSite` JSON-LD、`LICENSE`、robots、sitemap，7 个作品的六语静态页，以及 `en/es/de/fr/ar.html` 五语首页快照 | 搜索抓取看到正文；`/work/**/*.html` 与语言快照全部直接 200 |
| 📡 离线 / 统计 | manifest + 手写 Service Worker；统计默认静默，配置 `VITE_ANALYTICS_ENDPOINT` 后才发送，无 Cookie、尊重 DNT | 断网重载首页与作品页均 200；未配置时产物中 0 处上报端点 |

<a id="roam"></a>

## 🎮 访客漫游

展台中央的主角属于作者，访客操控的是另一位「访客化身」：一只来自 gobkit CC0 素材包的**柯基**（`public/models/visitor/Corgi.glb`，约 104 KB，带 `idle` / `walk` 骨骼动画）。首次打开页面时它会冒出问候气泡，告诉你点「🎮 进入漫游」就能接管它；进入过一次后本次会话内气泡不再出现。

| 🎮 平台 | 进入 / 退出 | 移动 | 跳跃 |
|---|---|---|---|
| 🖥️ 桌面端 | 右下角「🎮 进入漫游」/「🚪 退出漫游」或 `Esc` | `WASD` 或方向键（相对镜头方向） | `空格` |
| 📱 手机 / 触屏 | 左下角「🎮 进入漫游」/ 跳跃键上方「🚪 退出漫游」 | 左下角 128px 虚拟摇杆（推得轻走得慢，松手回中） | 右下角圆形跳跃键 |

- 🎥 **第三人称跟随镜头**：镜头在柯基身后 3.95 单位、高 1.86（竖屏拉远到 5.1 / 2.35，给矮胖的移动视野留出空间），遇骑士 / 法师自动抬高或让其暂时隐身，避免糊镜头。
- 🦘 **跳跃手感**：柯基素材没有 jump 剪辑，跳跃用一段小物理弧线（初速 4.05、重力 13.5）配合挤压拉伸和俯仰倾斜来表现，落地带一个短促的压扁脉冲。
- 🚧 **边界与避让**：活动半径 8.4，撞到四个可点击入口会被推开，骑士与法师会主动让路；退出时镜头、角色姿态与场景角色全部复原。
- 📱 **手机细节**：漫游中 Dock 与音乐按钮淡出，地址栏伸缩 / 横竖屏切换不会再把镜头拉回展台视角；退出后所有界面原样回来。

<p align="center">
  <img src="docs/screenshots/roam-desktop.jpg" alt="桌面端第三人称漫游：柯基化身、跟随镜头与键位提示" width="62%" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/roam-mobile.jpg" alt="手机端漫游：左下摇杆、右下跳跃键与退出按钮" width="20%" />
</p>

<a id="architecture"></a>

## 🏗️ 架构

```mermaid
flowchart LR
  subgraph UI["React 18 + TypeScript"]
    App["App<br/>路由·深链·主题"]
    Dock["PortfolioDock<br/>板块导航"]
    Modal["InfoModal<br/>四个板块"]
    Stage["ThreeCanvas<br/>3D 舞台 + 访客漫游"]
    Music["MusicPlayer<br/>网易云试听坞"]
    App --> Dock
    App --> Modal
    App --> Stage
    App --> Music
  end

  Data[("profileConfig.ts<br/>projects.json<br/>seoIntro.json")] --> App
  Data --> Gen["build-work-pages.mjs<br/>build-seo-pages.mjs"]
  Stage --> Three["Three.js r160<br/>GLTFLoader + DRACO<br/>OrbitControls + AnimationMixer"]
  Stage --> Sound["Tone.js SFX"]
  Music --> Embed["NetEase outchain<br/>官方 iframe 播放器"]
  Build["vite build"] --> Gen
  Gen --> Pages["dist/work/{,en,es,de,fr,ar}/*.html<br/>en/es/de/fr/ar.html<br/>sitemap.xml"]
  Build --> SW["sw.js<br/>manifest.webmanifest"]
```

🧱 构建顺序固定为：

```text
tsc → vite build → build-work-pages → build-seo-pages → build-pwa → size budget
```

🚦 任何一步失败，GitHub Actions 都不会部署。

<a id="quick-start"></a>

## 🚀 快速开始

📦 要求 Node.js 20+，无需任何环境变量。

```bash
git clone https://github.com/ElijahZhao/Self-Introduction.git
cd Self-Introduction
npm ci
npm run dev
```

🌐 打开 `http://localhost:3000`。生产构建与本地预览：

```bash
npm run build
npm run preview          # http://localhost:3000
# 或固定端口给 e2e 用：
npm run preview:e2e      # http://127.0.0.1:4173
```

⌨️ 常用命令：

| ⌨️ 命令 | 🎯 作用 |
|---|---|
| `npm run dev` | 开发服务器（HMR，端口 3000） |
| `npm run build` | 类型检查 + 构建 + 生成作品页 + 生成六语首页快照 + 写入 `sw.js` |
| `npm run preview` | 本地预览构建产物（端口 3000） |
| `npm run typecheck` | 仅 `tsc --noEmit` |
| `npm run lint` | ESLint，`--max-warnings 0` |
| `npm run format` | Prettier 格式化源码与文档 |
| `npm run test` | Vitest 单元测试（纯逻辑） |
| `npm run test:e2e` | Playwright 冒烟（10 个用例）：舞台、深链、返回键、主题、六语切换、六语首页快照与静态作品页（含阿语 RTL） |
| `npm run check:content` | 校验 `projects.json` 的 schema 与唯一 slug |
| `npm run check:size` | 产物体积预算，超限即失败 |

> 🧪 本地跑 e2e 若想复用系统 Chromium，可加 `PLAYWRIGHT_CHROMIUM_PATH=/path/to/chromium npm run test:e2e`；CI 会自行安装 Playwright Chromium。

<a id="quality-gates"></a>

## ✅ 质量门禁

📊 以下数字来自 2026-12-16 的构建，CI 每一步都会重跑：

| 🚦 门禁 | 📈 当前结果 |
|---|---|
| TypeScript | `tsc --noEmit` 通过 |
| ESLint | 0 error / 0 warning（`--max-warnings 0`） |
| 单元测试 | 17 passed（`vitest`，4 个文件） |
| 端到端 | 10 个用例通过（`playwright`，zh-CN；CI 下失败自动重试 1 次） |
| 内容 schema | `projects.json OK.`（7 个项目，唯一 slug） |
| 产物体积 | 11.22 MiB 总量 · 1277 KiB app JS · 646 KiB 最大 chunk · 51 KiB CSS |
| 部署 | `Deploy to GitHub Pages` workflow 在 `main` 上自动执行 |

🛡️ 体积预算写死在 `scripts/check-dist-size.mjs`：总量 ≤ 12 MiB、app JS ≤ 1.25 MiB、单 chunk ≤ 0.65 MiB、CSS ≤ 60 KiB。超一点就构建失败，避免“下次再优化”变成永远不优化。

<a id="content-as-configuration"></a>

## 🗂️ 内容即配置

🧱 项目卡不写在组件里，而是集中在 [`src/data/projects.json`](src/data/projects.json)：

```json
{
  "version": 2,
  "updatedAt": "2026-12-11",
  "projects": [
    {
      "slug": "cinerec",
      "name": "CineRec",
      "tagline": "多模态电影推荐系统",
      "desc": "……",
      "tech": ["Python", "PyTorch", "FastAPI"],
      "highlights": ["……"],
      "repoUrl": "https://github.com/ElijahZhao/cinerec",
      "papers": [
        { "title": "CineRec: A Practical Multi-Modal Recommender Study…", "url": "https://doi.org/…" }
      ]
    }
  ]
}
```

- 🔗 `slug` 唯一（kebab-case），同时决定静态页地址 `/work/<slug>.html`、`/work/en/<slug>.html`、`/work/es|de|fr|ar/<slug>.html`；改一个文件，六语详情页与 `sitemap.xml` 自动重建。
- 📝 可选 `papers` 会渲染成「预印本」入口，并把 DOI 写进详情页 `CreativeWork` 的 `citation`。
- 🧪 `npm run check:content` 在 CI 构建前执行；字段写错、slug 重复、URL 非法都会直接拦住部署。

<a id="deployment-and-offline"></a>

## 🌐 部署与离线能力

- 🚀 **部署**：推送 `main` 后，GitHub Actions 依次执行 typecheck → lint → unit → content schema → build → size budget → 静态作品页存在性检查 → e2e，再上传 Pages artifact 并部署。详见 [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)。
- 📴 **PWA**：构建产物含 `manifest.webmanifest` 与 `sw.js`（每次构建换 cache id，activate 清旧缓存）。导航请求走 network-first，避免旧 HTML 壳挡住新版本；`/assets/`、`/models/`、`/draco/`、`/audio/` 走 stale-while-revalidate。开发模式不注册 Service Worker；网易云试听坞为在线能力，不做本地缓存。
- 📊 **统计（默认关闭）**：构建时设置 `VITE_ANALYTICS_ENDPOINT` 才启用；载荷只有 `event / path / lang / ts / detail`，无 Cookie、无访客 ID，并尊重 `Do Not Track`。事件：`page_view`、`module_open`、`persona_switch`、`project_page_open`。
- 🔗 **深链**：`?p=about`、`?p=projects`、`?p=hobbies`、`?p=contact`；`Esc` 或手机返回键关闭卡片，不会把页面退出去。

<a id="known-limits"></a>

## ⚠️ 已知限制

- 🌐 **WebGL2 是硬门槛**：不支持时不会白屏，但只剩文字介绍卡，3D 体验不可用。
- 📦 **首次加载有模型成本**：`dist` 约 11 MiB；正常网络等主角 + 土星 / 地月 / 能量球，弱网降到只等主角 + 能量球，其余装饰物后台补载；访客柯基与六只动物也在后台异步加载，不阻塞主展台首屏。
- 🔄 **内容改动需要重新构建**：没有 CMS 或后端，改项目请编辑 `projects.json` 后重新部署。
- 🧍 **主角是静态 GLB**：五个手办主角没有骨骼动画，呼吸与入场靠代码位移/补间；有骨骼动画的是访客柯基、六只动物和骑士 / 法师。更换主角模型需重新走减面、WebP 贴图与 Draco 管线。
- 🎮 **漫游只有步行与跳跃**：没有奔跑、二段跳或冲刺；柯基素材本身没有跳跃剪辑，跳跃由程序物理与挤压拉伸模拟。
- 👤 **单人维护**：更新节奏取决于作者时间，但 CI 会保证每次提交不破坏构建与冒烟测试。

<a id="maintenance-status"></a>

## 🛠️ 维护状态

| 📌 状态 | 🧾 内容 |
|---|---|
| ✅ 已上线 | 深链与返回键、静态可读内容与六语首页快照、PWA 离线壳、作品详情页、内容 schema、可选统计、e2e + 体积预算、四入口悬浮名牌、场景动物与巡逻角色、访客柯基第三人称漫游（桌面键盘 + 手机摇杆 / 跳跃键）、试听面板关闭后不中断播放 |
| ⏸️ 暂缓 | 简历 PDF 入口（作者明确放弃）、主角 GLB 替换、双锁文件治理、长线作品化扩展（均明确不在当前范围） |
| 💬 欢迎 | Bug 报告、文案纠错、可访问性建议；请开 [Issue](https://github.com/ElijahZhao/Self-Introduction/issues) |

<a id="license-and-assets"></a>

## 📄 许可与资产

- 💻 **代码**：MIT，见 [LICENSE](LICENSE)。
- 🎨 **第三方资产**：不适用 MIT。完整来源、体积、三角面与授权义务见 [`docs/ASSETS.md`](docs/ASSETS.md)。
- 🏷️ **必须保留的署名**：`Wolf.glb` 为 **CC-BY 4.0**，转载或衍生须署名 [vinceyanez](https://sketchfab.com/vinceyanez)；Quaternius / Kenney / KayKit / gobkit 素材（含访客柯基与六只场景动物）为 CC0-1.0；五个主角模型与语音文件版权归作者所有。

<p align="center">
  <sub>✨ Built with React, Three.js and too many orbit calculations.</sub>
</p>

> [!TIP]
> ⭐ **如果这个展台给你的作品集带来灵感，点个 Star 能让更多人看到它。**