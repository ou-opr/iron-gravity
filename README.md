# 铁引力 · IRON GRAVITY

中文循证健身指南网站：**动作库 + 训练计划 + 饮食营养 + 创作者视频精选 + 训练日志 + 证据与来源**。
纯静态、零运行时依赖、零 CDN、**双击 `index.html` 即用**（离线可用）；带一个最小构建层与可移植的自动化门禁。

> **仓库结构**：整个仓库（含 `.git` 历史、`.github`、本 README、LICENSE）都装在 `iron gravity/` 这一个文件夹里。
> 外层 `D:\健身\` 只是容器（放一份说明 + 这个文件夹），项目可以整体打包搬走。仓库根即本目录，所以下面的所有路径都相对这里。

## Windows 桌面版

Windows x64 可使用单文件桌面程序，双击打开，无需运行本地服务器。网页和桌面版分别保存数据。原网页用户请先导出 JSON，再从桌面版的「数据」入口导入。[使用、迁移和构建说明](desktop/README.md)

## v2.1.0 · 训练记录与恢复

- 单动作模式下可收起图解并回到待填组。输入重量后按 Enter 进入次数栏，再按 Enter 确认并跳到下一组。平板支撑等动作支持秒数与快速加时。
- 仅预填重量不计入正式训练。沿用上次时，虚线标出的组需修改次数、秒数或勾选才能计入。CSV 最后一列新增“时长秒”，旧记录仍按原单位读取。
- 新手与 5×5 模板分别计算进阶。其他模板在没有明确数值规则时保留上次记录，不自动给出增量。周中按上周同期比较。
- 打开「训练日志 → 数据管理 → 检查与导入备份」核对文件，可只恢复部分数据。勾选空类别会清空对应数据。导入前建议导出当前记录。
- 「本机恢复点」默认关闭。开启后立即创建一份，每次保存训练或体测都会更新，最多保留最近 5 份。恢复点保存在当前站点的 IndexedDB，清除数据或换设备前仍应导出 JSON。旧版无法完整识别新版的秒数和预填标记。
- 营养目标与分项热量冲突时显示差额依据，并停用保存和餐单生成。

## v2.0.0 · 训练中心

<p align="center">
  <img src="docs/screenshots/v2-home.png" width="75%" alt="首页展示当前训练、本周进度与经典动作">
  <img src="docs/screenshots/v2-log.png" width="21%" alt="手机日志在单动作模式下可展开分步图解">
</p>

- **60 个动作、133 个阶段**。进入动作详情或弹窗，点击编号查看单个姿势，用「对照」并排比较首尾，或拖动「叠图」的滑杆。导出的独立 SVG 保留所有阶段和肌群面板。
- **8 套课表**。新增「双日哑铃全身」和「器械起步」。可以复制模板，也可以在「创建我的课表」里选择训练日、逐日加动作、修改组次和调整顺序。
- **随练随查**。在单动作模式展开「查看当前动作图解」，切换动作时图解随之更新。详情页可查该动作最近八次记录，计划页可切换近八周查看每周汇总。
- **全站搜索**。使用放大镜或 Ctrl / ⌘ + K 查页面、动作和器械。手机底栏「更多」可打开所有栏目。

![高脚杯深蹲分步图解与肌群对照](docs/screenshots/v2-move.png)

[2.0 使用说明与验证](docs/STUDIO-2.0.md) · [1.6 界面记录](docs/REDESIGN-1.6.md) · [项目评估](docs/UPGRADE-1.5.md) · [变更记录](CHANGELOG.md)

### 从上次练到的地方继续

- 在「训练计划」选一份内置课表或自己的副本，点 **设为常用计划**。
- 首页显示本周打卡和下一节训练。可在下拉框切换训练日，有未完成草稿时优先显示 **继续训练**。
- 从首页开练会进入单动作模式。按箭头切换动作，勾选完成后可自动启动组间计时。点 **显示全部动作** 能随时切回长列表。
- 在训练日志底部导出 JSON 备份。导入前会显示即将覆盖的类别，空类别会标出「清空」。

> 项目由 Hermes 于 2026-10-15 起搭建。当前工作版本为 **v2.1.0**。
> 全量文件索引见 [docs/INDEX.md](docs/INDEX.md)，评审修复台账见 [docs/REVIEW-FIXES.md](docs/REVIEW-FIXES.md)，调研与方案见 [docs/PLAN.md](docs/PLAN.md)。

## 怎么打开

1. **双击 `index.html`** 可直接离线浏览。浏览器对本地文件的存储处理有差异，跨页使用日志、草稿和常用计划时推荐第二种方式。
2. **双击 `serve.cmd`**（需要 Node）—— 启动本地服务并自动开浏览器（http://localhost:8642/）。使用固定地址首次打开，等离线资源安装完成后再断网。支持安装的浏览器可将站点添加到桌面。服务仅监听本机回环地址。

> 联网时才能站内播放 B站/YouTube、跳转抖音/小红书；不联网也能浏览全部文字内容。

## 页面（10 个）

| 页面 | 说明 | 可用 URL 参数 |
|---|---|---|
| `index.html` | 首页：本周打卡、草稿续接、下一节训练、每日推荐、模块入口 | — |
| `exercises.html` | 动作库：60 个动作、三种视图、四组筛选（部位/器械/难度/肌群）、搜索、收藏、排序、练前热身序列 | `?muscle=胸`、`?q=`、`?ex=`、`?sort=` |
| `muscles.html` | **肌群总览**：7 个肌群族各一张肌群级解剖图 + 该族动作清单 | `?fam=背`、`#mg-背` |
| `plans.html` | 8 套训练计划 + 常用计划 + 空白课表与克隆编辑器 + 打卡条 + 打印 | `#<plan-id>` |
| `nutrition.html` | TDEE 计算器、宏量分配、30 种食物速查、一日食谱生成器、补剂证据等级 | — |
| `videos.html` | 四平台创作者精选（B站站内播放，其余只链不搬） | — |
| `log.html` | 训练日志：自由训练、按月和关键词查历史、单动作模式、自动计时、逐组记录（**自动提示上次重量、一键沿用、渐进超负荷与减载建议**）、**草稿自动保存、计划外动作、历史可编辑/删除**、1RM 估算、**组间休息浮窗**、周容量核算（按主目标肌群）、**个人纪录面板**、**本周复盘、训练频率热力图**、体测、月历、趋势图、打印周报、JSON 备份 + **CSV 导出**（含自定义课表与体测） | `?plan=&day=&focus=1` |
| `glossary.html` | 31 条术语（7 类筛选）+ 12 条新手 FAQ | — |
| `evidence.html` | **证据与来源**：8 条关键主张 × 11 篇文献（PMID 可点开核对）、A/B/C 证据等级口径、明确列出「哪些内容不是循证的」 | `#claim-volume` 等锚点 |
| `detail.html` | 动作独立详情页：说明牌图示、要点/错误/组次、**注意人群 / 退阶路径 / 教学视频（60/60 全覆盖）**、**一键加入今天训练**、替代动作、同肌群推荐、导出 SVG | `?id=`、`?panel=atlas\|part`、`?placard=0`、`?wipe=1` |

