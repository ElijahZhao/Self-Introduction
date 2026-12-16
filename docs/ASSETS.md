# 资产清单与授权 / Asset Inventory & Licensing

本文件汇总展台使用的 3D 模型、音频与第三方素材来源。**代码采用 MIT 许可；下列第三方资产不适用 MIT**，各自遵循表中授权。

## 1. 主角模型（5 个）

5 个 Q 版手办角色由作者自备，来源链：

> 即梦 AI 生成三视图 → 腾讯混元 3D 生成模型 → 作者本人所有

| 文件（`public/models/`） | 名称 | 体积 | 三角面 |
|---|---|---|---|
| `char-classic-capybara.glb` | 电竞抱卡皮巴拉版（默认） | 738 KB | 81,544 |
| `char-scholar.glb` | 学霸版 | 812 KB | 87,202 |
| `char-worker.glb` | 打工人版 | 744 KB | 88,076 |
| `char-home.glb` | 居家慵懒版 | 826 KB | 89,540 |
| `char-sports.glb` | 足球运动活力版 | 1.00 MB | 86,584 |

- **资产管线**：连通域抽件（正面带脸副本）→ 减面（≤10 万面）→ 贴图 2K 降采样 WebP → Draco 压缩。
- 角色模型为静态 GLB（无骨骼动画），待机呼吸浮动由 `ThreeCanvas` 的 `characterPivot` 位移实现。
- 版权归仓库作者所有；转载角色渲染图请注明出处。

## 2. 可交互环绕物（4 个）

