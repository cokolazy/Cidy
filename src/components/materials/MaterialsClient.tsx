"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckSquare,
  Download,
  Edit2,
  ExternalLink,
  Eye,
  FileText,
  FolderOpen,
  Link2,
  Plus,
  Search,
  Square,
  StickyNote,
  Trash2,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { createClient } from "@/lib/supabase/client";
import { sanitizeExternalUrl } from "@/lib/security/url";
import {
  createCidySignedUrl,
  deleteCidyFile,
  getFileKind,
} from "@/lib/supabase/storage";
import type { Course, Material, MaterialType, Semester } from "@/types/database";
import { useAppShellActions } from "@/components/layout/AppShell";
import { FilePreviewModal } from "@/components/modals/FilePreviewModal";
import { EASE_SURFACE, SPRING_TAB, SPRING_TACTILE } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface MaterialsClientProps {
  userId: string;
  activeSemester: Semester | null;
  courses: Course[];
  materials: Material[];
  initialCourseId?: string;
}

type TypeFilter = "all" | MaterialType;
type StatusFilter = "all" | "pending" | "completed";

const TYPE_TABS: { key: TypeFilter; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "file", label: "File" },
  { key: "link", label: "Link" },
  { key: "note", label: "Catatan" },
];

const STATUS_TABS: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "pending", label: "Belum Dipelajari" },
  { key: "completed", label: "Sudah Dipelajari" },
];

