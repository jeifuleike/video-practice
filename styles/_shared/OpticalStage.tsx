import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

export interface OpticalStageProps {
  children: React.ReactNode;
  /** 缓慢虚拟摄像机推镜起止倍率，默认 1.0 -> 1.035，设为 [1, 1] 关闭 */
  cameraDrift?: readonly [number, number];
  /** 动态胶片颗粒透明度，建议 0.03–0.05，设为 0 关闭 */
  grainOpacity?: number;
  /** 颗粒刷新帧率（默认 8fps 模拟胶片呼吸感） */
  grainFps?: number;
  /** 边缘暗角强度，建议 0.25–0.42，设为 0 关闭 */
  vignetteOpacity?: number;
  /** 左上角环境光漫反射强度，默认 0.08，设为 0 关闭 */
  ambientSheenOpacity?: number;
  /** 3D 透视景深距离（px），默认 1400 */
  perspectivePx?: number;
  /** 覆盖在最底层的背景色/渐变 */
  background?: string;
}

/**
 * 统一光学后期舞台：用缓慢推镜、3D 透视场、动态胶片颗粒、边缘暗角与环境漫反射
 * 消除纯代码 DOM/Canvas 渲染的“网页/PPT 扁平感”。
 */
export const OpticalStage: React.FC<OpticalStageProps> = ({
  children,
  cameraDrift = [1, 1.035],
  grainOpacity = 0.038,
  grainFps = 8,
  vignetteOpacity = 0.34,
  ambientSheenOpacity = 0.08,
  perspectivePx = 1400,
  background,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();

  const scale =
    cameraDrift[0] === cameraDrift[1]
      ? cameraDrift[0]
      : interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [cameraDrift[0], cameraDrift[1]], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

  const grainStep = Math.max(1, Math.round(fps / Math.max(1, grainFps)));
  const grainSeed = (Math.floor(frame / grainStep) % 97) + 1;

  return (
    <AbsoluteFill style={{ background, overflow: 'hidden' }}>
      {/* 主内容舞台：挂载 3D 透视与缓慢呼吸推镜 */}
      <AbsoluteFill
        style={{
          perspective: perspectivePx,
          transform: `scale(${scale.toFixed(5)})`,
          transformOrigin: '50% 50%',
        }}
      >
        {children}
      </AbsoluteFill>

      {/* 环境光漫反射（统一左上主光源） */}
      {ambientSheenOpacity > 0 && (
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            background: `radial-gradient(ellipse 68% 58% at 18% 16%, rgba(255, 255, 255, ${ambientSheenOpacity}) 0%, rgba(255, 255, 255, 0) 70%)`,
          }}
        />
      )}

      {/* 边缘暗角 */}
      {vignetteOpacity > 0 && (
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            background: `radial-gradient(ellipse 84% 80% at 50% 50%, rgba(0, 0, 0, 0) 52%, rgba(0, 0, 0, ${vignetteOpacity}) 100%)`,
          }}
        />
      )}

      {/* 动态胶片颗粒 */}
      {grainOpacity > 0 && (
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            opacity: grainOpacity,
            mixBlendMode: 'overlay',
          }}
        >
          <svg width="100%" height="100%" aria-hidden="true">
            <filter id={`optical-grain-${grainSeed}`}>
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.78"
                numOctaves={2}
                stitchTiles="stitch"
                seed={grainSeed}
              />
              <feColorMatrix type="saturate" values="0" />
            </filter>
            <rect width="100%" height="100%" filter={`url(#optical-grain-${grainSeed})`} />
          </svg>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

export interface TiltCardProps {
  children: React.ReactNode;
  /** 静态或动态 Y 轴微倾角度（度），建议 -6 ~ 6 */
  rotateYDeg?: number;
  /** 静态或动态 X 轴微倾角度（度），建议 -4 ~ 4 */
  rotateXDeg?: number;
  /** 顶部玻璃高光描边颜色 */
  glassHighlight?: string;
  style?: React.CSSProperties;
}

/**
 * 3D 透视微倾卡片容器：替代纯平 div，自带顶部 1px 玻璃高光与多层空间阴影。
 */
export const TiltCard: React.FC<TiltCardProps> = ({
  children,
  rotateYDeg = 0,
  rotateXDeg = 0,
  glassHighlight = 'rgba(255, 255, 255, 0.16)',
  style,
}) => {
  const baseTransform =
    rotateYDeg !== 0 || rotateXDeg !== 0
      ? `rotateY(${rotateYDeg}deg) rotateX(${rotateXDeg}deg)`
      : undefined;
  const transform = [baseTransform, style?.transform].filter(Boolean).join(' ') || undefined;

  return (
    <div
      style={{
        transformStyle: 'preserve-3d',
        boxShadow: `inset 0 1px 0 ${glassHighlight}, 0 24px 60px rgba(0, 0, 0, 0.42), 0 6px 18px rgba(0, 0, 0, 0.24)`,
        ...style,
        transform,
      }}
    >
      {children}
    </div>
  );
};