## 证据体系

站内出现的每个「可执行数字」都挂在可核对的文献上，并标注等级：

| 等级 | 含义 |
|---|---|
| **A** | 有系统综述 / 荟萃分析或权威机构立场声明直接支持 |
| **B** | 有文献支持，但结论需从邻近人群或间接指标推导 |
| **C** | 教练共识 / 生物力学常识，没有直接对照研究 |

覆盖的 8 条主张：每周容量 10–20 组（A）、频率 ≥2 次（B）、复合动作留 1–3 RIR（B）、蛋白 1.6–2.2 g/kg（A）、减脂 0.5–1%/周（B）、肌酸 3–5 g/天（A）、**可控范围内做全幅度（A）**、**负荷下腰椎中立 / 髋铰链（B）**。
动作级还有三层：60 个动作各一条「注意人群」（一般性训练提示，非医学诊断）、23 个动作的**退阶路径**（做不动时先退一步，每一级都能点进去看要点）、以及 **60/60 的动作教学视频**（YouTube，每条都过 oEmbed 核验：200 = 存在且可嵌入，标题与频道名直接取自 oEmbed 返回）。动作技术细节其余部分明确标为 C 级，不逐条冒充循证。
文献的标题、期刊、卷期页码均通过 NCBI E-utilities 按 PMID 取回后写入，未凭记忆填写。

