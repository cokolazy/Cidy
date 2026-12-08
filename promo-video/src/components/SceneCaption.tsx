import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONT_FAMILY, SPRING_SNAPPY } from "../theme";

interface SceneCaptionProps {
  kicker: string;
  headline: string;
  startFrame?: number;
  position?: "top" | "bottom";
}

export const SceneCaption: React.FC<SceneCaptionProps> = ({
  kicker,
  headline,
  startFrame = 8,
  position = "bottom",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame: frame - startFrame,
    fps,
    config: SPRING_SNAPPY,
  });

  const y = interpolate(enter, [0, 1], [position === "bottom" ? 28 : -28, 0]);
  const opacity = interpolate(enter, [0, 0.5, 1], [0, 0.9, 1]);

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        ...(position === "bottom" ? { bottom: 34 } : { top: 28 }),
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        zIndex: 80,
        opacity,
        transform: `translateY(${y}px)`,
        fontFamily: FONT_FAMILY,
      }}
    >
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 14,
          padding: "11px 22px 11px 14px",
          borderRadius: 999,
          background: "rgba(255, 255, 255, 0.88)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          border: "1px solid rgba(255, 255, 255, 0.95)",
          boxShadow:
            "0 18px 40px -12px rgba(15, 23, 42, 0.16), 0 1px 2px rgba(15, 23, 42, 0.05)",
        }}
      >
        <span
          style={{
            padding: "5px 12px",
            borderRadius: 999,
            background: COLORS.cobaltSoft,
            color: COLORS.primary,
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: "0.02em",
            textTransform: "uppercase",
          }}
        >
          {kicker}
        </span>
        <span
          style={{
            fontSize: 18,
            fontWeight: 700,
            color: COLORS.onSurface,
            letterSpacing: "-0.015em",
          }}
        >
          {headline}
        </span>
      </div>
    </div>
  );
};
