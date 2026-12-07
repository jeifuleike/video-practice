import type { ScriptLine } from './types'

export const sampleLines: ScriptLine[] = [
  {
    id: 's01-01',
    sceneId: 'S01',
    text: '国家队开始买了，买完指数还在跌。',
    pause: 0.78,
    emGold: ['国家队'],
    emGreen: ['还在跌'],
  },
  {
    id: 's01-02',
    sceneId: 'S01',
    text: '仓位一笔笔加上去，账上却绿了四十五天。',
    pause: 0.82,
    emGreen: ['绿了四十五天'],
  },
  {
    id: 's01-03',
    sceneId: 'S01',
    text: '连国家队，也会被套吗？',
    pause: 1.25,
    emGold: ['也会被套吗'],
  },
  {
    id: 's02-01',
    sceneId: 'S02',
    text: '直到11月27号，国常会快讯弹了出来。',
    pause: 0.78,
    emRed: ['11月27号'],
    emGold: ['国常会快讯'],
  },
  {
    id: 's02-02',
    sceneId: 'S02',
    text: '一根大阳线站上成本线，这批仓位才刚翻红。',
    pause: 0.88,
    emGold: ['站上成本线'],
    emRed: ['才刚翻红'],
  },
  {
    id: 's02-03',
    sceneId: 'S02',
    text: '其实这套路，前三年完整演过一遍。',
    pause: 1.08,
    emGold: ['前三年完整演过一遍'],
  },
]
