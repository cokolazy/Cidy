import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  FolderOpen,
  MapPin,
  Plus,
  UploadCloud,
  Video,
  ZoomIn,
} from "lucide-react";
import {
  BENTO_CARD_STYLE,
  COLORS,
  FONT_FAMILY,
  SPRING_GENTLE,
  SPRING_POP,
  SPRING_SNAPPY,
} from "../theme";
import { MOCK_MATERIALS, MOCK_SCHEDULES } from "../data/mockData";
import { StageBackground } from "../components/StageBackground";
import { AppFrame } from "../components/AppFrame";
import { SceneCaption } from "../components/SceneCaption";

const DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"];

export const Scene3CourseHub: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Entrance from right
  const enter = spring({ frame, fps, config: SPRING_GENTLE });
  const enterX = interpolate(enter, [0, 1], [110, 0]);
  const enterOpacity = interpolate(enter, [0, 0.5, 1], [0, 1, 1]);

  // Smooth horizontal pan from Jadwal (0-145f) to Materi (150-420f)
  const panProg = spring({
    frame: frame - 145,
    fps,
    config: { damping: 26, stiffness: 120, mass: 1 },
  });
  const panShift = interpolate(panProg, [0, 1], [0, -1420]);

  // Subtle camera tilt that responds to pan
  const rotY = interpolate(panProg, [0, 0.5, 1], [4, -3, 2]);
  const rotX = interpolate(frame, [0, 420], [3, 1.5]);

  // Modal Tambah Materi (230 - 325f)
  const showAddModal = frame >= 230 && frame < 332;
  const addModalIn = spring({
    frame: frame - 230,
    fps,
    config: SPRING_SNAPPY,
  });
  const addModalOut =
    frame >= 312
      ? interpolate(frame, [312, 330], [1, 0], { extrapolateRight: "clamp" })
      : 1;
  const uploadPct = Math.round(
    interpolate(frame, [252, 298], [0, 100], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );

  // File Preview Modal (330 - 420f)
  const showPreview = frame >= 328;
  const previewIn = spring({
    frame: frame - 328,
    fps,
    config: SPRING_SNAPPY,
  });

  // Exit fade into Scene 4
  const exitFade = interpolate(frame, [398, 420], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const activeRoute = frame < 155 ? "schedule" : "materials";

  const captionKicker =
    frame < 155
      ? "Jadwal Kuliah • /schedule"
      : frame < 230
      ? "Course Hub & Materi • /materials"
      : frame < 328
      ? "Upload Materi Cepat"
      : "Pratinjau File Bersih";

  const captionHeadline =
    frame < 155
      ? "Jadwal mingguan rapi lengkap dengan link Zoom & ruang"
      : frame < 230
      ? "Semua slide, PDF, & catatan tersusun per mata kuliah"
      : frame < 328
      ? "Tambahkan slide atau catatan kuliah dalam hitungan detik"
      : "Buka & pelajari materi langsung tanpa pindah aplikasi";

  return (
    <AbsoluteFill style={{ fontFamily: FONT_FAMILY, overflow: "hidden" }}>
      <StageBackground variant="light" accentColor={COLORS.violetStart} />

      <AbsoluteFill
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          perspective: 1800,
          opacity: enterOpacity * exitFade,
        }}
      >
        <div
          style={{
            transform: `translateX(${enterX}px) scale(0.98) rotateX(${rotX}deg) rotateY(${rotY}deg)`,
          }}
        >
          <AppFrame
            activeRoute={activeRoute}
            overlay={
              <>
                {/* Modal Tambah Materi */}
                {showAddModal && (
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      background: `rgba(15, 23, 42, ${0.32 * addModalIn * addModalOut})`,
                      backdropFilter: "blur(5px)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      zIndex: 55,
                    }}
                  >
                    <div
                      style={{
                        width: 580,
                        borderRadius: 26,
                        background: COLORS.surface,
                        padding: 28,
                        boxShadow: "0 30px 70px -15px rgba(15,23,42,0.32)",
                        border: "1px solid rgba(255,255,255,0.95)",
                        opacity: addModalIn * addModalOut,
                        transform: `scale(${interpolate(addModalIn, [0, 1], [0.92, 1])})`,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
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
                          }}
                        >
                          <FolderOpen size={20} />
                        </div>
                        <div>
                          <div style={{ fontSize: 18, fontWeight: 800 }}>
                            Tambah Materi Kuliah
                          </div>
                          <div style={{ fontSize: 12, color: COLORS.onSurfaceMuted }}>
                            Unggah PDF, slide presentasi, atau catatan Markdown
                          </div>
                        </div>
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                        <div>
                          <div style={{ fontSize: 11, fontWeight: 700, color: COLORS.onSurfaceMuted, marginBottom: 6 }}>
                            JUDUL MATERI
                          </div>
                          <div
                            style={{
                              padding: "12px 14px",
                              borderRadius: 14,
                              background: COLORS.surfaceRecessed,
                              border: `1.5px solid ${COLORS.cobalt}`,
                              fontSize: 14,
                              fontWeight: 700,
                            }}
                          >
                            Slide Pertemuan 7 — Graph &amp; Shortest Path
                          </div>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 0.6fr", gap: 12 }}>
                          <div>
                            <div style={{ fontSize: 11, fontWeight: 700, color: COLORS.onSurfaceMuted, marginBottom: 6 }}>
                              MATA KULIAH
                            </div>
                            <div
                              style={{
                                padding: "10px 14px",
                                borderRadius: 14,
                                background: COLORS.surfaceRecessed,
                                fontSize: 13,
                                fontWeight: 700,
                                display: "flex",
                                alignItems: "center",
                                gap: 8,
                              }}
                            >
                              <span style={{ width: 10, height: 10, borderRadius: "50%", background: COLORS.primary }} />
                              IF204 • Struktur Data &amp; Algoritma
                            </div>
                          </div>
                          <div>
                            <div style={{ fontSize: 11, fontWeight: 700, color: COLORS.onSurfaceMuted, marginBottom: 6 }}>
                              MINGGU KE
                            </div>
                            <div
                              style={{
                                padding: "10px 14px",
                                borderRadius: 14,
                                background: COLORS.surfaceRecessed,
                                fontSize: 13,
                                fontWeight: 700,
                              }}
                            >
                              Minggu 7
                            </div>
                          </div>
                        </div>

                        {/* Upload Dropzone */}
                        <div
                          style={{
                            borderRadius: 18,
                            padding: 18,
                            border: `1.5px dashed ${uploadPct === 100 ? COLORS.emeraldStart : COLORS.cobalt}`,
                            background: uploadPct === 100 ? "#ECFDF5" : COLORS.cobaltSoft,
                            display: "flex",
                            flexDirection: "column",
                            gap: 10,
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                              {uploadPct === 100 ? (
                                <CheckCircle2 size={20} color={COLORS.emeraldStart} />
                              ) : (
                                <UploadCloud size={20} color={COLORS.primary} />
                              )}
                              <div>
                                <div style={{ fontSize: 13, fontWeight: 800 }}>
                                  Pertemuan-07-Graph.pdf
                                </div>
                                <div style={{ fontSize: 11, color: COLORS.onSurfaceMuted }}>
                                  2.4 MB • {uploadPct === 100 ? "Siap disimpan" : `Mengunggah ${uploadPct}%`}
                                </div>
                              </div>
                            </div>
                            <span
                              style={{
                                fontSize: 12,
                                fontWeight: 800,
                                color: uploadPct === 100 ? COLORS.emeraldStart : COLORS.primary,
                              }}
                            >
                              {uploadPct}%
                            </span>
                          </div>
                          <div
                            style={{
                              height: 7,
                              borderRadius: 999,
                              background: "rgba(255,255,255,0.8)",
                              overflow: "hidden",
                            }}
                          >
                            <div
                              style={{
                                width: `${uploadPct}%`,
                                height: "100%",
                                borderRadius: 999,
                                background:
                                  uploadPct === 100
                                    ? `linear-gradient(90deg, ${COLORS.emeraldStart}, ${COLORS.emeraldEnd})`
                                    : `linear-gradient(90deg, ${COLORS.primary}, ${COLORS.cobalt})`,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* File Preview Modal */}
                {showPreview && (
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      background: `rgba(15, 23, 42, ${0.38 * previewIn})`,
                      backdropFilter: "blur(6px)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      zIndex: 60,
                    }}
                  >
                    <div
                      style={{
                        width: 780,
                        height: 560,
                        borderRadius: 28,
                        background: COLORS.surface,
                        boxShadow: "0 34px 80px -18px rgba(15,23,42,0.36)",
                        border: "1px solid rgba(255,255,255,0.95)",
                        overflow: "hidden",
                        display: "flex",
                        flexDirection: "column",
                        opacity: previewIn,
                        transform: `scale(${interpolate(previewIn, [0, 1], [0.92, 1])}) translateY(${interpolate(previewIn, [0, 1], [24, 0])}px)`,
                      }}
                    >
                      {/* Preview Top Bar */}
                      <div
                        style={{
                          padding: "16px 22px",
                          borderBottom: `1px solid ${COLORS.borderSubtle}`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span
                            style={{
                              padding: "5px 10px",
                              borderRadius: 10,
                              background: COLORS.cobaltSoft,
                              color: COLORS.primary,
                              fontSize: 12,
                              fontWeight: 800,
                            }}
                          >
                            PDF
                          </span>
                          <div>
                            <div style={{ fontSize: 15, fontWeight: 800 }}>
                              Pertemuan-07-Graph.pdf
                            </div>
                            <div style={{ fontSize: 11, color: COLORS.onSurfaceMuted }}>
                              IF204 • Struktur Data &amp; Algoritma • Halaman 1 / 18
                            </div>
                          </div>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span
                            style={{
                              padding: "7px 14px",
                              borderRadius: 999,
                              background: "#ECFDF5",
                              color: "#059669",
                              fontSize: 12,
                              fontWeight: 800,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 6,
                            }}
                          >
                            <CheckCircle2 size={14} /> Sudah Dipelajari
                          </span>
                          <span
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
                            <ZoomIn size={16} />
                          </span>
                        </div>
                      </div>

                      {/* Clean Rendered Slide Canvas */}
                      <div
                        style={{
                          flex: 1,
                          background: COLORS.surfaceRecessed,
                          padding: 28,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <div
                          style={{
                            width: "100%",
                            height: "100%",
                            borderRadius: 20,
                            background: COLORS.surface,
                            border: `1px solid ${COLORS.borderSubtle}`,
                            padding: 32,
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                            boxShadow: "0 12px 28px -12px rgba(15,23,42,0.12)",
                          }}
                        >
                          <div>
                            <div
                              style={{
                                fontSize: 12,
                                fontWeight: 800,
                                color: COLORS.primary,
                                letterSpacing: "0.06em",
                                textTransform: "uppercase",
                                marginBottom: 8,
                              }}
                            >
                              Algoritma Graf • Minggu 7
                            </div>
                            <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: "-0.02em" }}>
                              Dijkstra&apos;s Shortest Path Algorithm
                            </div>
                          </div>

                          {/* Clean Vector Graph Diagram */}
                          <svg width="640" height="190" viewBox="0 0 640 190">
                            <line x1="90" y1="95" x2="250" y2="45" stroke="#2563EB" strokeWidth="4" />
                            <line x1="90" y1="95" x2="250" y2="150" stroke="#CBD5E1" strokeWidth="3" />
                            <line x1="250" y1="45" x2="430" y2="45" stroke="#2563EB" strokeWidth="4" />
                            <line x1="250" y1="150" x2="430" y2="145" stroke="#CBD5E1" strokeWidth="3" />
                            <line x1="430" y1="45" x2="560" y2="95" stroke="#10B981" strokeWidth="4" />
                            <line x1="250" y1="45" x2="430" y2="145" stroke="#CBD5E1" strokeWidth="2.5" strokeDasharray="6 6" />

                            {[
                              { cx: 90, cy: 95, label: "A", bg: "#2563EB" },
                              { cx: 250, cy: 45, label: "B", bg: "#2563EB" },
                              { cx: 250, cy: 150, label: "C", bg: "#94A3B8" },
                              { cx: 430, cy: 45, label: "D", bg: "#2563EB" },
                              { cx: 430, cy: 145, label: "E", bg: "#94A3B8" },
                              { cx: 560, cy: 95, label: "F", bg: "#10B981" },
                            ].map((n) => (
                              <g key={n.label}>
                                <circle cx={n.cx} cy={n.cy} r="24" fill={n.bg} />
                                <text
                                  x={n.cx}
                                  y={n.cy + 6}
                                  textAnchor="middle"
                                  fill="#FFFFFF"
                                  fontSize="16"
                                  fontWeight="800"
                                >
                                  {n.label}
                                </text>
                              </g>
                            ))}
                          </svg>

                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              fontSize: 13,
                              fontWeight: 600,
                              color: COLORS.onSurfaceMuted,
                            }}
                          >
                            <span>Kompleksitas Waktu: O((V + E) log V)</span>
                            <span style={{ color: COLORS.emeraldStart, fontWeight: 800 }}>
                              Jalur Terpendek: A → B → D → F (Total 9)
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </>
            }
          >
            {/* Horizontal Panning Track: [Jadwal View] -> [Materi View] */}
            <div style={{ flex: 1, overflow: "hidden", position: "relative" }}>
              <div
                style={{
                  display: "flex",
                  width: 2800,
                  height: "100%",
                  gap: 60,
                  transform: `translateX(${panShift}px)`,
                }}
              >
                {/* PANEL 1: JADWAL (/schedule) */}
                <div
                  style={{
                    width: 1360,
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    gap: 16,
                    flexShrink: 0,
                  }}
                >
                  {/* Schedule Header Bento */}
                  <div
                    style={{
                      ...BENTO_CARD_STYLE,
                      padding: "18px 24px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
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
                        <CalendarDays size={20} />
                      </div>
                      <div>
                        <div style={{ fontSize: 20, fontWeight: 800 }}>
                          Jadwal Kuliah Mingguan
                        </div>
                        <div style={{ fontSize: 12, color: COLORS.onSurfaceMuted }}>
                          6 sesi aktif • Pengingat otomatis 15 menit sebelum kelas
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
                      <Plus size={16} /> Tambah Jadwal
                    </div>
                  </div>

                  {/* 5-Day Schedule Grid */}
                  <div
                    style={{
                      flex: 1,
                      display: "grid",
                      gridTemplateColumns: "repeat(5, 1fr)",
                      gap: 14,
                    }}
                  >
                    {DAYS.map((dayName, dayIdx) => {
                      const daySchedules = MOCK_SCHEDULES.filter(
                        (s) => s.dayIndex === dayIdx
                      );
                      const isToday = dayIdx === 1;
                      const colEnter = spring({
                        frame: frame - (12 + dayIdx * 7),
                        fps,
                        config: SPRING_SNAPPY,
                      });
                      return (
                        <div
                          key={dayName}
                          style={{
                            ...BENTO_CARD_STYLE,
                            padding: 16,
                            display: "flex",
                            flexDirection: "column",
                            gap: 12,
                            border: isToday
                              ? "1.5px solid rgba(59,130,246,0.55)"
                              : BENTO_CARD_STYLE.border,
                            opacity: interpolate(colEnter, [0, 1], [0, 1]),
                            transform: `translateY(${interpolate(colEnter, [0, 1], [24, 0])}px)`,
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <span style={{ fontSize: 15, fontWeight: 800 }}>
                              {dayName}
                            </span>
                            {isToday && (
                              <span
                                style={{
                                  padding: "3px 9px",
                                  borderRadius: 999,
                                  background: COLORS.cobaltSoft,
                                  color: COLORS.primary,
                                  fontSize: 10,
                                  fontWeight: 800,
                                }}
                              >
                                Hari Ini
                              </span>
                            )}
                          </div>

                          {daySchedules.map((sch) => (
                            <div
                              key={sch.id}
                              style={{
                                borderRadius: 18,
                                padding: 14,
                                background: COLORS.surfaceRecessed,
                                borderLeft: `4px solid ${sch.colorHex}`,
                                display: "flex",
                                flexDirection: "column",
                                gap: 8,
                              }}
                            >
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <span
                                  style={{
                                    padding: "3px 8px",
                                    borderRadius: 8,
                                    background: sch.colorHex,
                                    color: "#FFFFFF",
                                    fontSize: 10,
                                    fontWeight: 800,
                                  }}
                                >
                                  {sch.courseCode}
                                </span>
                                <span
                                  style={{
                                    fontSize: 11,
                                    fontWeight: 700,
                                    color: COLORS.onSurfaceMuted,
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 4,
                                  }}
                                >
                                  <Clock size={12} /> {sch.startTime}
                                </span>
                              </div>
                              <div style={{ fontSize: 14, fontWeight: 800, lineHeight: 1.3 }}>
                                {sch.courseName}
                              </div>
                              <div
                                style={{
                                  fontSize: 11,
                                  fontWeight: 600,
                                  color: sch.mode === "online" ? COLORS.primary : COLORS.onSurfaceMuted,
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 5,
                                }}
                              >
                                {sch.mode === "online" ? (
                                  <Video size={13} />
                                ) : (
                                  <MapPin size={13} />
                                )}
                                {sch.room}
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* PANEL 2: COURSE HUB & MATERI (/materials) */}
                <div
                  style={{
                    width: 1360,
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    gap: 16,
                    flexShrink: 0,
                  }}
                >
                  {/* Materials Header Bento */}
                  <div
                    style={{
                      ...BENTO_CARD_STYLE,
                      padding: "18px 24px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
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
                        <FolderOpen size={20} />
                      </div>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ fontSize: 20, fontWeight: 800 }}>
                            Course Hub &amp; Materi Kuliah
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
                            14/18 Dipelajari (78%)
                          </span>
                        </div>
                        <div style={{ fontSize: 12, color: COLORS.onSurfaceMuted, marginTop: 2 }}>
                          Slide presentasi, modul PDF, &amp; catatan markdown terstruktur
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
                        boxShadow: "0 8px 20px -6px rgba(37,99,235,0.45)",
                      }}
                    >
                      <Plus size={16} /> Tambah Materi
                    </div>
                  </div>

                  {/* Materials 2x2 Grid */}
                  <div
                    style={{
                      flex: 1,
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: 16,
                    }}
                  >
                    {MOCK_MATERIALS.map((mat, idx) => {
                      const cardEnter = spring({
                        frame: frame - (168 + idx * 9),
                        fps,
                        config: SPRING_POP,
                      });
                      return (
                        <div
                          key={mat.id}
                          style={{
                            ...BENTO_CARD_STYLE,
                            padding: 22,
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                            opacity: interpolate(cardEnter, [0, 1], [0, 1]),
                            transform: `scale(${interpolate(cardEnter, [0, 1], [0.95, 1])})`,
                          }}
                        >
                          <div>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <span
                                  style={{
                                    padding: "5px 11px",
                                    borderRadius: 10,
                                    background: mat.courseColor,
                                    color: "#FFFFFF",
                                    fontSize: 11,
                                    fontWeight: 800,
                                  }}
                                >
                                  {mat.courseCode}
                                </span>
                                <span
                                  style={{
                                    padding: "5px 10px",
                                    borderRadius: 10,
                                    background: COLORS.surfaceRecessed,
                                    color: COLORS.onSurfaceMuted,
                                    fontSize: 11,
                                    fontWeight: 700,
                                  }}
                                >
                                  Minggu {mat.week} • {mat.type}
                                </span>
                              </div>

                              <span
                                style={{
                                  padding: "5px 11px",
                                  borderRadius: 999,
                                  background: mat.completed ? "#ECFDF5" : COLORS.surfaceRecessed,
                                  color: mat.completed ? "#059669" : COLORS.onSurfaceMuted,
                                  fontSize: 11,
                                  fontWeight: 800,
                                }}
                              >
                                {mat.completed ? "Selesai" : "Belum dibaca"}
                              </span>
                            </div>

                            <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 8 }}>
                              {mat.title}
                            </div>
                          </div>

                          <div
                            style={{
                              padding: "12px 14px",
                              borderRadius: 14,
                              background: COLORS.surfaceRecessed,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                              <FileText size={17} color={COLORS.primary} />
                              <span style={{ fontSize: 13, fontWeight: 700 }}>
                                {mat.fileName}
                              </span>
                            </div>
                            <span style={{ fontSize: 12, fontWeight: 600, color: COLORS.onSurfaceMuted }}>
                              {mat.size}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </AppFrame>
        </div>
      </AbsoluteFill>

      <SceneCaption
        kicker={captionKicker}
        headline={captionHeadline}
        startFrame={10}
      />
    </AbsoluteFill>
  );
};
