import type { SampleScript } from './types'

export const sample45s: SampleScript = {
  id: 'sample-45s',
  title: '第二章样片：二月六日该叫什么',
  scenes: [
    {
      id: 's01-notice',
      act: 'paper',
      title: '2024年2月6日公告',
      eventIds: ['evt-20240206-huijin-etf'],
      lead: 0.4,
      tail: 0.35,
      lines: [
        {
          id: 's01-01',
          text: '二月六日，汇金发了公告。',
          em: ['二月六日'],
          pause: 0.25,
        },
      ],
    },
    {
      id: 's02-question',
      act: 'ink',
      title: '买入日还是公告日',
      eventIds: ['evt-20240206-huijin-etf'],
      lead: 0.35,
      tail: 0.3,
      lines: [
        {
          id: 's02-01',
          text: '这一天，在图上该叫什么？',
          em: ['这一天'],
          pause: 0.45,
        },
        {
          id: 's02-02',
          text: '你会选哪一个？',
          pause: 2.3,
        },
      ],
    },
    {
      id: 's03-evidence',
      act: 'paper',
      title: '放大原词：近日',
      eventIds: ['evt-20240206-huijin-etf'],
      lead: 0.35,
      tail: 0.4,
      lines: [
        {
          id: 's03-01',
          text: '看这两个字，近日。',
          em: ['近日'],
          pause: 0.45,
        },
        {
          id: 's03-02',
          text: '到发公告时，汇金已经扩大了 ETF 的增持范围。',
          em: ['已经扩大'],
          pause: 0.35,
        },
      ],
    },
    {
      id: 's04-label',
      act: 'ink',
      title: '日期落轴：公告日',
      eventIds: ['evt-20240206-huijin-etf'],
      lead: 0.35,
      tail: 0.45,
      lines: [
        {
          id: 's04-01',
          text: '所以，二月六日能写上三个字，公告日。',
          em: ['公告日'],
          pause: 0.4,
        },
        {
          id: 's04-02',
          text: '具体哪天成交，这份公告没有细说。',
          em: ['具体哪天成交'],
          pause: 0.35,
        },
      ],
    },
    {
      id: 's05-compare',
      act: 'paper',
      title: '对读今日与近日',
      eventIds: ['evt-20231023-huijin-etf', 'evt-20240206-huijin-etf'],
      lead: 0.35,
      tail: 0.4,
      lines: [
        {
          id: 's05-01',
          text: '十月那份写的是“今日”，这一次写的是“近日”。',
          em: ['今日', '近日'],
          pause: 0.35,
        },
        {
          id: 's05-02',
          text: '换了一个字，图上的标记就要跟着换。',
          em: ['换了一个字'],
          pause: 0.35,
        },
      ],
    },
    {
      id: 's06-close',
      act: 'paper',
      title: '收束提问',
      eventIds: ['evt-20231023-huijin-etf', 'evt-20240206-huijin-etf'],
      lead: 0.3,
      tail: 1.9,
      lines: [
        {
          id: 's06-01',
          text: '下次读到“近日”，你会怎么标？',
          em: ['近日'],
          pause: 0,
        },
      ],
    },
  ],
}
