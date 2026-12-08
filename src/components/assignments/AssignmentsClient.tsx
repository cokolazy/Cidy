"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  FileText,
  Paperclip,
  Plus,
  Search,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { createClient } from "@/lib/supabase/client";
import { sanitizeExternalUrl } from "@/lib/security/url";
import type {
  Assignment,
  AssignmentStatus,
  Course,
  Semester,
} from "@/types/database";
import { useAppShellActions } from "@/components/layout/AppShell";
import { AssignmentDetailModal } from "@/components/assignments/AssignmentDetailModal";
import { EASE_SURFACE, SPRING_TAB, SPRING_TACTILE } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface AssignmentsClientProps {
  userId: string;
  activeSemester: Semester | null;
  courses: Course[];
  assignments: Assignment[];
  initialOpenId?: string;
  serverNowIso: string;
}

type StatusFilter = "all" | AssignmentStatus;

const STATUS_TABS: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "todo", label: "Belum Dikerjakan" },
  { key: "in_progress", label: "Sedang Dikerjakan" },
  { key: "submitted", label: "Selesai" },
];

function getUrgencyBadge(
  asn: Assignment,
  nowMs: number
): { label: string; className: string } {
  if (asn.status === "submitted") {
    return {
      label: "Selesai",
      className:
        "bg-linear-to-r from-[#10B981] to-[#34D399] text-white shadow-2xs",
    };
  }

  const diffHours = (new Date(asn.due_at).getTime() - nowMs) / 3600000;
  if (diffHours < 0) {
    return {
      label: "Terlewat",
      className: "bg-red-100 text-red-700 border border-red-200",
    };
  }
  if (diffHours <= 24) {
    return {
      label: `< 24 jam (${Math.max(1, Math.round(diffHours))}j)`,
      className: "bg-red-50 text-red-700 border border-red-200",
    };
  }
  if (diffHours <= 72) {
    return {
      label: `${Math.ceil(diffHours / 24)} hari lagi`,
      className: "bg-amber-50 text-amber-800 border border-amber-200",
    };
  }
  return {
    label: `${Math.ceil(diffHours / 24)} hari lagi`,
    className: "bg-cobalt-soft text-primary border border-sky-glass/50",
  };
}

