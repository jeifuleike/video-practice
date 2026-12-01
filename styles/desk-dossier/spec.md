# 风格包 调查桌与动态档案拼贴风（desk-dossier）

- 风格 ID `desk-dossier`
- 来源项目 [国家队操作复盘](../../projects/国家队操作复盘/design.md)
- 适用题材 财经事件复盘、商业内幕拆解、数据侦探与证据链推进类解说
- 适配画幅 16:9 横屏为主（附 9:16 竖屏裁切策略）
- 视觉基底 [desk-bg.png](../../projects/国家队操作复盘/video/public/img/desk-bg.png) 与 [paper-grain.png](../../projects/国家队操作复盘/video/public/img/paper-grain.png)（单帧首图可通过源项目 `DeskSample20s` 合成导出 `first-frame.png`）

## 视觉契约（兼容 video-design）

### 幕次与场域

| 场域 | 适用幕次 | 底色 | 主墨色 | 强调色 | 辅助色 / 物理装饰 |
| --- | --- | --- | --- | --- | --- |
| `desk` | 全片统一舞台与开场定调 | 深胡桃木实拍桌面 | `#FBF5E9` | `#F5C358` | 左上角 `(14%, 22%)` 暖光台灯、双图钉红线、右下统一投影 |
| `paper` | 行情工程纸与数据走势 | `#F8F3E6` 至 `#ECE1CB` | `#1F1912` | `#C92A2A` / `#D9480F` | 28px 工程网格、顶部金属大头钉、红色橡胶印章 |
| `clipping` | 撕边公告剪报与证据原文 | `#F6F0E2` 至 `#E7DCC6` | `#19140F` | `#FFEE38` 荧光笔正片叠底 | 上下锯齿撕边 `clip-path`、双斜角磨砂美纹胶带 |
| `ticker` | 盘中电报与突发快讯 | `#F3EFE6` | `#1C1814` | `#B42318` | 锯齿底边、等宽打字机字体、步进吐纸遮罩 |
| `sticky` | 疑点提问与反转便签 | `#FFF099` 至 `#F7DF6E` | `#241D11` | `#C92A2A` | 金属大头钉、轻微旋转角、手绘红笔下划线 |
| `indexCard` | 章节切换与结论定调 | `#191512` | `#FBF6EC` | `#F5C358` / `#B82925` | 2px 烫金边框、双条美纹胶带 |

### 字体与字号（1080p 基准）

- 标题、便签与字幕 `Noto Sans SC`（字重 900 / 700 / 600）
- 官方公告与剪报正文 `SimSun` 宋体增强纸面实拍质感
- 点位、日期、涨跌幅与金额 `JetBrainsMono NF` 并强制开启 `font-variant-numeric: tabular-nums`
- 阶梯字号 display `200`、figure `112`、title `64`、label `36`、subtitle `31`、note `28`（守住手机端 28px 底线）

### 版面与安全区

- 16:9 横屏主视觉居中偏左展开，底部字幕固定在 `bottom: 20px` 至 `82px` 的深褐半透明条（`rgba(18, 13, 10, 0.89)` + 金边），关键数字用 `#FFD166` 加粗高亮。
- 适配 9:16 竖屏时，保留桌面顶部暖光与 28px 工程纸主卡片，把主体线索压入中段安全窗（顶部留 `180px`、底部留 `380px`、右侧留 `140px` 避开平台按钮），字幕上移至 `bottom: 320px`。

### 显式关闭的通用极简规则（Rules turned off）

- 关闭 `video-design` 的“禁用静态阴影与背景纹理”规则，改为统一左上角 `(14%, 22%)` 光源投影与 256×256 预烘焙纸张纤维平铺贴图，用于建立实体档案桌景深与纸张拍落质感（禁用逐帧 SVG 滤镜避免渲染掉帧）。

## 爽点动效语法

- **证据拍落爽点** 卡片按物理弹簧从高处拍落桌面，高度插值同步缩小投影半径与透明度，落地帧配纸张拍桌闷响。
- **信息揭秘爽点** 撕边剪报或热敏纸步进吐纸后，触发荧光笔斜刷正片叠底或红笔手绘圆圈（8fps 沸腾线微抖）。
- **结论定调爽点** 红色橡胶印章砸落瞬间触发轻微震屏（2–4 帧）与炭黑烫金索引卡落地。
- **数据暴击爽点** 蜡烛图/折线按旁白词级时间戳逐根生长，关键拐点弹出红标脉冲与等宽大数字。

## 全程配乐与音效配方

- **配乐基调** 低调悬疑脉动、轻拨弦、极简钢琴与电子低频节拍，区间 `96–118 BPM`（快节奏揭秘短视频取 `112–124 BPM`）。
- **动态能量轮廓** 常规解说段由 `mix.py` 开启人声侧链闪避（人声 `-16 LUFS`、配乐 `-19 LUFS`、下压 `6 dB` 并避让 1–3 kHz），反转提问前 0.8 秒用 `muffle`（420 Hz 低通压低 5 dB）或 `riser` 制造真空蓄力，印章/数字落地帧瞬间回拍。
- **核心拟声与音效** 纸张甩落（thump/flip）、热敏纸步进（tick/key）、荧光笔划纸、红章砸落（stamp/bass-hit）、镜头推进（whoosh），重拍音量 `0.8–1.0`，过场 `0.4–0.6`，微交互 `0.15–0.3`。

## 源项目可复用组件参考

直接参考 [DeskCamera.tsx](../../projects/国家队操作复盘/video/src/components/desk/DeskCamera.tsx)、[ArchivalCard.tsx](../../projects/国家队操作复盘/video/src/components/desk/ArchivalCard.tsx)、[TickerSlip.tsx](../../projects/国家队操作复盘/video/src/components/desk/TickerSlip.tsx)、[HandAnnotation.tsx](../../projects/国家队操作复盘/video/src/components/desk/HandAnnotation.tsx)、[PaperCandleChart.tsx](../../projects/国家队操作复盘/video/src/components/desk/PaperCandleChart.tsx) 与 [DeskCommon.tsx](../../projects/国家队操作复盘/video/src/components/desk/DeskCommon.tsx)。
