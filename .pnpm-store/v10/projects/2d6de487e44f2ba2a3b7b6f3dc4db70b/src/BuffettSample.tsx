import type {CSSProperties} from 'react';
import {AbsoluteFill, Easing, Html5Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {colors, type} from '../../tokens';
import {investmentResult, investments, lifeCandles, type Candle} from './investments';
import timing from './sample-timing.json';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const stages = [
  {index: 2, year: '1942', note: '第一次买股'},
  {index: 12, year: '1965', note: '接手伯克希尔'},
  {index: 22, year: '1988', note: '买可口可乐'},
  {index: 31, year: '2008', note: '金融危机'},
  {index: 46, year: '2011', note: '高盛、通用赎回'},
  {index: 56, year: '2013', note: '箭牌债券赎回'},
] as const;

const results = investments.map(investmentResult);
const smallFigure = {fontFamily: type.mono, fontVariantNumeric: 'tabular-nums', fontWeight: 700} as const;

function CandleTape({bars, reveal, width, height, accent, dark = false, labels = false}: {
  bars: Candle[]; reveal: number; width: number; height: number; accent: string; dark?: boolean; labels?: boolean;
}) {
  const grid = dark ? 'rgba(246,233,208,0.13)' : colors.grid;
  const low = Math.min(...bars.map((bar) => bar.low));
  const high = Math.max(...bars.map((bar) => bar.high));
  const step = (width - 18) / bars.length;
  const x = (index: number) => 9 + (index + 0.5) * step;
  const y = (value: number) => height - 18 - (value - low) / (high - low) * (height - 34);
  const head = Math.min(bars.length - 1, Math.max(0, Math.ceil(reveal) - 1));
  const headBar = bars[head];
  const fraction = Math.min(1, Math.max(0, reveal - head));
  const headY = y(headBar.open + (headBar.close - headBar.open) * fraction);
  const headX = x(head) - step * (1 - fraction) / 2;

  return (
    <svg width={width} height={height + (labels ? 74 : 0)} overflow="visible" aria-hidden>
      {[0, 1, 2, 3, 4].map((row) => (
        <line key={row} x1={0} x2={width} y1={12 + (height - 22) * row / 4}
          y2={12 + (height - 22) * row / 4} stroke={grid} />
      ))}
      {labels && stages.map(({index, year, note}) => (
        <g key={year} opacity={reveal > index ? 1 : 0.34}>
          <line x1={x(index)} x2={x(index)} y1={3} y2={height + 5} stroke={grid} strokeDasharray="4 8" />
          <text x={x(index)} y={height + 34} fill={colors.ink} fontSize={31} fontFamily={type.mono}
            fontWeight={700} textAnchor="middle">{year}</text>
          <text x={x(index)} y={height + 66} fill={colors.mutedInk} fontSize={28}
            fontFamily={type.sans} textAnchor="middle">{note}</text>
        </g>
      ))}
      {bars.slice(0, Math.ceil(reveal)).map((bar, index) => {
        const draw = Math.min(1, reveal - index);
        const price = (value: number) => y(bar.open + (value - bar.open) * draw);
        const body = Math.max(2, Math.abs(price(bar.close) - y(bar.open)));
        const color = bar.close >= bar.open ? accent : dark ? '#80BAA7' : colors.loss;
        return (
          <g key={index} opacity={Math.min(1, draw * 2 + 0.08)}>
            <line x1={x(index)} x2={x(index)} y1={price(bar.high)} y2={price(bar.low)}
              stroke={color} strokeWidth={dark ? 1.5 : 2} />
            <rect x={x(index) - step * 0.28} y={Math.min(price(bar.close), y(bar.open))}
              width={step * 0.56} height={body} rx={1.6} fill={color} />
          </g>
        );
      })}
      <line x1={headX} x2={headX} y1={2} y2={height - 9}
        stroke={accent} strokeOpacity={dark ? 0.38 : 0.45} strokeDasharray={dark ? '3 5' : undefined} />
      <circle cx={headX} cy={headY} r={dark ? 3.4 : 5.5} fill={accent}
        stroke={dark ? colors.card : colors.paper} strokeWidth={2} />
    </svg>
  );
}

function InvestmentCard({index}: {index: number}) {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const investment = investments[index];
  if (frame < investment.start) return null;

  const enter = interpolate(frame, [investment.start, investment.start + 0.38 * fps], [0, 1],
    {...clamp, easing: Easing.out(Easing.cubic)});
  const progress = interpolate(frame, [investment.start, investment.finish], [0, 1], clamp);
  const redeemed = frame >= investment.finish;
  const hit = redeemed ? interpolate(frame, [investment.finish, investment.finish + 0.36 * fps], [1, 0], clamp) : 0;
  const leave = interpolate(frame, [investment.finish + 1.9 * fps, investment.finish + 3.9 * fps], [0, 1], clamp);
  const {candles: bars, earnings} = results[index];
  const chartReveal = 0.3 + progress * (bars.length - 1.3) +
    interpolate(frame, [investment.finish, investment.finish + 0.22 * fps], [0, 1], clamp);
  const figure = redeemed ? `+${Number(earnings.toFixed(1))}` : String(investment.principal);

  return (
    <div style={{
      position: 'absolute', left: 132 + index * 556, top: 612, width: 522, height: 326,
      boxSizing: 'border-box', padding: '20px 24px', background: colors.card, borderRadius: 13,
      color: colors.light, opacity: (0.35 + 0.65 * enter) * (1 - leave * 0.24),
      transform: `translate(${65 * (1 - enter) - 34 * progress - 14 * leave}px, ${27 * (1 - enter)}px)`,
      border: `1px solid ${redeemed ? investment.color : '#534940'}`,
      borderTop: `4px solid ${investment.color}`,
      boxShadow: `0 14px 21px #32200B26, 0 0 ${22 * hit}px ${investment.color}66`,
    }}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12}}>
        <span style={{fontSize: 33, fontWeight: 800, whiteSpace: 'nowrap'}}>{investment.name}</span>
        <span style={{...smallFigure, fontSize: 28, color: colors.mutedLight}}>
          {(redeemed ? investment.redeemed : investment.opened).slice(0, 7).replace('-', '.')}
        </span>
      </div>
      <div style={{display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 6, whiteSpace: 'nowrap'}}>
        <span style={{...smallFigure, fontSize: 59, color: investment.color, lineHeight: 1.05,
          transformOrigin: 'left bottom', transform: `scale(${1 + 0.055 * hit})`}}>{figure}</span>
        <span style={{fontSize: 29, color: colors.light}}>亿美元</span>
        <span style={{fontSize: 28, marginLeft: 'auto', color: colors.mutedLight}}>
          {redeemed ? '收益估算' : '投入本金'}
        </span>
      </div>
      <div style={{marginTop: 8}}>
        <CandleTape bars={bars} reveal={chartReveal} width={470} height={116}
          accent={investment.color} dark />
      </div>
      <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 9, color: colors.mutedLight, fontSize: 28}}>
        <span>累计收益示意</span>
        <span style={smallFigure}>年息 {investment.annualRate}%</span>
      </div>
    </div>
  );
}

