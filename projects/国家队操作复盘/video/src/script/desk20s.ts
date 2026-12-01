import type { SampleScript } from './types'

export const DESK_VOICE = {
  name: 'zh-CN-YunxiNeural',
  rate: '+18%',
  pitch: '-1Hz',
} as const

export const desk20sScript: SampleScript = {
  id: 'sample-20s-desk',
  title: '国家队三年操盘进化史 20秒调查桌开场样片',
  scenes: [
    {
      id: 'desk-open',
      act: 'paper',
      title: '2024年2月5日至6日 扩围止血开场',
      eventIds: ['evt-20240206-huijin-etf', 'evt-20240206-csrc-context'],
      lead: 0.2,
      tail: 0.8,
      lines: [
        {
          id: 'd20-01',
          text: '2月5日，沪深300收红，中证1000却暴跌6.16%。',
          tts: '二月五日，沪深三百收红，中证一千却暴跌百分之六点一六。',
          em: ['沪深300收红', '暴跌6.16%'],
          pause: 0.18,
        },
        {
          id: 'd20-02',
          text: '次日9点57分，汇金盘中公告，扩大ETF增持范围。',
          tts: '次日九点五十七分，汇金盘中公告，扩大ETF增持范围。',
          em: ['9点57分', '扩大ETF增持范围'],
          pause: 0.18,
        },
        {
          id: 'd20-03',
          text: '午间融券收紧，沪深300涨3.48%，中证1000反攻6.97%。',
          tts: '午间融券收紧，沪深三百涨百分之三点四八，中证一千反攻百分之六点九七。',
          em: ['3.48%', '6.97%'],
          pause: 0.22,
        },
        {
          id: 'd20-04',
          text: '从买四大行到平准机制，看懂国家队三年操盘进化史。',
          tts: '从买四大行到平准机制，看懂国家队三年操盘进化史。',
          em: ['三年操盘进化史'],
          pause: 0,
        },
      ],
    },
  ],
}
