import React from 'react'
import { AbsoluteFill } from 'remotion'
import { accents, fields, fonts } from '../../../tokens'

export const Cover16x9: React.FC = () => (
  <AbsoluteFill
    style={{
      width: 1920,
      height: 1080,
      backgroundColor: fields.obsidian.ground,
      fontFamily: fonts.sans,
      padding: '64px 86px',
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <div
        style={{
          backgroundColor: accents.brand,
          color: '#FFFFFF',
          padding: '10px 26px',
          fontSize: 36,
          fontWeight: 900,
        }}
      >
        国家队 3 年操作实录复盘
      </div>
      <div
        style={{
          border: `3px solid ${accents.highlight}`,
          color: accents.highlight,
          padding: '8px 24px',
          fontSize: 34,
          fontWeight: 900,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        2023.10 – 2026.12 · 沪深300
      </div>
    </div>

    <div>
      <div style={{ fontSize: 124, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.1 }}>
        巨量砸进 <span style={{ color: accents.buyOnDark, fontVariantNumeric: 'tabular-nums' }}>8,000亿</span>！
      </div>
      <div style={{ fontSize: 96, fontWeight: 900, color: accents.highlight, lineHeight: 1.18, marginTop: 18 }}>
        是明确买入信号吗？
      </div>
    </div>

    <div style={{ display: 'flex', gap: 28 }}>
      <div
        style={{
          flex: 1,
          backgroundColor: 'rgba(239, 68, 68, 0.16)',
          borderTop: `8px solid ${accents.brand}`,
          padding: '26px 32px',
        }}
      >
        <div style={{ fontSize: 34, fontWeight: 900, color: accents.buyOnDark }}>跟对买卖点 · 综合年化</div>
        <div style={{ fontSize: 92, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.05, marginTop: 10, fontVariantNumeric: 'tabular-nums' }}>
          20.13%
        </div>
      </div>
      <div
        style={{
          flex: 1,
          backgroundColor: 'rgba(56, 189, 248, 0.16)',
          borderTop: `8px solid ${accents.sellOnDark}`,
          padding: '26px 32px',
        }}
      >
        <div style={{ fontSize: 34, fontWeight: 900, color: accents.sellOnDark }}>漏看卖点死拿 · 摔回</div>
        <div style={{ fontSize: 92, fontWeight: 900, color: accents.sellOnDark, lineHeight: 1.05, marginTop: 10, fontVariantNumeric: 'tabular-nums' }}>
          6.74%
        </div>
      </div>
      <div
        style={{
          flex: 1,
          backgroundColor: fields.bone.ground,
          borderTop: `8px solid ${accents.highlight}`,
          padding: '26px 32px',
        }}
      >
        <div style={{ fontSize: 34, fontWeight: 900, color: fields.bone.ink }}>核心规律</div>
        <div style={{ fontSize: 54, fontWeight: 900, color: accents.brand, lineHeight: 1.25, marginTop: 14 }}>
          明牌敲锣买
          <br />
          零公告隐身卖
        </div>
      </div>
    </div>
  </AbsoluteFill>
)

export const Cover3x4: React.FC = () => (
  <AbsoluteFill
    style={{
      width: 1080,
      height: 1440,
      backgroundColor: fields.obsidian.ground,
      fontFamily: fonts.sans,
      padding: '78px 66px',
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
    }}
  >
    <div
      style={{
        display: 'inline-block',
        alignSelf: 'flex-start',
        backgroundColor: accents.brand,
        color: '#FFFFFF',
        padding: '12px 28px',
        fontSize: 40,
        fontWeight: 900,
      }}
    >
      国家队 3 年真实账本
    </div>

    <div>
      <div style={{ fontSize: 112, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.12 }}>
        两月砸进
        <br />
        <span style={{ color: accents.buyOnDark, fontVariantNumeric: 'tabular-nums' }}>8,000亿</span>！
      </div>
      <div style={{ fontSize: 78, fontWeight: 900, color: accents.highlight, lineHeight: 1.2, marginTop: 28 }}>
        算明确买入信号吗？
      </div>
    </div>

    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div
        style={{
          backgroundColor: 'rgba(239, 68, 68, 0.18)',
          borderLeft: `10px solid ${accents.brand}`,
          padding: '28px 34px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
        }}
      >
        <span style={{ fontSize: 40, fontWeight: 900, color: '#FFFFFF' }}>跟对买卖点年化</span>
        <span style={{ fontSize: 88, fontWeight: 900, color: accents.highlight, fontVariantNumeric: 'tabular-nums' }}>20.13%</span>
      </div>
      <div
        style={{
          backgroundColor: 'rgba(56, 189, 248, 0.18)',
          borderLeft: `10px solid ${accents.sellOnDark}`,
          padding: '28px 34px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
        }}
      >
        <span style={{ fontSize: 40, fontWeight: 900, color: '#FFFFFF' }}>漏看卖点死拿</span>
        <span style={{ fontSize: 88, fontWeight: 900, color: accents.sellOnDark, fontVariantNumeric: 'tabular-nums' }}>6.74%</span>
      </div>
    </div>

    <div
      style={{
        backgroundColor: fields.bone.ground,
        color: fields.bone.ink,
        padding: '26px 34px',
        fontSize: 44,
        fontWeight: 900,
        textAlign: 'center',
      }}
    >
      明牌买 · 隐身卖 · 盯紧两条公开信号
    </div>
  </AbsoluteFill>
)