export function MaterialsClient({
  userId,
  activeSemester,
  courses,
  materials,
  initialCourseId,
}: MaterialsClientProps) {
  const router = useRouter();
  const { showToast, openAddMaterialModal } = useAppShellActions();

  const [courseFilter, setCourseFilter] = useState<string>(() => {
    if (initialCourseId && courses.some((c) => c.id === initialCourseId)) {
      return initialCourseId;
    }
    return "all";
  });
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expandedNoteId, setExpandedNoteId] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<{
    path: string;
    name: string;
  } | null>(null);

  const courseById = useMemo(() => {
    const map = new Map<string, Course>();
    for (const c of courses) map.set(c.id, c);
    return map;
  }, [courses]);

  const countByCourse = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of materials) {
      map.set(m.course_id, (map.get(m.course_id) ?? 0) + 1);
    }
    return map;
  }, [materials]);

  const completedCount = useMemo(
    () => materials.filter((m) => m.is_completed).length,
    [materials]
  );
  const progressPct =
    materials.length > 0
      ? Math.round((completedCount / materials.length) * 100)
      : 0;

  const filteredMaterials = useMemo(() => {
    const q = query.trim().toLowerCase();
    return materials
      .filter((m) => {
        if (courseFilter !== "all" && m.course_id !== courseFilter) {
          return false;
        }
        if (typeFilter !== "all" && m.type !== typeFilter) {
          return false;
        }
        if (statusFilter === "completed" && !m.is_completed) return false;
        if (statusFilter === "pending" && m.is_completed) return false;
        if (q) {
          const course = courseById.get(m.course_id);
          const hitTitle = m.title.toLowerCase().includes(q);
          const hitFile = m.file_name?.toLowerCase().includes(q) ?? false;
          const hitNote = m.content_md?.toLowerCase().includes(q) ?? false;
          const hitCourse =
            course?.name.toLowerCase().includes(q) ||
            course?.short_code.toLowerCase().includes(q);
          if (!hitTitle && !hitFile && !hitNote && !hitCourse) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.week_number !== b.week_number) {
          return a.week_number - b.week_number;
        }
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      });
  }, [materials, courseFilter, typeFilter, statusFilter, query, courseById]);

  async function handleToggleDone(mat: Material) {
    setBusyId(mat.id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("materials")
        .update({ is_completed: !mat.is_completed })
        .eq("id", mat.id)
        .eq("user_id", userId);

      if (error) {
        showToast("Gagal memperbarui status materi.", "error");
        return;
      }

      showToast(
        !mat.is_completed
          ? `"${mat.title}" ditandai sudah dipelajari.`
          : `"${mat.title}" dikembalikan ke belum dipelajari.`,
        "success"
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDownload(mat: Material) {
    if (!mat.file_url) return;
    try {
      const supabase = createClient();
      const url = await createCidySignedUrl(
        supabase,
        mat.file_url,
        3600,
        mat.file_name || mat.title
      );
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal mengunduh file.",
        "error"
      );
    }
  }

  async function handleDelete(mat: Material) {
    if (!window.confirm(`Hapus materi "${mat.title}"?`)) return;
    setBusyId(mat.id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("materials")
        .delete()
        .eq("id", mat.id)
        .eq("user_id", userId);

      if (error) {
        showToast("Gagal menghapus materi.", "error");
        return;
      }

      if (mat.file_url) {
        await deleteCidyFile(supabase, [mat.file_url]);
      }

      showToast(`Materi "${mat.title}" dihapus.`, "success");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4 lg:space-y-5">
      {/* Header & Filter Bar Bento */}
      <section className="bento-card p-4 sm:p-5 lg:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cobalt-soft text-primary">
              <FolderOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold text-on-surface">
                  Materi Kuliah
                </h1>
                {activeSemester && (
                  <span className="rounded-full bg-cobalt-soft px-3 py-0.5 text-xs font-semibold text-primary">
                    {activeSemester.name}
                  </span>
                )}
              </div>
              <p className="text-xs text-on-surface-muted mt-0.5">
                {completedCount}/{materials.length} sudah dipelajari ({progressPct}%) •{" "}
                {materials.length} total materi tersimpan.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              openAddMaterialModal(
                courseFilter !== "all" ? courseFilter : undefined
              )
            }
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-white shadow-sm shadow-primary/25 hover:bg-blue-700 transition cursor-pointer self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Materi</span>
          </button>
        </div>

        {/* Compact Progress Bar */}
        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-recessed">
          <motion.div
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.35, ease: EASE_SURFACE }}
            className="h-full rounded-full bg-linear-to-r from-[#2563EB] to-[#3B82F6]"
          />
        </div>

        {/* Filter Mata Kuliah Pills */}
        {courses.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none lg:flex-wrap -mx-1 px-1 py-0.5">
            <button
              type="button"
              onClick={() => setCourseFilter("all")}
              className={cn(
                "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold cursor-pointer transition-colors",
                courseFilter === "all"
                  ? "floating-pill-active"
                  : "floating-pill text-on-surface-muted"
              )}
            >
              <span>Semua Matkul</span>
              <span className="rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-on-surface">
                {materials.length}
              </span>
            </button>

            {courses.map((course) => {
              const active = courseFilter === course.id;
              const count = countByCourse.get(course.id) ?? 0;
              return (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => setCourseFilter(course.id)}
                  className={cn(
                    "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold cursor-pointer transition-colors",
                    active
                      ? "floating-pill-active"
                      : "floating-pill text-on-surface-muted"
                  )}
                >
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: course.color_hex }}
                  />
                  <span>{course.short_code}</span>
                  <span className="rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-on-surface">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Filter Tipe, Status & Search */}
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {TYPE_TABS.map((tab) => {
              const active = typeFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setTypeFilter(tab.key)}
                  className={cn(
                    "relative inline-flex h-9 items-center rounded-full px-3.5 text-xs font-semibold cursor-pointer transition-colors",
                    active
                      ? "text-on-surface"
                      : "floating-pill text-on-surface-muted"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="cidy-materials-type"
                      transition={SPRING_TAB}
                      className="absolute inset-0 rounded-full floating-pill-active"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={cn(
                    "relative inline-flex h-9 items-center rounded-full px-3 text-xs font-semibold cursor-pointer transition-colors",
                    active
                      ? "text-on-surface"
                      : "floating-pill text-on-surface-muted"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="cidy-materials-status"
                      transition={SPRING_TAB}
                      className="absolute inset-0 rounded-full floating-pill-active"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="relative flex-1 min-w-0 lg:min-w-[200px]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari judul materi, berkas, atau matkul..."
              className="h-9 block w-full min-w-0 max-w-full box-border rounded-full border border-border-subtle bg-surface-recessed pl-10 pr-9 text-xs text-on-surface outline-none focus:border-cobalt focus:bg-white"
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

      {/* Materials List */}
      {filteredMaterials.length === 0 ? (
        <div className="bento-card p-8 sm:p-10 text-center space-y-2.5">
          <FolderOpen className="mx-auto h-7 w-7 text-on-surface-muted" />
          <p className="text-sm font-bold text-on-surface">
            {materials.length === 0
              ? "Perpustakaan materi masih kosong"
              : "Tidak ada materi yang cocok"}
          </p>
          <p className="text-xs text-on-surface-muted max-w-md mx-auto">
            {materials.length === 0
              ? "Unggah slide PDF/PPTX, tautan rekaman/Drive, atau catatan belajar mandiri lewat tombol + Tambah Materi."
              : "Ubah filter mata kuliah, tipe, status, atau kata kunci pencarian."}
          </p>
          {materials.length === 0 && (
            <button
              type="button"
              onClick={() => openAddMaterialModal()}
              className="mt-1 inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-5 text-xs font-semibold text-white shadow-sm shadow-primary/25 hover:bg-blue-700 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Materi Pertama</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence mode="popLayout">
            {filteredMaterials.map((mat) => {
              const course = courseById.get(mat.course_id);
              const accent = course?.color_hex ?? "#2563EB";
              const fileKind = getFileKind(mat.file_name || mat.file_url);
              const canPreview =
                mat.type === "file" &&
                Boolean(mat.file_url) &&
                (fileKind === "pdf" || fileKind === "image");
              const safeExternalUrl =
                mat.type === "link"
                  ? sanitizeExternalUrl(mat.external_url)
                  : null;
              const isExpanded = expandedNoteId === mat.id;

              return (
                <motion.article
                  key={mat.id}
                  layout
                  initial={{ opacity: 0, y: 8, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.18, ease: EASE_SURFACE }}
                  className="bento-card p-4 sm:p-5 space-y-3 hover:border-sky-glass/80 transition-colors"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      {/* Checkbox Sudah Dipelajari */}
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.85 }}
                        transition={SPRING_TACTILE}
                        disabled={busyId === mat.id}
                        onClick={() => handleToggleDone(mat)}
                        aria-label={
                          mat.is_completed
                            ? `Tandai ${mat.title} belum dipelajari`
                            : `Tandai ${mat.title} sudah dipelajari`
                        }
                        title={
                          mat.is_completed
                            ? "Sudah dipelajari (klik untuk batal)"
                            : "Tandai sudah dipelajari"
                        }
                        className="mt-0.5 shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        <motion.span
                          key={mat.is_completed ? "done" : "todo"}
                          initial={{ scale: 0.78 }}
                          animate={{ scale: 1 }}
                          transition={SPRING_TACTILE}
                          className="block"
                        >
                          {mat.is_completed ? (
                            <CheckSquare className="h-5 w-5 text-emerald-start" />
                          ) : (
                            <Square className="h-5 w-5 text-on-surface-muted hover:text-primary" />
                          )}
                        </motion.span>
                      </motion.button>

                      <div className="min-w-0 flex-1">
                        {/* Badges Row */}
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <Link
                            href={`/courses/${mat.course_id}?tab=materials`}
                            className="rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white shadow-2xs hover:brightness-110 transition"
                            style={{ backgroundColor: accent }}
                          >
                            {course?.short_code ?? "MK"}
                          </Link>
                          <span className="rounded-full bg-cobalt-soft px-2.5 py-0.5 text-[10px] font-bold text-primary">
                            Pertemuan {mat.week_number}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-surface-recessed px-2 py-0.5 text-[10px] font-semibold text-on-surface-muted">
                            {mat.type === "file" && (
                              <>
                                <FileText className="h-2.5 w-2.5" />
                                <span>File</span>
                              </>
                            )}
                            {mat.type === "link" && (
                              <>
                                <Link2 className="h-2.5 w-2.5" />
                                <span>Link</span>
                              </>
                            )}
                            {mat.type === "note" && (
                              <>
                                <StickyNote className="h-2.5 w-2.5" />
                                <span>Catatan</span>
                              </>
                            )}
                          </span>
                        </div>

                        <h2
                          className={cn(
                            "text-sm sm:text-base font-bold leading-snug transition-colors",
                            mat.is_completed
                              ? "line-through text-on-surface-muted"
                              : "text-on-surface"
                          )}
                        >
                          {mat.title}
                        </h2>

                        <p className="mt-0.5 text-xs text-on-surface-muted truncate">
                          {course?.name ? `${course.name} • ` : ""}
                          {mat.type === "file" &&
                            (mat.file_name || "Berkas tersimpan")}
                          {mat.type === "link" &&
                            (mat.external_url || "Tautan eksternal")}
                          {mat.type === "note" &&
                            (mat.content_md?.slice(0, 80) || "Catatan mandiri")}
                        </p>
                      </div>
                    </div>

                    {/* Right Action Buttons */}
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0 pl-8 md:pl-0">
                      {mat.type === "file" && mat.file_url && (
                        <>
                          {canPreview && (
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.96 }}
                              transition={SPRING_TACTILE}
                              onClick={() =>
                                setPreviewFile({
                                  path: mat.file_url!,
                                  name: mat.file_name || mat.title,
                                })
                              }
                              className="inline-flex h-8 items-center gap-1 rounded-full bg-cobalt-soft px-3 text-[11px] font-bold text-primary hover:bg-blue-100 cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>Preview</span>
                            </motion.button>
                          )}
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.96 }}
                            transition={SPRING_TACTILE}
                            onClick={() => handleDownload(mat)}
                            className="inline-flex h-8 items-center gap-1 rounded-full floating-pill px-3 text-[11px] font-semibold text-on-surface cursor-pointer"
                          >
                            <Download className="h-3.5 w-3.5 text-primary" />
                            <span>Unduh</span>
                          </motion.button>
                        </>
                      )}

                      {mat.type === "link" && safeExternalUrl && (
                        <motion.a
                          href={safeExternalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          whileTap={{ scale: 0.96 }}
                          transition={SPRING_TACTILE}
                          className="inline-flex h-8 items-center gap-1 rounded-full bg-cobalt-soft px-3 text-[11px] font-bold text-primary hover:bg-blue-100"
                        >
                          <Link2 className="h-3.5 w-3.5" />
                          <span>Buka Tautan</span>
                          <ExternalLink className="h-3 w-3" />
                        </motion.a>
                      )}

                      {mat.type === "note" && mat.content_md && (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          transition={SPRING_TACTILE}
                          onClick={() =>
                            setExpandedNoteId(isExpanded ? null : mat.id)
                          }
                          className="inline-flex h-8 items-center gap-1 rounded-full floating-pill px-3 text-[11px] font-semibold text-on-surface cursor-pointer"
                        >
                          <span>{isExpanded ? "Tutup" : "Baca"}</span>
                        </motion.button>
                      )}

                      <button
                        type="button"
                        onClick={() => openAddMaterialModal(mat.course_id, mat)}
                        aria-label={`Edit materi ${mat.title}`}
                        title="Edit materi"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-recessed text-on-surface-muted hover:bg-cobalt-soft hover:text-primary transition cursor-pointer"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        disabled={busyId === mat.id}
                        onClick={() => handleDelete(mat)}
                        aria-label={`Hapus materi ${mat.title}`}
                        title="Hapus materi"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-recessed text-on-surface-muted hover:bg-red-50 hover:text-red-600 transition disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Note Content */}
                  <AnimatePresence initial={false}>
                    {mat.type === "note" && isExpanded && mat.content_md && (
                      <motion.div
                        key="note-body"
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
                        <div className="rounded-2xl bg-surface-recessed p-3.5 text-xs leading-relaxed text-on-surface whitespace-pre-wrap">
                          {mat.content_md}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <AnimatePresence>
        {previewFile && (
          <FilePreviewModal
            key={previewFile.path}
            path={previewFile.path}
            fileName={previewFile.name}
            onClose={() => setPreviewFile(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