## 动作图示：三层，全部可回退

| 层 | 内容 | 开关 |
|---|---|---|
| ① **肌群级解剖图（默认）** | 89 个解剖区域（前 40 / 后 49），目标肌群亮红 `#ff2d2d`、参与肌群暗红 `#b23a30`；数据源自 Apache-2.0 的 `@emmorts/body-muscles v2.1.1`，已固化为仓库内静态文件 | `?panel=part` 回退部位级 |
| ② **分步图解** | 60 个动作按 ID 取姿势，11 个动作三步、48 个动作两步、波比跳四步。缺失时保留旧版模板作为后备 | `?placard=0` 关闭本层 |
| ③ **剪影小人** | 部位级剪影 + 目标肌群高亮，作为最终兜底 | 始终可用 |

## 隐私

所有个人数据（训练日志、未保存草稿、收藏、饮食目标、体测、自定义课表、主题与休息档位）**只存在你自己的浏览器 localStorage**，不上传任何服务器。
JSON 备份覆盖训练日志、未保存草稿、动作和创作者收藏、饮食目标、自定义课表、常用计划与体测。导入旧备份时，文件没有的类别保留本机原值。主题和休息档位留在当前设备。
本地文件、localhost 和 GitHub Pages 使用各自的存储。更换打开方式或设备前，请先从原来的地址导出 JSON，确认文件已保存，再到新地址导入。备份为明文，注意妥善保管。
`file://` 下若浏览器禁用本地存储，页面顶部会提示改用 `serve.cmd`。

## 目录结构

