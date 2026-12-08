import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  Bell,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  Clock,
  FolderOpen,
  LayoutGrid,
  Plus,
  Search,
  Smartphone,
  Video,
  WifiOff,
} from "lucide-react";
import {
  COLORS,
  FONT_FAMILY,
  SPRING_GENTLE,
  SPRING_POP,
  SPRING_SNAPPY,
} from "../theme";
import { MOCK_COURSES } from "../data/mockData";
import { StageBackground } from "../components/StageBackground";
import { CidyLogo } from "../components/CidyLogo";

const MOBILE_NAV = [
  { label: "Dashboard", icon: LayoutGrid, active: true },
  { label: "Jadwal", icon: CalendarDays, active: false },
  { label: "Matkul", icon: BookOpen, active: false },
  { label: "Materi", icon: FolderOpen, active: false },
  { label: "Tugas", icon: ClipboardCheck, active: false },
];

const PWA_BADGES = [
  { icon: Smartphone, title: "Installable PWA", sub: "Akses cepat dari Home Screen", side: "left" as const, y: 310, delay: 46 },
  { icon: WifiOff, title: "Mode Offline", sub: "Jadwal & materi tetap terbuka", side: "right" as const, y: 400, delay: 62 },
  { icon: Bell, title: "Push Notification", sub: "Pengingat kelas & tugas real-time", side: "left" as const, y: 580, delay: 78 },
];

