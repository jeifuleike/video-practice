# 仓库工作约定

本仓库是 WebCoding 与专题解说视频的合集核心仓库，集中存放项目级 Skill、标准制作工作流、可复用工程模板与具体视频项目。

## 目录分工

- `.agents/skills/` 存放已筛选落盘的 Agent Skill，保持扁平结构且无嵌套 `.git` 目录，方便 Codex 与 Claude Code 自动发现。
- `styles/` 存放经首帧或样片验证、可跨项目复用的视听风格包（`spec.md`、`tokens.ts` 与首帧图），统一在 `styles/INDEX.md` 索引。
- `workflows/` 存放本仓库执行视频制作所依据的标准工作流、分镜质检、配音对齐与工具选型说明。
- `templates/` 存放 `ai-tutorial-workflow` 与 `agent-video-toolkit` 等可复用脚手架、组件与提示词。
- `projects/<项目名>/` 存放单条视频的策划、事件底表、分镜脚本、工程代码、配置文件与验收记录。
- `docs/skills/` 记录每套引入工具的评估要点、上游 commit 哈希与许可证信息。

## 视频制作默认流程

1. 开工前先读[路线选型](workflows/01-全流程AI制作方案.md)。三条路线（A 代码教学、B Web 演示、C 专题数据与故事复盘）统一从 [$webcoding-video-workflow](.agents/skills/webcoding-video-workflow/SKILL.md) 进入，先核验最小事实或可跑路径，再按选题切换「短视频快节奏模式（30–120 秒）」或「中长片波浪节奏模式（2–10 分钟）」。
2. 视听风格选型、参考图提炼风格锁、首帧比选与风格沉淀统一调用 [$short-video-style](.agents/skills/short-video-style/SKILL.md)，获选留用的风格写入 `styles/<style-id>/` 并登记到 [styles/INDEX.md](styles/INDEX.md)。
3. 文稿、爽点节拍与分镜遵循[文稿与质检规范](workflows/02-脚本分镜与质检方法.md)，严格执行先配音拿实测时长与时间戳、再配乐闪避卡点、最后驱动 Remotion 画面与字幕的顺序（依据[配音与配乐方案](workflows/03-配音克隆与字幕对齐方案.md)）。全片默认配置动态配乐与音效层次，禁止干音交片（用户显式要求纯旁白除外）。
4. 渲染交付前执行机器硬检与人工复核双轨验收，成片响度全仓统一目标为 `-14 LUFS / -1 dBTP`（借助 `sound-design`、`ffmpeg-skill` 与[质检清单](workflows/02-脚本分镜与质检方法.md)）。

## 跨仓库与素材边界

- 通用视频创作知识库维护在同盘 `../../notes/35-视频创作/`，跨仓库引用统一使用同盘相对路径链接，避免裸 `D:/` 路径。
- 大体积渲染产物（`*.mp4`、`*.mov`、`*.wav`、`*.mp3`、`out/`）、依赖目录（`node_modules/`、`.venv/`）与 `.env` 密钥统一由 `.gitignore` 忽略，避免提交进 Git。
- 后续增补第三方 Skill 时先核对体积、许可证与依赖边界，仅保留运行时必需目录并在 `docs/skills/` 登记上游提交信息。
