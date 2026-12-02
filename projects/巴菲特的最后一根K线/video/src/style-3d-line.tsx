import {AbsoluteFill, Still, registerRoot} from 'remotion';
import {fonts} from '../../../../styles/desk-dossier/tokens';
import {investmentResult, investments, lifeCandles} from './investments';

type Point = {x: number; y: number};

const ink = '#FFF0DF';
const note = '#ABB8C5';
const gain = '#FF8056';
const loss = '#59D0C0';
const active = '#FFC194';
const asOf = Date.parse(investments[0].redeemed);
const numeric = {fontFamily: fonts.mono, fontVariantNumeric: 'tabular-nums', fontWeight: 700} as const;

const interpolatePoint = (from: Point, to: Point, amount: number): Point => ({
  x: from.x + (to.x - from.x) * amount,
  y: from.y + (to.y - from.y) * amount,
});
const points = (list: Point[]) => list.map(({x, y}) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');

function floorAt(time: number, depth: number) {
  const front = interpolatePoint({x: 89, y: 642}, {x: 1831, y: 593}, time);
  const back = interpolatePoint({x: 319, y: 432}, {x: 1678, y: 375}, time);
  return interpolatePoint(front, back, depth);
}

const labels = [
  {at: 2, year: '1942', event: '第一次买股'},
  {at: 12, year: '1965', event: '接手伯克希尔'},
  {at: 22, year: '1988', event: '买可口可乐'},
  {at: 31, year: '2008', event: '金融危机'},
  {at: 46, year: '2011', event: '高盛赎回'},
  {at: 59, year: '2026', event: '96 岁'},
] as const;

function LifeLine() {
  const visible = lifeCandles.slice(0, 47);
  const axisEnd = lifeCandles.length - 1;
  const ground = visible.map((_, index) => floorAt(index / axisEnd, 0.48));
  const trace = ground.map((p, index) => ({
    x: p.x,
    y: p.y - (visible[index].close - 11) * 3.48 * (1 - 0.19 * index / axisEnd),
  }));
  const crisis = trace.slice(30, 39);
  const end = trace[trace.length - 1];

  return (
    <svg width={1920} height={733} style={{position: 'absolute', inset: 0}} aria-hidden>
      <defs>
        <linearGradient id="floor-fill" x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox">
          <stop stopColor="#0A1724" stopOpacity="0.4" />
          <stop offset="1" stopColor="#152937" stopOpacity="0.8" />
        </linearGradient>
      </defs>
      <polygon fill="url(#floor-fill)" stroke="#294252"
        points={points([floorAt(0, 0), floorAt(1, 0), floorAt(1, 1), floorAt(0, 1)])} />
      {Array.from({length: 7}, (_, index) => index / 6).map((depth) => (
        <polyline key={depth} points={points([floorAt(0, depth), floorAt(1, depth)])}
          stroke="#2A4355" strokeOpacity={0.47} fill="none" />
      ))}
      {Array.from({length: 20}, (_, index) => index / 19).map((time) => (
        <polyline key={time} points={points([floorAt(time, 0), floorAt(time, 1)])}
          stroke="#2A4355" strokeOpacity={0.5} fill="none" />
      ))}
      {labels.map(({at, year, event}) => {
        const front = floorAt(at / axisEnd, 0);
        const base = floorAt(at / axisEnd, 0.48);
        const tip = trace[at];
        const highlighted = at === 46;
        const yearColor = highlighted ? active : ink;
        return (
          <g key={year} opacity={tip ? 1 : 0.57}>
            {tip && <polyline points={points([tip, base, front])} fill="none"
              stroke={highlighted ? gain : '#56717D'} strokeOpacity={0.59} strokeDasharray="4 7" />}
            <circle cx={front.x} cy={front.y} r={highlighted ? 5 : 3} fill={yearColor} />
            <text x={front.x} y={front.y + 33} textAnchor="middle" fill={yearColor}
              fontFamily={fonts.mono} fontSize={32} fontWeight={700}>{year}</text>
            <text x={front.x} y={front.y + 65} textAnchor="middle" fill={note}
              fontFamily={fonts.sans} fontSize={28}>{event}</text>
          </g>
        );
      })}
      <polyline points={points(ground)} fill="none" stroke="#FF8350" strokeOpacity={0.26}
        strokeWidth={5} strokeDasharray="9 12" />
      <polyline points={points(trace.map((p) => ({x: p.x + 5, y: p.y + 9})))} fill="none"
        stroke="#391C20" strokeWidth={21} strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={points(trace)} fill="none" stroke={gain}
        strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={points(crisis)} fill="none" stroke={loss}
        strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={points(trace.map((p) => ({x: p.x - 1, y: p.y - 3})))} fill="none"
        stroke="#FFE9CC" strokeOpacity={0.64} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={end.x} cy={end.y} r={20} fill={active} opacity={0.16} />
      <circle cx={end.x} cy={end.y} r={11} fill={active} stroke="#FFF4CE" strokeWidth={3} />
    </svg>
  );
}

const branchPositions = [
  {left: 83, top: 739, width: 646, height: 285, depth: 18},
  {left: 773, top: 758, width: 484, height: 255, depth: 12},
  {left: 1304, top: 779, width: 511, height: 237, depth: 9},
] as const;

function InvestmentLine({index}: {index: number}) {
  const deal = investments[index];
  const {left, top, width, height, depth} = branchPositions[index];
  const {candles} = investmentResult(deal);
  const start = Date.parse(deal.opened);
  const end = Date.parse(deal.redeemed);
  const redeemed = asOf >= end;
  const intervals = candles.length - 1;
  const reveal = redeemed ? candles.length : intervals * (asOf - start) / (end - start);
  const ceiling = candles[candles.length - 1].close;
  const length = width - 57;
  const chartHeight = redeemed ? 70 : 61;
  const cursor = Math.ceil(reveal) - 1;
  const values = [0, ...candles.slice(0, Math.floor(reveal)).map((candle) => candle.close)];
  if (reveal % 1 > 0) {
    const current = candles[cursor];
    values.push(current.open + (current.close - current.open) * (reveal % 1));
  }
  const trace = values.map((value, step) => ({
    x: 7 + (length - 14) * Math.min(step, reveal) / candles.length,
    y: chartHeight - 4 - value / ceiling * (chartHeight - 13),
  }));
  const tip = trace[trace.length - 1];
  const value = redeemed ? `+${Number((deal.proceeds - deal.principal).toFixed(1))}` : deal.principal;
  const color = redeemed ? active : '#88ADBF';
  const edge = redeemed ? '#DD724F' : '#466778';

  return (
    <div style={{position: 'absolute', left, top, width, height}}>
      <svg width={width + depth} height={height + depth}
        style={{position: 'absolute', top: -depth, right: -depth}} aria-hidden>
        <polygon points={`0,${depth} ${depth},0 ${width + depth},0 ${width},${depth}`}
          fill={redeemed ? '#673723' : '#203A4B'} stroke={edge} />
        <polygon points={`${width},${depth} ${width + depth},0 ${width + depth},${height} ${width},${height + depth}`}
          fill={redeemed ? '#331F1E' : '#11232D'} stroke={edge} />
      </svg>
      <div style={{position: 'absolute', inset: 0, border: `1px solid ${edge}`, background: '#101A25',
        boxSizing: 'border-box', padding: '18px 25px'}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12}}>
          <span style={{fontSize: redeemed ? 36 : 32, fontWeight: 800, whiteSpace: 'nowrap'}}>{deal.name}</span>
          <span style={{...numeric, fontSize: 28, color: note}}>
            {(redeemed ? deal.redeemed : deal.opened).slice(0, 7).replace('-', '.')}
          </span>
        </div>
        <div style={{display: 'flex', alignItems: 'baseline', gap: 9, whiteSpace: 'nowrap'}}>
          <span style={{...numeric, color: redeemed ? active : ink, fontSize: redeemed ? 105 : 68, lineHeight: 1.08}}>
            {value}
          </span>
          <span style={{fontSize: redeemed ? 34 : 29}}>亿美元</span>
          <span style={{fontSize: 28, color: redeemed ? active : note, marginLeft: 'auto'}}>
            {redeemed ? '赎回多收' : '投入本金'}
          </span>
        </div>
        <svg width={length} height={chartHeight} style={{position: 'absolute', left: 25, bottom: 16}} aria-hidden>
          {[0, 1, 2].map((row) => (
            <line key={row} x1={0} x2={length} y1={7 + (chartHeight - 10) * row / 2}
              y2={7 + (chartHeight - 10) * row / 2} stroke="#304454" strokeOpacity={0.74} />
          ))}
          <polyline points={points(trace)} fill="none" stroke={color} strokeWidth={redeemed ? 6 : 4}
            strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={tip.x} cy={tip.y} r={5.5} fill={color} stroke="#101A25" strokeWidth={2} />
        </svg>
      </div>
    </div>
  );
}

