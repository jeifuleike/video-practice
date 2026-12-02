import {AbsoluteFill, Still, registerRoot} from 'remotion';
import {fonts} from '../../../../styles/desk-dossier/tokens';
import {redBlack} from '../../tokens';
import {investmentResult, investments, lifeCandles} from './investments';

type Point = readonly [number, number];

const themes = {
  E: {
    background: 'radial-gradient(ellipse at 49% 42%, #0D2139, #050C1A 76%)',
    text: '#F4FCFF', note: '#AFC4D5', rail: '#3E627A', line: '#76E9FF', down: '#FF718E',
    accent: '#9BEEFF', face: '#102539', tops: ['#2F7088', '#213F55'], stroke: '#18405E',
    ground: ['#112E46', '#0A1729'], rim: '#102F46',
    corners: [[93, 629], [1835, 553], [367, 421], [1606, 327]],
    depth: 0.35, unit: 3.62, lineWidth: 12,
    panels: [[89, 731, 655, 281, 19], [786, 753, 500, 244, 13], [1331, 773, 489, 226, 9]],
  },
  F: {
    ...redBlack,
    corners: [[84, 705], [1216, 639], [270, 529], [1137, 380]],
    depth: 0.41, unit: 4.02, lineWidth: 14,
    panels: [[1300, 173, 519, 256, 17], [1321, 472, 498, 220, 12], [1343, 733, 476, 211, 8]],
  },
  G: {
    background: '#F4F6F6',
    text: '#202828', note: '#485C60', rail: '#90A8AC', line: '#E64B2F', down: '#177F88',
    accent: '#A23722', face: '#FCFCFA', tops: ['#F2AD94', '#D5E4E3'], stroke: '#AE4631',
    ground: ['#DCE8E8', '#EFF4F3'], rim: '#C0CECE',
    corners: [[105, 582], [1828, 692], [246, 417], [1689, 391]],
    depth: 0.5, unit: 3.55, lineWidth: 13,
    panels: [[99, 729, 579, 284, 18], [722, 751, 505, 246, 12], [1271, 791, 549, 214, 9]],
  },
} as const;

type Variant = keyof typeof themes;
type Theme = (typeof themes)[Variant];

const numeric = {fontFamily: fonts.mono, fontVariantNumeric: 'tabular-nums', fontWeight: 700} as const;
const closeDate = Date.parse(investments[0].redeemed);
const moments = [
  [2, '1942', '第一次买股'],
  [12, '1965', '接手伯克希尔'],
  [22, '1988', '买可口可乐'],
  [31, '2008', '金融危机'],
  [46, '2011', '高盛赎回'],
  [59, '2026', '96 岁'],
] as const;

