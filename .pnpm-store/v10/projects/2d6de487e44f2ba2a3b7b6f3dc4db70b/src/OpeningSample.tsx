import {AbsoluteFill, Easing, Html5Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {redBlack as palette, type} from '../../tokens';
import {deals, milestones, secondsPerBeat, timeline, wealth, type Deal, type Track} from './opening-data';
import score from './opening-score.json';

type Point = readonly [number, number];

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const number = {fontFamily: type.mono, fontWeight: 700, fontVariantNumeric: 'tabular-nums'} as const;
const {firstDrawdown, takeControl, insuranceAcquisition} = score.accents;
const timeBeats = timeline.map(([at]) => at);
const timeYears = timeline.map(([, year]) => year);
const yearAt = (beat: number) => interpolate(beat, timeBeats, timeYears, clamp);
const markedYears = milestones.filter(({year}, index) => year !== milestones[index - 1]?.year);
const departureBeats = 0.95;
const wealthHeight = (dollars: number) => 48 + 118 * Math.log10(dollars / 1000);
const interpolatePoint = ([ax, ay]: Point, [bx, by]: Point, t: number): Point =>
  [ax + (bx - ax) * t, ay + (by - ay) * t];
const coords = (points: readonly Point[]) => points.map(([x, y]) => [x.toFixed(2), y.toFixed(2)].join(',')).join(' ');

function drawThrough(track: Track, beat: number): Track {
  const next = track.findIndex(([at]) => at > beat);
  if (next === -1) return track;
  if (next === 0) return [];
  const [at, value] = track[next - 1];
  if (at === beat) return track.slice(0, next);
  const [later, target] = track[next];
  return [...track.slice(0, next), [beat, interpolate(beat, [at, later], [value, target], clamp)]];
}

function projection(beat: number) {
  const year = yearAt(beat);
  const span = interpolate(beat, [0, 9, 20, 40], [24, 20, 22, 22], clamp);
  const start = year - span * 0.76;
  const nearLeft: Point = [224, 799];
  const nearRight: Point = [1213, 750];
  const farLeft: Point = [363, 585];
  const farRight: Point = [1164, 533];
  const floor = (t: number, depth: number): Point =>
    interpolatePoint(interpolatePoint(nearLeft, nearRight, t), interpolatePoint(farLeft, farRight, t), depth);
  const rail = (at: number, depth: number) => floor((at - start) / span, depth);
  const asset = (at: number, dollars: number): Point => {
    const [x, y] = rail(at, 0.42);
    return [x, y - wealthHeight(dollars)];
  };
  return {year, start, span, nearLeft, nearRight, farLeft, farRight, floor, rail, asset};
}

function LifeLine({beat, impact}: {beat: number; impact: number}) {
  const {year, start, span, nearLeft, nearRight, farLeft, farRight, floor, rail, asset} = projection(beat);
  const axis = floor(0, 0.42);
  const visibleYears = markedYears.filter(({year: at}) => at <= year && at > start + 0.45);
  const latest = wealth.findLast(({beat: at}) => at <= beat);
  const later = wealth.find(({beat: at}) => at > beat);
  const timelineHead = rail(year, 0.42);
  const assetPoints = wealth.filter(({beat: at}) => at <= beat).map(({year: at, dollars}) => asset(at, dollars));
  const estimationHead = latest && later
    ? asset(year, Math.exp(interpolate(year, [latest.year, later.year],
      [Math.log(latest.dollars), Math.log(later.dollars)], clamp)))
    : undefined;
  const timelineStart = rail(Math.max(1930, start), 0.42);
  const [headX, headY] = timelineHead;
  const divisions = Array.from({length: 24}, (_, i) => Math.ceil(start) + i)
    .filter((at) => at > start && at < start + span);
  const ranks = {landmark: 3.5, deal: 5.5, turn: 9};

  return (
    <svg width={1920} height={1080} style={{
      position: 'absolute', inset: 0, transformOrigin: '958px 676px',
      transform: 'translate(' + (18 * impact) + 'px,' + (54 * impact) + 'px) scale(' + (1 + 0.14 * impact) + ')',
    }} aria-hidden>
      <defs>
        <linearGradient id="opening-plane" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor={palette.ground[1]} />
          <stop offset="1" stopColor={palette.ground[0]} />
        </linearGradient>
        <clipPath id="opening-wealth">
          <rect x={axis[0] - 10} y={265} width={1235 - axis[0]} height={523} />
        </clipPath>
        <clipPath id="opening-periods">
          <rect x={224} y={729} width={1004} height={209} />
        </clipPath>
      </defs>
      <polygon points={coords([nearLeft, nearRight, [nearRight[0], nearRight[1] + 14], [nearLeft[0], nearLeft[1] + 14]])}
        fill={palette.rim} />
      <polygon points={coords([nearLeft, nearRight, farRight, farLeft])}
        fill="url(#opening-plane)" stroke={palette.rail} strokeOpacity={0.8} />
      {divisions.map((at) => (
        <polyline key={at} points={coords([rail(at, 0), rail(at, 1)])}
          fill="none" stroke={palette.rail} strokeOpacity={0.68} />
      ))}
      {[0.2, 0.42, 0.69].map((depth) => (
        <polyline key={depth} points={coords([floor(0, depth), floor(1, depth)])}
          fill="none" stroke={palette.rail} strokeOpacity={0.46} />
      ))}
      <line x1={axis[0]} x2={axis[0]} y1={axis[1] - 414} y2={axis[1] - 40} stroke={palette.note} strokeOpacity={0.82} strokeWidth={2} />
      {['1,000', '1 万', '10 万', '100 万'].map((label, index) => {
        const height = wealthHeight(1000 * 10 ** index);
        const y = axis[1] - height;
        return (
          <g key={label}>
            <line x1={axis[0] - 10} x2={axis[0] + 6} y1={y} y2={y} stroke={palette.note} strokeWidth={2} />
            <line x1={axis[0]} x2={floor(1, 0.42)[0]} y1={y} y2={floor(1, 0.42)[1] - height}
              stroke={palette.rail} strokeOpacity={0.48} strokeDasharray="5 8" />
            <text x={axis[0] - 19} y={y + 9} textAnchor="end" fill={palette.note}
              fontFamily={type.mono} fontWeight={700} fontSize={29}>{label}</text>
          </g>
        );
      })}
      <text x={axis[0] - 18} y={axis[1] + 43} fill={palette.note} textAnchor="end" fontSize={27}>美元 · 对数</text>
      <line x1={timelineStart[0]} y1={timelineStart[1]} x2={timelineHead[0]} y2={timelineHead[1]}
        stroke={palette.accent} strokeOpacity={latest ? 0.48 : 0.92} strokeWidth={latest ? 3.5 : 7} strokeLinecap="round" />
      <g clipPath="url(#opening-wealth)">
        <polyline points={coords(estimationHead ? [...assetPoints, estimationHead] : assetPoints)}
          fill="none" stroke={palette.line} strokeWidth={7} strokeLinecap="round" strokeDasharray="11 12" />
        {assetPoints.map(([x, y]) => <circle key={x} cx={x} cy={y} r={8} fill={palette.line} stroke={palette.face} strokeWidth={2} />)}
        <polyline points={coords(estimationHead ? [estimationHead, timelineHead, rail(year, 0)] : [timelineHead, rail(year, 0)])}
          fill="none" stroke={palette.accent} strokeWidth={2.5} strokeDasharray="5 6" />
        {impact > 0.03 && <circle cx={timelineHead[0]} cy={timelineHead[1]} r={24 + (1 - impact) * 90} fill="none"
          stroke={palette.accent} strokeWidth={4} opacity={impact * 0.8} />}
        <circle cx={headX} cy={headY} r={16 + impact * 26} fill={palette.accent} opacity={0.22 + impact * 0.38} />
        <circle cx={headX} cy={headY} r={6.5 + impact * 7} fill={palette.line} stroke={palette.accent} strokeWidth={2.5} />
      </g>
      <g clipPath="url(#opening-periods)">
        {deals.filter(({period: [at, end]}) => at < end && at <= year && end >= start).map((deal) => {
          const [at, end] = deal.period;
          const [x1, y1] = rail(at, 0);
          const [x2, y2] = rail(Math.min(year, end), 0);
          const offset = deal.kind === 'annual' ? 123 : 92;
          const active = beat < deal.exit;
          return (
            <g key={deal.name} opacity={active ? 0.74 : 0.37}>
              <polyline points={coords([[x1, y1 + offset - 8], [x1, y1 + offset], [x2, y2 + offset], [x2, y2 + offset - 8]])}
                fill="none" stroke={active ? palette.accent : palette.note} strokeWidth={3} />
              <circle cx={x1} cy={y1 + offset} r={4.5} fill={palette.face} stroke={palette.accent} strokeWidth={2.5} />
              {year >= end && <circle cx={x2} cy={y2 + offset} r={4.5} fill={palette.accent} />}
            </g>
          );
        })}
        {visibleYears.map(({year: at, weight}, index) => {
          const [x, y] = rail(at, 0);
          const connected = deals.some(({period}) => period.some((date) => Math.floor(date) === at));
          return (
            <g key={at}>
              <circle cx={x} cy={y} r={connected ? ranks[weight] + 2 : ranks[weight]}
                fill={connected ? palette.accent : palette.note} stroke={connected ? palette.line : 'none'} strokeWidth={1.8} />
              <text x={x} y={y + (index % 2 ? 65 : 36)} textAnchor="middle" fill={connected ? palette.line : palette.note}
                fontFamily={type.mono} fontWeight={700} fontSize={29}>{at}</text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

function DealPlot({deal, beat, width, emphasis}: {deal: Deal; beat: number; width: number; emphasis: number}) {
  const {track, kind, later} = deal;
  const [start, initial] = track[0];
  const [end, last] = track[track.length - 1];
  const opened = beat >= start;
  const settled = kind === 'trade' && beat >= end;
  const tail = later ? interpolate(beat, [end + 0.52, later.beat], [0, 1], clamp) : 0;
  const laterPrice = later ? last + (later.priceFloor - last) * tail : last;
  const max = kind === 'annual' ? 50 : Math.max(laterPrice, ...track.map(([, value]) => value));
  const min = kind === 'annual' ? 0 : Math.min(...track.map(([, value]) => value));
  const drawWidth = width - (later ? 124 : 0);
  const atPoint = ([at, value]: readonly [number, number]): Point => [
    13 + (drawWidth - 29) * (at - start) / Math.max(end - start, 1),
    73 - (value - min) / Math.max(max - min, 0.00001) * 55,
  ];
  const trace = kind === 'annual' || track.length < 3
    ? track.filter(([at]) => at <= beat).map(atPoint)
    : drawThrough(track, beat).map(atPoint);
  const first = atPoint(track[0]);
  const tip = trace.at(-1) ?? first;
  const lastPoint = atPoint(track.at(-1)!);
  const glint = interpolate(beat, [end, end + score.settlementSweep], [0, 1], clamp);
  const sweep = interpolatePoint(first, lastPoint, glint);
  const tailTip: Point = [
    tip[0] + (width - 18 - tip[0]) * tail,
    atPoint([end, laterPrice])[1],
  ];
  const settledColor = last < initial ? palette.down : palette.accent;

  return (
    <svg width={width} height={91} style={{position: 'absolute', left: 21, bottom: 9}} aria-hidden>
      {[18, 45, 73].map((y) => <line key={y} x1={0} x2={width} y1={y} y2={y}
        stroke={palette.rail} strokeOpacity={kind === 'annual' && y === 73 ? 0.85 : 0.38} />)}
      {trace.length > 1 && <polyline points={coords(trace)} fill="none" stroke={palette.line} strokeWidth={4.2}
        strokeLinecap="round" strokeLinejoin="round" />}
      {later && beat >= firstDrawdown && tail < 0.35 && <polyline points={coords(trace.slice(0, 2))} fill="none"
        stroke={palette.down} opacity={(1 - tail) * 0.80} strokeWidth={3.6} strokeLinecap="round" />}
      {kind === 'trade' && opened && <>
        <line x1={first[0]} y1={first[1]} x2={settled ? lastPoint[0] : tip[0]} y2={settled ? lastPoint[1] : tip[1]}
          stroke={settled ? settledColor : palette.note} strokeWidth={settled ? 4 : 2.5}
          strokeOpacity={settled ? 0.78 : 0.67} strokeDasharray={settled ? undefined : '5 7'} />
        {settled && (glint < 1 || emphasis > 0) && <line x1={first[0]} y1={first[1]} x2={sweep[0]} y2={sweep[1]}
          stroke={palette.line} opacity={glint < 1 ? 0.9 : emphasis * 0.78} strokeWidth={5.5} strokeLinecap="round" />}
        <circle cx={first[0]} cy={first[1]} r={8.7} fill={palette.face} stroke={palette.line} strokeWidth={3.7} />
        {settled && <circle cx={lastPoint[0]} cy={lastPoint[1]} r={8.9} fill={settledColor} stroke={palette.face} strokeWidth={2} />}
        {track.length > 2 && !settled && <circle cx={tip[0]} cy={tip[1]} r={3.6} fill={palette.note} />}
      </>}
      {kind !== 'trade' && trace.length > 0 && <circle cx={tip[0]} cy={tip[1]} r={4.6} fill={palette.accent} />}
      {tail > 0 && <>
        <polyline points={coords([tip, tailTip])} fill="none" stroke={palette.note} strokeWidth={2.8}
          strokeOpacity={0.78} strokeDasharray="6 8" />
        <circle cx={tailTip[0]} cy={tailTip[1]} r={4.5} fill={palette.note} />
      </>}
    </svg>
  );
}

function DealCard({index, beat, impact}: {index: number; beat: number; impact: number}) {
  const deal = deals[index];
  const start = deal.results[0].beat;
  const live = deal.results.findLast((result) => result.beat <= beat);
  if (!live || beat >= deal.exit + departureBeats) return null;

  const entrance = interpolate(beat, [start, start + 0.84], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const exit = interpolate(beat, [deal.exit, deal.exit + departureBeats], [0, 1],
    {...clamp, easing: Easing.in(Easing.cubic)});
  const slot = deals.slice(0, index).reduce((count, earlier) =>
    count + interpolate(beat, [earlier.exit + 0.42, earlier.exit + 1.34], [1, 0],
      {...clamp, easing: Easing.inOut(Easing.cubic)}), 0);
  const down = live.hit === 'loss';
  const emphasis = live.hit ? interpolate(beat - live.beat, [0, 0.14, 0.67, 1.40],
    [0.72, 1, 0.30, 0], clamp) * (down ? 0.34 : 1) : 0;
  const accent = down ? palette.down : live.hit ? palette.accent : palette.note;
  const [originX, originY] = projection(beat).rail(deal.period[0], 0);
  const left = 1262 + slot * 13;
  const top = 186 + slot * 268;
  const x = (originX - left) * (1 - entrance) + exit * 305 - emphasis * 80 + impact * 42;
  const y = (originY - top - 89) * (1 - entrance) + exit * 36 + (down ? 16 : -8) * emphasis;
  const scale = (0.24 + 0.76 * entrance) * (1 - exit * 0.27) + emphasis * 0.105 - impact * 0.046;
  const width = 568 - slot * 11;
  const height = 247;
  const depth = 13 - slot * 1.5;
  const field = deal.later && beat >= deal.later.beat ? deal.later.label : live.label;
  const showingOffers = deal.kind === 'offer' && beat >= deal.results[1].beat && beat < takeControl;
  const written = showingOffers && beat >= (deal.results[2]?.beat ?? Infinity);
  const opacity = interpolate(entrance, [0, 0.38], [0, 1], clamp) * (1 - exit * 0.85) *
    (1 - (deal.kind === 'offer' ? 0.12 : 0.44) * impact);
  return (
    <>
      {entrance < 1 && <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}} aria-hidden>
        <polyline points={coords([[originX, originY], [left + x - 69, originY], [left + x + 4, top + y + 85]])}
          fill="none" stroke={palette.accent} strokeWidth={3.7} strokeOpacity={0.64 * (1 - entrance)} strokeDasharray="11 8" />
      </svg>}
      <div style={{
        position: 'absolute', left, top, width, height, zIndex: emphasis > 0.45 ? 4 : 2,
        transformOrigin: '0 45%',
        transform: 'translate(' + x + 'px,' + y + 'px) perspective(800px) ' +
          'rotateY(' + (-42 * (1 - entrance) + exit * 33) + 'deg) ' +
          'rotateZ(' + (-12 * (1 - entrance) - exit * 14) + 'deg) scale(' + scale + ')',
        opacity,
      }}>
        <svg width={width + depth} height={height + depth} style={{position: 'absolute', top: -depth, left: 0}} aria-hidden>
          <polygon points={coords([[0, depth], [depth, 0], [width + depth, 0], [width, depth]])}
            fill={live.hit ? palette.tops[0] : palette.tops[1]} stroke={accent} strokeOpacity={0.64} />
          <polygon points={coords([[width, depth], [width + depth, 0], [width + depth, height], [width, height + depth]])}
            fill={palette.rim} stroke={accent} strokeOpacity={0.48} />
        </svg>
        <div style={{
          position: 'absolute', inset: 0, background: palette.face, boxSizing: 'border-box',
          border: (live.hit ? '2px solid ' + accent : '1px solid ' + palette.rail), padding: '15px 22px',
          boxShadow: '0 0 ' + (56 * emphasis) + 'px ' + accent + (down ? '26' : '61'),
        }}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8,
            whiteSpace: 'nowrap', lineHeight: 1.12}}>
            <span style={{fontSize: 31, fontWeight: 820}}>{deal.name}</span>
            <span style={{...number, color: palette.note, fontSize: 28}}>{deal.years}</span>
          </div>
          {showingOffers ? (
            <div style={{display: 'flex', gap: 27, marginTop: 20, color: palette.note}}>
              <div style={{fontSize: 27}}>
                <div style={{...number, color: palette.text, fontSize: 52, lineHeight: 1}}>{deal.results[1].amount}</div>
                口头约定
              </div>
              {written && <div style={{fontSize: 27, color: palette.accent}}>
                <div style={{...number, fontSize: 52, lineHeight: 1}}>{deal.results[2].amount}</div>
                书面报价
              </div>}
              <div style={{fontSize: 26, alignSelf: 'flex-start', marginLeft: 'auto', marginTop: 20}}>美元/股</div>
            </div>
          ) : <>
            <div style={{
              display: 'flex', gap: 9, alignItems: 'baseline', marginTop: 6, whiteSpace: 'nowrap', color: live.hit ? accent : palette.text,
              transformOrigin: 'left 70%',
              transform: 'translateY(' + (emphasis * (down ? 8 : -4)) + 'px) scale(' + (1 + 0.045 * emphasis) + ')',
            }}>
              {live.rate && <span style={{...number, fontSize: 63, lineHeight: 0.98, letterSpacing: '-0.055em'}}>{live.rate}</span>}
              <span style={{...number, fontSize: live.rate ? 55 : 66, lineHeight: 0.98, letterSpacing: '-0.045em',
                borderLeft: live.rate ? '1px solid ' + palette.rail : undefined, paddingLeft: live.rate ? 15 : 0}}>{live.amount}</span>
              <span style={{fontSize: 27}}>{live.unit}</span>
            </div>
            <div style={{fontSize: 27, lineHeight: 1.15, color: palette.note, marginTop: 3}}>{field}</div>
            {deal.kind !== 'offer' && <DealPlot deal={deal} beat={beat} width={width - 40} emphasis={emphasis} />}
          </>}
        </div>
      </div>
    </>
  );
}

export function OpeningSample() {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const beat = frame / fps / secondsPerBeat;
  const milestone = milestones.findLast((item) => beat >= item.beat) ?? milestones[0];
  const snapshot = wealth.findLast(({beat: at}) => at <= beat);
  const impact = interpolate(beat - takeControl, [-0.55, -0.13, 0, 0.14, 0.52, 1.35, 2.25],
    [0, 0.06, 1, 0.97, 0.62, 0.22, 0], clamp);
  const swap = interpolate(beat - milestone.beat, [0, 0.35], [0.77, 1], clamp);
  const insurance = interpolate(beat - insuranceAcquisition, [0, 0.16, 1.90, 2.57], [0, 1, 1, 0], clamp);

  return (
    <AbsoluteFill style={{background: palette.background, color: palette.text, fontFamily: type.sans, overflow: 'hidden'}}>
      {impact > 0 && <AbsoluteFill style={{
        background: 'radial-gradient(ellipse at 45% 61%, #F4613CA0, transparent 65%)',
        opacity: impact * 0.79,
      }} />}
      <LifeLine beat={beat} impact={impact} />
      <div style={{position: 'absolute', left: 81, top: 47, fontSize: 46, fontWeight: 845}}>
        巴菲特的最后一根 K 线
      </div>
      <div style={{
        position: 'absolute', left: 77, top: 118, display: 'flex', gap: 25,
        alignItems: 'baseline', opacity: milestone.weight === 'turn' ? 1 : swap,
        transform: 'translateY(' + ((1 - swap) * 14 + 23 * impact) + 'px) scale(' + (1 + 0.14 * impact) + ')',
        transformOrigin: 'left top',
      }}>
        <span style={{...number, color: impact > 0.5 ? palette.accent : palette.down, fontSize: 143,
          letterSpacing: '-0.065em', lineHeight: 1}}>{milestone.year}</span>
        <span style={{fontSize: milestone.weight === 'turn' ? 78 : 57, fontWeight: 834, letterSpacing: '-0.05em'}}>
          {milestone.title}
        </span>
      </div>
      <div style={{
        position: 'absolute', left: 1262, right: 76, top: 38, display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', gap: 12, borderBottom: '1px solid ' + palette.rail, paddingBottom: 13, zIndex: 5,
      }}>
        <span style={{color: palette.note, fontSize: 29, fontWeight: 670}}>个人身价</span>
        <div style={{textAlign: 'right'}}>
          <div style={{...number, fontSize: 41, lineHeight: 1.12}}>{snapshot?.amount ?? '暂无估值'}</div>
          <div style={{fontSize: 26, color: palette.note, marginTop: 4}}>
            {snapshot && milestone.year > snapshot.year + 1 ? '最近估值 · ' + snapshot.basis : snapshot?.basis ?? '1930–1968 · 美元'}
          </div>
        </div>
      </div>
      {insurance > 0 && <div style={{
        position: 'absolute', left: 224, top: 936, display: 'flex', alignItems: 'baseline', gap: 14, opacity: insurance,
      }}>
        <span style={{...number, fontSize: 64, color: palette.accent, lineHeight: 1}}>860 万</span>
        <span style={{fontSize: 29}}>美元</span>
        <span style={{fontSize: 30, color: palette.note}}>国民赔偿保险公司收购价</span>
      </div>}
      {deals.map((deal, index) => <DealCard key={deal.name} index={index} beat={beat} impact={impact} />)}
      <Html5Audio src={staticFile('audio/opening-f-v3-music.wav')} />
    </AbsoluteFill>
  );
}
