import {AbsoluteFill, Img, Still, registerRoot, staticFile} from 'remotion';
import {fonts, textures} from '../../../../styles/desk-dossier/tokens';
import {investmentResult, investments, lifeCandles, type Candle} from './investments';

type StyleName = 'A' | 'B' | 'C';

const styles = {
  A: {
    background: '#10161E', ink: '#F2F4F6', note: '#A9B8C5', grid: '#293744',
    edge: '#344451', card: '#18222D', up: '#EF8074', down: '#68BFAE', cursor: '#F2C477',
    money: 72,
  },
  B: {
    background: '#38251B', ink: '#2A2019', note: '#69554A', grid: '#D5C8B5',
    edge: '#BDAB92', card: '#F5E9D2', up: '#A94537', down: '#3D7468', cursor: '#A94537',
    money: 72,
  },
  C: {
    background: '#FAFAF7', ink: '#171A1B', note: '#515A5A', grid: '#DFE3DF',
    edge: '#C9CECA', card: '#FAFAF7', up: '#323838', down: '#7A8582', cursor: '#A43C34',
    money: 101,
  },
} as const;

const numeric = {fontFamily: fonts.mono, fontVariantNumeric: 'tabular-nums', fontWeight: 700} as const;
const stops = [
  {at: 2, year: '1942', event: '第一次买股'},
  {at: 12, year: '1965', event: '接手伯克希尔'},
  {at: 22, year: '1988', event: '买可口可乐'},
  {at: 31, year: '2008', event: '金融危机'},
  {at: 46, year: '2011', event: '高盛赎回'},
  {at: 59, year: '2026', event: '96 岁'},
] as const;
const asOf = Date.parse(investments[0].redeemed);
const results = investments.map(investmentResult);

function Chart({bars, reveal, width, height, variant, timeline = false}: {
  bars: Candle[]; reveal: number; width: number; height: number; variant: StyleName; timeline?: boolean;
}) {
  const theme = styles[variant];
  const high = Math.max(...bars.map((bar) => bar.high));
  const low = Math.min(...bars.map((bar) => bar.low));
  const step = (width - 20) / bars.length;
  const x = (index: number) => 10 + step * (index + 0.5);
  const y = (amount: number) => height - 13 - (amount - low) / (high - low) * (height - 26);
  const active = Math.ceil(reveal) - 1;
  const head = bars[active];
  const fraction = reveal - active;
  const now = head.open + (head.close - head.open) * fraction;

  return (
    <svg width={width} height={height + (timeline ? 81 : 0)} overflow="visible">
      {[0, 1, 2, 3].map((line) => (
        <line key={line} x1={0} x2={width} y1={10 + (height - 16) * line / 3}
          y2={10 + (height - 16) * line / 3} stroke={theme.grid} />
      ))}
      {timeline && stops.map(({at, year, event}) => (
        <g key={year} opacity={at > active ? 0.46 : 1}>
          <line x1={x(at)} x2={x(at)} y1={4} y2={height + 3}
            stroke={theme.edge} strokeDasharray={variant === 'C' ? '3 8' : '4 6'} strokeOpacity={0.72} />
          <text x={x(at)} y={height + 38} textAnchor="middle" fill={at === active ? theme.cursor : theme.ink}
            fontFamily={fonts.mono} fontSize={35} fontWeight={700}>{year}</text>
          <text x={x(at)} y={height + 71} textAnchor="middle" fill={theme.note}
            fontFamily={fonts.sans} fontSize={28}>{event}</text>
        </g>
      ))}
      {bars.slice(0, Math.ceil(reveal)).map((bar, index) => {
        const draw = Math.min(1, reveal - index);
        const py = (amount: number) => y(bar.open + (amount - bar.open) * draw);
        const candleColor = bar.close >= bar.open ? theme.up : theme.down;
        return (
          <g key={index}>
            <line x1={x(index)} x2={x(index)} y1={py(bar.high)} y2={py(bar.low)}
              stroke={candleColor} strokeWidth={timeline ? 2 : 1.5} />
            <rect x={x(index) - step * 0.29} y={Math.min(y(bar.open), py(bar.close))}
              width={step * 0.58} height={Math.max(3, Math.abs(y(bar.open) - py(bar.close)))}
              fill={candleColor} rx={variant === 'A' ? 1 : 0} />
          </g>
        );
      })}
      <line x1={x(active)} x2={x(active)} y1={4} y2={height} stroke={theme.cursor}
        strokeOpacity={0.6} strokeDasharray={timeline ? undefined : '3 5'} />
      <circle cx={x(active)} cy={y(now)} r={timeline ? 7 : 4.5} fill={theme.cursor}
        stroke={variant === 'B' ? theme.card : theme.background} strokeWidth={2} />
    </svg>
  );
}

