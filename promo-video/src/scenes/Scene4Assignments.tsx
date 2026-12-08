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
  Check,
  ClipboardCheck,
  Clock,
  ExternalLink,
  Plus,
} from "lucide-react";
import {
  BENTO_CARD_STYLE,
  COLORS,
  FONT_FAMILY,
  SPRING_GENTLE,
  SPRING_POP,
  SPRING_SNAPPY,
} from "../theme";
import { MOCK_ASSIGNMENTS } from "../data/mockData";
import { StageBackground } from "../components/StageBackground";
import { AppFrame } from "../components/AppFrame";
import { CidyLogo } from "../components/CidyLogo";
import { Cursor } from "../components/Cursor";
import { SceneCaption } from "../components/SceneCaption";

const STATUS_TABS = [
  { label: "Semua", countBase: 14 },
  { label: "Belum", countBase: 3 },
  { label: "Dikerjakan", countBase: 2 },
  { label: "Selesai", countBase: 9 },
];

export const Scene4Assignments: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: SPRING_GENTLE });
  const rotY = interpolate(enter, [0, 1], [-8, -2]);
  const rotX = interpolate(enter, [0, 1], [6, 2]);

  // Cursor moves to first assignment checkbox and clicks at frame 108
  const cursorMove = spring({
    frame: frame - 54,
    fps,
    config: { damping: 24, stiffness: 120, mass: 0.9 },
  });
  const cursorX = interpolate(cursorMove, [0, 1], [1340, 392]);
  const cursorY = interpolate(cursorMove, [0, 1], [720, 444]);
  const cursorOpacity =
    interpolate(frame, [48, 60], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) *
    interpolate(frame, [132, 148], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // First assignment auto-checked at frame 110
  const isFirstDone = frame >= 110;
  const checkPop = spring({
    frame: frame - 110,
    fps,
    config: SPRING_POP,
  });

  // Floating Toast (116 - 210f)
  const toastEnter = spring({
    frame: frame - 116,
    fps,
    config: SPRING_SNAPPY,
  });
  const toastExit = interpolate(frame, [195, 212], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Web Push Notification enters smoothly from top-right at frame 195
  const pushEnter = spring({
    frame: frame - 195,
    fps,
    config: SPRING_POP,
  });
  const pushX = interpolate(pushEnter, [0, 1], [480, 0]);
  const pushOpacity = interpolate(pushEnter, [0, 0.35, 1], [0, 1, 1]);

  // Subtle exit into Scene 5
  const exitFade = interpolate(frame, [336, 360], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const activeCount = isFirstDone ? 4 : 5;
  const doneCount = isFirstDone ? 10 : 9;

  return (
    <AbsoluteFill style={{ fontFamily: FONT_FAMILY, overflow: "hidden" }}>
      <StageBackground variant="light" accentColor={COLORS.emeraldStart} />

      <AbsoluteFill
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          perspective: 1800,
          opacity: interpolate(enter, [0, 0.4, 1], [0, 1, 1]) * exitFade,
        }}
      >
        <div
          style={{
            transform: `scale(${interpolate(enter, [0, 1], [0.92, 0.98])}) rotateX(${rotX}deg) rotateY(${rotY}deg)`,
          }}
        >
          <AppFrame
            activeRoute="assignments"
            bellPulse={frame >= 195}
            overlay={
              frame >= 116 && frame <= 215 ? (
                <div
                  style={{
                    position: "absolute",
                    bottom: 26,
                    left: "50%",
                    transform: `translate(-50%, ${interpolate(toastEnter, [0, 1], [32, 0])}px)`,
                    opacity: toastEnter * toastExit,
                    padding: "12px 20px",
                    borderRadius: 999,
                    background: "#064E3B",
                    color: "#FFFFFF",
                    fontSize: 14,
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 10,
                    boxShadow: "0 16px 36px -8px rgba(6, 78, 59, 0.45)",
                    zIndex: 60,
                  }}
                >
                  <span
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: "50%",
                      background: COLORS.emeraldStart,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Check size={14} strokeWidth={3} />
                  </span>
                  &ldquo;Laporan Praktikum 4 — Normalisasi SQL&rdquo; ditandai selesai.
                </div>
              ) : null
            }
          >
            {/* Header & Filter Bar Bento */}
            <div
              style={{
                ...BENTO_CARD_STYLE,
                padding: "20px 24px",
                marginBottom: 18,
                display: "flex",
                flexDirection: "column",
                gap: 16,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 16,
                      background: COLORS.cobaltSoft,
                      color: COLORS.primary,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <ClipboardCheck size={20} />
                  </div>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 20, fontWeight: 800 }}>
                        Tugas &amp; Pengumpulan LMS
                      </span>
                      <span
                        style={{
                          padding: "4px 12px",
                          borderRadius: 999,
                          background: COLORS.cobaltSoft,
                          color: COLORS.primary,
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      >
                        Semester Ganjil 2026
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: COLORS.onSurfaceMuted, marginTop: 2 }}>
                      {activeCount} aktif • {doneCount} selesai • Diurutkan dari deadline terdekat.
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    height: 40,
                    padding: "0 18px",
                    borderRadius: 999,
                    background: COLORS.primary,
                    color: "#FFFFFF",
                    fontSize: 13,
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Plus size={16} /> Tambah Tugas
                </div>
              </div>

              {/* Status Filter Pills */}
              <div style={{ display: "flex", gap: 10 }}>
                {STATUS_TABS.map((tab, idx) => {
                  const active = idx === 0;
                  const count =
                    tab.label === "Selesai"
                      ? doneCount
                      : tab.label === "Dikerjakan"
                      ? isFirstDone
                        ? 1
                        : 2
                      : tab.countBase;
                  return (
                    <div
                      key={tab.label}
                      style={{
                        height: 36,
                        padding: "0 14px",
                        borderRadius: 999,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 8,
                        fontSize: 13,
                        fontWeight: 700,
                        background: active
                          ? "linear-gradient(180deg, #F4F8FF 0%, #EAF2FF 100%)"
                          : COLORS.surface,
                        border: active
                          ? "1px solid rgba(147,197,253,0.8)"
                          : `1px solid ${COLORS.borderSubtle}`,
                        color: active ? COLORS.onSurface : COLORS.onSurfaceMuted,
                      }}
                    >
                      <span>{tab.label}</span>
                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: 999,
                          background: "rgba(255,255,255,0.9)",
                          fontSize: 11,
                          fontWeight: 800,
                          color: COLORS.onSurface,
                        }}
                      >
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Assignments List */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12, flex: 1 }}>
              {MOCK_ASSIGNMENTS.map((asn, idx) => {
                const rowEnter = spring({
                  frame: frame - (14 + idx * 8),
                  fps,
                  config: SPRING_SNAPPY,
                });
                const completed =
                  asn.status === "submitted" || (idx === 0 && isFirstDone);
                const isJustChecked = idx === 0 && isFirstDone;

                return (
                  <div
                    key={asn.id}
                    style={{
                      ...BENTO_CARD_STYLE,
                      padding: "18px 22px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      border: isJustChecked
                        ? "1.5px solid rgba(16, 185, 129, 0.55)"
                        : BENTO_CARD_STYLE.border,
                      background: isJustChecked
                        ? "linear-gradient(90deg, #FFFFFF 0%, #ECFDF5 100%)"
                        : COLORS.surface,
                      opacity: interpolate(rowEnter, [0, 1], [0, 1]),
                      transform: `translateY(${interpolate(rowEnter, [0, 1], [20, 0])}px)`,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                      {/* Checkbox */}
                      <div
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: 10,
                          background: completed
                            ? `linear-gradient(135deg, ${COLORS.emeraldStart}, ${COLORS.emeraldEnd})`
                            : COLORS.surfaceRecessed,
                          border: completed
                            ? "none"
                            : `2px solid ${COLORS.borderSubtle}`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "#FFFFFF",
                          transform: isJustChecked
                            ? `scale(${interpolate(checkPop, [0, 0.5, 1], [0.7, 1.2, 1])})`
                            : "scale(1)",
                          boxShadow: completed
                            ? "0 6px 14px -4px rgba(16,185,129,0.5)"
                            : "none",
                        }}
                      >
                        {completed && <Check size={17} strokeWidth={3} />}
                      </div>

                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                          <span
                            style={{
                              padding: "3px 9px",
                              borderRadius: 8,
                              background: asn.courseColor,
                              color: "#FFFFFF",
                              fontSize: 10,
                              fontWeight: 800,
                            }}
                          >
                            {asn.courseCode}
                          </span>
                          <span style={{ fontSize: 12, fontWeight: 600, color: COLORS.onSurfaceMuted }}>
                            {asn.platform}
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: 16,
                            fontWeight: 800,
                            textDecoration: completed ? "line-through" : "none",
                            color: completed ? COLORS.onSurfaceMuted : COLORS.onSurface,
                          }}
                        >
                          {asn.title}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <span
                        style={{
                          padding: "7px 14px",
                          borderRadius: 999,
                          background: completed
                            ? "#ECFDF5"
                            : asn.urgent
                            ? COLORS.roseSoft
                            : COLORS.surfaceRecessed,
                          color: completed
                            ? "#059669"
                            : asn.urgent
                            ? COLORS.roseText
                            : COLORS.onSurfaceMuted,
                          fontSize: 12,
                          fontWeight: 800,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <Clock size={13} />
                        {completed ? "Selesai" : asn.dueLabel}
                      </span>

                      <div
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: "50%",
                          background: COLORS.surfaceRecessed,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: COLORS.onSurfaceMuted,
                        }}
                      >
                        <ExternalLink size={15} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </AppFrame>
        </div>
      </AbsoluteFill>

      {/* Web Push Notification Pop-Up (Slides in from Top-Right) */}
      {frame >= 195 && (
        <div
          style={{
            position: "absolute",
            top: 44,
            right: 48,
            width: 440,
            borderRadius: 24,
            background: "rgba(255, 255, 255, 0.94)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            border: "1px solid rgba(255, 255, 255, 0.98)",
            boxShadow:
              "0 28px 60px -14px rgba(15, 23, 42, 0.28), 0 0 0 1px rgba(59, 130, 246, 0.18)",
            padding: 20,
            opacity: pushOpacity * exitFade,
            transform: `translateX(${pushX}px)`,
            zIndex: 95,
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                background: COLORS.cobaltSoft,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <CidyLogo size={28} />
            </div>

            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 800,
                    color: COLORS.primary,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                  }}
                >
                  <Bell size={13} /> Pengingat Cidy • Web Push
                </span>
                <span style={{ fontSize: 11, fontWeight: 600, color: COLORS.onSurfaceMuted }}>
                  Baru saja
                </span>
              </div>

              <div style={{ fontSize: 15, fontWeight: 800, color: COLORS.onSurface, marginBottom: 4 }}>
                Kelas Sistem Basis Data — 15 Menit Lagi
              </div>
              <div style={{ fontSize: 13, color: COLORS.onSurfaceMuted, lineHeight: 1.45 }}>
                Lab Basis Data 2 • Jangan lupa cek materi Normalisasi Minggu 6.
              </div>

              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <span
                  style={{
                    padding: "6px 14px",
                    borderRadius: 999,
                    background: COLORS.primary,
                    color: "#FFFFFF",
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  Buka Jadwal
                </span>
                <span
                  style={{
                    padding: "6px 14px",
                    borderRadius: 999,
                    background: COLORS.surfaceRecessed,
                    color: COLORS.onSurfaceMuted,
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  Tunda 5m
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {cursorOpacity > 0.01 && (
        <Cursor x={cursorX} y={cursorY} clickFrame={108} opacity={cursorOpacity} />
      )}

      <SceneCaption
        kicker={frame < 195 ? "Tugas & Progres Otomatis" : "Pengingat Pintar • Web Push"}
        headline={
          frame < 195
            ? "Centang tugas selesai, progres langsung terupdate"
            : "Notifikasi tepat waktu sebelum kelas & deadline tiba"
        }
        startFrame={10}
      />
    </AbsoluteFill>
  );
};