```
D:\健身\iron gravity\
├─ index.html … evidence.html         # 10 个页面（head/nav/footer 由构建层生成）
├─ serve.cmd                          # 一键启动本地服务器（Node）
├─ sw.js                              # Service Worker（按部署目录和内容摘要隔离，完整预缓存）
├─ robots.txt / sitemap.xml           # 部署用（用 set-domain.mjs 一键换域名）
├─ package.json                       # npm scripts（无运行时依赖，仅 Node ≥20）
├─ CHANGELOG.md                       # 版本变更记录（新增 / 变更 / 修复）
├─ LICENSE                            # 代码：MIT（纯文本，GitHub 可识别）
├─ LICENSE-CONTENT.md                 # 文字内容 CC BY-NC 4.0 + 第三方资源清单
├─ pages.config.json                  # 每页的 title/description/canonical/页脚第三列
├─ partials/                          # 构建源：nav.part.html / footer.part.html（片段，非页面）
├─ .github/workflows/pages.yml        # 发布前站内回归与站点文件打包
├─ .github/workflows/verify.yml       # CI：构建一致性 + 回归 + 冒烟 + axe；每月外链复检
├─ assets/
│  ├─ css/style.css                   # 基础组件、打印与图示配色
│  ├─ css/studio.css                  # 2.0 训练中心、桌面侧栏、分步图解
│  ├─ css/interface.css               # v1.6 响应式布局与主题
│  ├─ img/                            # 图标、首页主图、栏目配图与分享预览
│  └─ js/
│     ├─ data-exercises-a~f.js        # 60 个动作
│     ├─ data-plans-a~e.js            # 8 套训练计划
│     ├─ data-nutrition-a~b.js        # 饮食（原则/食物/餐单/补剂）
│     ├─ data-videos-a~d.js           # 创作者与视频（26 位）
│     ├─ data-glossary-a~b.js         # 术语 + FAQ
│     ├─ data-evidence.js             # 8 条主张 + 11 篇文献 + 60 注意人群 + 23 退阶 + 60 动作→视频
│     ├─ log-tools.js                 # 输入行、计时和分类恢复窗口
│     ├─ recovery.js                  # 可选本机恢复点与轮换
│     ├─ backup.js                    # 备份校验、变更检测和导入失败回滚，仅日志页使用
│     ├─ calc.js                      # 纯函数（BMR/宏量/1RM/周起始/容量），app.js 与单测共用
│     ├─ data-warmup.js / data-portions.js
│     ├─ anatomy-atlas.js             # 89 区域解剖路径数据（41KB，Apache-2.0 衍生）
│     ├─ data-muscles-map.js          # 动作 → 肌群 id 映射 + 次要肌群 + 中文名
│     ├─ ex-art.js                    # 剪影层（兜底）
│     ├─ studio.js                    # 60 项动作绘制、分步对照、SVG 导出
│     ├─ ex-art-placard.js            # 动作帧模板（23 个；共享件 head/limb/pad/stack/pulley/cable/plate2/foot/arc）
│     ├─ ex-art-atlas.js              # 肌群级解剖渲染器
│     ├─ navigation.js                # 手机底栏、全站搜索与键盘快捷键
│     └─ app.js                       # 页面交互与训练数据
├─ tools/                             # 全部为「可复跑」脚本，不参与站点加载
│  ├─ check-all.mjs                   # 一键回归（纯 Node，跨平台；不依赖 bash / Python）
│  ├─ build-pages.mjs                 # 构建层：10 页统一片段、统计、离线清单与摘要
│  ├─ smoke.html                      # 端到端冒烟（iframe 驱动真实页面，253 项断言）
│  ├─ a11y-audit.mjs / a11y-run.html  # 无障碍实测：axe-core × 10 页 WCAG 2.1 A/AA（缺库自动下载）
│  ├─ validate.mjs                    # 数据自检（计数 + 引用完整性 + 证据/注意人群覆盖）
│  ├─ selftest.mjs                    # 本地服务器逐页自测（56 个离线文件和 sw.js）
│  ├─ check-links.mjs                 # 外链复检（限流串行复核）+ 站内坏链（跳过脚本块）
│  ├─ set-domain.mjs                  # 部署：一键替换域名（canonical / og:image / sitemap / robots）
│  ├─ gen-og.mjs                      # 生成 1200×630 的 og 分享图（渲染 tools/og-card.html 截图）
│  ├─ check-media.mjs                 # 媒体验证：61 条视频走 oEmbed、11 篇文献走 NCBI esummary
│  ├─ unit-tests.mjs                  # 计算与备份单元测试（86 项，node:assert，零框架）
│  ├─ lib/chrome.mjs                  # 跨平台 Chrome 定位 + headless DOM 导出
│  ├─ check-all.sh                    # 兼容入口（内部转 check-all.mjs）
│  ├─ audit-css-a11y.mjs              # CSS 变量一致性 / 未使用类 / 逐页无障碍静态审计
│  ├─ fix-review-p2.mjs               # og·apple meta / defer / manifest 相对路径（幂等）
│  ├─ fix-a11y-v12.mjs                # 跳过链接 / aria-* / 内联样式归一（幂等）
│  ├─ serve.mjs                       # 零依赖本地服务器
│  ├─ art/studio-cards.mjs            # 校验或批量导出独立 SVG 与 HTML 图册
│  └─ art/                            # 图示工具链（帧模板复核页、几何自检、拼图/切图脚本等）
└─ docs/
   ├─ INDEX.md                        # 全仓文件分类索引
   ├─ UPGRADE-1.5.md                  # 评估、升级说明、实测与建议
   ├─ PLAN.md                         # 调研 · 方案 · 逐版自审
   ├─ REVIEW-FIXES.md                 # 评审台账（外部 70 分 / 自查 v14 / 外评 80 分 v15）
   ├─ ATTRIBUTION.md                  # 许可台账（含 AI 草稿层移除记录）
   ├─ licenses/body-muscles-LICENSE.txt
   ├─ legacy/                         # 退役的图示样板页（v5–v7，不参与发布）
   └─ screenshots/                    # 过程留档（MANIFEST.md 为清单）
```

## 构建层（改导航只需要改一处）

根目录的 HTML **始终是完整、可双击打开的成品**——脚本不搬去 `src/`/`dist/`，只重写每个页面里的三段：

```
<meta charset="utf-8"> … </head>      ← title / description / canonical / og / icon / manifest
<nav class="nav"> … </nav>
<footer> … </footer>
```

