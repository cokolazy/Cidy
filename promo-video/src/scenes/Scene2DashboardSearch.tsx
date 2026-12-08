import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  ArrowUpRight,
  Calendar,
  ClipboardCheck,
  Clock,
  FileText,
  Pin,
  Search,
  StickyNote,
  Video,
} from "lucide-react";
import {
  BENTO_CARD_STYLE,
  COLORS,
  FONT_FAMILY,
  SPRING_GENTLE,
  SPRING_SNAPPY,
} from "../theme";
import { MOCK_COURSES } from "../data/mockData";
import { StageBackground } from "../components/StageBackground";
import { AppFrame } from "../components/AppFrame";
import { Cursor } from "../components/Cursor";
import { SceneCaption } from "../components/SceneCaption";

const SEARCH_QUERY = "Algoritma";

const SEARCH_RESULTS = [
  {
    group: "Mata Kuliah",
    title: "Struktur Data & Algoritma",
    meta: "ALG • 4 SKS",
    color: "#2563EB",
    type: "course" as const,
  },
  {
    group: "Materi Belajar",
    title: "Graph & Shortest Path (Dijkstra)",
    meta: "ALG • Minggu 7",
    color: "#2563EB",
    type: "material" as const,
  },
  {
    group: "Tugas",
    title: "Implementasi Dijkstra & BFS di TypeScript",
    meta: "Aktif • 3 Hari Lagi",
    color: "#7C3AED",
    type: "assignment" as const,
  },
  {
    group: "Catatan",
    title: "Ringkasan Kompleksitas Big-O & Tree",
    meta: "ALG • Dipin",
    color: "#F59E0B",
    type: "note" as const,
  },
];

const WEEK_DAYS = [
  { day: "Sen", date: "08", items: [{ label: "ALG 08:00", color: "#2563EB" }, { label: "PWB 13:00", color: "#10B981" }] },
  { day: "Sel", date: "09", today: true, items: [{ label: "SBD 10:00", color: "#7C3AED" }] },
  { day: "Rab", date: "10", items: [{ label: "AI 09:00", color: "#F59E0B" }] },
  { day: "Kam", date: "11", items: [{ label: "Praktikum ALG", color: "#2563EB" }] },
  { day: "Jum", date: "12", items: [{ label: "Studio PWB", color: "#10B981" }] },
  { day: "Sab", date: "13", weekend: true, items: [] },
  { day: "Min", date: "14", weekend: true, items: [] },
];

