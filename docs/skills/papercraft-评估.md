# Skill 评估：papercraft

## 定位与用途

开源立体纸艺（Pop-up Papercraft）微缩场景与视频制作 Skill：指导 Agent 用 Three.js / Canvas / SVG / CSS 生成手工纸卡、折纸立体结构、柔和带色阴影与移轴微距景深效果，并自带 `capture.py` / `measure.py` 导出 16:9、9:16、方形、4K 静帧或 MP4 片段，适合作为本仓视频的差异化片头、原理意象化 B-roll 或专题微缩风格镜头。

## 核查结果（体积 / 许可 / 依赖 / 安全边界）

- **许可证**：MIT License（Copyright (c) 2026 Shikhar），允许商用与二次修改。
- **体积**：仅保留运行时目录 `skills/papercraft/` + `LICENSE`（不含 `tests/` 与 `.git`），总计约 `6.19 MB`（其中 `assets/gallery/` 风格参考图占约 `5.03 MB`）。
- **运行时依赖**：浏览器端模板通过 CDN 加载 `three.js r187`；本地 Python 脚本依赖 Python 3、`numpy`、`Pillow`，视频抓取另需 `Playwright`（Chromium）与 `ffmpeg`。
- **安全边界**：已扫描 `scripts/*.py`（`capture.py`、`measure.py`、`ab_sheet.py`、`extract_cutouts.py`、`paper_textures.py`），仅启本地 `127.0.0.1` 临时 HTTP 服务进行抓帧与质检，无外传数据或异常联网逻辑；可选生图仅在用户显式要求时触发。

## 来源与拉取记录

- **上游仓库**：[xikhar/papercraft](https://github.com/xikhar/papercraft)
- **拉取日期**：2026-12-08
- **上游版本 / 提交**：`v0.7.0` · `30e9aaff8aa244e2237f3ea8921952dcd2e8cda8`
- **本地入口**：[SKILL.md](../../.agents/skills/papercraft/SKILL.md)