```bash
npm run build              # 改动页面或运行资源后使用，写入（幂等，重复跑无副作用）
npm run check:build        # 检查页面片段、首页统计及离线清单与摘要
```

改导航：编辑 `partials/nav.part.html` → `npm run build`。改标题/描述/页脚第三列：编辑 `pages.config.json` → `npm run build`。

v1.2 起构建层还做一件事：**首页统计烘焙**——首页不再装载 `data-videos-*`/`data-glossary-*`（省约 30KB），创作者/视频/术语/FAQ 四个计数在构建期从数据文件算出、直接写进 `index.html`；改了数据没重跑构建会被 `check:build` 抓住。另外 `sw.js` 的 `VERSION` 由 `package.json` 注入（改版本只改一处）。

## 回归与自检

```bash
npm test                   # 等价于 node tools/check-all.mjs（11 项检查全跑）
npm run test:offline       # 跳过联网外链（PR 门禁用）
npm run cards              # 校验所有分步图解，可追加 -- <新目录> 导出图册
npm run a11y               # 只跑无障碍实测（axe-core，10 页 × 深/浅 2 主题 = 20 组合）
npm run check:build        # 校验页面、统计和离线清单是否同步
node tools/unit-tests.mjs  # 只跑计算与备份单元测试（86 项）
node tools/check-media.mjs  # 只跑媒体验证（61 条视频 oEmbed + 11 篇 PMID）
bash tools/check-all.sh review   # 重出图示复核图
```

`check-all.mjs` 依次跑：语法（50 文件）→ 计算与备份单元测试（86 项）→ 构建一致性 → 几何 → 肌群映射 → 服务器自测（56 个离线文件和 sw.js）→ 数据校验 → 外链 64 条 → **媒体验证（72 条）** → 端到端冒烟 → 无障碍 axe（每页深色与浅色各跑一遍）。
Chrome 路径自动探测（`$CHROME` → 各平台常见路径 → PATH），Windows / macOS / Linux 均可复跑；不需要 Git Bash，不需要 Python。

当前基线（2026-12-17，v2.1.0）：

```
✓ 语法 50 个文件全过        ✓ 单元测试 86 项全过
✓ 构建一致性（10 页与 partials 同步）  ✓ 几何自检  ✓ 肌群映射 PASS
✓ 服务器自测 56 个离线文件和 sw.js        ✓ 数据校验（60 动作 / 8 主张 / 11 文献 / 60 注意人群 / 23 退阶 / 60 视频）
✓ 外链 64 · 失败 0 · 站内坏链 0（海外 CI 上 B 站会回 412 风控，单列不计失败）
✓ 媒体验证 72 条（视频 61 oEmbed + 文献 11 PMID）· 失败 0
✓ 端到端冒烟 253 项，失败 0  ✓ 无障碍 axe 20 组合（10 页 × 深/浅 2 主题）violations = 0
合计 11 项检查 · 失败 0 项 · 全绿
```

## 内容怎么维护

- **加/改动作**：编辑 `assets/js/data-exercises-*.js`（字段 `id/name/en/parts/equip/level/tips/errs/dose/alt`），`id` 用于与计划互链。
- **加/改「注意人群」**：编辑 `assets/js/data-evidence.js` 的 `IG_CAUTION`（缺一条 `validate.mjs` 会报错）。
- **加/改证据主张**：编辑 `IG_EVIDENCE.claims` / `IG_EVIDENCE.refs`；新文献请先按 PMID 到 PubMed 核对标题与卷期页码再写入。
- **给动作配肌群**：在 `assets/js/data-muscles-map.js` 的 `IG_MUSCLES_MAP` 里按解剖区 id 精确高亮；次要肌群进 `IG_MUSCLES_SEC`（会自动从目标肌群中剔除）。
- **加/改计划**：编辑 `assets/js/data-plans-*.js`，`schedule[].items[].ex` 填动作 id。
- **加/改视频**：编辑 `assets/js/data-videos-*.js`，B站填 `bvid` 可站内播放。
- 样式分为基础组件与打印 `assets/css/style.css`、各页公共布局 `interface.css`、2.0 训练中心与图解 `studio.css`。修改后运行 `npm run build` 并验证深浅主题。
- **周容量口径**：「近 8 周肌群容量」按**动作主目标肌群**（`IG_MUSCLES_MAP` 第一个基名）计数，不用部位——腿/背这类多关节部位会把股四+腘绳+臀合并，套「每肌群 10–20 组」阈值必然虚高。