function MainTape() {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const reveal = interpolate(frame,
    [0, 2.2 * fps, timing.entryFrames[0], timing.entryFrames[2], timing.redeemFrames[0], timing.redeemFrames[2], timing.durationFrames],
    [23, 32, 35, 38, 47, 57, lifeCandles.length], clamp);
  return (
    <div style={{position: 'absolute', top: 251, left: 116}}>
      <CandleTape bars={lifeCandles} reveal={reveal} width={1684} height={245} accent={colors.gain} labels />
    </div>
  );
}

function OpeningFigure() {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame >= timing.entryFrames[0]) return null;
  const fade = interpolate(frame, [timing.entryFrames[0] - 0.5 * fps, timing.entryFrames[0]], [1, 0], clamp);
  const intro = interpolate(frame, [0, 0.24 * fps], [0.78, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const october = timing.lines[1].start * fps;
  return (
    <>
      <div style={{position: 'absolute', left: 136, bottom: 160, opacity: fade * intro}}>
        <div style={{fontSize: 35, fontWeight: 700, color: colors.ink}}>伯克希尔每股市值 · 2008 全年</div>
        <div style={{...smallFigure, marginTop: 2, fontSize: 135, lineHeight: 1, color: colors.loss}}>−31.8%</div>
      </div>
      <div style={{position: 'absolute', left: 798, right: 142, bottom: 179, color: colors.ink,
        opacity: fade * interpolate(frame, [october, october + 0.25 * fps], [0, 1], clamp)}}>
        <div style={{fontSize: 33, fontWeight: 700, marginBottom: 12}}>2008 年 10 月投入日期</div>
        <div style={{display: 'flex', gap: 30, borderTop: '1px solid #968574', paddingTop: 19}}>
          {investments.map(({opened}, index) => {
            const start = october + (0.18 + index * 0.54) * fps;
            const progress = interpolate(frame, [start, start + 0.22 * fps], [0, 1], clamp);
            return <span key={opened} style={{...smallFigure, fontSize: 64, opacity: progress,
              transform: `translateY(${10 * (1 - progress)}px)`}}>
              {opened.slice(5).replace('-', '.')}
            </span>;
          })}
        </div>
      </div>
    </>
  );
}

function Chronology() {
  const frame = useCurrentFrame();
  const frames = [0, ...timing.entryFrames, ...timing.redeemFrames, timing.durationFrames];
  const dates = ['2008-01-01', investments[0].opened, investments[1].opened, investments[2].opened,
    investments[0].redeemed, investments[2].redeemed, investments[1].redeemed, '2013-11-01'];
  const current = new Date(interpolate(frame, frames, dates.map((date) => Date.parse(date)), clamp))
    .toISOString().slice(0, 7).replace('-', '.');
  return <span style={{...smallFigure, fontSize: 44, color: colors.gold}}>{current}</span>;
}

function Subtitles() {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const second = frame / fps;
  const line = timing.lines.find((item) => second >= item.start && second <= item.end + 0.13);
  return (
    <div style={{
      position: 'absolute', top: 979, left: 96, right: 96, color: colors.light,
      fontSize: 42, fontWeight: 750, lineHeight: 1.3, textAlign: 'center',
    }}>{line?.text}</div>
  );
}

const board: CSSProperties = {
  position: 'absolute', left: 72, top: 129, width: 1776, height: 818,
  borderRadius: 18, boxShadow: '0 22px 55px #0008',
  background: `linear-gradient(145deg, ${colors.paper}, ${colors.paperShade})`,
};

export function BuffettSample() {
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 12% 12%, #362C21, #191512 68%)',
      fontFamily: type.sans, color: colors.light, fontVariantNumeric: 'tabular-nums'}}>
      <div style={{position: 'absolute', top: 48, left: 76, right: 76, display: 'flex',
        justifyContent: 'space-between', alignItems: 'baseline'}}>
        <span style={{fontSize: 46, fontWeight: 850, letterSpacing: -1}}>巴菲特的最后一根 K 线</span>
        <Chronology />
      </div>
      <div style={board} />
      <div style={{position: 'absolute', top: 166, left: 116, right: 116, display: 'flex',
        justifyContent: 'space-between', alignItems: 'baseline', color: colors.ink}}>
        <span style={{fontSize: 47, fontWeight: 850}}>金融危机里的三笔投资</span>
        <span style={{fontSize: 28, color: colors.mutedInk}}>巴菲特人生 K 线示意</span>
      </div>
      <MainTape />
      <OpeningFigure />
      <InvestmentCard index={0} />
      <InvestmentCard index={1} />
      <InvestmentCard index={2} />
      <Subtitles />
      <Html5Audio src={staticFile('audio/mix.wav')} />
    </AbsoluteFill>
  );
}
