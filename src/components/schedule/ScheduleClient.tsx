"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Check,
  Clock,
  Copy,
  Edit2,
  LayoutGrid,
  List,
  MapPin,
  Plus,
  Trash2,
  Video,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { createClient } from "@/lib/supabase/client";
import { sanitizeExternalUrl } from "@/lib/security/url";
import type { Course, Schedule, Semester } from "@/types/database";
import { useAppShellActions } from "@/components/layout/AppShell";
import { ScheduleFormModal } from "@/components/modals/ScheduleFormModal";
import {
  EASE_SURFACE,
  SPRING_TAB,
  SPRING_TACTILE,
  TRANSITION_STATE,
} from "@/lib/motion";
import { cn } from "@/lib/utils";

function subscribeDesktopMedia(callback: () => void) {
  const mq = window.matchMedia("(min-width: 1024px)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getDesktopSnapshot() {
  return window.matchMedia("(min-width: 1024px)").matches;
}

function getDesktopServerSnapshot() {
  return true;
}

interface ScheduleClientProps {
  activeSemester: Semester | null;
  courses: Course[];
  schedules: Schedule[];
  defaultReminderMin: number;
  serverNowIso: string;
}

const DAYS = [
  { dow: 1, name: "Senin", short: "Sen" },
  { dow: 2, name: "Selasa", short: "Sel" },
  { dow: 3, name: "Rabu", short: "Rab" },
  { dow: 4, name: "Kamis", short: "Kam" },
  { dow: 5, name: "Jumat", short: "Jum" },
  { dow: 6, name: "Sabtu", short: "Sab" },
  { dow: 7, name: "Minggu", short: "Min" },
] as const;

export function ScheduleClient({
  activeSemester,
  courses,
  schedules,
  defaultReminderMin,
  serverNowIso,
}: ScheduleClientProps) {
  const router = useRouter();
  const { showToast } = useAppShellActions();

  const isDesktop = useSyncExternalStore(
    subscribeDesktopMedia,
    getDesktopSnapshot,
    getDesktopServerSnapshot
  );
  // "auto" -> List di mobile, Grid di desktop tanpa useEffect/hydration mismatch
  const [viewMode, setViewMode] = useState<"auto" | "list" | "grid">("auto");
  const resolvedView: "list" | "grid" =
    viewMode === "auto" ? (isDesktop ? "grid" : "list") : viewMode;
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const todayDow = useMemo(() => {
    const d = new Date(serverNowIso).getDay();
    return d === 0 ? 7 : d;
  }, [serverNowIso]);

  const byDay = useMemo(() => {
    const map = new Map<number, Schedule[]>();
    for (const day of DAYS) map.set(day.dow, []);
    for (const sch of schedules) {
      map.get(sch.day_of_week)?.push(sch);
    }
    return map;
  }, [schedules]);

  async function handleCopyCredentials(sch: Schedule) {
    const parts: string[] = [];
    if (sch.meeting_id) parts.push(`Meeting ID: ${sch.meeting_id}`);
    if (sch.meeting_passcode) parts.push(`Passcode: ${sch.meeting_passcode}`);
    if (parts.length === 0) return;

    try {
      await navigator.clipboard.writeText(parts.join(" | "));
      setCopiedId(sch.id);
      showToast("Tersalin!", "success");
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      showToast("Gagal menyalin ke clipboard.", "error");
    }
  }

  async function handleDelete(sch: Schedule) {
    if (
      !window.confirm(
        `Hapus jadwal ${sch.course?.name ?? "ini"} (${sch.start_time.slice(0, 5)})?`
      )
    ) {
      return;
    }

    setDeletingId(sch.id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("schedules")
        .delete()
        .eq("id", sch.id);

      if (error) {
        showToast(`Gagal menghapus jadwal: ${error.message}`, "error");
        return;
      }

      showToast("Jadwal dihapus.", "success");
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  }

  function renderModeBadge(mode: Schedule["mode"]) {
    if (mode === "online") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-linear-to-r from-[#7C3AED] to-[#A78BFA] px-2.5 py-0.5 text-[10px] font-bold text-white shadow-2xs">
          <Video className="h-2.5 w-2.5" />
          Online
        </span>
      );
    }
    if (mode === "hybrid") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-cobalt-soft px-2.5 py-0.5 text-[10px] font-bold text-primary">
          Hybrid
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-surface-recessed border border-border-subtle px-2.5 py-0.5 text-[10px] font-bold text-on-surface-muted">
        Offline
      </span>
    );
  }

  function renderScheduleCard(sch: Schedule, compact = false) {
    const accent = sch.course?.color_hex ?? "#2563EB";
    const hasCreds = Boolean(sch.meeting_id || sch.meeting_passcode);
    const safeMeetingUrl = sanitizeExternalUrl(sch.meeting_url);

    return (
      <motion.article
        key={sch.id}
        layout
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.18, ease: EASE_SURFACE }}
        className={cn(
          "rounded-[20px] bg-white border border-slate-100 shadow-[0_6px_20px_-10px_rgba(15,23,42,0.09)] transition-colors hover:border-sky-glass/80 flex flex-col justify-between gap-3",
          compact ? "p-3.5" : "p-4"
        )}
      >
        <div className="space-y-2">
          {/* Top Row: Time + Mode */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-on-surface">
              <Clock className="h-3.5 w-3.5 text-primary shrink-0" />
              {sch.start_time.slice(0, 5)} – {sch.end_time.slice(0, 5)}
            </span>
            {renderModeBadge(sch.mode)}
          </div>

          {/* Course Title & Accent */}
          <div className="flex items-start gap-2.5">
            <span
              className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[10px] font-bold text-white shadow-2xs"
              style={{ backgroundColor: accent }}
            >
              {(sch.course?.short_code ?? "MK").slice(0, 3)}
            </span>
            <div className="min-w-0">
              <Link
                href={`/courses/${sch.course_id}`}
                className="text-sm font-bold text-on-surface hover:text-primary transition line-clamp-2 leading-snug"
              >
                {sch.course?.name ?? "Mata Kuliah"}
              </Link>
              {sch.room && (
                <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-on-surface-muted">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{sch.room}</span>
                </p>
              )}
            </div>
          </div>

          {/* Meeting Credentials */}
          {hasCreds && (
            <div className="rounded-xl bg-surface-recessed px-2.5 py-1.5 text-[11px] text-on-surface-muted space-y-0.5">
              {sch.meeting_id && (
                <p className="truncate">
                  ID: <strong className="text-on-surface">{sch.meeting_id}</strong>
                </p>
              )}
              {sch.meeting_passcode && (
                <p className="truncate">
                  Pass:{" "}
                  <strong className="text-on-surface">
                    {sch.meeting_passcode}
                  </strong>
                </p>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between gap-1.5 pt-1 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            {safeMeetingUrl && (
              <motion.a
                href={safeMeetingUrl}
                target="_blank"
                rel="noopener noreferrer"
                whileTap={{ scale: 0.96 }}
                transition={SPRING_TACTILE}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-linear-to-r from-[#7C3AED] to-[#A78BFA] px-3 text-[11px] font-bold text-white shadow-xs hover:brightness-105"
              >
                <Video className="h-3 w-3" />
                <span>Gabung Zoom</span>
              </motion.a>
            )}
            {hasCreds && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={SPRING_TACTILE}
                onClick={() => handleCopyCredentials(sch)}
                className="inline-flex h-8 items-center gap-1 rounded-full floating-pill px-2.5 text-[11px] font-semibold text-on-surface cursor-pointer"
              >
                <AnimatePresence mode="wait" initial={false}>
                  {copiedId === sch.id ? (
                    <motion.span
                      key="copied"
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      transition={TRANSITION_STATE}
                      className="inline-flex items-center gap-1"
                    >
                      <Check className="h-3 w-3 text-emerald-600" />
                      <span>Tersalin!</span>
                    </motion.span>
                  ) : (
                    <motion.span
                      key="copy"
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      transition={TRANSITION_STATE}
                      className="inline-flex items-center gap-1"
                    >
                      <Copy className="h-3 w-3 text-on-surface-muted" />
                      <span>Salin ID</span>
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            )}
          </div>

          <div className="flex items-center gap-1 ml-auto">
            <button
              type="button"
              onClick={() => {
                setEditingSchedule(sch);
                setModalOpen(true);
              }}
              aria-label="Edit jadwal"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-recessed text-on-surface-muted hover:bg-cobalt-soft hover:text-primary transition cursor-pointer"
            >
              <Edit2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={deletingId === sch.id}
              onClick={() => handleDelete(sch)}
              aria-label="Hapus jadwal"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-recessed text-on-surface-muted hover:bg-red-50 hover:text-red-600 transition disabled:opacity-50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </motion.article>
    );
  }

  return (
    <div className="space-y-4 lg:space-y-5">
      {/* Header Bento */}
      <section className="bento-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cobalt-soft text-primary">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold text-on-surface">
                Jadwal Kuliah &amp; Link Zoom
              </h1>
              {activeSemester && (
                <span className="rounded-full bg-cobalt-soft px-3 py-0.5 text-xs font-semibold text-primary">
                  {activeSemester.name}
                </span>
              )}
            </div>
            <p className="text-xs text-on-surface-muted mt-0.5">
              {schedules.length} sesi mingguan tersimpan • Akses Zoom &amp; salin Meeting ID satu klik.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5">
            {(
              [
                { key: "list", label: "List", icon: List },
                { key: "grid", label: "Timetable", icon: LayoutGrid },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = resolvedView === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setViewMode(opt.key)}
                  className={cn(
                    "relative inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold cursor-pointer transition-colors",
                    active
                      ? "text-on-surface"
                      : "floating-pill text-on-surface-muted"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="cidy-schedule-view"
                      transition={SPRING_TAB}
                      className="absolute inset-0 rounded-full floating-pill-active"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingSchedule(null);
              setModalOpen(true);
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-white shadow-sm shadow-primary/25 hover:bg-blue-700 transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Jadwal</span>
          </button>
        </div>
      </section>

      {/* Weekly List View (Default Mobile) */}
      <section
        aria-label="Tampilan list mingguan"
        className={cn(
          "space-y-4",
          viewMode === "grid" && "hidden",
          viewMode === "auto" && "lg:hidden"
        )}
      >
        {DAYS.map((day) => {
          const daySchedules = byDay.get(day.dow) ?? [];
          const isToday = day.dow === todayDow;
          const isWeekend = day.dow >= 6;

          return (
            <div key={day.dow} className="bento-card p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-bold",
                      isToday
                        ? "bg-cobalt text-white"
                        : "bg-surface-recessed text-on-surface"
                    )}
                  >
                    {day.name}
                  </span>
                  {isToday && (
                    <span className="text-[11px] font-semibold text-primary">
                      Hari Ini
                    </span>
                  )}
                </div>
                <span className="text-xs font-medium text-on-surface-muted">
                  {daySchedules.length} kelas
                </span>
              </div>

              {daySchedules.length === 0 ? (
                <div
                  className={cn(
                    "px-4 py-4 text-center text-xs text-on-surface-muted",
                    isWeekend
                      ? "hatch-slot"
                      : "rounded-2xl bg-surface-recessed"
                  )}
                >
                  {isWeekend ? "Akhir pekan bebas kuliah" : "Tidak ada kelas"}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <AnimatePresence mode="popLayout">
                    {daySchedules.map((sch) => renderScheduleCard(sch))}
                  </AnimatePresence>
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* 7-Day Timetable Grid View (Default Desktop) */}
      <section
        aria-label="Tampilan timetable grid Senin hingga Minggu"
        className={cn(
          "bento-card p-5 overflow-x-auto thin-scrollbar",
          viewMode === "list" && "hidden",
          viewMode === "auto" && "hidden lg:block"
        )}
      >
        <div className="grid grid-cols-7 gap-3 min-w-[1060px]">
          {DAYS.map((day) => {
            const daySchedules = byDay.get(day.dow) ?? [];
            const isToday = day.dow === todayDow;
            const isWeekend = day.dow >= 6;

            return (
              <div key={day.dow} className="flex flex-col gap-2.5 min-w-0">
                <div
                  className={cn(
                    "flex items-center justify-between rounded-2xl px-3 py-2.5",
                    isToday
                      ? "bg-cobalt text-white shadow-sm shadow-cobalt/30"
                      : "bg-surface-recessed text-on-surface"
                  )}
                >
                  <span className="text-xs font-bold">{day.name}</span>
                  <span
                    className={cn(
                      "text-[10px] font-bold rounded-full px-1.5 py-0.5",
                      isToday
                        ? "bg-white/20 text-white"
                        : "bg-white text-on-surface-muted"
                    )}
                  >
                    {daySchedules.length}
                  </span>
                </div>

                {daySchedules.length === 0 ? (
                  <div
                    className={cn(
                      "flex-1 min-h-[200px] flex items-center justify-center p-3 text-center text-[11px] text-on-surface-muted",
                      isWeekend
                        ? "hatch-slot"
                        : "rounded-2xl bg-surface-recessed/70"
                    )}
                  >
                    {isWeekend ? "Akhir pekan" : "Kosong"}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <AnimatePresence mode="popLayout">
                      {daySchedules.map((sch) => renderScheduleCard(sch, true))}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <AnimatePresence>
        {modalOpen && (
          <ScheduleFormModal
            key={editingSchedule?.id ?? "new-schedule"}
            courses={courses}
            schedule={editingSchedule}
            defaultReminderMin={defaultReminderMin}
            onClose={() => {
              setModalOpen(false);
              setEditingSchedule(null);
            }}
            onSuccess={(msg) => showToast(msg, "success")}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