export const Scene2DashboardSearch: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Dashboard 3D entrance (0 - 65f)
  const enter = spring({ frame, fps, config: SPRING_GENTLE });
  const rotY = interpolate(enter, [0, 1], [-14, -4]) + interpolate(frame, [110, 220], [0, 4], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const rotX = interpolate(enter, [0, 1], [10, 4]) + interpolate(frame, [110, 220], [0, -3], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const scale = interpolate(enter, [0, 1], [0.86, 0.98]) + interpolate(frame, [120, 260], [0, 0.06], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const translateY = interpolate(enter, [0, 1], [70, 0]);

  // Cursor glides to Search button (x: 782, y: 162 in 1920x1080 space) and clicks at frame 86
  const cursorMove = spring({
    frame: frame - 42,
    fps,
    config: { damping: 24, stiffness: 110, mass: 0.9 },
  });
  const cursorX = interpolate(cursorMove, [0, 1], [1360, 774]);
  const cursorY = interpolate(cursorMove, [0, 1], [680, 174]);
  const cursorOpacity =
    interpolate(frame, [38, 48], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) *
    interpolate(frame, [106, 120], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // Global Search Modal opens at frame 92
  const modalOpen = frame >= 92;
  const modalProg = spring({
    frame: frame - 92,
    fps,
    config: SPRING_SNAPPY,
  });

  // Typewriter "Algoritma" from frame 114 to 164
  const typedCount = Math.floor(
    interpolate(frame, [114, 162], [0, SEARCH_QUERY.length], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );
  const typedText = SEARCH_QUERY.slice(0, typedCount);
  const showCaret = Math.floor(frame / 14) % 2 === 0;

  // Highlight active search result around frame 230
  const activeIdx = frame < 225 ? 0 : frame < 265 ? 1 : 0;

  // Exit fade/slide into Scene 3
  const exitProg = interpolate(frame, [336, 360], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ fontFamily: FONT_FAMILY, overflow: "hidden" }}>
      <StageBackground variant="light" />

      {/* 3D Perspective Stage */}
      <AbsoluteFill
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          perspective: 1800,
          opacity: 1 - exitProg,
          transform: `translateX(${-exitProg * 80}px)`,
        }}
      >
        <div
          style={{
            transform: `translateY(${translateY}px) scale(${scale}) rotateX(${rotX}deg) rotateY(${rotY}deg)`,
            transformStyle: "preserve-3d",
          }}
        >
          <AppFrame
            activeRoute="dashboard"
            searchActive={frame >= 84}
            overlay={
              modalOpen ? (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: `rgba(15, 23, 42, ${interpolate(modalProg, [0, 1], [0, 0.34])})`,
                    backdropFilter: `blur(${interpolate(modalProg, [0, 1], [0, 6])}px)`,
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "center",
                    paddingTop: 96,
                    zIndex: 50,
                  }}
                >
                  <div
                    style={{
                      width: 680,
                      borderRadius: 26,
                      background: COLORS.surface,
                      border: "1px solid rgba(255,255,255,0.95)",
                      boxShadow: "0 32px 80px -16px rgba(15, 23, 42, 0.35)",
                      overflow: "hidden",
                      opacity: interpolate(modalProg, [0, 1], [0, 1]),
                      transform: `translateY(${interpolate(modalProg, [0, 1], [-24, 0])}px) scale(${interpolate(modalProg, [0, 1], [0.95, 1])})`,
                    }}
                  >
                    {/* Search Input Bar */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 14,
                        padding: "18px 22px",
                        borderBottom: `1px solid ${COLORS.borderSubtle}`,
                      }}
                    >
                      <Search size={20} color={COLORS.primary} />
                      <div
                        style={{
                          flex: 1,
                          fontSize: 18,
                          fontWeight: 600,
                          color: typedText ? COLORS.onSurface : COLORS.onSurfaceMuted,
                          display: "flex",
                          alignItems: "center",
                        }}
                      >
                        {typedText || "Cari mata kuliah, materi, tugas, atau catatan..."}
                        {showCaret && (
                          <span
                            style={{
                              display: "inline-block",
                              width: 2.5,
                              height: 22,
                              background: COLORS.primary,
                              marginLeft: 2,
                              borderRadius: 2,
                            }}
                          />
                        )}
                      </div>
                      <span
                        style={{
                          padding: "4px 10px",
                          borderRadius: 8,
                          background: COLORS.surfaceRecessed,
                          border: `1px solid ${COLORS.borderSubtle}`,
                          fontSize: 12,
                          fontWeight: 700,
                          color: COLORS.onSurfaceMuted,
                        }}
                      >
                        Ctrl + K
                      </span>
                    </div>

                    {/* Staggered Search Results */}
                    <div style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
                      {SEARCH_RESULTS.map((item, idx) => {
                        const rowEnter = spring({
                          frame: frame - (132 + idx * 10),
                          fps,
                          config: SPRING_SNAPPY,
                        });
                        const isSelected = idx === activeIdx && frame > 180;
                        return (
                          <div
                            key={item.title}
                            style={{
                              opacity: interpolate(rowEnter, [0, 1], [0, 1]),
                              transform: `translateY(${interpolate(rowEnter, [0, 1], [16, 0])}px)`,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              padding: "12px 14px",
                              borderRadius: 16,
                              background: isSelected
                                ? COLORS.cobaltSoft
                                : COLORS.surfaceRecessed,
                              border: isSelected
                                ? "1px solid rgba(147, 197, 253, 0.9)"
                                : "1px solid transparent",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                              <div
                                style={{
                                  width: 34,
                                  height: 34,
                                  borderRadius: 12,
                                  background: "#FFFFFF",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  color: item.color,
                                  boxShadow: "0 2px 6px rgba(15,23,42,0.06)",
                                }}
                              >
                                {item.type === "course" && (
                                  <span
                                    style={{
                                      width: 12,
                                      height: 12,
                                      borderRadius: "50%",
                                      background: item.color,
                                    }}
                                  />
                                )}
                                {item.type === "material" && <FileText size={16} />}
                                {item.type === "assignment" && <ClipboardCheck size={16} />}
                                {item.type === "note" && <StickyNote size={16} />}
                              </div>
                              <div>
                                <div
                                  style={{
                                    fontSize: 11,
                                    fontWeight: 700,
                                    textTransform: "uppercase",
                                    letterSpacing: "0.05em",
                                    color: COLORS.onSurfaceMuted,
                                  }}
                                >
                                  {item.group}
                                </div>
                                <div
                                  style={{
                                    fontSize: 15,
                                    fontWeight: 700,
                                    color: COLORS.onSurface,
                                  }}
                                >
                                  {item.title}
                                </div>
                              </div>
                            </div>
                            <span
                              style={{
                                fontSize: 12,
                                fontWeight: 600,
                                color: isSelected ? COLORS.primary : COLORS.onSurfaceMuted,
                              }}
                            >
                              {item.meta}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Footer bar */}
                    <div
                      style={{
                        padding: "11px 20px",
                        background: COLORS.surfaceRecessed,
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 12,
                        fontWeight: 600,
                        color: COLORS.onSurfaceMuted,
                      }}
                    >
                      <span>Tekan Ctrl+K kapan saja untuk mencari</span>
                      <span>4 matkul • 44 materi • 14 tugas</span>
                    </div>
                  </div>
                </div>
              ) : null
            }
          >
            {/* Row 1: Timeline Hero Bento Card */}
            <div
              style={{
                ...BENTO_CARD_STYLE,
                padding: "18px 22px",
                marginBottom: 18,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 14,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <span style={{ fontSize: 18, fontWeight: 800 }}>
                    Timeline Minggu Ini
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

                {/* Frosted Glass Tilted Pill (Pending Assignments) */}
                <div
                  style={{
                    padding: "7px 16px",
                    borderRadius: 999,
                    background:
                      "linear-gradient(135deg, rgba(186,220,255,0.85) 0%, rgba(147,197,253,0.7) 100%)",
                    border: "1px solid rgba(255,255,255,0.9)",
                    boxShadow: "0 10px 20px -6px rgba(59,130,246,0.28)",
                    transform: "rotate(-1.5deg)",
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#1E3A8A",
                  }}
                >
                  3 Tugas Aktif Minggu Ini
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 10 }}>
                {WEEK_DAYS.map((col) => (
                  <div
                    key={col.day}
                    style={{
                      borderRadius: 16,
                      padding: 10,
                      minHeight: 112,
                      background: col.weekend
                        ? "repeating-linear-gradient(-45deg, #EFF2F7, #EFF2F7 5px, rgba(203,213,225,0.5) 5px, rgba(203,213,225,0.5) 6.5px)"
                        : col.today
                        ? "linear-gradient(180deg, #F4F8FF 0%, #EAF2FF 100%)"
                        : COLORS.surfaceRecessed,
                      border: col.today
                        ? "1.5px solid rgba(59, 130, 246, 0.55)"
                        : "1px solid rgba(226, 232, 240, 0.6)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 12,
                        fontWeight: 700,
                        marginBottom: 8,
                        color: col.today ? COLORS.primary : COLORS.onSurfaceMuted,
                      }}
                    >
                      <span>{col.day}</span>
                      <span>{col.date}</span>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      {col.items.map((it) => (
                        <div
                          key={it.label}
                          style={{
                            padding: "5px 8px",
                            borderRadius: 10,
                            background: COLORS.surface,
                            borderLeft: `3.5px solid ${it.color}`,
                            fontSize: 11,
                            fontWeight: 700,
                            color: COLORS.onSurface,
                            boxShadow: "0 2px 6px rgba(15,23,42,0.05)",
                          }}
                        >
                          {it.label}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Row 2: 3-Column Bento Grid */}
            <div
              style={{
                flex: 1,
                display: "grid",
                gridTemplateColumns: "1fr 1.25fr 0.95fr",
                gap: 18,
                minHeight: 0,
              }}
            >
              {/* Col 1: Solar Yellow Urgent Schedule Card */}
              <div
                style={{
                  ...BENTO_CARD_STYLE,
                  padding: 20,
                  display: "flex",
                  flexDirection: "column",
                  gap: 14,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 16, fontWeight: 800 }}>Jadwal Terdekat</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: COLORS.primary }}>
                    Hari Ini
                  </span>
                </div>

                {/* Signature Solar Yellow Card */}
                <div
                  style={{
                    borderRadius: 20,
                    padding: 18,
                    background: `linear-gradient(135deg, ${COLORS.solarYellowStart} 0%, ${COLORS.solarYellowEnd} 100%)`,
                    boxShadow: "0 12px 24px -8px rgba(234, 179, 8, 0.35)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span
                      style={{
                        padding: "4px 10px",
                        borderRadius: 999,
                        background: "rgba(17,24,39,0.12)",
                        fontSize: 11,
                        fontWeight: 800,
                      }}
                    >
                      Mulai 15m lagi
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 800 }}>SBD</span>
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 800, lineHeight: 1.25 }}>
                    Sistem Basis Data
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 12, fontWeight: 700 }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <Clock size={14} /> 10:00 – 11:40
                    </span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <Video size={14} /> Zoom Tersedia
                    </span>
                  </div>
                </div>

                {/* Next Secondary Card */}
                <div
                  style={{
                    borderRadius: 18,
                    padding: 14,
                    background: COLORS.surfaceRecessed,
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 700, color: COLORS.onSurfaceMuted }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <Calendar size={13} /> Besok, 09:00
                    </span>
                    <span>AI</span>
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>Kecerdasan Buatan</div>
                </div>
              </div>

              {/* Col 2: Course Progress Grid (2x2) */}
              <div
                style={{
                  ...BENTO_CARD_STYLE,
                  padding: 20,
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 14,
                  }}
                >
                  <span style={{ fontSize: 16, fontWeight: 800 }}>
                    Progress Mata Kuliah
                  </span>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: COLORS.primary,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 2,
                    }}
                  >
                    Semua <ArrowUpRight size={14} />
                  </span>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 12,
                    flex: 1,
                  }}
                >
                  {MOCK_COURSES.map((c) => {
                    const pct = Math.round(
                      (c.completedMaterials / c.totalMaterials) * 100
                    );
                    return (
                      <div
                        key={c.id}
                        style={{
                          borderRadius: 18,
                          padding: 14,
                          background: COLORS.surface,
                          border: "1px solid #F1F5F9",
                          boxShadow: "0 8px 20px -10px rgba(15,23,42,0.08)",
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                        }}
                      >
                        <div>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                            <span
                              style={{
                                width: 34,
                                height: 34,
                                borderRadius: 12,
                                background: c.colorHex,
                                color: "#FFFFFF",
                                fontSize: 11,
                                fontWeight: 800,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              {c.shortCode}
                            </span>
                            <span
                              style={{
                                padding: "3px 9px",
                                borderRadius: 999,
                                background: COLORS.surfaceRecessed,
                                fontSize: 10,
                                fontWeight: 700,
                                color: COLORS.onSurfaceMuted,
                                height: "fit-content",
                              }}
                            >
                              {c.credits} SKS
                            </span>
                          </div>
                          <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.3 }}>
                            {c.name}
                          </div>
                        </div>

                        <div
                          style={{
                            position: "relative",
                            height: 24,
                            borderRadius: 999,
                            background: COLORS.surfaceRecessed,
                            overflow: "hidden",
                            marginTop: 10,
                          }}
                        >
                          <div
                            style={{
                              position: "absolute",
                              inset: 0,
                              width: `${pct}%`,
                              background: c.colorHex,
                              opacity: 0.2,
                              borderRadius: 999,
                            }}
                          />
                          <div
                            style={{
                              position: "relative",
                              height: "100%",
                              padding: "0 10px",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              fontSize: 10,
                              fontWeight: 800,
                            }}
                          >
                            <span>
                              {c.completedMaterials}/{c.totalMaterials} materi
                            </span>
                            <span style={{ color: c.colorHex }}>{pct}%</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Col 3: Quick Notes Card with 3D Glass Orb */}
              <div
                style={{
                  ...BENTO_CARD_STYLE,
                  padding: 20,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                    <span style={{ fontSize: 16, fontWeight: 800 }}>Catatan Cepat</span>
                    <Pin size={15} color={COLORS.primary} />
                  </div>
                  <div
                    style={{
                      borderRadius: 18,
                      padding: 16,
                      background: COLORS.surfaceRecessed,
                      fontSize: 13,
                      lineHeight: 1.65,
                      color: COLORS.onSurface,
                    }}
                  >
                    <div style={{ fontWeight: 800, marginBottom: 6 }}>
                      Target Belajar Pekan 7
                    </div>
                    <div style={{ color: COLORS.onSurfaceMuted }}>
                      • Review Dijkstra &amp; Priority Queue
                      <br />• Finalisasi ERD Normalisasi 3NF
                      <br />• Push tugas PWA sebelum Jumat
                    </div>
                  </div>
                </div>

                {/* Signature 3D Frosted Blue Glass Orb */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    marginTop: 14,
                  }}
                >
                  <div
                    style={{
                      width: 54,
                      height: 54,
                      borderRadius: "50%",
                      background:
                        "radial-gradient(circle at 32% 28%, #FFFFFF 0%, #CFE7FF 24%, #7BB8FA 58%, #3B82F6 100%)",
                      boxShadow:
                        "inset -8px -10px 20px rgba(37,99,235,0.35), inset 6px 6px 14px rgba(255,255,255,0.85), 0 14px 28px -8px rgba(59,130,246,0.45)",
                      flexShrink: 0,
                    }}
                  />
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 800 }}>Halo, Raka!</div>
                    <div style={{ fontSize: 11, color: COLORS.onSurfaceMuted }}>
                      Tersimpan otomatis ke cloud
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </AppFrame>
        </div>
      </AbsoluteFill>

      {/* Animated Cursor */}
      {cursorOpacity > 0.01 && (
        <Cursor x={cursorX} y={cursorY} clickFrame={86} opacity={cursorOpacity} />
      )}

      {/* Editorial Caption Pill */}
      <SceneCaption
        kicker={frame < 105 ? "Dashboard Terpadu" : "Global Search • Ctrl+K"}
        headline={
          frame < 105
            ? "Pantau jadwal, progres, dan catatan dalam satu layar"
            : "Temukan matkul, materi, & tugas secara instan"
        }
        startFrame={18}
      />
    </AbsoluteFill>
  );
};
