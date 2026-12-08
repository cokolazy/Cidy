import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS } from "../theme";

interface StageBackgroundProps {
  variant?: "light" | "dark" | "luminous";
  accentColor?: string;
}

export const StageBackground: React.FC<StageBackgroundProps> = ({
  variant = "light",
  accentColor = COLORS.cobalt,
}) => {
  const frame = useCurrentFrame();
  const driftX = Math.sin(frame / 90) * 45;
  const driftY = Math.cos(frame / 110) * 30;
  const glowOpacity = interpolate(Math.sin(frame / 75), [-1, 1], [0.16, 0.28]);

  if (variant === "dark") {
    return (
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(circle at 50% 35%, #1E293B 0%, #0F172A 60%, #090D16 100%)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            width: 900,
            height: 900,
            borderRadius: "50%",
            background: `radial-gradient(circle, rgba(37,99,235,0.22) 0%, transparent 65%)`,
            left: -180 + driftX,
            top: -220 + driftY,
            filter: "blur(60px)",
          }}
        />
        <div
          style={{
            position: "absolute",
            width: 750,
            height: 750,
            borderRadius: "50%",
            background: `radial-gradient(circle, rgba(124,58,237,0.16) 0%, transparent 65%)`,
            right: -140 - driftX,
            bottom: -200 - driftY,
            filter: "blur(60px)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill
      style={{
        background:
          variant === "luminous"
            ? "linear-gradient(145deg, #F8FAFF 0%, #EEF1F6 52%, #E8F0FE 100%)"
            : `linear-gradient(155deg, #F4F7FC 0%, ${COLORS.canvas} 55%, #E6ECF7 100%)`,
        overflow: "hidden",
      }}
    >
      {/* Ambient Cobalt Orb */}
      <div
        style={{
          position: "absolute",
          width: 920,
          height: 920,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${accentColor} 0%, transparent 68%)`,
          opacity: glowOpacity,
          left: -180 + driftX,
          top: -260 + driftY,
          filter: "blur(90px)",
        }}
      />
      {/* Ambient Violet / Sky Orb */}
      <div
        style={{
          position: "absolute",
          width: 780,
          height: 780,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(124,58,237,0.32) 0%, rgba(147,197,253,0.22) 45%, transparent 72%)",
          opacity: 0.45,
          right: -120 - driftX,
          bottom: -240 - driftY,
          filter: "blur(80px)",
        }}
      />
      {/* Subtle architectural dot grid */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "radial-gradient(rgba(15,23,42,0.06) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />
    </AbsoluteFill>
  );
};