const between = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const vertices = (list: Point[]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

function MainLine({theme}: {theme: Theme}) {
  const [nearLeft, nearRight, farLeft, farRight] = theme.corners;
  const floor = (time: number, depth: number): Point =>
    between(between(nearLeft, nearRight, time), between(farLeft, farRight, time), depth);
  const lastIndex = lifeCandles.length - 1;
  const drawn = lifeCandles.slice(0, 47);
  const bases = drawn.map((_, index) => floor(index / lastIndex, theme.depth));
  const trace: Point[] = bases.map(([x, y], index) => [
    x, y - (drawn[index].close - 11) * theme.unit * (1 - index / lastIndex * 0.19),
  ]);
  const [x, y] = trace[trace.length - 1];

  return (
    <svg width={1920} height={818} style={{position: 'absolute', inset: 0}} aria-hidden>
      <defs>
        <linearGradient id="board-light" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor={theme.ground[1]} />
          <stop offset="1" stopColor={theme.ground[0]} />
        </linearGradient>
      </defs>
      <polygon points={vertices([nearLeft, nearRight, [nearRight[0], nearRight[1] + 12], [nearLeft[0], nearLeft[1] + 12]])}
        fill={theme.rim} />
      <polygon points={vertices([nearLeft, nearRight, farRight, farLeft])} fill="url(#board-light)"
        stroke={theme.rail} strokeOpacity={0.61} />
      {Array.from({length: 16}, (_, i) => i / 15).map((t) => (
        <polyline key={t} points={vertices([floor(t, 0), floor(t, 1)])} fill="none"
          stroke={theme.rail} strokeOpacity={0.42} />
      ))}
      {[0.2, 0.4, 0.6, 0.8].map((d) => (
        <polyline key={d} points={vertices([floor(0, d), floor(1, d)])} fill="none"
          stroke={theme.rail} strokeOpacity={0.42} />
      ))}
      {moments.map(([at, year, event]) => {
        const front = floor(at / lastIndex, 0);
        const tip = trace[at];
        return (
          <g key={year} opacity={tip ? 1 : 0.62}>
            {tip && <polyline points={vertices([tip, bases[at], front])} fill="none"
              stroke={at === 46 ? theme.accent : theme.rail} strokeDasharray="5 7" />}
            <circle cx={front[0]} cy={front[1]} r={4} fill={at === 46 ? theme.accent : theme.text} />
            <text x={front[0]} y={front[1] + 43} textAnchor="middle" fontFamily={fonts.mono}
              fontSize={33} fontWeight={700} fill={at === 46 ? theme.accent : theme.text}>{year}</text>
            <text x={front[0]} y={front[1] + 73} textAnchor="middle" fontFamily={fonts.sans}
              fontSize={28} fill={theme.note}>{event}</text>
          </g>
        );
      })}
      <polyline points={vertices(bases)} fill="none" stroke={theme.line} strokeWidth={4}
        strokeOpacity={0.46} strokeDasharray="8 10" />
      <polyline points={vertices(trace.map(([px, py]): Point => [px + 8, py + 10]))}
        fill="none" stroke={theme.stroke} strokeWidth={theme.lineWidth + 11} strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={vertices(trace)} fill="none" stroke={theme.line} strokeWidth={theme.lineWidth}
        strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={vertices(trace.slice(30, 39))} fill="none" stroke={theme.down} strokeWidth={theme.lineWidth}
        strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={vertices(trace.map(([px, py]): Point => [px, py - 2]))} fill="none"
        stroke="#FFFFFF" strokeOpacity={0.62} strokeWidth={2} strokeLinejoin="round" />
      <circle cx={x} cy={y} r={23} fill={theme.accent} opacity={0.18} />
      <circle cx={x} cy={y} r={10} fill={theme.line} stroke={theme.text} strokeWidth={2.5} />
    </svg>
  );
}

function DealLine({theme, index}: {theme: Theme; index: number}) {
  const [left, top, width, height, depth] = theme.panels[index];
  const deal = investments[index];
  const {candles} = investmentResult(deal);
  const start = Date.parse(deal.opened);
  const end = Date.parse(deal.redeemed);
  const redeemed = closeDate >= end;
  const reveal = redeemed ? candles.length : (candles.length - 1) * (closeDate - start) / (end - start);
  const values = [0, ...candles.slice(0, Math.floor(reveal)).map((candle) => candle.close)];
  const fraction = reveal % 1;
  if (fraction > 0) {
    const bar = candles[Math.floor(reveal)];
    values.push(bar.open + fraction * (bar.close - bar.open));
  }
  const length = width - 55;
  const rise = redeemed ? 68 : 56;
  const fullValue = candles[candles.length - 1].close;
  const trace: Point[] = values.map((value, i) => [
    7 + (length - 14) * Math.min(i, reveal) / candles.length, rise - 5 - value / fullValue * (rise - 16),
  ]);
  const [x, y] = trace[trace.length - 1];
  const amount = redeemed ? `+${Number((deal.proceeds - deal.principal).toFixed(1))}` : deal.principal;
  const edge = redeemed ? theme.accent : theme.rail;
  const lineColor = redeemed ? theme.accent : theme.note;

  return (
    <div style={{position: 'absolute', left, top, width, height}}>
      <svg width={width + depth} height={height + depth} style={{position: 'absolute', top: -depth, left: 0}} aria-hidden>
        <polygon points={`0,${depth} ${depth},0 ${width + depth},0 ${width},${depth}`}
          fill={theme.tops[redeemed ? 0 : 1]} stroke={edge} />
        <polygon points={`${width},${depth} ${width + depth},0 ${width + depth},${height} ${width},${height + depth}`}
          fill={theme.rim} stroke={edge} />
      </svg>
      <div style={{position: 'absolute', inset: 0, background: theme.face, border: `1px solid ${edge}`,
        boxSizing: 'border-box', padding: '17px 24px'}}>
        <div style={{display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 14}}>
          <span style={{fontSize: redeemed ? 36 : 31, fontWeight: 800, whiteSpace: 'nowrap'}}>{deal.name}</span>
          <span style={{...numeric, fontSize: 28, color: theme.note}}>
            {(redeemed ? deal.redeemed : deal.opened).slice(0, 7).replace('-', '.')}
          </span>
        </div>
        <div style={{display: 'flex', alignItems: 'baseline', gap: 9, whiteSpace: 'nowrap', marginTop: 5}}>
          <span style={{...numeric, fontSize: redeemed ? 106 : 66, lineHeight: 1,
            color: redeemed ? theme.accent : theme.text}}>{amount}</span>
          <span style={{fontSize: 30}}>亿美元</span>
          <span style={{fontSize: 28, marginLeft: 'auto', color: theme.note}}>
            {redeemed ? '赎回多收' : '投入本金'}
          </span>
        </div>
        <svg width={length} height={rise} style={{position: 'absolute', left: 24, bottom: 15}} aria-hidden>
          {[8, rise / 2, rise - 3].map((row) => (
            <line key={row} x1={0} x2={length} y1={row} y2={row} stroke={theme.rail} strokeOpacity={0.39} />
          ))}
          <polyline points={vertices(trace)} fill="none" stroke={lineColor} strokeOpacity={redeemed ? 1 : 0.72}
            strokeWidth={redeemed ? 5 : 4.5} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={x} cy={y} r={5} fill={lineColor} stroke={theme.face} strokeWidth={2} />
        </svg>
      </div>
    </div>
  );
}

function Frame({variant}: {variant: Variant}) {
  const theme = themes[variant];
  const closeUp = variant === 'F';
  const metricTop = closeUp ? 830 : variant === 'E' ? 183 : 99;

  return (
    <AbsoluteFill style={{background: theme.background, color: theme.text, fontFamily: fonts.sans, overflow: 'hidden'}}>
      <MainLine theme={theme} />
      <div style={{position: 'absolute', top: 50, left: 88, fontSize: 45, fontWeight: 820}}>
        巴菲特的最后一根 K 线
      </div>
      <div style={{position: 'absolute', top: 114, left: 82, display: 'flex', alignItems: 'baseline', gap: 23}}>
        <span style={{...numeric, color: variant === 'F' ? theme.down : theme.line,
          fontSize: closeUp ? 147 : 125, lineHeight: 1, letterSpacing: '-0.07em'}}>2008</span>
        <span style={{fontSize: closeUp ? 65 : 60, fontWeight: 850}}>金融危机</span>
      </div>
      <div style={{position: 'absolute', top: 52, right: 98, ...numeric, fontSize: 38, color: theme.note}}>
        {investments[0].redeemed.replaceAll('-', '.')}
      </div>
      <div style={{
        position: 'absolute', top: metricTop, left: closeUp ? 86 : undefined, right: closeUp ? undefined : 96,
        display: closeUp ? 'flex' : 'block', alignItems: 'baseline', gap: 23, textAlign: closeUp ? 'left' : 'right',
      }}>
        <div style={{...numeric, fontSize: closeUp ? 112 : 91, lineHeight: 1.04, color: theme.down}}>−31.8%</div>
        <div style={{fontSize: 29, color: theme.note}}>伯克希尔 2008 年每股市值跌幅</div>
      </div>
      <div style={{position: 'absolute', top: 290, left: 90, fontSize: 28, color: theme.note}}>巴菲特人生轨迹示意</div>
      <DealLine theme={theme} index={0} />
      <DealLine theme={theme} index={1} />
      <DealLine theme={theme} index={2} />
      <div style={{position: 'absolute', left: 87, bottom: 16, fontSize: 28, color: theme.note}}>
        投资走势示意 · 金额据伯克希尔财报
      </div>
    </AbsoluteFill>
  );
}

function Root() {
  return <>
    <Still id="LineE" component={Frame} width={1920} height={1080} defaultProps={{variant: 'E'}} />
    <Still id="LineF" component={Frame} width={1920} height={1080} defaultProps={{variant: 'F'}} />
    <Still id="LineG" component={Frame} width={1920} height={1080} defaultProps={{variant: 'G'}} />
  </>;
}

registerRoot(Root);
