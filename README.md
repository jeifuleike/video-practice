# WebCoding 视频制作合集核心仓库

本仓库集中维护 WebCoding 视频、技术教程、Web 产品演示与深度解说视频的完整制作工作流、项目级 Agent Skill、可复用工程模板与具体视频项目。通用学习笔记保存在同盘知识库 [35-视频创作导航](../../notes/35-视频创作/00-视频创作导航.md)。

## 开始一条 WebCoding 视频

在本仓制作代码教学（路线 A）、Web 产品演示（路线 B）或专题数据复盘（路线 C）视频，统一从项目级总控技能 [$webcoding-video-workflow](.agents/skills/webcoding-video-workflow/SKILL.md) 进入。例如：“做一条 60 秒竖屏快节奏短视频，讲清楚 2008 年买 XX 股到现在到底能赚多少，先给两个强钩子开场和爽点地图。”

需要单独设计视频视觉与听觉包装、出 3–5 套风格文字方案与首帧比选、或按参考图逆向提炼“风格锁”时，直接调用 [$short-video-style](.agents/skills/short-video-style/SKILL.md)。本片定稿后落盘 `design.md` 与 `tokens.ts`，获选留用的风格统一沉淀进 [styles/INDEX.md](styles/INDEX.md)。

项目执行采用拆分后的[制作总览](.agents/skills/webcoding-video-workflow/assets/project-overview.md)与[分镜爽点表](.agents/skills/webcoding-video-workflow/assets/storyboard-beats.md)，经过 15–25 秒带配乐有声样片锁死共享组件和节奏后，再按短视频单 Agent 连贯出片或中长片分章节协作交付。

## 目录地图

| 目录 | 用途 | 入口 |
|---|---|---|
| `.agents/skills/` | 本仓自研双核心 Skill（总控工作流与短视频风格设计）及引入的第三方制作 Skill | [$webcoding-video-workflow](.agents/skills/webcoding-video-workflow/SKILL.md) · [$short-video-style](.agents/skills/short-video-style/SKILL.md) |
| `styles/` | 经首帧或样片验证、可跨项目复用的视听风格包（`spec.md`、`tokens.ts`、预览图） | [styles/INDEX.md](styles/INDEX.md) |
| `workflows/` | 覆盖选题、分镜爽点、配音配乐、代码动画、录屏、剪辑与质检的 6 份标准工作流 | [01-全流程AI制作方案.md](workflows/01-全流程AI制作方案.md) |
| `templates/` | 可直接复用的 Remotion 教程工程与技术视频组件库 | [ai-tutorial-workflow](templates/ai-tutorial-workflow/README.zh-CN.md) · [agent-video-toolkit](templates/agent-video-toolkit/README.md) |
| `docs/skills/` | 9 套工具的评估笔记副本、上游提交哈希与许可证备忘 | [docs/skills/](docs/skills/) |
| `projects/` | 具体视频项目目录（每条片子独立子目录） | [国家队操作复盘](projects/国家队操作复盘/01-视频制作计划.md) |

## 三条主力制作路线

三条路线共享同一条 6 阶段制作流水线（事实锚点 → 基调与爽点地图 → 视听风格锁定 → 大白话分镜 → 15–25 秒全要素样片 → 分级成片与双轨质检），按片长与目标平台在阶段 1 切换「短视频快节奏模式」或「中长片波浪节奏模式」，按镜头需要选用下表工具。

| 路线 | 适用视频类型 | 核心流程与工具 |
|---|---|---|
| **路线 A 代码教学 / 原理讲解** | 框架拆解、代码重构、CLI 实战、架构讲解 | [$webcoding-video-workflow](.agents/skills/webcoding-video-workflow/SKILL.md) + [$short-video-style](.agents/skills/short-video-style/SKILL.md) + `remotion-*` + `diagram-design` + `ai-tutorial-workflow` + `sound-design` + `ffmpeg-skill` |
| **路线 B Web 成品演示 / 宣传片** | Web 应用导览、开源项目宣传、功能发布短片 | [$webcoding-video-workflow](.agents/skills/webcoding-video-workflow/SKILL.md) + [$short-video-style](.agents/skills/short-video-style/SKILL.md) + [playwright-recording](.agents/skills/playwright-recording/SKILL.md) + [synthetic-ui-demo](.agents/skills/synthetic-ui-demo/SKILL.md) + [ultrademo](.agents/skills/ultrademo/SKILL.md) + `sound-design` |
| **路线 C 专题数据与故事复盘** | 财经事件复盘、收益测算短视频、行业研究解说 | [$webcoding-video-workflow](.agents/skills/webcoding-video-workflow/SKILL.md) + [$short-video-style](.agents/skills/short-video-style/SKILL.md)（如 [desk-dossier](styles/desk-dossier/spec.md)）+ `remotion-*` 数据图表 + `ai-tutorial-workflow` 试音 + `sound-design` + `ffmpeg-skill` |

## 工作流文档清单

