# 图源与许可 Attribution（v6 动作图示）

更新：2026-10-15 · 维护者：Hermes（铁引力项目）

## v1.6 界面配图 · 2026-12-16

首页人物和四个工具入口的静物图由 OpenAI 图像生成工具按项目需求生成，文件为 `assets/img/` 下的 athlete、weight、journal、nutrition、timer 五个 JPG。图像在仓库本地打包，无外部素材链接。分享图 `og.png` 由 `tools/og-card.html` 使用同一人物配图渲染。

这些图片只用于界面装饰。训练技术展示仍使用项目的动作 SVG 与下文注明来源的解剖路径，旧版 AI 动作草稿未启用。

## v6 结论（历史记录）
**本站 0 张第三方图片素材。** 所有动作图示均为本项目原创自绘 SVG（`assets/js/ex-art.js`，16 个动作模式模板 + 目标肌群高亮），许可等同于站点本身（供欧澎儒个人使用与修改）。

## 调研记录（2026-10-15，来源 web_search）
| 候选图源 | 许可 | 结论 |
|---|---|---|
| Adobe Stock / Getty / Shutterstock / VectorStock（肌肉解剖与训练矢量图） | 商业授权，按张付费 | **拒绝**：成本高且非再分发许可 |
| Vecteezy「Muscle Activity」矢量 | 社区许可，逐图条款不一（部分禁止再分发/需署名且不能商用） | **拒绝**：许可条件不符合「双击即用、可打印」场景 |
| Everkinetic 动作图库（社区动作图集） | CC BY-SA 3.0 | **拒绝**：ShareAlike 传染性——一旦引入，整站需改为 CC BY-SA 才能合规分发；与站点自有授权目标冲突 |
| 健身房器械说明配图 | 均为厂商版权素材 | **拒绝**：明确禁止复用 |

## 产出与许可（v9 更新）
1. **main 层（默认可见）**：`assets/js/ex-art.js` + `ex-art-placard.js` —— **全部为项目自绘 SVG**（线稿/剪影/说明牌风面板），许可等同站点本体，无外部素材。
2. **@emmorts/body-muscles v2.1.1（Apache-2.0）**：`assets/js/anatomy-atlas.js`（89 区域路径数据抽取，id/name/path 三字段，路径数据未改）+ `assets/js/ex-art-atlas.js`（自实现的黑底白线+红高亮渲染器）。仓库内保留其 **LICENSE 全文**：`docs/licenses/body-muscles-LICENSE.txt`。**修改说明**：未改动原路径数据；渲染器为自研（非分发其 dist 代码）。目前为**全站默认面板**：60 动作映射（`assets/js/data-muscles-map.js`）+ `parts→肌群` 机械兜底，保证 60/60 有图；`?panel=part` 可回退部位级面板（兜底/开关保留）。
3. **【历史记录 · 已移除】AI 草稿层**：原 `assets/art/*.png`（18 张，魔搭 ModelScope API-Inference · Qwen 系列免费档，2026-10 批 1–2 生成，AI 生成、未精修）与 `assets/art-web/`（3 张压缩 webp）及 `assets/js/data-art-ai.js`（映射表）——**2026-10-15 按用户要求全部删除**，当时的站点已移除该批 AI 动作草稿；`?art=ai` 参数恢复为无效果。过程截图保留在 `docs/screenshots/`（不参与站点加载）。本条仅为历史说明。
4. 说明牌实拍照片（用户提供的器械说明牌）：**仅作风格锚定**，未复制其图形/文案到站点。
5. 后续若引入任何外部素材：按前述三要素登记（来源 / 许可 / 链接）并本地化。
- 载体：`assets/js/ex-art.js` 风格对齐器材说明图的「人体剪影 + 目标肌群上色」；
  体块颜色 `currentColor`、高亮 `var(--acc)`，深浅主题自动换色，纯本地渲染。
- 视觉风格学自公开常识性的人体比例与器械结构，**未临摹、未下载任何参考位图**。
- 回退：所有调用点带 `window.IG_ART ? … : ""` 守卫，删除该文件即回退为纯文字卡片，页面无副作用。

## 维护约定
后续若引入任何外部素材（图片/图标/字体），必须：① 核实为 PD/CC0/明确可再分发；
② 在本文件补「来源 + 许可证 + 原始链接 + 用途」三行；③ 本地化到 `assets/`，禁止热链。
