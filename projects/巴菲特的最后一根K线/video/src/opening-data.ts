import score from './opening-score.json';

export const secondsPerBeat = 60 / score.bpm;
export const openingFrames = Math.round(score.bars * 4 * secondsPerBeat * score.fps);
const {firstDrawdown, firstSale, geicoSale, takeControl, insuranceAcquisition, disneySale, partnershipClose} = score.accents;
const cityEntry = 0.65;
const geicoEntry = 7.4;
const geicoYearEnd = 9.2;
const partnershipEntry = 13;
const berkshireEntry = 18.5;
const oralOffer = 21;
const writtenOffer = 22.2;
const disneyEntry = 25.5;

type Weight = 'landmark' | 'deal' | 'turn';
type Milestone = {beat: number; year: number; title: string; weight: Weight};

export const milestones: readonly Milestone[] = [
  {beat: 0, year: 1930, title: '出生于奥马哈', weight: 'landmark'},
  {beat: cityEntry, year: 1942, title: '11 岁，第一次买股', weight: 'deal'},
  {beat: 6.65, year: 1950, title: '入读哥伦比亚大学', weight: 'landmark'},
  {beat: geicoEntry, year: 1951, title: '个人投资 GEICO', weight: 'deal'},
  {beat: geicoSale, year: 1952, title: '退出 GEICO', weight: 'deal'},
  {beat: partnershipEntry, year: 1956, title: '成立投资合伙', weight: 'deal'},
  {beat: 16, year: 1959, title: '遇见芒格', weight: 'landmark'},
  {beat: berkshireEntry, year: 1962, title: '开始买伯克希尔', weight: 'deal'},
  {beat: oralOffer, year: 1964, title: '谈好回购价格', weight: 'deal'},
  {beat: writtenOffer, year: 1964, title: '书面报价少了 ⅛ 美元', weight: 'deal'},
  {beat: takeControl, year: 1965, title: '接手伯克希尔', weight: 'turn'},
  {beat: disneyEntry, year: 1966, title: '合伙投资迪士尼', weight: 'deal'},
  {beat: insuranceAcquisition, year: 1967, title: '进入保险业', weight: 'deal'},
  {beat: disneySale, year: 1967, title: '退出迪士尼', weight: 'deal'},
  {beat: partnershipClose, year: 1968, title: '合伙投资业绩', weight: 'deal'},
];

export type Track = readonly (readonly [beat: number, value: number])[];

export const timeline: Track = [
  [0, 1930], [cityEntry, 1942], [firstSale, 1942.6], [6.65, 1950],
  [geicoEntry, 1951], [geicoYearEnd, 1951.96], [geicoSale, 1952], [partnershipEntry, 1956],
  [16, 1959], [berkshireEntry, 1962], [oralOffer, 1964], [writtenOffer, 1964.51],
  [takeControl, 1965], [disneyEntry, 1966], [insuranceAcquisition, 1967],
  [disneySale, 1967.73], [partnershipClose, 1968], [40, 1968.36],
];

export const wealth = [
  {beat: 6.65, year: 1950, dollars: 9803.7, amount: '约 9,800 美元', basis: '1950 · 入学时积蓄'},
  {beat: geicoYearEnd, year: 1951.96, dollars: 13125 / 0.75, amount: '约 1.75 万美元', basis: '1951 年末 · 按持仓占比推算'},
  {beat: partnershipEntry, year: 1956, dollars: 174000, amount: '约 17.4 万美元', basis: '1956 · 本人回忆'},
] as const;

export type Result = {
  beat: number;
  amount: string;
  unit: string;
  label: string;
  rate?: string;
  hit?: 'gain' | 'loss';
};

export type Deal = {
  name: string;
  years: string;
  period: readonly [number, number];
  kind: 'trade' | 'annual' | 'offer';
  track: Track;
  results: readonly Result[];
  exit: number;
  later?: {beat: number; priceFloor: number; label: string};
};

const cityPrices: Track = [[cityEntry, 38.25], [firstDrawdown, 27], [firstSale, 40]];
const geicoPrices: Track = [[geicoEntry, 10282], [geicoYearEnd, 13125], [geicoSale, 15259]];
const disneyPrices: Track = [[disneyEntry, 0.31], [disneySale, 0.48]];
const partnerYears: Track = [
  [14.78, 9.3], [15.88, 32.2], [16.74, 20.9], [17.62, 18.6], [18.44, 35.9], [19.84, 11.9],
  [20.88, 30.5], [23.7, 22.3], [25.36, 36.9], [27.86, 16.8], [33.0, 28.4], [partnershipClose, 45.6],
];