- [01-全流程AI制作方案.md](workflows/01-全流程AI制作方案.md) 汇总路线 A、路线 B 与路线 C 的阶段分工及 Windows 前置核对
- [02-脚本分镜与质检方法.md](workflows/02-脚本分镜与质检方法.md) 定义大白话叙事、爽点原型、对抗式脚本自检、分镜结构与机器加人工双轨质检项
- [03-配音克隆与字幕对齐方案.md](workflows/03-配音克隆与字幕对齐方案.md) 规定先音频后画面、词级时间戳、全程动态配乐闪避与 `-14 LUFS / -1 dBTP` 混音规范
- [04-代码动画与录屏工具.md](workflows/04-代码动画与录屏工具.md) 覆盖 Code Hike、HyperFrames、Motion Canvas、diagram-design、Charm VHS、Playwright 与 Cap
- [05-全流程Skill选型对比.md](workflows/05-全流程Skill选型对比.md) 对比各套全流程 Skill 的覆盖链路与推荐试用顺序
- [06-AI剪辑与自动化工具.md](workflows/06-AI剪辑与自动化工具.md) 说明 OpenFilm、AutoClip、ffmpeg-skill 分工及生成式视频空镜边界

## 本仓自研与已引入 Skill 清单（2 套自研 + 9 套第三方共 30 个 Skill）

- **本仓自研核心** [$webcoding-video-workflow](.agents/skills/webcoding-video-workflow/SKILL.md)（全流程制作总控）与 [$short-video-style](.agents/skills/short-video-style/SKILL.md)（中文快节奏视听风格与首帧设计，复用 [styles/INDEX.md](styles/INDEX.md)）。

| 工具来源 | 本仓 Skill / 模板入口 | 评估与版本记录 |
|---|---|---|
| `remotion-dev/skills` | [remotion-best-practices](.agents/skills/remotion-best-practices/SKILL.md) 等 14 个 `remotion-*` Skill | [remotion-dev-skills-评估.md](docs/skills/remotion-dev-skills-评估.md) |
| `liyupi/ai-promo-video-maker` | [ai-promo-video-maker](.agents/skills/ai-promo-video-maker/SKILL.md) | [ai-promo-video-maker-评估.md](docs/skills/ai-promo-video-maker-评估.md) |
| `salomonMuriel/media-production-skills` | [video-director](.agents/skills/video-director/SKILL.md)、[scriptwriting](.agents/skills/scriptwriting/SKILL.md)、[voice-direction](.agents/skills/voice-direction/SKILL.md)、[sound-design](.agents/skills/sound-design/SKILL.md)、[image-generation](.agents/skills/image-generation/SKILL.md) | [media-production-skills-评估.md](docs/skills/media-production-skills-评估.md) |
| `digitalsamba/agent-video-toolkit` | [video-toolkit](.agents/skills/video-toolkit/SKILL.md)、[video-design](.agents/skills/video-design/SKILL.md)、[playwright-recording](.agents/skills/playwright-recording/SKILL.md)、[synthetic-ui-demo](.agents/skills/synthetic-ui-demo/SKILL.md) 与 [核心组件模板](templates/agent-video-toolkit/README.md) | [agent-video-toolkit-评估.md](docs/skills/agent-video-toolkit-评估.md) |
| `kajisho5/ffmpeg-skill` | [ffmpeg-skill](.agents/skills/ffmpeg-skill/SKILL.md) | [ffmpeg-skill-评估.md](docs/skills/ffmpeg-skill-评估.md) |
| `cathrynlavery/diagram-design` | [diagram-design](.agents/skills/diagram-design/SKILL.md) | [diagram-design-评估.md](docs/skills/diagram-design-评估.md) |
| `openfilm/openfilm` | [openfilm](.agents/skills/openfilm/SKILL.md) | [openfilm-评估.md](docs/skills/openfilm-评估.md) |
| `ultrademo-hq/ultrademo` | [ultrademo](.agents/skills/ultrademo/SKILL.md) | [ultrademo-评估.md](docs/skills/ultrademo-评估.md) |
| `yusixian/ai-tutorial-workflow` | [ai-tutorial-workflow 工程模板](templates/ai-tutorial-workflow/README.zh-CN.md) | [ai-tutorial-workflow-评估.md](docs/skills/ai-tutorial-workflow-评估.md) |

## 当前环境核对清单

- Git 2.54 与 Node `v20.20.2` 已就绪，可运行 Remotion 与 `ai-tutorial-workflow` 基础链路。
- 当前系统 `PATH` 未检测到 `ffmpeg`，执行 `ffmpeg-skill`、混音或成片导出前需先安装 FFmpeg（如 `winget install Gyan.FFmpeg`）。
- 运行 `OpenFilm`（需 Node 22.2+）、`Ultrademo`（需 Node 22.12+，上游以 macOS / Linux 为主）或 `HyperFrames`（需 Node 22.19+）时需先升级 Node 版本。

## 当前视频项目

- [国家队操作复盘](projects/国家队操作复盘/01-视频制作计划.md) A 股国家队操作解说与复盘短片制作计划（路线 C）