function Deal({index, variant}: {index: number; variant: StyleName}) {
  const theme = styles[variant];
  const paper = variant === 'B';
  const bare = variant === 'C';
  const deal = investments[index];
  const {candles} = results[index];
  const end = Date.parse(deal.redeemed);
  const start = Date.parse(deal.opened);
  const redeemed = asOf >= end;
  const reveal = redeemed ? candles.length : (candles.length - 1) * (asOf - start) / (end - start);
  const figure = redeemed ? `+${Number((deal.proceeds - deal.principal).toFixed(1))}` : deal.principal;
  const top = paper ? [706, 681, 718][index] : 690;
  const rotation = paper ? [-0.95, 0.4, 0.85][index] : 0;

  return (
    <div style={{
      position: 'absolute', top, left: 96 + index * 590, width: 548, height: 307,
      transform: `rotate(${rotation}deg)`,
      filter: paper ? 'drop-shadow(0 12px 13px #170C09A0)' : undefined,
    }}>
      <div style={{
        boxSizing: 'border-box', height: '100%', padding: bare ? '18px 24px 10px 0' : '21px 26px 14px',
        background: bare ? 'transparent' : theme.card,
        clipPath: paper ? textures.tornClipPath : undefined,
        border: !paper && !bare ? `1px solid ${theme.edge}` : undefined,
        borderTop: bare ? `2px solid ${theme.ink}` : undefined,
        borderRadius: variant === 'A' ? 8 : 0,
      }}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12}}>
          <span style={{fontSize: 34, fontWeight: 750, whiteSpace: 'nowrap'}}>{deal.name}</span>
          <span style={{...numeric, color: theme.note, fontSize: 28}}>
            {(redeemed ? deal.redeemed : deal.opened).slice(0, 7).replace('-', '.')}
          </span>
        </div>
        <div style={{display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 10, whiteSpace: 'nowrap'}}>
          <span style={{...numeric, color: redeemed ? theme.cursor : theme.ink,
            fontSize: theme.money, lineHeight: 1}}>{figure}</span>
          <span style={{fontSize: 31}}>亿美元</span>
          <span style={{
            fontSize: 28, marginLeft: 'auto', color: paper && redeemed ? theme.up : theme.note,
            border: paper && redeemed ? `2px solid ${theme.up}` : undefined,
            padding: paper && redeemed ? '2px 7px' : undefined,
            transform: paper && redeemed ? 'rotate(-5deg)' : undefined,
          }}>{redeemed ? '赎回多收' : '投入本金'}</span>
        </div>
        <div style={{marginTop: bare ? 10 : 19}}>
          <Chart bars={candles} reveal={reveal} width={bare ? 514 : 494}
            height={bare ? 105 : 123} variant={variant} />
        </div>
      </div>
    </div>
  );
}

function StyleFrame({variant}: {variant: StyleName}) {
  const theme = styles[variant];
  const paper = variant === 'B';
  const bare = variant === 'C';
  const titleFamily = paper ? fonts.serif : fonts.sans;
  return (
    <AbsoluteFill style={{background: theme.background, color: theme.ink, fontFamily: fonts.sans}}>
      {paper && <>
        <Img src={staticFile('desk-bg.png')} style={{width: 1920, height: 1080, objectFit: 'cover'}} />
        <div style={{
          position: 'absolute', left: 65, top: 51, width: 1790, height: 632,
          background: '#F8F0DE', boxShadow: '0 14px 31px #1A0C08A0',
          transform: 'rotate(-0.25deg)',
        }} />
      </>}
      <div style={{position: 'absolute', top: 68, left: 96, right: 96, display: 'flex',
        alignItems: 'baseline', justifyContent: 'space-between'}}>
        <span style={{fontFamily: titleFamily, fontWeight: 800, fontSize: 67, letterSpacing: '-0.03em'}}>
          巴菲特的最后一根 K 线
        </span>
        <span style={{...numeric, fontSize: 46, color: bare ? theme.ink : theme.cursor}}>
          {investments[0].redeemed.replaceAll('-', '.')}
        </span>
      </div>
      <div style={{position: 'absolute', left: 96, right: 96, top: 167, borderTop: `1px solid ${theme.edge}`}} />
      <div style={{position: 'absolute', top: 187, left: 96, right: 96,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
        <span style={{fontSize: 34, fontWeight: 700}}>人生 K 线 <span style={{fontSize: 28, color: theme.note}}>示意</span></span>
        <div style={{display: 'flex', alignItems: 'baseline', gap: 16}}>
          <span style={{fontSize: 29, color: theme.note}}>2008 年伯克希尔每股市值</span>
          <span style={{...numeric, fontSize: 51, color: variant === 'C' ? '#28736A' : theme.down}}>−31.8%</span>
        </div>
      </div>
      <div style={{position: 'absolute', top: 263, left: 96}}>
        <Chart bars={lifeCandles} reveal={46.82} width={1728} height={296} variant={variant} timeline />
      </div>
      <Deal index={0} variant={variant} />
      <Deal index={1} variant={variant} />
      <Deal index={2} variant={variant} />
      <div style={{position: 'absolute', left: 96, bottom: 21,
        color: paper ? '#FAF2DE' : theme.note, fontSize: 28,
        background: paper ? '#302117E8' : 'transparent', padding: paper ? '4px 10px' : 0}}>
        投资走势示意 · 金额据伯克希尔财报
      </div>
    </AbsoluteFill>
  );
}

function Root() {
  return <>
    <Still id="StyleA" component={StyleFrame} width={1920} height={1080} defaultProps={{variant: 'A'}} />
    <Still id="StyleB" component={StyleFrame} width={1920} height={1080} defaultProps={{variant: 'B'}} />
    <Still id="StyleC" component={StyleFrame} width={1920} height={1080} defaultProps={{variant: 'C'}} />
  </>;
}

registerRoot(Root);