function tradeResult(track: Track, index: number, shares: number, unit: string, label: string): Result {
  const [beat, price] = track[index];
  const cost = track[0][1];
  const delta = (price - cost) * shares;
  const sign = delta >= 0 ? '+' : '−';
  return {
    beat: beat + (index === track.length - 1 ? score.settlementSweep : 0),
    rate: sign + Math.abs((price / cost - 1) * 100).toFixed(1) + '%',
    amount: sign + Math.abs(delta).toLocaleString('en-US', {maximumFractionDigits: 2}),
    unit, label, hit: delta >= 0 ? 'gain' : 'loss',
  };
}

export const deals: readonly Deal[] = [
  {
    name: '城市服务优先股 · 个人',
    years: '1942', period: [1942, 1942], kind: 'trade', track: cityPrices, exit: 10.1,
    later: {beat: 8.8, priceFloor: 200, label: '退出后赎回超 200 美元/股'},
    results: [
      {beat: cityEntry, amount: '38.25', unit: '美元/股', label: '3 股 · 成本'},
      tradeResult(cityPrices, 1, 3, '美元', '一度浮亏 · 三股'),
      tradeResult(cityPrices, 2, 3, '美元', '三股成交价差'),
    ],
  },
  {
    name: 'GEICO · 个人',
    years: '1951–52', period: [1951, 1952], kind: 'trade', track: geicoPrices, exit: 15.4,
    results: [
      {beat: geicoEntry, amount: '10,282', unit: '美元', label: '350 股 · 投资成本'},
      {beat: geicoYearEnd, amount: '13,125', unit: '美元', label: '1951 年末持仓市值'},
      tradeResult(geicoPrices, 2, 1, '美元', '成交价差'),
    ],
  },
  {
    name: '巴菲特合伙',
    years: '1956–68', period: [1956, 1968], kind: 'annual', track: partnerYears, exit: 41,
    results: [
      {beat: partnershipEntry, amount: '10.5 万', unit: '美元', label: '首个合伙 · 有限合伙人出资'},
      ...partnerYears.slice(0, -1).map(([beat, rate], index) => ({
        beat, amount: '+' + rate.toFixed(1), unit: '%', label: (1957 + index) + ' · 有限合伙人年度回报',
      })),
      {beat: partnershipClose, amount: '+25.3', unit: '%', label: '1957–68 · 有限合伙人年化', hit: 'gain'},
    ],
  },
  {
    name: '伯克希尔 · 合伙',
    years: '1962–65', period: [1962, 1965], kind: 'offer', track: [[berkshireEntry, 7.5]], exit: 29.1,
    results: [
      {beat: berkshireEntry, amount: '7.50', unit: '美元/股', label: '首笔成交价'},
      {beat: oralOffer, amount: '11.50', unit: '美元/股', label: '口头约定'},
      {beat: writtenOffer, amount: '11.375', unit: '美元/股', label: '书面回购报价'},
      {beat: takeControl, amount: '1965', unit: '年', label: '取得控制权'},
    ],
  },
  {
    name: '迪士尼 · 合伙',
    years: '1966–67', period: [1966, 1967.73], kind: 'trade', track: disneyPrices, exit: 41,
    results: [
      {beat: disneyEntry, amount: '0.31', unit: '美元/股', label: '拆股调整成本'},
      tradeResult(disneyPrices, 1, 1, '美元/股', '拆股调整后每股价差'),
    ],
  },
];

const checks = [
  [deals[0].results[1].rate, '−29.4%'],
  [deals[0].results[2].amount, '+5.25'],
  [deals[1].results[2].amount, '+4,977'],
  [deals[1].results[2].rate, '+48.4%'],
  [deals[4].results[1].amount, '+0.17'],
  [Math.round((Math.pow(1 + 14.035, 1 / 12) - 1) * 1000), 253],
];
if (checks.some(([actual, expected]) => actual !== expected) ||
    timeline.some(([beat, year], index) => index > 0 &&
      (beat <= timeline[index - 1][0] || year < timeline[index - 1][1])) ||
    deals.some(({track, results, exit}) => track.some(([beat], index) =>
      index > 0 && beat <= track[index - 1][0]) || results.at(-1)!.beat >= exit)) {
  throw new Error('Verified opening prices and beat timing must agree');
}
