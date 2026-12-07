import type { ScriptLine } from './types'

export const sampleLines: ScriptLine[] = [
  {
    id: 's01-01',
    sceneId: 'S01',
    text: '国家队开始买了，买完指数还在跌。',
    pause: 0.55,
    emGold: ['国家队'],
    emGreen: ['还在跌'],
  },
  {
    id: 's01-02',
    sceneId: 'S01',
    text: '仓位一笔笔加，账上却绿了整整四十五天，亏了几百亿。',
    pause: 0.58,
    emGreen: ['绿了整整四十五天', '亏了几百亿'],
  },
  {
    id: 's01-03',
    sceneId: 'S01',
    text: '连国家队，也会被套吗？',
    pause: 1.05,
    emGold: ['也会被套吗'],
  },
  {
    id: 's02-01',
    sceneId: 'S02',
    text: '直到国常会快讯弹出，一根大阳线拉起来，',
    pause: 0.48,
    emGold: ['国常会快讯'],
    emRed: ['大阳线'],
  },
  {
    id: 's02-02',
    sceneId: 'S02',
    text: '这批仓位才刚翻红。',
    pause: 0.62,
    emRed: ['才刚翻红'],
  },
  {
    id: 's02-03',
    sceneId: 'S02',
    text: '而这套路，前三年早就演过一遍。',
    pause: 0.65,
    emGold: ['前三年早就演过一遍'],
  },
]