export function AssignmentsClient({
  userId,
  activeSemester,
  courses,
  assignments,
  initialOpenId,
  serverNowIso,
}: AssignmentsClientProps) {
  const router = useRouter();
  const { showToast, openAddAssignmentModal } = useAppShellActions();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [courseFilter, setCourseFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    if (!initialOpenId) return null;
    return assignments.some((a) => a.id === initialOpenId)
      ? initialOpenId
      : null;
  });
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const nowMs = new Date(serverNowIso).getTime();

  const selectedAssignment = useMemo(
    () => assignments.find((a) => a.id === selectedId) ?? null,
    [assignments, selectedId]
  );

  const counts = useMemo(
    () => ({
      all: assignments.length,
      todo: assignments.filter((a) => a.status === "todo").length,
      in_progress: assignments.filter((a) => a.status === "in_progress").length,
      submitted: assignments.filter((a) => a.status === "submitted").length,
    }),
    [assignments]
  );

  const filteredAssignments = useMemo(() => {
    const q = query.trim().toLowerCase();

    return assignments
      .filter((a) => {
        if (statusFilter !== "all" && a.status !== statusFilter) return false;
        if (courseFilter !== "all" && a.course_id !== courseFilter) return false;
        if (q) {
          const hitTitle = a.title.toLowerCase().includes(q);
          const hitCourse =
            a.course?.name.toLowerCase().includes(q) ||
            a.course?.short_code.toLowerCase().includes(q);
          if (!hitTitle && !hitCourse) return false;
        }
        return true;
      })
      .sort((a, b) => {
        // Selesai di bawah saat tampilan "Semua", selain itu urut deadline terdekat
        if (statusFilter === "all") {
          const aDone = a.status === "submitted" ? 1 : 0;
          const bDone = b.status === "submitted" ? 1 : 0;
          if (aDone !== bDone) return aDone - bDone;
        }
        return new Date(a.due_at).getTime() - new Date(b.due_at).getTime();
      });
  }, [assignments, statusFilter, courseFilter, query]);

  async function handleQuickToggleSubmitted(asn: Assignment) {
    setTogglingId(asn.id);
    const nextStatus: AssignmentStatus =
      asn.status === "submitted" ? "in_progress" : "submitted";
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("assignments")
        .update({
          status: nextStatus,
          submitted_at:
            nextStatus === "submitted" ? new Date().toISOString() : null,
        })
        .eq("id", asn.id)
        .eq("user_id", userId);

      if (error) {
        showToast(`Gagal mengubah status: ${error.message}`, "error");
        return;
      }

      showToast(
        nextStatus === "submitted"
          ? `"${asn.title}" ditandai selesai.`
          : `"${asn.title}" dikembalikan ke sedang dikerjakan.`,
        "success"
      );
      router.refresh();
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="space-y-4 lg:space-y-5">
      {/* Header & Filter Bar Bento */}
      <section className="bento-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cobalt-soft text-primary">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold text-on-surface">
                  Tugas &amp; Pengumpulan LMS
                </h1>
                {activeSemester && (
                  <span className="rounded-full bg-cobalt-soft px-3 py-0.5 text-xs font-semibold text-primary">
                    {activeSemester.name}
                  </span>
                )}
              </div>
              <p className="text-xs text-on-surface-muted mt-0.5">
                {counts.todo + counts.in_progress} aktif • {counts.submitted} selesai • Diurutkan dari deadline terdekat.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openAddAssignmentModal()}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-white shadow-sm shadow-primary/25 hover:bg-blue-700 transition cursor-pointer self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Tugas</span>
          </button>
        </div>

        {/* Status Pills with shared layoutId */}
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={cn(
                  "relative inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold cursor-pointer transition-colors",
                  active
                    ? "text-on-surface"
                    : "floating-pill text-on-surface-muted"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="cidy-assignments-status"
                    transition={SPRING_TAB}
                    className="absolute inset-0 rounded-full floating-pill-active"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
                <span className="relative z-10 rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-on-surface">
                  {counts[tab.key]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Course Select + Search Input */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 min-w-0">
          <div className="sm:col-span-5 min-w-0">
            <select
              aria-label="Filter Mata Kuliah"
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              className="h-10 block w-full min-w-0 max-w-full box-border rounded-full border border-border-subtle bg-surface-recessed px-4 text-xs font-semibold text-on-surface outline-none focus:border-cobalt focus:bg-white"
            >
              <option value="all">Semua Mata Kuliah</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.short_code} — {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-7 relative min-w-0">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari judul tugas atau mata kuliah..."
              className="h-10 block w-full min-w-0 max-w-full box-border rounded-full border border-border-subtle bg-surface-recessed pl-10 pr-9 text-xs text-on-surface outline-none focus:border-cobalt focus:bg-white"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Bersihkan pencarian"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-muted hover:text-on-surface cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Assignments List */}
      {filteredAssignments.length === 0 ? (
        <div className="bento-card p-10 text-center space-y-2">
          <ClipboardCheck className="mx-auto h-7 w-7 text-on-surface-muted" />
          <p className="text-sm font-bold text-on-surface">
            Tidak ada tugas yang cocok
          </p>
          <p className="text-xs text-on-surface-muted">
            Ubah filter atau klik + Tambah Tugas untuk mencatat tugas baru.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence mode="popLayout">
            {filteredAssignments.map((asn) => {
              const urgency = getUrgencyBadge(asn, nowMs);
              const isDone = asn.status === "submitted";
              const accent = asn.course?.color_hex ?? "#2563EB";
              const dueFormatted = new Date(asn.due_at).toLocaleString(
                "id-ID",
                {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                }
              );

              return (
                <motion.article
                  key={asn.id}
                  layout
                  initial={{ opacity: 0, y: 8, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.2, ease: EASE_SURFACE }}
                  className="bento-card p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-sky-glass/80 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    {/* Quick Check Toggle with tactile scale-pop */}
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.88 }}
                      transition={SPRING_TACTILE}
                      disabled={togglingId === asn.id}
                      onClick={() => handleQuickToggleSubmitted(asn)}
                      title={
                        isDone
                          ? "Kembalikan ke sedang dikerjakan"
                          : "Tandai selesai / dikumpulkan"
                      }
                      className={cn(
                        "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer disabled:opacity-50",
                        isDone
                          ? "bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                          : "bg-surface-recessed text-on-surface-muted hover:bg-cobalt-soft hover:text-primary"
                      )}
                    >
                      <motion.span
                        key={isDone ? "done" : "pending"}
                        initial={{ scale: 0.75 }}
                        animate={{ scale: 1 }}
                        transition={SPRING_TACTILE}
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-4.5 w-4.5" />
                        ) : (
                          <Clock className="h-4.5 w-4.5" />
                        )}
                      </motion.span>
                    </motion.button>

                    {/* Main Clickable Content -> opens AssignmentDetailModal */}
                    <button
                      type="button"
                      onClick={() => setSelectedId(asn.id)}
                      className="min-w-0 flex-1 text-left cursor-pointer group"
                    >
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white"
                          style={{ backgroundColor: accent }}
                        >
                          {asn.course?.short_code ?? "MK"}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                            urgency.className
                          )}
                        >
                          {urgency.label}
                        </span>
                        <span className="rounded-full bg-surface-recessed px-2 py-0.5 text-[10px] font-semibold text-on-surface-muted">
                          Prioritas{" "}
                          {asn.priority === "high"
                            ? "Tinggi"
                            : asn.priority === "medium"
                            ? "Sedang"
                            : "Rendah"}
                        </span>
                      </div>

                      <h2
                        className={cn(
                          "text-sm sm:text-base font-bold leading-snug group-hover:text-primary transition",
                          isDone
                            ? "line-through text-on-surface-muted"
                            : "text-on-surface"
                        )}
                      >
                        {asn.title}
                      </h2>

                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-on-surface-muted">
                        <span>Deadline: {dueFormatted}</span>
                        {asn.question_file_url && (
                          <span className="inline-flex items-center gap-1 text-primary font-medium">
                            <Paperclip className="h-3 w-3" />
                            Ada File Soal
                          </span>
                        )}
                        {asn.submission_file_name && (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                            <FileText className="h-3 w-3" />
                            {asn.submission_file_name}
                          </span>
                        )}
                      </div>
                    </button>
                  </div>

                  {/* Right Quick Actions */}
                  <div className="flex items-center gap-2 shrink-0 pl-12 md:pl-0">
                    {(() => {
                      const safeSubmissionLink = sanitizeExternalUrl(
                        asn.submission_link
                      );
                      if (!safeSubmissionLink) return null;
                      return (
                        <motion.a
                          href={safeSubmissionLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          whileTap={{ scale: 0.96 }}
                          transition={SPRING_TACTILE}
                          className="inline-flex h-9 items-center gap-1.5 rounded-full floating-pill px-3.5 text-xs font-semibold text-primary"
                        >
                          <span>LMS</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </motion.a>
                      );
                    })()}
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      transition={SPRING_TACTILE}
                      onClick={() => setSelectedId(asn.id)}
                      className="inline-flex h-9 items-center rounded-full bg-cobalt-soft px-4 text-xs font-bold text-primary hover:bg-blue-100 transition-colors cursor-pointer"
                    >
                      Detail &amp; Kumpul
                    </motion.button>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <AnimatePresence>
        {selectedAssignment && (
          <AssignmentDetailModal
            key={selectedAssignment.id}
            userId={userId}
            assignment={selectedAssignment}
            courses={courses}
            onClose={() => setSelectedId(null)}
            onSuccess={(msg) => showToast(msg, "success")}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
