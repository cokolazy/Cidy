"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Check,
  Clock,
  Copy,
  ExternalLink,
  MapPin,
  Video,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { Assignment, Schedule } from "@/types/database";
import { useAppShellActions } from "@/components/layout/AppShell";
import { SPRING_TACTILE, TRANSITION_STATE } from "@/lib/motion";
import { sanitizeExternalUrl } from "@/lib/security/url";

interface UrgentScheduleCardProps {
  schedules: Schedule[];
  assignments: Assignment[];
  serverNowIso: string;
}

interface UpcomingItem {
  id: string;
  type: "schedule" | "assignment";
  title: string;
  courseCode: string;
  timestamp: number;
  isUrgentPriority: boolean;
  statusBadge: string;
  timeText: string;
  dateText: string;
  meetingUrl?: string | null;
  meetingId?: string | null;
  meetingPasscode?: string | null;
  room?: string | null;
  submissionLink?: string | null;
}

const DAY_NAMES_ID = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];

const SHORT_MONTHS_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

function formatDateId(d: Date, now: Date): string {
  const isToday =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const isTomorrow =
    d.getFullYear() === tomorrow.getFullYear() &&
    d.getMonth() === tomorrow.getMonth() &&
    d.getDate() === tomorrow.getDate();

  if (isToday) return `Hari Ini, ${d.getDate()} ${SHORT_MONTHS_ID[d.getMonth()]}`;
  if (isTomorrow)
    return `Besok, ${d.getDate()} ${SHORT_MONTHS_ID[d.getMonth()]}`;
  return `${DAY_NAMES_ID[d.getDay()]}, ${d.getDate()} ${SHORT_MONTHS_ID[d.getMonth()]}`;
}

function getNextScheduleDate(schedule: Schedule, now: Date): Date {
  const todayDow = now.getDay() === 0 ? 7 : now.getDay();
  const [startH, startM] = schedule.start_time.split(":").map(Number);
  const [endH, endM] = schedule.end_time.split(":").map(Number);

  let diffDays = (schedule.day_of_week - todayDow + 7) % 7;
  const candidate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + diffDays,
    startH || 0,
    startM || 0,
    0,
    0
  );

  // Jika hari ini tapi jam selesai sudah lewat, geser 7 hari ke minggu depan
  if (diffDays === 0) {
    const endToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      endH || 23,
      endM || 59,
      0,
      0
    );
    if (now.getTime() > endToday.getTime()) {
      diffDays = 7;
      candidate.setDate(candidate.getDate() + 7);
    }
  }

  return candidate;
}