export const Scene5MobileOutro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Phase 1 (0 - 180f): Desktop frame morphs smoothly into Smartphone PWA frame
  const morph = spring({
    frame: frame - 8,
    fps,
    config: SPRING_GENTLE,
  });

  const frameWidth = interpolate(morph, [0, 1], [1360, 392]);
  const frameHeight = interpolate(morph, [0, 1], [800, 816]);
  const frameRadius = interpolate(morph, [0, 1], [32, 54]);
  const bezelWidth = interpolate(morph, [0, 1], [2, 12]);
  const phoneFloat = Math.sin(frame / 26) * 6;

  // Phase 2 (190 - 245f): Phone exits gently upward as Outro takes center stage
  const phoneExit = spring({
    frame: frame - 190,
    fps,
    config: SPRING_GENTLE,
  });
  const phoneOpacity = interpolate(phoneExit, [0, 0.7, 1], [1, 0.2, 0]);
  const phoneExitY = interpolate(phoneExit, [0, 1], [0, -140]);
  const phoneExitScale = interpolate(phoneExit, [0, 1], [1, 0.86]);

  // Phase 3 (225 - 385f): Clean Outro Reveal
  const outroLogo = spring({
    frame: frame - 228,
    fps,
    config: SPRING_POP,
  });
  const outroText = spring({
    frame: frame - 248,
    fps,
    config: SPRING_SNAPPY,
  });
  const outroSub = spring({
    frame: frame - 266,
    fps,
    config: SPRING_SNAPPY,
  });

  // Final Clean Fade Out (380 - 420f)
  const finalFadeOut = interpolate(frame, [380, 420], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ fontFamily: FONT_FAMILY, overflow: "hidden" }}>
      <StageBackground variant="luminous" />

      {/* PHASE 1: Morphing Desktop -> Mobile PWA Showcase */}
      {phoneOpacity > 0.01 && (
        <AbsoluteFill
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: phoneOpacity,
            transform: `translateY(${phoneExitY}px) scale(${phoneExitScale})`,
          }}
        >
          {/* Floating PWA Feature Callout Pills */}
          {PWA_BADGES.map((badge) => {
            const Icon = badge.icon;
            const bIn = spring({
              frame: frame - badge.delay,
              fps,
              config: SPRING_SNAPPY,
            });
            const xOffset = badge.side === "left" ? 310 : 1290;
            return (
              <div
                key={badge.title}
                style={{
                  position: "absolute",
                  left: xOffset,
                  top: badge.y,
                  opacity: interpolate(bIn, [0, 1], [0, 1]),
                  transform: `translateX(${interpolate(
                    bIn,
                    [0, 1],
                    [badge.side === "left" ? -40 : 40, 0]
                  )}px)`,
                  padding: "14px 20px",
                  borderRadius: 22,
                  background: "rgba(255,255,255,0.9)",
                  backdropFilter: "blur(14px)",
                  border: "1px solid rgba(255,255,255,0.98)",
                  boxShadow: "0 18px 40px -12px rgba(15,23,42,0.14)",
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  width: 320,
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 14,
                    background: COLORS.cobaltSoft,
                    color: COLORS.primary,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <Icon size={20} />
                </div>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: COLORS.onSurface }}>
                    {badge.title}
                  </div>
                  <div style={{ fontSize: 12, color: COLORS.onSurfaceMuted }}>
                    {badge.sub}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Smartphone / Morphing Frame */}
          <div
            style={{
              width: frameWidth,
              height: frameHeight,
              borderRadius: frameRadius,
              background: COLORS.canvas,
              border: `${bezelWidth}px solid #0F172A`,
              boxShadow:
                "0 45px 100px -20px rgba(15, 23, 42, 0.32), 0 0 0 1px rgba(255,255,255,0.4)",
              position: "relative",
              overflow: "hidden",
              transform: `translateY(${phoneFloat}px)`,
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* Dynamic Island / Status Bar */}
            <div
              style={{
                height: 36,
                padding: "0 24px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontSize: 12,
                fontWeight: 800,
                color: COLORS.onSurface,
                opacity: interpolate(morph, [0.5, 1], [0, 1], {
                  extrapolateLeft: "clamp",
                }),
              }}
            >
              <span>09:41</span>
              <div
                style={{
                  width: 96,
                  height: 22,
                  borderRadius: 999,
                  background: "#0F172A",
                }}
              />
              <span>5G • 100%</span>
            </div>

            {/* Mobile PWA Content */}
            <div
              style={{
                flex: 1,
                padding: "10px 14px 16px",
                display: "flex",
                flexDirection: "column",
                gap: 12,
                overflow: "hidden",
              }}
            >
              {/* Mobile Compact Header */}
              <div
                style={{
                  borderRadius: 20,
                  background: COLORS.surface,
                  padding: "10px 14px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  boxShadow: "0 6px 18px -6px rgba(15,23,42,0.08)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                  <CidyLogo size={24} />
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 800, lineHeight: 1.1 }}>
                      E Cidy
                    </div>
                    <div style={{ fontSize: 10, color: COLORS.onSurfaceMuted }}>
                      Raka Aditya
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: "50%",
                      background: COLORS.surfaceRecessed,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: COLORS.onSurfaceMuted,
                    }}
                  >
                    <Search size={15} />
                  </div>
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: "50%",
                      background: COLORS.primary,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#FFFFFF",
                    }}
                  >
                    <Plus size={16} />
                  </div>
                </div>
              </div>

              {/* Mobile Solar Yellow Urgent Card */}
              <div
                style={{
                  borderRadius: 22,
                  padding: 16,
                  background: `linear-gradient(135deg, ${COLORS.solarYellowStart} 0%, ${COLORS.solarYellowEnd} 100%)`,
                  boxShadow: "0 12px 24px -10px rgba(234,179,8,0.4)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span
                    style={{
                      padding: "3px 10px",
                      borderRadius: 999,
                      background: "rgba(17,24,39,0.12)",
                      fontSize: 10,
                      fontWeight: 800,
                    }}
                  >
                    Mulai 15m lagi
                  </span>
                  <span style={{ fontSize: 11, fontWeight: 800 }}>SBD</span>
                </div>
                <div style={{ fontSize: 17, fontWeight: 800 }}>
                  Sistem Basis Data
                </div>
                <div style={{ display: "flex", gap: 12, fontSize: 11, fontWeight: 700 }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <Clock size={12} /> 10:00 – 11:40
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <Video size={12} /> Zoom
                  </span>
                </div>
              </div>

              {/* Mobile Course Progress Mini Grid */}
              <div
                style={{
                  borderRadius: 22,
                  background: COLORS.surface,
                  padding: 14,
                  boxShadow: "0 8px 20px -10px rgba(15,23,42,0.08)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                  flex: 1,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 13, fontWeight: 800 }}>
                    Progress Mata Kuliah
                  </span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: COLORS.primary }}>
                    4 Matkul
                  </span>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, flex: 1 }}>
                  {MOCK_COURSES.map((c) => {
                    const pct = Math.round((c.completedMaterials / c.totalMaterials) * 100);
                    return (
                      <div
                        key={c.id}
                        style={{
                          borderRadius: 16,
                          padding: 10,
                          background: COLORS.surfaceRecessed,
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span
                            style={{
                              width: 26,
                              height: 26,
                              borderRadius: 8,
                              background: c.colorHex,
                              color: "#FFFFFF",
                              fontSize: 9,
                              fontWeight: 800,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            {c.shortCode}
                          </span>
                          <span style={{ fontSize: 10, fontWeight: 800, color: c.colorHex }}>
                            {pct}%
                          </span>
                        </div>
                        <div style={{ fontSize: 11, fontWeight: 700, marginTop: 6, lineHeight: 1.25 }}>
                          {c.name}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mobile Floating Bottom Navigation Bar */}
              <div
                style={{
                  borderRadius: 22,
                  background: "rgba(255,255,255,0.96)",
                  border: "1px solid rgba(255,255,255,0.9)",
                  boxShadow: "0 10px 26px rgba(17,24,39,0.12)",
                  padding: "6px 8px",
                  display: "grid",
                  gridTemplateColumns: "repeat(5, 1fr)",
                  gap: 4,
                }}
              >
                {MOBILE_NAV.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      style={{
                        borderRadius: 14,
                        padding: "7px 2px",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 3,
                        background: item.active
                          ? "linear-gradient(180deg, #F0F6FF 0%, #E2EEFF 100%)"
                          : "transparent",
                        color: item.active ? COLORS.primary : COLORS.onSurfaceMuted,
                      }}
                    >
                      <Icon size={16} strokeWidth={2.2} />
                      <span style={{ fontSize: 9, fontWeight: 700 }}>
                        {item.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </AbsoluteFill>
      )}

      {/* PHASE 2: CLEAN OUTRO */}
      {frame >= 220 && (
        <AbsoluteFill
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 28,
            opacity: finalFadeOut,
          }}
        >
          {/* Large CidyLogo Tile */}
          <div
            style={{
              width: 136,
              height: 136,
              borderRadius: 38,
              background: COLORS.surface,
              border: "1px solid rgba(255,255,255,0.98)",
              boxShadow:
                "0 30px 70px -16px rgba(37, 99, 235, 0.32), 0 4px 16px rgba(15,23,42,0.06)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: interpolate(outroLogo, [0, 1], [0, 1]),
              transform: `scale(${interpolate(outroLogo, [0, 1], [0.75, 1])})`,
            }}
          >
            <CidyLogo size={82} animated startFrame={232} />
          </div>

          {/* Main Outro Headline */}
          <div
            style={{
              fontSize: 76,
              fontWeight: 800,
              letterSpacing: "-0.035em",
              color: COLORS.onSurface,
              textAlign: "center",
              lineHeight: 1.1,
              opacity: interpolate(outroText, [0, 1], [0, 1]),
              transform: `translateY(${interpolate(outroText, [0, 1], [28, 0])}px)`,
            }}
          >
            E Cidy —{" "}
            <span
              style={{
                background: `linear-gradient(90deg, ${COLORS.primary} 0%, ${COLORS.cobalt} 60%, ${COLORS.violetStart} 100%)`,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Kuliah Lebih Teratur
            </span>
          </div>

          {/* Clean Feature Pill Strip */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              opacity: interpolate(outroSub, [0, 1], [0, 1]),
              transform: `translateY(${interpolate(outroSub, [0, 1], [20, 0])}px)`,
            }}
          >
            {["Dashboard", "Jadwal", "Materi", "Tugas", "Mobile PWA"].map(
              (tag) => (
                <span
                  key={tag}
                  style={{
                    padding: "9px 20px",
                    borderRadius: 999,
                    background: "rgba(255,255,255,0.88)",
                    border: "1px solid rgba(229,231,235,0.9)",
                    boxShadow: "0 6px 18px -6px rgba(15,23,42,0.08)",
                    fontSize: 16,
                    fontWeight: 700,
                    color: COLORS.onSurfaceMuted,
                  }}
                >
                  {tag}
                </span>
              )
            )}
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
