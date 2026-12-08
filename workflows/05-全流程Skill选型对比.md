# Web Coding 全流程视频 Skill 选型对比

本仓的三条视频路线（A 代码教学、B Web 演示、C 专题数据与故事复盘）统一由两套自研核心 Skill 驱动：总控流水线 [$webcoding-video-workflow](../.agents/skills/webcoding-video-workflow/SKILL.md) 与中文快节奏视听风格设计 [$short-video-style](../.agents/skills/short-video-style/SKILL.md)（复用 [styles/INDEX.md](../styles/INDEX.md)）。以下已安装第三方工具按阶段按需调用，不要求全量通读。

> **本仓库当前已装状态（2026-12-08）**
> `.agents/skills/` 保留 **22 个高频活跃 Skill**（2 套本仓自研核心 + 20 项原子能力，含立体纸艺镜头技能 `papercraft`）；5 套重叠第三方总控（`video-director`、`ai-promo-video-maker`、`ultrademo`、`openfilm`、`video-toolkit`）与 4 项极低频 `remotion-*` 子技能（`remotion-license`、`remotion-saas`、`remotion-upgrade`、`remotion-maps`）已归档至 `.agents/skills-archive/`，防止多总控冲突与上下文膨胀，需要时可随时参考或移回。评估与上游版本记录见 `docs/skills/`。
> 注意：`video-director` 与 `sound-design` 上游文档中提及的 `cinetic` 未安装在本仓，全片配乐与混音直接调用本仓已安装的 `sound-design` 脚本链执行。

## 本仓自研核心与已吸收社区方法论

| 能力来源 | 定位与职责 | 与现有工具的衔接方式 |
|---|---|---|
| **[$webcoding-video-workflow](../.agents/skills/webcoding-video-workflow/SKILL.md)**（自研） | 统一 A/B/C 三条路线的 6 阶段全流程总控，内置短视频快节奏 / 中长片波浪节奏切换、爽点地图、对抗式脚本自检、5–20 秒分节独立渲染无损拼接与分域自进化规则库 | 调度 `short-video-style`、`remotion-*`、`playwright-recording`、`sound-design` 与 `ffmpeg-skill` |
| **[$short-video-style](../.agents/skills/short-video-style/SKILL.md)**（自研） | 专注中文短视频快节奏的视听风格方案、3–5 案首帧比选、参考图逆向「风格锁」与 `styles/` 风格包沉淀 | 输出兼容 [video-design](../.agents/skills/video-design/SKILL.md) 的 `design.md` 与 `tokens.ts`，复用 `ai-promo-video-maker` 中文风格菜单与声音配方 |
| **社区方法论内化（免装整包）** | 已从 `Leonxlnx/cinetic`（按片型镜头节奏带、静音聚光灯）、`jiangzizhao/ref-mg-video-skill`（参考图风格锁）、`DrFIRASS/faceless-reels-skill` 与 `welbing/codex-remotion-skill`（9:16 竖屏安全区、逐词高亮字幕与双比例封面）提炼核心规范内化到上方两套 Skill | 保持 `.agents/skills/` 精简，后续需要代码级特效库时再按需评估安装 |

## 核心全流程 Skill / 工作流模板

| 名称 | 覆盖链路 | 核心亮点 | 适用场景 | 仓库 / 评估页 |
|---|---|---|---|---|
| **remotion-dev/skills** | Remotion 编写、字幕、通用组件、Studio、渲染 | Remotion 官方 14 个子技能，显著降低 AI 写视频代码的出错率 | **所有 Remotion 路线的必装底座** | [GitHub](https://github.com/remotion-dev/skills) · [评估](../docs/skills/remotion-dev-skills-评估.md) |
| **Agent Video Toolkit** | 脚本 → 开源 TTS/音乐 → Playwright/Remotion/可选 Blender → 质检 | 16+ 个 `SKILL.md`，原生适配 Codex/Claude Code，内置随旁白卡点打字的 `Terminal`/`TerminalSession` 与 `howto`/`lecture` 模板 | 综合型编程教学与技术讲解 | [GitHub](https://github.com/digitalsamba/agent-video-toolkit) · [评估](../docs/skills/agent-video-toolkit-评估.md) |
| **ai-tutorial-workflow** | 逐行脚本 → Edge-TTS 缓存 → 音频驱动时间线 → 聚光灯/运镜 → 质检 + B 站文案 | 中文实战工程模板，自带 `tts-lab/audition/` 配音试听台，零 API 费可跑通 | 中文软件教程、编程教学 | [GitHub](https://github.com/yusixian/ai-tutorial-workflow) · [评估](../docs/skills/ai-tutorial-workflow-评估.md) |
| **Ultrademo** | URL 自动探查 → 脚本确认 → Playwright 登录态录屏 → TTS → Remotion 缩放/光标/字幕 → 本地批注返工 | 端到端本机运行，凭据不离机，支持在本地预览页直接写批注让 Agent 改片 | Web 应用功能演示、产品导览 | [GitHub](https://github.com/ultrademo-hq/ultrademo) · [评估](../docs/skills/ultrademo-评估.md) |
| **ai-promo-video-maker** | 项目调研 → 多风格样图挑选 → Playwright 4K 截图 → 音乐卡点 → Remotion + TTS 逐句校验 + 审图 | 中文友好，可同时输出 4K 成片与可在线播放的网页版 | 开源项目/Web 成品宣传片 | [GitHub](https://github.com/liyupi/ai-promo-video-maker) · [评估](../docs/skills/ai-promo-video-maker-评估.md) |
| **media-production-skills** | 脚本导演 → 配音导演（词级时间戳+无耳质检）→ 音效铺底 → Remotion 合成 | 强调情绪节奏、声音导演与成片质感 | 进阶参考，按需拆取配音/导演子技能 | [GitHub](https://github.com/salomonMuriel/media-production-skills) · [评估](../docs/skills/media-production-skills-评估.md) |

## 轻量自动 Demo 备选

- **[Hmache/demo](https://github.com/Hmache/demo)**（[评估](../../../notes/35-视频创作/Skill/hmache-demo/评估.md)） / **[demo-video-skills](https://github.com/amahpour/demo-video-skills)**（[评估](../../../notes/35-视频创作/Skill/demo-video-skills/评估.md)）：给一个 URL 与演示路径，快速产出带旁白和字幕的短 Demo。
- **[videodoc](https://github.com/mauriciobc/videodoc)**（[评估](../../../notes/35-视频创作/Skill/videodoc/评估.md)）：把教程视频作为文档流水线管理，适合随产品迭代自动重录更新。

## 推荐试用顺序

1. 先装底座 `remotion-dev/skills` 跑通一个 15 秒最小视频渲染，确认 Windows 下 Node + Remotion + FFmpeg 链路无报错。
2. 偏教学讲解先试 `ai-tutorial-workflow` 或 `Agent Video Toolkit`；偏项目演示先试 `Ultrademo` 或 `ai-promo-video-maker`。
3. 跑通后再决定是否补接 [OpenFilm](../docs/skills/openfilm-评估.md)（可视化精修）或 [VoiceStudio](../../../notes/35-视频创作/Skill/voicestudio/评估.md)（本地克隆音色）。
