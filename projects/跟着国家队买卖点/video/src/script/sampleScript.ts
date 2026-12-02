import type { ScriptLine } from './types'

export const sampleLines: ScriptLine[] = [
  {
    id: 's01-01',
    sceneId: 'S01',
    text: '近两月，国家队悄悄砸进8000亿！',
    pause: 0.75,
    emRed: ['8000亿', '悄悄'],
  },
  {
    id: 's01-02',
    sceneId: 'S01',
    text: '这算明确买入信号吗？',
    pause: 0.75,
    emGold: ['明确买入信号'],
  },
  {
    id: 's01-03',
    sceneId: 'S01',
    text: '翻完前三年，答案很反差。',
    pause: 1.1,
    emGold: ['答案很反差'],
  },
  {
    id: 's02-01',
    sceneId: 'S02',
    text: '先看铁证：57天，大盘宽基扫走6759.6亿。',
    pause: 0.8,
    emRed: ['57天', '6759.6亿'],
  },
  {
    id: 's02-02',
    sceneId: 'S02',
    text: '越跌越买，浮亏近4%，日均还是924前三倍！',
    tts: '越跌越买，浮亏近百分之四，日均还是九二四前三倍！',
    pause: 1.15,
    emRed: ['浮亏近4%'],
    emGold: ['越跌越买', '三倍'],
  },
  {
    id: 's03-01',
    sceneId: 'S03',
    text: '11月27号国常会定调，午后半小时猛砸300亿！',
    pause: 0.8,
    emRed: ['11月27号', '300亿'],
  },
  {
    id: 's03-02',
    sceneId: 'S03',
    text: '一根4.17%巨阳，穿破成本线反转翻红！',
    tts: '一根百分之四点一七巨阳，穿破成本线反转翻红！',
    pause: 0.9,
    emRed: ['4.17%巨阳', '反转翻红'],
    emGold: ['穿破成本线'],
  },
  {
    id: 's03-03',
    sceneId: 'S03',
    text: '这套路，前三年早演过三遍。',
    pause: 1.1,
    emGold: ['早演过三遍'],
  },
]
