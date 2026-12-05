"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  Filter,
  Video,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type {
  Assignment,
  Course,
  Schedule,
  Semester,
} from "@/types/database";
import { EASE_SURFACE, SPRING_TAB, SPRING_TACTILE } from "@/lib/motion";
import { sanitizeExternalUrl } from "@/lib/security/url";
import { cn } from "@/lib/utils";

interface TimelineHeroCardProps {
  activeSemester: Semester | null;
  courses: Course[];
  schedules: Schedule[];
  assignments: Assignment[];
  serverNowIso: string;
}

type FilterMode = "all" | "zoom" | "pending" | "completed";

interface TimelineDay {
  index: number;
  date: Date;
  isoDate: string;
  dayLabel: string;
  dateNum: number;
  dayOfWeek: number; // 1..7
  isWeekend: boolean;
  isToday: boolean;
}

interface TimelineBar {
  id: string;
  courseId: string;
  kind: "zoom" | "completed" | "pending";
  title: string;
  subtitle: string;
  startCol: number; // 0..13
  span: number; // 2..3
  href?: string | null;
  isExternal?: boolean;
}

interface MobileAgendaItem {
  id: string;
  kind: "zoom" | "completed" | "pending";
  courseShortCode: string;
  courseName: string;
  courseColor: string;
  title: string;
  subtitle: string;
  timeLabel: string;
  sortMinutes: number;
  href: string;
  isExternal: boolean;
}

const DAY_LABELS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const MONTH_NAMES_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function toYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function build14Days(nowIso: string): TimelineDay[] {
  const now = new Date(nowIso);
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const jsDay = todayLocal.getDay(); // 0=Sun..6=Sat
  const offsetToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = new Date(todayLocal);
  monday.setDate(todayLocal.getDate() + offsetToMonday);
  const todayYmd = toYmd(todayLocal);

  return Array.from({ length: 14 }, (_, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    const isoDate = toYmd(d);
    const dow = (idx % 7) + 1;
    return {
      index: idx,
      date: d,
      isoDate,
      dayLabel: DAY_LABELS[dow - 1],
      dateNum: d.getDate(),
      dayOfWeek: dow,
      isWeekend: dow === 6 || dow === 7,
      isToday: isoDate === todayYmd,
    };
  });
}

function formatShortTime(timeStr: string): string {
  return timeStr.slice(0, 5);
}

/** Pisahkan bar ke lane agar tidak saling tumpang tindih secara horizontal */
function packIntoLanes(bars: TimelineBar[]): TimelineBar[][] {
  const sorted = [...bars].sort((a, b) => a.startCol - b.startCol);
  const lanes: TimelineBar[][] = [];

  for (const bar of sorted) {
    let placed = false;
    for (const lane of lanes) {
      const last = lane[lane.length - 1];
      if (last.startCol + last.span <= bar.startCol) {
        lane.push(bar);
        placed = true;
        break;
      }
    }
    if (!placed) {
      lanes.push([bar]);
    }
  }
  return lanes.length > 0 ? lanes : [[]];
}

