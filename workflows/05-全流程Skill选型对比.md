# Web Coding 全流程视频 Skill 选型对比

> **本仓库当前已装状态（2026-12-01）**
> 以下 9 套核心工具已拉取落盘到 `.agents/skills/`（28 个可自动发现 Skill）和 `templates/`，可直接在本仓库内调用，评估与上游版本记录见 `docs/skills/`。
> 已就绪工具包括 `remotion-dev/skills`（14 项）、`media-production-skills`（5 项）、`agent-video-toolkit`（4 项核心 WebCoding 技能与 `templates/agent-video-toolkit/`）、`ai-promo-video-maker`、`ffmpeg-skill`、`diagram-design`、`openfilm`、`ultrademo` 与 `templates/ai-tutorial-workflow/`。
以下项目均为 2026 年社区口碑较高的视频自动化 Skill 或工作流模板，**均尚未在本机试跑**；相关候选已整合至 [35-视频创作/Skill/](../../../notes/35-视频创作/Skill/00-视频Skill索引.md)，按需挑 1–2 个先做最小样本验证。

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