function Frame() {
  return (
    <AbsoluteFill style={{color: ink, fontFamily: fonts.sans, background: '#080E18', overflow: 'hidden'}}>
      <LifeLine />
      <div style={{position: 'absolute', top: 45, left: 86, fontSize: 45, fontWeight: 850}}>
        巴菲特的最后一根 K 线
      </div>
      <div style={{position: 'absolute', top: 101, left: 82, display: 'flex', alignItems: 'baseline', gap: 23}}>
        <span style={{...numeric, fontSize: 130, color: gain, lineHeight: 1, letterSpacing: '-0.07em'}}>2008</span>
        <span style={{fontSize: 61, fontWeight: 850, letterSpacing: '-0.035em'}}>金融危机</span>
      </div>
      <div style={{position: 'absolute', right: 88, top: 48, textAlign: 'right'}}>
        <div style={{...numeric, fontSize: 37, color: note}}>{investments[0].redeemed.replaceAll('-', '.')}</div>
        <div style={{...numeric, fontSize: 92, color: loss, lineHeight: 1.05}}>−31.8%</div>
        <div style={{fontSize: 30, color: note}}>伯克希尔 2008 年每股市值跌幅</div>
      </div>
      <div style={{position: 'absolute', top: 268, left: 88, fontSize: 29, color: note}}>巴菲特人生轨迹示意</div>
      <InvestmentLine index={0} />
      <InvestmentLine index={1} />
      <InvestmentLine index={2} />
      <div style={{position: 'absolute', left: 86, bottom: 16, fontSize: 28, color: note}}>
        投资走势示意 · 金额据伯克希尔财报
      </div>
    </AbsoluteFill>
  );
}

function Root() {
  return <Still id="Line3D" component={Frame} width={1920} height={1080} />;
}

registerRoot(Root);
