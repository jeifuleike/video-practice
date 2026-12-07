# 仓库风格资产库索引

本目录集中沉淀经首帧或样片验证、可跨项目复用的视听风格包。项目进入风格定调阶段时，由 [short-video-style](../.agents/skills/short-video-style/SKILL.md) 按需读取本索引，优先复用成熟风格包，避免把每个单独风格拆成独立 Skill 膨胀上下文。

## 已沉淀风格包

| 风格 ID | 风格名称 | 适用模式与画幅 | 配乐基调与 BPM | 核心入口 | 视觉参考与来源 |
| --- | --- | --- | --- | --- | --- |
| `desk-dossier` | 调查桌与动态档案拼贴风 | 中长片波浪节奏 / 揭秘短视频，16:9（附 9:16 裁剪规则） | 悬疑脉动弦乐与低频节奏，96–118 BPM | [spec.md](desk-dossier/spec.md) · [tokens.ts](desk-dossier/tokens.ts) | 基底素材 [desk-bg.png](../projects/国家队操作复盘/video/public/img/desk-bg.png)，源自 [国家队操作复盘](../projects/国家队操作复盘/design.md) |
| `phone-holdings-briefing` | 手机持仓页（纯 C） | 财经复盘 / 实盘账单对照短视频，16:9（附 9:16 裁切策略） | 轻快现代电子节拍，108–118 BPM（默认 112 BPM / Em） | [spec.md](phone-holdings-briefing/spec.md) · [tokens.ts](phone-holdings-briefing/tokens.ts) | 定稿首帧 [first-frame.png](phone-holdings-briefing/first-frame.png) · [data-frame.png](phone-holdings-briefing/data-frame.png)，源自 [跟着国家队买卖点](../projects/跟着国家队买卖点/design.md) |

## 新增风格包约定

1. 仅在首帧或样片经用户明确点名留用后入库，一个风格占一个目录 `styles/<style-id>/`（英文短横线命名）。
2. 每个风格包至少包含 `spec.md`、`tokens.ts` 与已验证的首帧预览图 `first-frame.png`（若源项目仅有基底素材尚未单出首帧，在 `spec.md` 写明首帧复现命令与基底路径）。
3. 入库后同步在上方索引表追加一行，不向 `.agents/skills/` 复制同名风格 Skill。