## 部署（若要放到网上）

```bash
node tools/set-domain.mjs https://your-domain.com   # 一次性：canonical / og:image / sitemap / robots
```

- GitHub Pages 仅复制根目录页面、站点元数据、`assets/`、`sw.js` 和许可文件，包含 `docs/licenses/` 下的第三方许可。站点本体实测 **约 1.62 MiB**（10 个 HTML + assets）。
- `og:image` 由构建层写成绝对 URL（`set-domain` 后自动指向新域名），图为 1200×630 的 `assets/img/og.png`（改样式后 `npm run og` 重新生成）。
- Service Worker 在 localhost 或 HTTPS 下生效。改页面、脚本、样式或图标后运行 `npm run build`，构建脚本会更新 `sw.js` 的资源清单和内容摘要。缓存安装成功后再接管，已有页面会提示手动刷新。
- `.github/workflows/verify.yml` 在 push/PR 跑门禁，并在**每月 1 日**自动复检外链（链接腐烂是静态站最大的长期风险）。

## 版本与发布

- 当前工作版本 **2.1.0**：`package.json` 与 `sw.js` 的 `VERSION` 已同步；发布时再补同名 `git tag`。
  1.0.0 之前是 5 轮内部迭代（内部计数 v14 → v18），记录留在 `CHANGELOG.md` 的「开发期迭代记录」里。
- **日常维护流程（改哪里 → 跑什么 → 怎么发版）见 [`docs/MAINTENANCE.md`](docs/MAINTENANCE.md)。**
- 变更记录见 [`CHANGELOG.md`](CHANGELOG.md)（按版本列「新增 / 变更 / 修复」）。
- 版本号来自 `package.json`。同一版本内的资源修改也会更换缓存摘要，`npm run check:build` 能检查遗漏的构建。
- GitHub Pages 在推送到 `main` 后先运行 `npm run test:offline`，通过后发布。

## 已知取舍（把边界一起写清楚）

| 取舍 | 原因 |
|---|---|
| `detail.html` 的 60 个动作共用一个静态 `<title>`，爬虫看到的不是具体动作名 | 要让每个动作各有标题得生成 60 个静态页，对个人站不划算。站内导航与分享不受影响（渲染后会改写 `document.title`） |
| 页面共享 `app.js` 与三份样式表 | 保留本地双击入口和无依赖交付。新增导航、备份和计算逻辑已各自分开 |
| 教学视频是英文 YouTube，不是中文 | 能稳定验证（oEmbed 返回标题与频道）的中文视频源拿不到同等结构化接口；所以每个动作**同时**给「在 B 站搜这个动作」直达，中文用户有等价入口 |
| `canonical` / `sitemap` / `og:image` 目前指向 GitHub Pages（`ou-opr.github.io/iron-gravity`） | 自有域名前先用仓库页；换域名时 `node tools/set-domain.mjs <域名>` 一次替换全部 |
| 「注意人群」「退阶路径」是通用训练提示 | 不做个体化筛查、不做医学判断，这是既定边界 |

## 版权与免责

- **许可**：[代码 MIT](LICENSE) · [站点文字 CC BY-NC 4.0（署名 + 非商业）+ 第三方资源清单](LICENSE-CONTENT.md)。
- 页面文字为原创整理的健身科普，关键数字对齐公开循证共识（`nutrition.html` 内有文献链接）。
- 图示为**原创自绘 SVG**；肌群级解剖数据来自 Apache-2.0 的 `@emmorts/body-muscles v2.1.1`（许可证全文随仓，见 `docs/licenses/`），已注明修改。
- 视频**只做链接整理与官方播放器嵌入，不下载、不转存**，版权归各平台创作者。
- 内容为一般健身科普，**不构成医疗建议**；有伤病史、心血管问题、孕产期等情况请先咨询专业人士。
