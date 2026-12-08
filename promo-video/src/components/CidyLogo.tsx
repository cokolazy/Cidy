import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

interface CidyLogoProps {
  size?: number;
  animated?: boolean;
  startFrame?: number;
  style?: React.CSSProperties;
}

export const CidyLogo: React.FC<CidyLogoProps> = ({
  size = 32,
  animated = false,
  startFrame = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const bar1 = animated
    ? spring({
        frame: frame - startFrame,
        fps,
        config: { damping: 14, stiffness: 220, mass: 0.7 },
      })
    : 1;
  const bar2 = animated
    ? spring({
        frame: frame - (startFrame + 6),
        fps,
        config: { damping: 14, stiffness: 220, mass: 0.7 },
      })
    : 1;
  const bar3 = animated
    ? spring({
        frame: frame - (startFrame + 12),
        fps,
        config: { damping: 14, stiffness: 220, mass: 0.7 },
      })
    : 1;

  const h1 = interpolate(bar1, [0, 1], [0, 14]);
  const y1 = 9 + (14 - h1);

  const h2 = interpolate(bar2, [0, 1], [0, 24]);
  const y2 = 4 + (24 - h2);

  const h3 = interpolate(bar3, [0, 1], [0, 12]);
  const y3 = 11 + (12 - h3);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ flexShrink: 0, ...style }}
    >
      <rect
        x="4"
        y={y1}
        width="5.5"
        height={Math.max(0.01, h1)}
        rx="2.75"
        fill="#2563EB"
      />
      <rect
        x="13.25"
        y={y2}
        width="5.5"
        height={Math.max(0.01, h2)}
        rx="2.75"
        fill="#3B82F6"
      />
      <rect
        x="22.5"
        y={y3}
        width="5.5"
        height={Math.max(0.01, h3)}
        rx="2.75"
        fill="#93C5FD"
      />
    </svg>
  );
};
