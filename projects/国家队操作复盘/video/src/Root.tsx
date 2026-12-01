import type { FC } from 'react'
import { Composition, Folder, Still } from 'remotion'
import { buildDeskSchedule } from './lib/deskTimeline'
import { getChapter } from './lib/fullTimeline'
import { FPS, timeSample } from './lib/timeline'
import { Ch1Trial2023 } from './scenes/Ch1Trial2023'
import { Ch2StopBleed2024 } from './scenes/Ch2StopBleed2024'
import { Ch3JointDefense2025 } from './scenes/Ch3JointDefense2025'
import { Ch4Framework2026 } from './scenes/Ch4Framework2026'
import { DeskSample20s } from './scenes/DeskSample20s'
import { Sample45s } from './scenes/Sample45s'
import { StillInkChart, StillPaperEvidence, StillTypographyQuestion } from './scenes/StyleStills'
import { sample45s } from './script/sample45s'
import { layout } from './theme'

const timing = timeSample(sample45s)
const deskSchedule = buildDeskSchedule()
const ch1 = getChapter('ch1-2023')
const ch2 = getChapter('ch2-2024')
const ch3 = getChapter('ch3-2025')
const ch4 = getChapter('ch4-2026')

const Sample45sComp: FC = () => <Sample45s timing={timing} includeBed />
const Sample45sVoiceOnlyComp: FC = () => <Sample45s timing={timing} includeBed={false} />
const DeskSample20sComp: FC = () => <DeskSample20s schedule={deskSchedule} />

export const RemotionRoot: FC = () => (
  <>
    <Folder name="full">
      <Composition
        id="Ch1Trial2023"
        component={Ch1Trial2023}
        durationInFrames={ch1.duration}
        fps={FPS}
        width={layout.width}
        height={layout.height}
      />
      <Composition
        id="Ch2StopBleed2024"
        component={Ch2StopBleed2024}
        durationInFrames={ch2.duration}
        fps={FPS}
        width={layout.width}
        height={layout.height}
      />
      <Composition
        id="Ch3JointDefense2025"
        component={Ch3JointDefense2025}
        durationInFrames={ch3.duration}
        fps={FPS}
        width={layout.width}
        height={layout.height}
      />
      <Composition
        id="Ch4Framework2026"
        component={Ch4Framework2026}
        durationInFrames={ch4.duration}
        fps={FPS}
        width={layout.width}
        height={layout.height}
      />
    </Folder>
    <Folder name="sample">
      <Composition
        id="DeskSample20s"
        component={DeskSample20sComp}
        durationInFrames={deskSchedule.duration}
        fps={FPS}
        width={layout.width}
        height={layout.height}
      />
      <Composition
        id="Sample45s"
        component={Sample45sComp}
        durationInFrames={timing.duration}
        fps={FPS}
        width={layout.width}
        height={layout.height}
      />
      <Composition
        id="Sample45s-VoiceOnly"
        component={Sample45sVoiceOnlyComp}
        durationInFrames={timing.duration}
        fps={FPS}
        width={layout.width}
        height={layout.height}
      />
    </Folder>
    <Folder name="stills">
      <Still id="Still-01-Paper" component={StillPaperEvidence} width={layout.width} height={layout.height} />
      <Still id="Still-02-Chart" component={StillInkChart} width={layout.width} height={layout.height} />
      <Still id="Still-03-Question" component={StillTypographyQuestion} width={layout.width} height={layout.height} />
    </Folder>
  </>
)