---
name: short-video-style
description: 设计中文快节奏短视频与强爽点视频的视听风格方案。涵盖 3–5 套文字方案与首帧比选、参考图逆向提炼风格锁、9:16 竖屏安全区与高冲击字幕、爽点动效语法、全程配乐 BPM 与音效配方，输出兼容 video-design 的 design.md 与 tokens.ts，并将获选留用方案沉淀至仓库 styles/ 资产库。
---

# 短视频与强爽点视听风格设计

本 Skill 负责把选题基调或参考截图落成可执行、可复用的「视觉 + 动效 + 声音」风格包。

## 与现有技能的衔接边界

- 沿用 [video-design](../../skills-archive/video-design/SKILL.md) 的 [design.md 交接契约](../../skills-archive/video-design/handoff.md) 与可读性硬底线（1080p 手机字号 ≥ 28px、数字强制 `tabular-nums` 防抖、相邻幕明度反差、单屏唯一主焦点、Contact Sheet 抽帧自检）。
- 允许为快节奏大众向内容开放立体阴影、纸张纹理、光晕、震屏、贴纸弹性或霓虹描边，启用项必须写入 `design.md` 的 `Rules turned off` 栏并注明克制阈值，避免特效淹没代码或图表信息。
- 中文风格原型、字体与声音配方融合自本仓 [风格方向菜单](../../skills-archive/ai-promo-video-maker/references/风格方向.md) 及已实战验证的 [desk-dossier](../../../styles/desk-dossier/spec.md)，按需查阅 [references/style-presets.md](references/style-presets.md)。

## 1. 选型双入口

先读取仓库风格索引 [styles/INDEX.md](../../../styles/INDEX.md)。

- **入口 A 选题驱动**
  1. 若 `styles/INDEX.md` 已有直接契合当前题材和画幅的风格包，先亮出该风格并允许用户直接复用，不必为凑数强行再编 3–5 套。
  2. 需要探索或比选新风格时，围绕同一个代表性演示动作或核心反转，给出 **3–5 套差异化文字方案**（固定编号 `A`、`B`、`C`…）。每案一行写清开场构图、主色与字体、爽点动效语法、全程配乐 BPM 与风格、可读性或制作代价。交文字表，等待用户点选需要出图的编号。
- **入口 B 参考图/视频法医级逆向「风格锁」**
  用户提供 1–3 张爆款截图或对标视频时（视频先用 `video-to-markdown` 抽帧与时间码），按 [style-presets.md](references/style-presets.md) 的 9 项法医级风格锁拆解表量化提取色比、字高占比、镜头中位帧数、硬切占比、弹簧 `damping/stiffness`、错峰帧数与光学后期参数（颗粒/暗角/3D 倾角/微推镜），直接写入 `tokens.ts` 并生成 1 套高保真复刻案（可附 1–2 套微调变体）进入首帧验证。

## 2. 渲染首帧与安全区校验

1. 只为用户点选的编号生成首帧 PNG（优先用真实代码、真实页面或 [remotion-render](../remotion-best-practices/remotion-render/REFERENCE.md) 导出，禁用抽象占位色块）。
2. 对比各案时固定同一画幅、同一示例文案、同一高对比字幕与同一数据/操作素材，按编号并排呈现。纯标题首帧另补一张正文或数据帧核验字号。
3. **9:16 竖屏必查安全区** 对照 [style-presets.md](references/style-presets.md) 避开抖音/视频号/Shorts 右侧互动按钮区与底部标题区，确保核心数字、代码和高亮字幕不被平台 UI 遮挡。
4. **高刺激与可读性平衡** 数据与代码帧采用「1–2 秒清晰铺垫 → 0.3–0.5 秒爽点爆发（放大/划线/弹数/震屏）→ 0.3 秒定格可读」的反差节奏，禁止持续高频闪烁干扰阅读。

## 3. 双轨拍板与风格包沉淀

首帧评审后**分别记录两项决定**：**本片采用**与**留用进风格库**（例如“本片用 B，A 和 B 都留用”）。

1. **本片交付物** 在项目目录生成 `projects/<片名>/design.md` 与可直接导入 Remotion 的 `tokens.ts`（含色板、字体、阶梯字号、量化弹簧/错峰参数、光学后期 `optics`、安全区与配乐 BPM/SFX 参数）。Remotion 舞台默认包裹 [OpticalStage.tsx](../../../styles/_shared/OpticalStage.tsx) 消除网页扁平感。
2. **留用风格沉淀（写入 `styles/`）** 每个被点名留用的方案在 `styles/<style-id>/` 下独立建目录，写入核心件并在 [styles/INDEX.md](../../../styles/INDEX.md) 追加索引行：
   - 按 [style-pack-spec.md.tmpl](assets/style-pack-spec.md.tmpl) 写成 `spec.md`
   - 按 [style-pack-tokens.ts.tmpl](assets/style-pack-tokens.ts.tmpl) 写成 `tokens.ts`
   - 复制获选首帧原图为 `first-frame.png`
   - 若本项目打磨出高复用 UI/卡片/图表组件，一并沉淀为 `components.tsx`；后续新片优先**拼装复用组件**而非让 AI 从零裸写 CSS。
3. 严禁为单个留用风格在 `.agents/skills/` 下新建独立 Skill，保证全局 Skill 元数据长期精简。
