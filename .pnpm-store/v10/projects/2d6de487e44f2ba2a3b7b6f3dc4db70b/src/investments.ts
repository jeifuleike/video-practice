import timing from './sample-timing.json';

export const investments = [
  {
    name: '高盛优先股',
    opened: '2008-10-01',
    redeemed: '2011-04-18',
    principal: 50,
    proceeds: 55,
    annualRate: 10,
    color: '#F5C358',
    start: timing.entryFrames[0],
    finish: timing.redeemFrames[0],
  },
  {
    name: '箭牌债券',
    opened: '2008-10-06',
    redeemed: '2013-10-01',
    principal: 44,
    proceeds: 50.8,
    annualRate: 11.45,
    color: '#EDAA79',
    start: timing.entryFrames[1],
    finish: timing.redeemFrames[2],
  },
  {
    name: '通用电气优先股',
    opened: '2008-10-16',
    redeemed: '2011-10-17',
    principal: 30,
    proceeds: 33,
    annualRate: 10,
    color: '#A6CDBA',
    start: timing.entryFrames[2],
    finish: timing.redeemFrames[1],
  },
] as const;

export type Candle = {open: number; close: number; high: number; low: number};

export function investmentResult(investment: (typeof investments)[number]) {
  const years = (Date.parse(investment.redeemed) - Date.parse(investment.opened)) / (365.25 * 86400000);
  const interest = investment.principal * investment.annualRate / 100 * years;
  const premium = investment.proceeds - investment.principal;
  const intervals = 12;
  // Each modeled body covers accrued interest; the final body adds the reported redemption premium.
  const candles = Array.from({length: intervals + 1}, (_, index): Candle => {
    const open = interest * index / intervals;
    const close = index === intervals ? open + premium : interest * (index + 1) / intervals;
    return {open, close, high: close, low: open};
  });
  return {candles, earnings: interest + premium};
}

const lifeStages = [
  18, 22, 19, 14, 24, 22, 31, 27, 32, 35, 29, 35, 39, 43, 47,
  40, 49, 54, 51, 58, 62, 58, 68, 73, 69, 76, 81, 77, 84, 89, 85,
  77, 71, 55, 60, 49, 52, 41, 46, 53, 51, 60, 66, 64, 72, 68, 75, 83,
  82, 75, 80, 88, 91, 86, 96, 100, 97, 106, 103, 115, 112, 124,
];

export const lifeCandles = lifeStages.map((close, index): Candle => {
  const open = lifeStages[index - 1] ?? close - 2;
  return {open, close, high: Math.max(open, close) + 2 + index % 3, low: Math.min(open, close) - 2 - index % 2};
});
