import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONT_FAMILY, SPRING_POP, SPRING_SNAPPY } from "../theme";
import { StageBackground } from "../components/StageBackground";
import { CidyLogo } from "../components/CidyLogo";

const CHAOS_TAGS = [
  { text: "Slide_Final_v3_REVISI.pdf", x: 180, y: 170, rot: -8, color: "#EF4444" },
  { text: "Deadline 23:59!!", x: 1420, y: 190, rot: 7, color: "#F59E0B" },
  { text: "Link Zoom di mana?", x: 240, y: 810, rot: 5, color: "#8B5CF6" },
  { text: "Jadwal berubah lagi", x: 1380, y: 790, rot: -6, color: "#3B82F6" },
];

export const Scene1Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Part A: Kinetic typography (0 - 115f)
  const w1 = spring({ frame: frame - 4, fps, config: SPRING_SNAPPY });
  const w2 = spring({ frame: frame - 22, fps, config: SPRING_SNAPPY });
  const w3 = spring({ frame: frame - 40, fps, config: SPRING_SNAPPY });
  const w4 = spring({ frame: frame - 64, fps, config: SPRING_POP });

  // Subtle tension shake on "Semua Berantakan?"
  const shake =
    frame >= 66 && frame <= 92
      ? Math.sin((frame - 66) * 1.4) * interpolate(frame, [66, 92], [5, 0])
      : 0;

  // Split-screen blade reveal (104 - 134f)
  const splitProgress = spring({
    frame: frame - 104,
    fps,
    config: { damping: 24, stiffness: 190, mass: 0.85 },
  });
  const splitOffset = interpolate(splitProgress, [0, 1], [0, 56]);

  // Part B: E Cidy Brand Reveal (118 - 240f)
  const brandEnter = spring({
    frame: frame - 122,
    fps,
    config: SPRING_SNAPPY,
  });
  const taglineEnter = spring({
    frame: frame - 144,
    fps,
    config: SPRING_SNAPPY,
  });
  const badgeEnter = spring({
    frame: frame - 160,
    fps,
    config: SPRING_SNAPPY,
  });

  // Gentle exit scale push into Scene 2 (215 - 240f)
  const exitPush = interpolate(frame, [215, 240], [1, 1.06], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const exitFade = interpolate(frame, [220, 240], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const renderWord = (
    label: string,
    prog: number,
    accent?: boolean
  ) => (
    <span
      style={{
        display: "inline-block",
        marginRight: 28,
        transform: `translateY(${interpolate(prog, [0, 1], [60, 0])}px) scale(${interpolate(prog, [0, 1], [0.92, 1])})`,
        opacity: interpolate(prog, [0, 0.35, 1], [0, 1, 1]),
        color: accent ? "#60A5FA" : "#F8FAFC",
      }}
    >
      {label}
    </span>
  );

  return (
    <AbsoluteFill style={{ fontFamily: FONT_FAMILY, overflow: "hidden" }}>
      {/* Layer 1 (Underneath): Clean Luminous E Cidy Brand Reveal */}
      <AbsoluteFill
        style={{
          opacity: exitFade,
          transform: `scale(${exitPush})`,
        }}
      >
        <StageBackground variant="luminous" />

        <AbsoluteFill
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 28,
          }}
        >
          {/* Floating Academic Command Center Pill */}
          <div
            style={{
              opacity: interpolate(badgeEnter, [0, 1], [0, 1]),
              transform: `translateY(${interpolate(badgeEnter, [0, 1], [16, 0])}px)`,
              padding: "8px 20px",
              borderRadius: 999,
              background: "rgba(255, 255, 255, 0.88)",
              border: "1px solid rgba(147, 197, 253, 0.65)",
              boxShadow: "0 8px 24px -8px rgba(37, 99, 235, 0.18)",
              fontSize: 15,
              fontWeight: 700,
              color: COLORS.primary,
              letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}
          >
            Personal Academic Command Center
          </div>

          {/* CidyLogo + E Cidy Wordmark */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 28,
              opacity: interpolate(brandEnter, [0, 1], [0, 1]),
              transform: `scale(${interpolate(brandEnter, [0, 1], [0.88, 1])})`,
            }}
          >
            <div
              style={{
                width: 112,
                height: 112,
                borderRadius: 32,
                background: COLORS.surface,
                border: "1px solid rgba(255,255,255,0.95)",
                boxShadow:
                  "0 24px 60px -16px rgba(37, 99, 235, 0.28), 0 4px 12px rgba(15,23,42,0.06)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <CidyLogo size={68} animated startFrame={124} />
            </div>

            <span
              style={{
                fontSize: 108,
                fontWeight: 800,
                letterSpacing: "-0.04em",
                color: COLORS.onSurface,
                lineHeight: 1,
              }}
            >
              E Cidy
            </span>
          </div>

          {/* Tagline */}
          <div
            style={{
              opacity: interpolate(taglineEnter, [0, 1], [0, 1]),
              transform: `translateY(${interpolate(taglineEnter, [0, 1], [24, 0])}px)`,
              fontSize: 38,
              fontWeight: 600,
              color: COLORS.onSurfaceMuted,
              letterSpacing: "-0.02em",
              textAlign: "center",
            }}
          >
            Satu Ruang untuk{" "}
            <span style={{ color: COLORS.primary, fontWeight: 700 }}>
              Semua Urusan Kuliah.
            </span>
          </div>
        </AbsoluteFill>
      </AbsoluteFill>

      {/* Layer 2 (Top): Dark Hook Scene that Splits Open Vertically */}
      {splitProgress < 0.99 && (
        <>
          {/* Top Half */}
          <AbsoluteFill
            style={{
              clipPath: `inset(0% 0% ${50 + splitOffset}% 0%)`,
              transform: `translateY(${-splitOffset * 2.2}px)`,
            }}
          >
            <HookChaosContent
              frame={frame}
              fps={fps}
              w1={w1}
              w2={w2}
              w3={w3}
              w4={w4}
              shake={shake}
              renderWord={renderWord}
            />
          </AbsoluteFill>

          {/* Bottom Half */}
          <AbsoluteFill
            style={{
              clipPath: `inset(${50 + splitOffset}% 0% 0% 0%)`,
              transform: `translateY(${splitOffset * 2.2}px)`,
            }}
          >
            <HookChaosContent
              frame={frame}
              fps={fps}
              w1={w1}
              w2={w2}
              w3={w3}
              w4={w4}
              shake={shake}
              renderWord={renderWord}
            />
          </AbsoluteFill>

          {/* Crisp cobalt energy beam along the split seam */}
          {frame >= 100 && frame <= 130 && (
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: "50%",
                height: 4,
                marginTop: -2,
                background:
                  "linear-gradient(90deg, transparent 0%, #3B82F6 30%, #93C5FD 50%, #3B82F6 70%, transparent 100%)",
                boxShadow: "0 0 28px 6px rgba(59, 130, 246, 0.7)",
                opacity: interpolate(frame, [100, 108, 126], [0, 1, 0], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
              }}
            />
          )}
        </>
      )}
    </AbsoluteFill>
  );
};

