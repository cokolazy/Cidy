import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS } from "../theme";

interface CursorProps {
  x: number;
  y: number;
  clickFrame?: number;
  opacity?: number;
}

export const Cursor: React.FC<CursorProps> = ({
  x,
  y,
  clickFrame,
  opacity = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  let scale = 1;
  let rippleScale = 0;
  let rippleOpacity = 0;

  if (clickFrame !== undefined && frame >= clickFrame) {
    const dt = frame - clickFrame;
    const press = spring({
      frame: dt,
      fps,
      config: { damping: 14, stiffness: 320, mass: 0.5 },
    });
    scale = dt < 8 ? interpolate(dt, [0, 4, 8], [1, 0.84, 1]) : 1;
    rippleScale = interpolate(press, [0, 1], [0.2, 2.2]);
    rippleOpacity = interpolate(dt, [0, 6, 28], [0.7, 0.5, 0], {
      extrapolateRight: "clamp",
    });
  }

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        opacity,
        pointerEvents: "none",
        zIndex: 90,
        transform: `translate(-4px, -3px) scale(${scale})`,
        transformOrigin: "top left",
      }}
    >
      {rippleOpacity > 0 && (
        <div
          style={{
            position: "absolute",
            left: -18,
            top: -18,
            width: 44,
            height: 44,
            borderRadius: "50%",
            border: `2.5px solid ${COLORS.primary}`,
            backgroundColor: "rgba(37, 99, 235, 0.16)",
            transform: `scale(${rippleScale})`,
            opacity: rippleOpacity,
          }}
        />
      )}
      <svg
        width="34"
        height="34"
        viewBox="0 0 28 28"
        fill="none"
        style={{
          filter: "drop-shadow(0 6px 12px rgba(15,23,42,0.28))",
        }}
      >
        <path
          d="M5.5 3.5L22.5 14.2L14.2 15.8L10.8 23.5L5.5 3.5Z"
          fill="#111827"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};