export function UrgentScheduleCard({
  schedules,
  assignments,
  serverNowIso,
}: UrgentScheduleCardProps) {
  const { showToast, openAddAssignmentModal } = useAppShellActions();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const items = useMemo<UpcomingItem[]>(() => {
    const now = new Date(serverNowIso);
    const nowMs = now.getTime();
    const list: UpcomingItem[] = [];

    for (const sch of schedules) {
      const nextDate = getNextScheduleDate(sch, now);
      const diffHours = (nextDate.getTime() - nowMs) / (3600 * 1000);
      const isToday =
        nextDate.getFullYear() === now.getFullYear() &&
        nextDate.getMonth() === now.getMonth() &&
        nextDate.getDate() === now.getDate();

      let badge = sch.mode === "online" ? "Kelas Zoom" : "Kelas Kampus";
      if (diffHours <= 0) {
        badge = "Sedang Berlangsung";
      } else if (diffHours <= 2) {
        badge = `Mulai ${Math.max(1, Math.round(diffHours * 60))}m lagi`;
      } else if (isToday) {
        badge = sch.meeting_url ? "Hari Ini • Zoom" : "Hari Ini";
      }

      list.push({
        id: `sch-${sch.id}`,
        type: "schedule",
        title: sch.course?.name || "Jadwal Kuliah",
        courseCode: sch.course?.short_code || "MK",
        timestamp: nextDate.getTime(),
        isUrgentPriority: isToday || diffHours <= 24,
        statusBadge: badge,
        timeText: `${sch.start_time.slice(0, 5)} – ${sch.end_time.slice(0, 5)}`,
        dateText: formatDateId(nextDate, now),
        meetingUrl: sanitizeExternalUrl(sch.meeting_url),
        meetingId: sch.meeting_id,
        meetingPasscode: sch.meeting_passcode,
        room: sch.room,
      });
    }

    for (const asn of assignments) {
      if (asn.status === "submitted") continue;
      const dueDate = new Date(asn.due_at);
      const diffHours = (dueDate.getTime() - nowMs) / (3600 * 1000);

      let badge = "Tugas Mendatang";
      if (diffHours < 0) {
        badge = "Terlewat";
      } else if (diffHours <= 24) {
        badge = `Deadline ${Math.max(1, Math.round(diffHours))} jam lagi`;
      } else if (diffHours <= 72) {
        badge = `Deadline ${Math.ceil(diffHours / 24)} hari lagi`;
      }

      const pad = (n: number) => String(n).padStart(2, "0");
      list.push({
        id: `asn-${asn.id}`,
        type: "assignment",
        title: asn.title,
        courseCode: asn.course?.short_code || "TUGAS",
        timestamp: dueDate.getTime(),
        isUrgentPriority: diffHours <= 24,
        statusBadge: badge,
        timeText: `Batas ${pad(dueDate.getHours())}:${pad(dueDate.getMinutes())}`,
        dateText: formatDateId(dueDate, now),
        submissionLink: sanitizeExternalUrl(asn.submission_link),
      });
    }

    // Urutkan berdasarkan urgensi (<24 jam / hari ini) lalu waktu terdekat
    return list.sort((a, b) => {
      if (a.isUrgentPriority !== b.isUrgentPriority) {
        return a.isUrgentPriority ? -1 : 1;
      }
      return a.timestamp - b.timestamp;
    });
  }, [schedules, assignments, serverNowIso]);

  async function handleCopyMeeting(item: UpcomingItem) {
    const parts: string[] = [];
    if (item.meetingId) parts.push(`Meeting ID: ${item.meetingId}`);
    if (item.meetingPasscode) parts.push(`Passcode: ${item.meetingPasscode}`);
    if (parts.length === 0) return;

    try {
      await navigator.clipboard.writeText(parts.join(" | "));
      setCopiedId(item.id);
      showToast("Meeting ID & Passcode tersalin ke clipboard.", "success");
      setTimeout(() => setCopiedId(null), 2200);
    } catch {
      showToast("Gagal menyalin ke clipboard.", "error");
    }
  }

  const urgentItem = items[0] ?? null;
  const nextItems = items.slice(1, 4);

  return (
    <section
      aria-label="Kelas dan Deadline Terdekat"
      className="bento-card p-4 sm:p-5 lg:p-5 flex flex-col justify-between gap-3.5 lg:gap-4 h-full"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="text-base font-bold text-on-surface">
            Kelas &amp; Deadline Terdekat
          </h2>
          <Link
            href="/assignments"
            className="text-xs font-semibold text-primary hover:underline"
          >
            Semua
          </Link>
        </div>

        {!urgentItem ? (
          <div className="rounded-[20px] bg-surface-recessed p-5 text-center space-y-2.5">
            <p className="text-sm font-semibold text-on-surface">
              Belum ada jadwal atau deadline
            </p>
            <p className="text-xs text-on-surface-muted">
              Tambahkan tugas atau jadwal Zoom agar kartu pengingat mendesak aktif di sini.
            </p>
            <button
              type="button"
              onClick={() => openAddAssignmentModal()}
              className="inline-flex h-9 items-center justify-center rounded-full bg-primary px-4 text-xs font-semibold text-white cursor-pointer"
            >
              + Tambah Tugas
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {/* #1 Most Urgent Item -> Solar Yellow Urgent Card */}
            <motion.article
              whileHover={{ y: -1.5 }}
              whileTap={{ scale: 0.985 }}
              transition={SPRING_TACTILE}
              className="solar-urgent-card rounded-[22px] p-4 sm:p-5 text-[#111827] space-y-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#111827] shadow-xs">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                  <span>{urgentItem.statusBadge}</span>
                </span>
                <span className="rounded-full bg-black/10 px-2.5 py-0.5 text-[11px] font-bold tracking-tight">
                  {urgentItem.courseCode}
                </span>
              </div>

              <div>
                <h3 className="text-base font-bold leading-snug text-[#111827]">
                  {urgentItem.title}
                </h3>
                {urgentItem.room && (
                  <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#111827]/75">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{urgentItem.room}</span>
                  </p>
                )}
              </div>

              {/* Translucent Light Time & Date Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/60 backdrop-blur-xs px-3 py-1 text-xs font-semibold text-[#111827]">
                  <Clock className="h-3.5 w-3.5" />
                  <span>{urgentItem.timeText}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/60 backdrop-blur-xs px-3 py-1 text-xs font-semibold text-[#111827]">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>{urgentItem.dateText}</span>
                </span>
              </div>

              {/* Meeting ID / Passcode info if available */}
              {(urgentItem.meetingId || urgentItem.meetingPasscode) && (
                <div className="rounded-2xl bg-white/45 px-3 py-2 text-[11px] font-medium text-[#111827]/85 flex flex-wrap items-center gap-x-3 gap-y-1">
                  {urgentItem.meetingId && (
                    <span>
                      ID: <strong className="font-bold">{urgentItem.meetingId}</strong>
                    </span>
                  )}
                  {urgentItem.meetingPasscode && (
                    <span>
                      Pass:{" "}
                      <strong className="font-bold">
                        {urgentItem.meetingPasscode}
                      </strong>
                    </span>
                  )}
                </div>
              )}

              {/* Light CTA Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {urgentItem.type === "schedule" && urgentItem.meetingUrl ? (
                  <motion.a
                    href={urgentItem.meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.97 }}
                    transition={SPRING_TACTILE}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-white px-4 text-xs font-bold text-[#111827] shadow-xs hover:bg-white/90 transition-colors"
                  >
                    <Video className="h-4 w-4 text-primary" />
                    <span>Gabung Zoom</span>
                  </motion.a>
                ) : urgentItem.submissionLink ? (
                  <motion.a
                    href={urgentItem.submissionLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.97 }}
                    transition={SPRING_TACTILE}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-white px-4 text-xs font-bold text-[#111827] shadow-xs hover:bg-white/90 transition-colors"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-primary" />
                    <span>Buka Portal LMS</span>
                  </motion.a>
                ) : (
                  <Link
                    href={
                      urgentItem.type === "schedule"
                        ? "/schedule"
                        : "/assignments"
                    }
                    className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-white px-4 text-xs font-bold text-[#111827] shadow-xs hover:bg-white/90 transition"
                  >
                    <span>Lihat Detail</span>
                  </Link>
                )}

                {(urgentItem.meetingId || urgentItem.meetingPasscode) && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    transition={SPRING_TACTILE}
                    onClick={() => handleCopyMeeting(urgentItem)}
                    title="Salin Meeting ID & Passcode"
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white/75 px-3.5 text-xs font-bold text-[#111827] hover:bg-white transition-colors cursor-pointer"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {copiedId === urgentItem.id ? (
                        <motion.span
                          key="copied"
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.8 }}
                          transition={TRANSITION_STATE}
                          className="inline-flex items-center gap-1.5"
                        >
                          <Check className="h-3.5 w-3.5 text-emerald-700" />
                          <span>Tersalin</span>
                        </motion.span>
                      ) : (
                        <motion.span
                          key="copy"
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.8 }}
                          transition={TRANSITION_STATE}
                          className="inline-flex items-center gap-1.5"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          <span>Salin ID</span>
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.button>
                )}
              </div>
            </motion.article>

            {/* Next Upcoming Items in Soft #F5F7FA Cards */}
            {nextItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-[18px] bg-[#F5F7FA] px-3.5 py-3 transition hover:bg-[#EDF1F8]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold text-primary shadow-2xs">
                      {item.courseCode}
                    </span>
                    <span className="text-[11px] font-medium text-on-surface-muted truncate">
                      {item.dateText} • {item.timeText}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-on-surface truncate">
                    {item.title}
                  </p>
                </div>

                {item.type === "schedule" && item.meetingUrl ? (
                  <a
                    href={item.meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Gabung Zoom"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-primary shadow-xs hover:bg-cobalt-soft transition"
                  >
                    <Video className="h-4 w-4" />
                  </a>
                ) : item.submissionLink ? (
                  <a
                    href={item.submissionLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Buka Link LMS"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-primary shadow-xs hover:bg-cobalt-soft transition"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <Link
                    href={item.type === "schedule" ? "/schedule" : "/assignments"}
                    className="rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-on-surface-muted hover:text-primary shadow-2xs shrink-0"
                  >
                    Detail
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