interface HookChaosContentProps {
  frame: number;
  fps: number;
  w1: number;
  w2: number;
  w3: number;
  w4: number;
  shake: number;
  renderWord: (label: string, prog: number, accent?: boolean) => React.ReactNode;
}

const HookChaosContent: React.FC<HookChaosContentProps> = ({
  frame,
  fps,
  w1,
  w2,
  w3,
  w4,
  shake,
  renderWord,
}) => {
  return (
    <AbsoluteFill>
      <StageBackground variant="dark" />

      {/* Floating chaos pills in background */}
      {CHAOS_TAGS.map((tag, idx) => {
        const enter = spring({
          frame: frame - (10 + idx * 12),
          fps,
          config: SPRING_SNAPPY,
        });
        const floatY = Math.sin(frame / 18 + idx * 1.4) * 8;
        return (
          <div
            key={tag.text}
            style={{
              position: "absolute",
              left: tag.x,
              top: tag.y + floatY,
              opacity: interpolate(enter, [0, 1], [0, 0.78]),
              transform: `rotate(${tag.rot}deg) scale(${interpolate(enter, [0, 1], [0.8, 1])})`,
              padding: "12px 20px",
              borderRadius: 16,
              background: "rgba(30, 41, 59, 0.72)",
              border: "1px solid rgba(148, 163, 184, 0.22)",
              backdropFilter: "blur(8px)",
              display: "flex",
              alignItems: "center",
              gap: 10,
              color: "#E2E8F0",
              fontSize: 18,
              fontWeight: 600,
              boxShadow: "0 14px 32px rgba(0,0,0,0.3)",
            }}
          >
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                background: tag.color,
              }}
            />
            {tag.text}
          </div>
        );
      })}

      {/* Main Kinetic Headline */}
      <AbsoluteFill
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 18,
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontSize: 82,
            fontWeight: 800,
            letterSpacing: "-0.035em",
            lineHeight: 1.1,
          }}
        >
          {renderWord("Jadwal,", w1)}
          {renderWord("Materi,", w2)}
          {renderWord("Tugas.", w3, true)}
        </div>

        <div
          style={{
            fontSize: 94,
            fontWeight: 800,
            letterSpacing: "-0.04em",
            lineHeight: 1.05,
            transform: `translateX(${shake}px) translateY(${interpolate(w4, [0, 1], [50, 0])}px) scale(${interpolate(w4, [0, 1], [0.9, 1])})`,
            opacity: interpolate(w4, [0, 0.4, 1], [0, 1, 1]),
            background:
              "linear-gradient(90deg, #FFFFFF 0%, #FFE033 55%, #FB7185 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          Semua Berantakan?
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