export function TimelineHeroCard({
  activeSemester,
  courses,
  schedules,
  assignments,
  serverNowIso,
}: TimelineHeroCardProps) {
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterMode, setFilterMode] = useState<FilterMode>("all");

  const days = useMemo(() => build14Days(serverNowIso), [serverNowIso]);
  const todayColIndex = useMemo(
    () => days.findIndex((d) => d.isToday),
    [days]
  );
  const defaultSelectedIso =
    days[todayColIndex]?.isoDate ?? days[0]?.isoDate ?? "";
  const [selectedDateIso, setSelectedDateIso] =
    useState<string>(defaultSelectedIso);
  const effectiveSelectedIso = days.some((d) => d.isoDate === selectedDateIso)
    ? selectedDateIso
    : defaultSelectedIso;

  const dateStripRef = useRef<HTMLDivElement | null>(null);
  const dateBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const hasCenteredDateRef = useRef(false);

  useEffect(() => {
    const strip = dateStripRef.current;
    const btn = dateBtnRefs.current[effectiveSelectedIso];
    if (!strip || !btn) return;
    const targetLeft = Math.max(
      0,
      btn.offsetLeft - strip.clientWidth / 2 + btn.clientWidth / 2
    );
    strip.scrollTo({
      left: targetLeft,
      behavior: hasCenteredDateRef.current ? "smooth" : "auto",
    });
    hasCenteredDateRef.current = true;
  }, [effectiveSelectedIso]);

  const monthYearLabel = useMemo(() => {
    const first = days[0]?.date ?? new Date(serverNowIso);
    const last = days[days.length - 1]?.date ?? first;
    if (first.getMonth() === last.getMonth()) {
      return `${MONTH_NAMES_ID[first.getMonth()]} ${first.getFullYear()}`;
    }
    return `${MONTH_NAMES_ID[first.getMonth()].slice(0, 3)} – ${
      MONTH_NAMES_ID[last.getMonth()].slice(0, 3)
    } ${last.getFullYear()}`;
  }, [days, serverNowIso]);

  const dayIndexByYmd = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of days) map.set(d.isoDate, d.index);
    return map;
  }, [days]);

  const rows = useMemo(() => {
    const visibleCourses = courses.slice(0, 5);

    return visibleCourses.map((course) => {
      const bars: TimelineBar[] = [];

      // Jadwal kuliah (tampil pada minggu 1 & minggu 2 jika cocok hari)
      const courseSchedules = schedules.filter((s) => s.course_id === course.id);
      for (const sch of courseSchedules) {
        if (filterMode !== "all" && filterMode !== "zoom") continue;
        const safeMeetingUrl = sanitizeExternalUrl(sch.meeting_url);
        for (const weekOffset of [0, 7]) {
          const col = weekOffset + (sch.day_of_week - 1);
          if (col >= 0 && col < 14) {
            const span = Math.min(2, 14 - col);
            bars.push({
              id: `sch-${sch.id}-w${weekOffset}`,
              courseId: course.id,
              kind: "zoom",
              title: `${course.short_code} • ${formatShortTime(sch.start_time)}`,
              subtitle: sch.room || (sch.mode === "online" ? "Zoom" : "Kelas"),
              startCol: col,
              span,
              href: safeMeetingUrl || "/schedule",
              isExternal: Boolean(safeMeetingUrl),
            });
          }
        }
      }

      // Tugas dalam rentang 14 hari
      const courseAssignments = assignments.filter(
        (a) => a.course_id === course.id
      );
      for (const asn of courseAssignments) {
        const dueDate = new Date(asn.due_at);
        const colIdx = dayIndexByYmd.get(toYmd(dueDate));
        if (colIdx === undefined) continue;

        const kind: "completed" | "pending" =
          asn.status === "submitted" ? "completed" : "pending";

        if (filterMode === "zoom") continue;
        if (filterMode === "completed" && kind !== "completed") continue;
        if (filterMode === "pending" && kind !== "pending") continue;

        const span = 3;
        const clampedStart = Math.max(0, Math.min(colIdx, 14 - span));
        const safeSubmissionLink = sanitizeExternalUrl(asn.submission_link);

        bars.push({
          id: `asn-${asn.id}`,
          courseId: course.id,
          kind,
          title: asn.title,
          subtitle: kind === "completed" ? "Selesai" : "Pending",
          startCol: clampedStart,
          span,
          href: safeSubmissionLink || "/assignments",
          isExternal: Boolean(safeSubmissionLink),
        });
      }

      return {
        course,
        lanes: packIntoLanes(bars),
      };
    });
  }, [courses, schedules, assignments, dayIndexByYmd, filterMode]);

  const filterChips: { key: FilterMode; label: string }[] = [
    { key: "all", label: "Semua" },
    { key: "zoom", label: "Zoom" },
    { key: "pending", label: "Pending" },
    { key: "completed", label: "Selesai" },
  ];

  // Agenda khusus tampilan mobile per tanggal pada rentang 14 hari
  const mobileAgendaByDate = useMemo(() => {
    const map = new Map<string, MobileAgendaItem[]>();
    for (const d of days) map.set(d.isoDate, []);

    const courseById = new Map<string, Course>();
    for (const c of courses) courseById.set(c.id, c);

    for (const sch of schedules) {
      if (filterMode !== "all" && filterMode !== "zoom") continue;
      const course = courseById.get(sch.course_id) ?? sch.course;
      const [startH, startM] = sch.start_time.split(":").map(Number);
      const sortMinutes = (startH || 0) * 60 + (startM || 0);
      const safeMeetingUrl = sanitizeExternalUrl(sch.meeting_url);

      for (const weekOffset of [0, 7]) {
        const day = days[weekOffset + (sch.day_of_week - 1)];
        if (!day) continue;
        map.get(day.isoDate)?.push({
          id: `m-sch-${sch.id}-w${weekOffset}`,
          kind: "zoom",
          courseShortCode: course?.short_code ?? "MK",
          courseName: course?.name ?? "Jadwal Kuliah",
          courseColor: course?.color_hex ?? "#2563EB",
          title: course?.name ?? "Jadwal Kuliah",
          subtitle:
            sch.room ||
            (sch.mode === "online"
              ? "Kelas Online"
              : sch.mode === "hybrid"
              ? "Hybrid"
              : "Kelas Kampus"),
          timeLabel: `${formatShortTime(sch.start_time)} – ${formatShortTime(
            sch.end_time
          )}`,
          sortMinutes,
          href: safeMeetingUrl || "/schedule",
          isExternal: Boolean(safeMeetingUrl),
        });
      }
    }

    const pad = (n: number) => String(n).padStart(2, "0");
    for (const asn of assignments) {
      const dueDate = new Date(asn.due_at);
      const iso = toYmd(dueDate);
      const list = map.get(iso);
      if (!list) continue;

      const kind: "completed" | "pending" =
        asn.status === "submitted" ? "completed" : "pending";
      if (filterMode === "zoom") continue;
      if (filterMode === "completed" && kind !== "completed") continue;
      if (filterMode === "pending" && kind !== "pending") continue;

      const course = courseById.get(asn.course_id) ?? asn.course;
      const safeSubmissionLink = sanitizeExternalUrl(asn.submission_link);
      list.push({
        id: `m-asn-${asn.id}`,
        kind,
        courseShortCode: course?.short_code ?? "TUGAS",
        courseName: course?.name ?? "Tugas Kuliah",
        courseColor: course?.color_hex ?? "#2563EB",
        title: asn.title,
        subtitle: course?.name ?? "Tugas",
        timeLabel: `Deadline ${pad(dueDate.getHours())}:${pad(
          dueDate.getMinutes()
        )}`,
        sortMinutes: dueDate.getHours() * 60 + dueDate.getMinutes(),
        href: safeSubmissionLink || "/assignments",
        isExternal: Boolean(safeSubmissionLink),
      });
    }

    for (const list of map.values()) {
      list.sort((a, b) => a.sortMinutes - b.sortMinutes);
    }
    return map;
  }, [days, courses, schedules, assignments, filterMode]);

  const selectedDay =
    days.find((d) => d.isoDate === effectiveSelectedIso) ?? days[0];
  const selectedMobileItems =
    mobileAgendaByDate.get(effectiveSelectedIso) ?? [];

  const nearestDateIso = useMemo(() => {
    const startIdx = days.findIndex((d) => d.isoDate === effectiveSelectedIso);
    if (startIdx >= 0) {
      for (let i = startIdx + 1; i < days.length; i++) {
        if ((mobileAgendaByDate.get(days[i].isoDate)?.length ?? 0) > 0) {
          return days[i].isoDate;
        }
      }
    }
    for (const d of days) {
      if (
        d.isoDate !== effectiveSelectedIso &&
        (mobileAgendaByDate.get(d.isoDate)?.length ?? 0) > 0
      ) {
        return d.isoDate;
      }
    }
    return null;
  }, [days, effectiveSelectedIso, mobileAgendaByDate]);

  return (
    <section
      aria-label="Jadwal dan Timeline Kuliah 14 Hari"
      className="bento-card p-4 sm:p-5 lg:p-6 overflow-hidden"
    >
      {/* Mobile Native Timeline View (< lg) */}
      <div className="lg:hidden space-y-3.5">
        {/* Compact Header Row 1: Title + Lihat Semua */}
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-base font-bold tracking-tight text-on-surface">
            Jadwal &amp; Timeline
          </h1>
          <Link
            href="/schedule"
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary shrink-0 hover:underline"
          >
            <span>Lihat Semua</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Compact Header Row 2: Semester Pill + Filter Trigger */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex min-w-0 items-center rounded-full bg-cobalt-soft border border-sky-glass/45 px-2.5 py-1 text-[11px] font-semibold text-primary truncate">
            {activeSemester?.name ?? "Belum ada semester"}
          </span>

          <button
            type="button"
            onClick={() => setFilterOpen((prev) => !prev)}
            className={cn(
              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold cursor-pointer",
              filterOpen || filterMode !== "all"
                ? "floating-pill-active"
                : "floating-pill text-on-surface-muted"
            )}
          >
            <Filter className="h-3 w-3" />
            <span>
              {filterMode === "all"
                ? "Filter"
                : filterChips.find((f) => f.key === filterMode)?.label}
            </span>
          </button>
        </div>

        {/* Mobile Expandable Filter Pills */}
        <AnimatePresence initial={false}>
          {filterOpen && (
            <motion.div
              key="mobile-timeline-filter-bar"
              initial={{ opacity: 0, height: 0 }}
              animate={{
                opacity: 1,
                height: "auto",
                transition: { duration: 0.18, ease: EASE_SURFACE },
              }}
              exit={{
                opacity: 0,
                height: 0,
                transition: { duration: 0.14, ease: EASE_SURFACE },
              }}
              className="overflow-hidden"
            >
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {filterChips.map((chip) => {
                  const active = filterMode === chip.key;
                  return (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={() => setFilterMode(chip.key)}
                      className={cn(
                        "relative h-8 rounded-full px-3 text-[11px] font-semibold cursor-pointer transition-colors",
                        active
                          ? "text-on-surface"
                          : "floating-pill text-on-surface-muted"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="cidy-timeline-filter-mobile"
                          transition={SPRING_TAB}
                          className="absolute inset-0 rounded-full floating-pill-active"
                        />
                      )}
                      <span className="relative z-10">{chip.label}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {courses.length === 0 ? (
          <div className="rounded-2xl bg-surface-recessed p-6 text-center">
            <p className="text-sm font-semibold text-on-surface">
              Timeline masih kosong
            </p>
            <p className="text-xs text-on-surface-muted mt-1">
              Buat semester baru dan tambahkan mata kuliah untuk melihat agenda harian di sini.
            </p>
          </div>
        ) : (
          <>
            {/* Interactive 14-Day Swipeable Date Strip */}
            <div
              ref={dateStripRef}
              role="tablist"
              aria-label="Pilih tanggal agenda"
              className="flex items-center gap-1.5 overflow-x-auto scrollbar-none -mx-1 px-1 py-0.5 snap-x snap-mandatory"
            >
              {days.map((day) => {
                const isSelected = day.isoDate === effectiveSelectedIso;
                const dayItems = mobileAgendaByDate.get(day.isoDate) ?? [];
                const hasZoom = dayItems.some((i) => i.kind === "zoom");
                const hasPending = dayItems.some((i) => i.kind === "pending");
                const hasCompleted = dayItems.some(
                  (i) => i.kind === "completed"
                );

                return (
                  <motion.button
                    key={day.isoDate}
                    ref={(el) => {
                      dateBtnRefs.current[day.isoDate] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    whileTap={{ scale: 0.94 }}
                    transition={SPRING_TACTILE}
                    onClick={() => setSelectedDateIso(day.isoDate)}
                    className={cn(
                      "snap-start shrink-0 flex flex-col items-center justify-center w-12 py-2 rounded-2xl transition-colors cursor-pointer",
                      isSelected
                        ? "bg-[#3B82F6] text-white shadow-md shadow-cobalt/30"
                        : day.isToday
                        ? "bg-cobalt-soft text-primary border border-sky-glass/60"
                        : day.isWeekend
                        ? "bg-[#EFF2F7]/85 text-on-surface-muted/80"
                        : "bg-surface-recessed text-on-surface-muted"
                    )}
                  >
                    <span
                      className={cn(
                        "text-[10px] font-semibold leading-none",
                        isSelected ? "text-blue-100" : ""
                      )}
                    >
                      {day.dayLabel}
                    </span>
                    <span
                      className={cn(
                        "mt-1 text-sm font-bold leading-none",
                        isSelected
                          ? "text-white"
                          : day.isToday
                          ? "text-primary"
                          : "text-on-surface"
                      )}
                    >
                      {day.dateNum}
                    </span>
                    <span
                      aria-hidden="true"
                      className="mt-1.5 flex h-1.5 items-center justify-center gap-0.5"
                    >
                      {hasZoom && (
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            isSelected ? "bg-white" : "bg-[#7C3AED]"
                          )}
                        />
                      )}
                      {hasPending && (
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            isSelected ? "bg-amber-200" : "bg-[#3B82F6]"
                          )}
                        />
                      )}
                      {hasCompleted && (
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            isSelected ? "bg-emerald-200" : "bg-[#10B981]"
                          )}
                        />
                      )}
                    </span>
                  </motion.button>
                );
              })}
            </div>

            {/* Selected Date Label */}
            {selectedDay && (
              <div className="flex items-center justify-between text-[11px] font-semibold text-on-surface-muted px-0.5">
                <span>
                  {selectedDay.dayLabel}, {selectedDay.dateNum}{" "}
                  {MONTH_NAMES_ID[selectedDay.date.getMonth()]}
                  {selectedDay.isToday ? " • Hari Ini" : ""}
                </span>
                <span>
                  {selectedMobileItems.length > 0
                    ? `${selectedMobileItems.length} agenda`
                    : "Kosong"}
                </span>
              </div>
            )}

            {/* Daily Agenda List */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${effectiveSelectedIso}-${filterMode}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: EASE_SURFACE }}
              >
                {selectedMobileItems.length === 0 ? (
                  <div className="rounded-[18px] bg-surface-recessed px-4 py-5 text-center space-y-2.5">
                    <p className="text-xs font-semibold text-on-surface-muted">
                      Tidak ada jadwal di tanggal ini
                    </p>
                    {nearestDateIso ? (
                      <button
                        type="button"
                        onClick={() => setSelectedDateIso(nearestDateIso)}
                        className="inline-flex h-8 items-center gap-1 rounded-full floating-pill px-3.5 text-xs font-semibold text-primary cursor-pointer"
                      >
                        <span>Lihat jadwal terdekat</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    ) : filterMode !== "all" ? (
                      <button
                        type="button"
                        onClick={() => setFilterMode("all")}
                        className="inline-flex h-8 items-center gap-1 rounded-full floating-pill px-3.5 text-xs font-semibold text-primary cursor-pointer"
                      >
                        <span>Tampilkan semua agenda</span>
                      </button>
                    ) : (
                      <Link
                        href="/schedule"
                        className="inline-flex h-8 items-center gap-1 rounded-full floating-pill px-3.5 text-xs font-semibold text-primary"
                      >
                        <span>Lihat jadwal terdekat</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {selectedMobileItems.map((item) => {
                      const statusPill = (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-on-surface border border-slate-100 shadow-2xs">
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              item.kind === "zoom" && "bg-[#7C3AED]",
                              item.kind === "completed" && "bg-[#10B981]",
                              item.kind === "pending" && "bg-[#3B82F6]"
                            )}
                          />
                          <span>
                            {item.kind === "zoom"
                              ? "Zoom"
                              : item.kind === "completed"
                              ? "Selesai"
                              : "Pending"}
                          </span>
                        </span>
                      );

                      const cardInner = (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="inline-flex shrink-0 items-center justify-center rounded-lg px-2 py-0.5 text-[10px] font-bold text-white shadow-2xs"
                                style={{ backgroundColor: item.courseColor }}
                              >
                                {item.courseShortCode}
                              </span>
                              <span className="text-[11px] font-semibold text-on-surface-muted truncate">
                                {item.timeLabel}
                              </span>
                            </div>
                            {statusPill}
                          </div>

                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-on-surface leading-snug line-clamp-2">
                                {item.title}
                              </p>
                              <p className="mt-0.5 text-[11px] text-on-surface-muted truncate">
                                {item.subtitle}
                              </p>
                            </div>
                            <ArrowUpRight className="h-4 w-4 shrink-0 text-on-surface-muted mt-0.5" />
                          </div>
                        </div>
                      );

                      const cardClass = cn(
                        "block w-full rounded-[18px] p-3.5 border transition-colors",
                        item.kind === "zoom" &&
                          "bg-linear-to-r from-[#F5F3FF] to-[#FAF8FF] border-[#DDD6FE]/70",
                        item.kind === "completed" &&
                          "bg-linear-to-r from-[#ECFDF5] to-[#F5FDF9] border-[#A7F3D0]/70",
                        item.kind === "pending" &&
                          "bg-linear-to-r from-[#EFF6FF] to-[#F7FAFF] border-[#BFDBFE]/80"
                      );

                      return item.isExternal ? (
                        <a
                          key={item.id}
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={cardClass}
                        >
                          {cardInner}
                        </a>
                      ) : (
                        <Link
                          key={item.id}
                          href={item.href}
                          className={cardClass}
                        >
                          {cardInner}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </>
        )}
      </div>

      {/* Desktop 14-Day Timeline Matrix (lg+ — 100% preserved) */}
      <div className="hidden lg:block">
      {/* Card Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-on-surface">
            Jadwal &amp; Timeline Kuliah
          </h1>
          <span className="inline-flex items-center rounded-full bg-cobalt-soft border border-sky-glass/45 px-3 py-1 text-xs font-semibold text-primary">
            {activeSemester?.name ?? "Belum ada semester"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-surface-recessed px-3.5 text-xs font-semibold text-on-surface">
            <Calendar className="h-3.5 w-3.5 text-primary" />
            <span>{monthYearLabel}</span>
          </span>

          <button
            type="button"
            onClick={() => setFilterOpen((prev) => !prev)}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold cursor-pointer",
              filterOpen || filterMode !== "all"
                ? "floating-pill-active"
                : "floating-pill text-on-surface-muted"
            )}
          >
            <Filter className="h-3.5 w-3.5" />
            <span>
              Filter{filterMode !== "all" ? `: ${filterChips.find((f) => f.key === filterMode)?.label}` : ""}
            </span>
          </button>

          <Link
            href="/schedule"
            className="inline-flex h-9 items-center gap-1 rounded-full floating-pill px-3.5 text-xs font-semibold text-primary"
          >
            <span>Lihat Semua</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Expandable Filter Pills */}
      <AnimatePresence initial={false}>
        {filterOpen && (
          <motion.div
            key="timeline-filter-bar"
            initial={{ opacity: 0, height: 0, marginBottom: 0 }}
            animate={{
              opacity: 1,
              height: "auto",
              marginBottom: 16,
              transition: { duration: 0.18, ease: EASE_SURFACE },
            }}
            exit={{
              opacity: 0,
              height: 0,
              marginBottom: 0,
              transition: { duration: 0.14, ease: EASE_SURFACE },
            }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap items-center gap-2 py-0.5">
              {filterChips.map((chip) => {
                const active = filterMode === chip.key;
                return (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => setFilterMode(chip.key)}
                    className={cn(
                      "relative h-8 rounded-full px-3.5 text-xs font-semibold cursor-pointer transition-colors",
                      active
                        ? "text-on-surface"
                        : "floating-pill text-on-surface-muted"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="cidy-timeline-filter"
                        transition={SPRING_TAB}
                        className="absolute inset-0 rounded-full floating-pill-active"
                      />
                    )}
                    <span className="relative z-10">{chip.label}</span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 14-Day Timeline Matrix (NO divide-y horizontal lines!) */}
      {courses.length === 0 ? (
        <div className="rounded-2xl bg-surface-recessed p-8 text-center">
          <p className="text-sm font-semibold text-on-surface">
            Timeline 14 hari masih kosong
          </p>
          <p className="text-xs text-on-surface-muted mt-1">
            Buat semester baru dan tambahkan mata kuliah beserta jadwal Zoom untuk melihat matriks timeline mingguan.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto thin-scrollbar pb-2 -mx-1 px-1">
          <div className="min-w-[960px]">
            {/* Stacked Vertical Date Headers */}
            <div className="grid grid-cols-[164px_1fr] items-end gap-3 mb-3">
              <div className="pl-1 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-on-surface-muted">
                Mata Kuliah
              </div>
              <div className="grid grid-cols-14 gap-1.5">
                {days.map((day) => (
                  <div
                    key={day.isoDate}
                    className="flex flex-col items-center justify-center"
                  >
                    <div
                      className={cn(
                        "flex flex-col items-center justify-center w-11 py-1.5 rounded-2xl transition",
                        day.isToday
                          ? "bg-[#3B82F6] text-white shadow-md shadow-cobalt/30"
                          : day.isWeekend
                          ? "text-on-surface-muted/70"
                          : "text-on-surface-muted"
                      )}
                    >
                      <span
                        className={cn(
                          "text-[10px] font-semibold leading-none",
                          day.isToday ? "text-blue-100" : ""
                        )}
                      >
                        {day.dayLabel}
                      </span>
                      <span
                        className={cn(
                          "mt-1 text-sm font-bold leading-none",
                          day.isToday ? "text-white" : "text-on-surface"
                        )}
                      >
                        {day.dateNum}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Matrix Body with Today Vertical Blue Dashed Line */}
            <div className="relative space-y-2.5">
              {/* Vertical dashed blue indicator line for Today */}
              {todayColIndex >= 0 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-[176px] right-0 z-10 grid grid-cols-14 gap-1.5"
                >
                  <div
                    style={{ gridColumnStart: todayColIndex + 1 }}
                    className="flex justify-center"
                  >
                    <div className="h-full border-l-2 border-dashed border-[#3B82F6]/65" />
                  </div>
                </div>
              )}

              {rows.map(({ course, lanes }) => (
                <div
                  key={course.id}
                  className="grid grid-cols-[164px_1fr] items-stretch gap-3"
                >
                  {/* Course Row Label */}
                  <Link
                    href={`/courses/${course.id}`}
                    className="group flex items-center gap-2.5 rounded-2xl px-2 py-2 hover:bg-surface-recessed/80 transition min-w-0"
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[10px] font-bold text-white shadow-xs"
                      style={{ backgroundColor: course.color_hex }}
                    >
                      {course.short_code.slice(0, 3)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-on-surface truncate group-hover:text-primary transition">
                        {course.name}
                      </p>
                      <p className="text-[10px] text-on-surface-muted truncate">
                        {course.credits} SKS • {course.short_code}
                      </p>
                    </div>
                  </Link>

                  {/* 14-Day Track Lanes */}
                  <div className="space-y-1.5">
                    {lanes.map((lane, laneIdx) => (
                      <div key={laneIdx} className="relative h-12">
                        {/* Empty Slot Grid (Weekday recessed + Weekend diagonal hatch) */}
                        <div className="grid h-full grid-cols-14 gap-1.5">
                          {days.map((day) => (
                            <div
                              key={day.isoDate}
                              className={cn(
                                "h-full",
                                day.isWeekend
                                  ? "hatch-slot"
                                  : "rounded-xl bg-[#F5F7FA]"
                              )}
                            />
                          ))}
                        </div>

                        {/* Overlay Bars */}
                        <div className="pointer-events-none absolute inset-0 z-20 grid grid-cols-14 gap-1.5 items-center">
                          <AnimatePresence mode="popLayout">
                            {lane.map((bar) => {
                              const barStyle = {
                                gridColumn: `${bar.startCol + 1} / span ${bar.span}`,
                              };
                              const isPending = bar.kind === "pending";

                              const innerContent = (
                                <>
                                  <span className="flex items-center gap-1.5 min-w-0">
                                    {bar.kind === "zoom" && (
                                      <Video className="h-3.5 w-3.5 shrink-0 text-white/95" />
                                    )}
                                    {bar.kind === "completed" && (
                                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-white/95" />
                                    )}
                                    {bar.kind === "pending" && (
                                      <Clock className="h-3.5 w-3.5 shrink-0 text-primary" />
                                    )}
                                    <span
                                      className={cn(
                                        "text-[11px] font-semibold truncate",
                                        isPending
                                          ? "text-on-surface"
                                          : "text-white"
                                      )}
                                    >
                                      {bar.title}
                                    </span>
                                  </span>

                                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-on-surface shadow-xs">
                                    <span
                                      className={cn(
                                        "h-1.5 w-1.5 rounded-full",
                                        bar.kind === "zoom" && "bg-[#7C3AED]",
                                        bar.kind === "completed" &&
                                          "bg-[#10B981]",
                                        bar.kind === "pending" && "bg-[#3B82F6]"
                                      )}
                                    />
                                    <span>
                                      {bar.kind === "zoom"
                                        ? "Zoom"
                                        : bar.kind === "completed"
                                        ? "Selesai"
                                        : "Pending"}
                                    </span>
                                  </span>
                                </>
                              );

                              const barClassName = cn(
                                "pointer-events-auto flex h-10 w-full items-center justify-between gap-2 rounded-[14px] px-2.5",
                                bar.kind === "zoom" &&
                                  "bg-linear-to-r from-[#7C3AED] to-[#A78BFA] shadow-sm shadow-violet-500/20",
                                bar.kind === "completed" &&
                                  "bg-linear-to-r from-[#10B981] to-[#34D399] shadow-sm shadow-emerald-500/20",
                                isPending && "glass-pending-pill [transform:none]!"
                              );

                              return (
                                <motion.div
                                  key={bar.id}
                                  layout
                                  style={barStyle}
                                  initial={{
                                    opacity: 0,
                                    scale: 0.96,
                                    rotate: isPending ? -1.5 : 0,
                                  }}
                                  animate={{
                                    opacity: 1,
                                    scale: 1,
                                    rotate: isPending ? -1.5 : 0,
                                  }}
                                  exit={{ opacity: 0, scale: 0.94 }}
                                  whileHover={
                                    isPending
                                      ? { rotate: 0, scale: 1.02, y: -1 }
                                      : { y: -1.5 }
                                  }
                                  whileTap={
                                    isPending
                                      ? { rotate: 0, scale: 0.99 }
                                      : { scale: 0.98 }
                                  }
                                  transition={SPRING_TACTILE}
                                  className="pointer-events-auto"
                                >
                                  {bar.isExternal && bar.href ? (
                                    <a
                                      href={bar.href}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      title={`${bar.title} (${bar.subtitle})`}
                                      className={barClassName}
                                    >
                                      {innerContent}
                                    </a>
                                  ) : (
                                    <Link
                                      href={bar.href || "/assignments"}
                                      title={`${bar.title} (${bar.subtitle})`}
                                      className={barClassName}
                                    >
                                      {innerContent}
                                    </Link>
                                  )}
                                </motion.div>
                              );
                            })}
                          </AnimatePresence>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Subtle Legend */}
            <div className="mt-4 flex flex-wrap items-center gap-4 text-[11px] text-on-surface-muted pl-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-linear-to-r from-[#7C3AED] to-[#A78BFA]" />
                Kelas Zoom / Meet
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-linear-to-r from-[#10B981] to-[#34D399]" />
                Tugas Selesai
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-glass border border-white shadow-xs" />
                Tugas Pending (Frosted Glass)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-4 rounded-sm hatch-slot border border-slate-200" />
                Akhir Pekan
              </span>
            </div>
          </div>
        </div>
      )}
      </div>
    </section>
  );
}