| 环绕物 | 文件 / 实现 | 授权 |
|---|---|---|
| 🪐 土星（关于我） | `saturn.glb` | 仓库作者提供 |
| ✈️ 折纸飞机（作品） | `ThreeCanvas` 程序化几何，无模型文件 | 代码（MIT） |
| 🎧 地月（联络） | `earth_moon.glb` | 仓库作者提供 |
| 🔮 能量球（技能） | `orb-pickup_sphere-transformed.glb` | [Quaternius Ultimate Space Kit](https://quaternius.com/packs/ultimatespacekit.html)，CC0-1.0 |

## 3. 装饰环绕物（Quaternius，CC0-1.0）

来源：[Quaternius — Ultimate Space Kit](https://quaternius.com/packs/ultimatespacekit.html)

| 文件 | 物件 |
|---|---|
| `orb-planet_5-transformed.glb` | 小行星 |
| `orb-spaceship_finnthefrog-transformed.glb` | 小飞船 |
| `orb-rover_1-transformed.glb` | 月球车 |
| `orb-rover_2-transformed.glb` | 探索车 |

## 4. 场景装饰物（Kenney，CC0-1.0）

来源：[Kenney — Space Kit](https://kenney.nl/assets/space-kit)。静态 GLB、顶点色无贴图、0 骨骼，渲染确定性。

| 文件 | 物件 |
|---|---|
| `decor-speeder.glb` | 悬浮快艇 |
| `decor-satellite-dish.glb` | 卫星天线 |
| `decor-astronaut.glb` | 宇航员 |
| `decor-miner.glb` | 采矿船 |
| `decor-meteor.glb` | 陨石 |

## 5. 场景漫游角色（KayKit / CC-BY）

| 文件 | 物件 | 授权 |
|---|---|---|
| `Knight.glb` | 骑士 | [KayKit — Adventurers](https://kaylousberg.itch.io/adventurers)，CC0-1.0 |
| `Mage.glb` | 法师 | 同上 |
| `Rig_Medium_MovementBasic.glb` | 行走 / 待机动画 | 同上 |
| `Wolf.glb` | 白狼（纯装饰轨道物） | [vinceyanez — Sketchfab](https://sketchfab.com/vinceyanez)，**CC-BY 4.0** |

> **CC-BY 4.0 署名义务**：转载、改编或再分发 `Wolf.glb` 或其衍生渲染时，必须保留对 **vinceyanez** 的署名。仓库内保留本文件即视为署名链的一部分。

## 5.1 访客化身与场景动物（gobkit，CC0-1.0）

来源：[gobkit freebies](https://gobkit.com/freebies)（CC0-1.0）。均为带骨骼的 Q 版低面数 GLB（每只约 90–105 KB），内含 `idle` / `walk` 等动画剪辑，运行时由 `AnimationMixer` 驱动。

| 文件 | 角色 | 用途 |
|---|---|---|
| `visitor/Corgi.glb` | 柯基 | **访客化身**，进入「漫游」后由访客操控；`idle` / `walk` 剪辑，跳跃为代码实现的物理弧线 |
| `animals/Hare.glb` | 野兔 | 地面自由漫步（含 `idle` / `walk`） |
| `animals/Squirrel.glb` | 松鼠 | 同上 |
| `animals/Hedgehog.glb` | 刺猬 | 同上 |
| `animals/Fox.glb` | 狐狸 | 同上 |
| `animals/RockhopperPenguin.glb` | 跳岩企鹅 | 低空盘旋飞行 |
| `animals/Peacock.glb` | 孔雀 | 低空盘旋飞行 |

- 6 只动物约 **70% 时间在外围**带状区域活动、**30%** 靠近内圈（窄屏按比例缩放），不参与点击交互。
- 进入漫游时，柯基与四个可点击入口、巡逻中的骑士与法师保持安全距离。

## 6. 历史素材（已归档，不参与构建）

`Steve.glb`、`Villager.glb`（vinceyanez，CC-BY）与早期 `Soldier.glb` 已从场景移除、从加载进度清单剔除，存放在 `archive/models/`，**不进 `dist`、不被浏览器请求**。若重新启用，需保留对应授权与署名。

## 7. 解码器与音频

- Draco 解码器：本地分发于 `public/draco/`，不依赖 gstatic CDN，大陆网络可访问。解码器本身遵循其上游 Apache-2.0 许可。
- 语音文件（`public/audio/voice/`）：由仓库作者制作或授权使用，版权归作者所有；未配置时前端回退到浏览器 Web Speech API。

### 7.1 官方音乐试听（不托管音频）

`MusicPlayer` 仅嵌入**网易云音乐官方 outchain 播放器**，音频由网易云提供，`dist` 中不含这三首歌的任何音频文件。仓库只保存歌曲 ID 与官方链接：

| 曲目 | 艺人 | 网易云 ID | 官方播放器 |
|---|---|---|---|
| Billie Jean | Michael Jackson | `1697567` | [Outchain](https://music.163.com/outchain/player?type=2&id=1697567&auto=0&height=66) |
| Runaway Baby | Bruno Mars | `27600462` | [Outchain](https://music.163.com/outchain/player?type=2&id=27600462&auto=0&height=66) |
| I Will Survive | Gloria Gaynor | `1431908755` | [Outchain](https://music.163.com/outchain/player?type=2&id=1431908755&auto=0&height=66) |

> 🎧 这三首是商业版权录音，**不进入仓库、不做站内 BGM、不做离线缓存**。播放/暂停、地区限制与版权校验由网易云播放器处理；若某地区无法播放，卡片提供“在网易云打开”外链。不要把外链替换成下载文件或第三方镜像。

## 授权速查

| 资产类别 | 授权 | 义务 |
|---|---|---|
| 代码、构建脚本、页面模板 | MIT | 保留版权与许可声明 |
| 5 个主角模型、语音文件 | 作者所有 | 转载需注明出处；模型版权归作者所有 |
| Quaternius / Kenney / KayKit / gobkit 素材 | CC0-1.0 | 无强制署名，本文件仍保留来源 |
| `Wolf.glb`（vinceyanez） | CC-BY 4.0 | **必须署名 vinceyanez** |
| 访客化身 `Corgi.glb` 与 6 只场景动物 | CC0-1.0（gobkit） | 无强制署名，本文件保留来源 |
| Draco 解码器 | Apache-2.0 | 保留上游许可声明 |

如有授权疑问，请开 issue 或通过仓库主页联系方式沟通。
