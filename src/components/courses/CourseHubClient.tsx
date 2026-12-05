"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  CheckSquare,
  ClipboardCheck,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Link2,
  Loader2,
  Mail,
  MapPin,
  Minus,
  Pin,
  Plus,
  Square,
  StickyNote,
  Trash2,
  Upload,
  User,
  Video,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { createClient } from "@/lib/supabase/client";
import { sanitizeExternalUrl } from "@/lib/security/url";
import {
  createCidySignedUrl,
  deleteCidyFile,
  getFileKind,
  uploadCidyFile,
  validateStorageFile,
} from "@/lib/supabase/storage";
import type {
  Assignment,
  Course,
  Material,
  MaterialType,
  QuickNote,
  Schedule,
} from "@/types/database";
import { useAppShellActions } from "@/components/layout/AppShell";
import { ScheduleFormModal } from "@/components/modals/ScheduleFormModal";
import { FilePreviewModal } from "@/components/modals/FilePreviewModal";
import { AssignmentDetailModal } from "@/components/assignments/AssignmentDetailModal";
import { AnimatedModal } from "@/components/motion/MotionPrimitives";
import {
  EASE_SURFACE,
  SPRING_TAB,
  SPRING_TACTILE,
  tabContentVariants,
} from "@/lib/motion";
import { cn } from "@/lib/utils";

type HubTab = "overview" | "materials" | "assignments" | "notes";

interface CourseHubClientProps {
  userId: string;
  course: Course;
  allActiveCourses: Course[];
  schedules: Schedule[];
  materials: Material[];
  assignments: Assignment[];
  notes: QuickNote[];
  initialTab?: string;
  defaultReminderMin: number;
  serverNowIso: string;
}

const DAY_NAMES = [
  "",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
  "Minggu",
];

function normalizeTab(t?: string): HubTab {
  if (t === "materials" || t === "assignments" || t === "notes") return t;
  return "overview";
}

function AddMaterialModal({
  userId,
  courseId,
  onClose,
  onSuccess,
}: {
  userId: string;
  courseId: string;
  onClose: () => void;
  onSuccess: (msg: string) => void;
}) {
  const router = useRouter();
  const [weekNumber, setWeekNumber] = useState(1);
  const [title, setTitle] = useState("");
  const [type, setType] = useState<MaterialType>("file");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [externalUrl, setExternalUrl] = useState("");
  const [contentMd, setContentMd] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    if (!title.trim()) {
      setErrorMsg("Judul materi wajib diisi.");
      return;
    }

    if (type === "file") {
      if (!selectedFile) {
        setErrorMsg("Pilih file PDF, PPTX, DOCX, atau Gambar (maks 15 MB).");
        return;
      }
      const err = validateStorageFile(selectedFile);
      if (err) {
        setErrorMsg(err);
        return;
      }
    }

    const cleanUrl = externalUrl.trim();
    const normalizedUrl =
      type === "link"
        ? sanitizeExternalUrl(cleanUrl, { autoHttps: true })
        : null;
    if (type === "link" && !normalizedUrl) {
      setErrorMsg("URL tautan harus berupa alamat http:// atau https:// yang valid.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      let fileUrl: string | null = null;
      let fileName: string | null = null;

      if (type === "file" && selectedFile) {
        const uploaded = await uploadCidyFile(
          supabase,
          userId,
          "materials",
          selectedFile
        );
        fileUrl = uploaded.path;
        fileName = uploaded.fileName;
      }

      const { error } = await supabase.from("materials").insert({
        user_id: userId,
        course_id: courseId,
        week_number: Math.max(1, Math.min(16, Number(weekNumber) || 1)),
        title: title.trim(),
        type,
        file_url: fileUrl,
        file_name: fileName,
        external_url: normalizedUrl,
        content_md: type === "note" ? contentMd.trim() || null : null,
        is_completed: false,
      });

      if (error) {
        if (fileUrl) await deleteCidyFile(supabase, [fileUrl]);
        setErrorMsg(`Gagal menyimpan materi: ${error.message}`);
        return;
      }

      onSuccess("Materi baru berhasil ditambahkan.");
      onClose();
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menambahkan materi."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <AnimatedModal
      onClose={onClose}
      ariaLabelledBy="add-material-title"
      panelClassName="max-w-lg max-h-[90vh] overflow-y-auto thin-scrollbar p-6"
    >
        <div className="flex items-center justify-between gap-2 mb-5">
          <div>
            <h2
              id="add-material-title"
              className="text-lg font-bold text-on-surface"
            >
              Tambah Materi Belajar
            </h2>
            <p className="text-xs text-on-surface-muted">
              Unggah slide/PDF (maks 15 MB), tautan video/Drive, atau catatan mandiri.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-recessed text-on-surface-muted hover:text-on-surface cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { value: "file", label: "Upload File" },
                { value: "link", label: "Link / Video" },
                { value: "note", label: "Catatan Teks" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setType(opt.value)}
                className={cn(
                  "h-10 rounded-full text-xs font-semibold cursor-pointer",
                  type === opt.value
                    ? "floating-pill-active"
                    : "floating-pill text-on-surface-muted"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="mat-week"
                className="block text-xs font-semibold text-on-surface mb-1"
              >
                Pertemuan Ke-
              </label>
              <select
                id="mat-week"
                value={weekNumber}
                onChange={(e) => setWeekNumber(Number(e.target.value))}
                className="h-11 w-full rounded-2xl border border-border-subtle bg-surface-recessed px-3 text-sm outline-none focus:border-cobalt focus:bg-white"
              >
                {Array.from({ length: 16 }, (_, i) => i + 1).map((w) => (
                  <option key={w} value={w}>
                    Pertemuan {w}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="mat-title"
                className="block text-xs font-semibold text-on-surface mb-1"
              >
                Judul Materi
              </label>
              <input
                id="mat-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Slide Bab 4 — Normalisasi Database"
                className="h-11 w-full rounded-2xl border border-border-subtle bg-surface-recessed px-3.5 text-sm outline-none focus:border-cobalt focus:bg-white"
              />
            </div>
          </div>

          {type === "file" && (
            <div className="rounded-2xl border border-dashed border-sky-glass bg-cobalt-soft/40 p-5 text-center space-y-2">
              <Upload className="mx-auto h-6 w-6 text-primary" />
              <p className="text-xs font-semibold text-on-surface">
                {selectedFile
                  ? `${selectedFile.name} (${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)`
                  : "Pilih berkas PDF, PPTX, DOCX, XLSX, ZIP, atau Gambar"}
              </p>
              <p className="text-[11px] text-on-surface-muted">
                Maksimal 15 MB • Disimpan privat di bucket cidy-files
              </p>
              <label className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white border border-border-subtle px-4 text-xs font-semibold text-primary shadow-2xs hover:bg-cobalt-soft cursor-pointer">
                <span>{selectedFile ? "Ganti File" : "Pilih File"}</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    setSelectedFile(f);
                    if (f && !title.trim()) {
                      setTitle(f.name.replace(/\.[^/.]+$/, ""));
                    }
                  }}
                />
              </label>
            </div>
          )}

          {type === "link" && (
            <div>
              <label
                htmlFor="mat-url"
                className="block text-xs font-semibold text-on-surface mb-1"
              >
                Tautan (YouTube, Google Drive, GitHub, Artikel)
              </label>
              <input
                id="mat-url"
                type="text"
                required
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://youtube.com/... atau https://drive.google.com/..."
                className="h-11 w-full rounded-2xl border border-border-subtle bg-surface-recessed px-3.5 text-sm outline-none focus:border-cobalt focus:bg-white"
              />
            </div>
          )}

          {type === "note" && (
            <div>
              <label
                htmlFor="mat-note"
                className="block text-xs font-semibold text-on-surface mb-1"
              >
                Ringkasan / Catatan Mandiri
              </label>
              <textarea
                id="mat-note"
                rows={5}
                value={contentMd}
                onChange={(e) => setContentMd(e.target.value)}
                placeholder="Tulis poin-poin penting, rumus, atau rangkuman pertemuan..."
                className="w-full rounded-2xl border border-border-subtle bg-surface-recessed p-3.5 text-sm outline-none focus:border-cobalt focus:bg-white resize-none"
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-full floating-pill px-4 text-xs font-semibold text-on-surface-muted cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span>Simpan Materi</span>
            </button>
          </div>
        </form>
    </AnimatedModal>
  );
}

function CourseNotesTab({
  userId,
  courseId,
  initialNotes,
}: {
  userId: string;
  courseId: string;
  initialNotes: QuickNote[];
}) {
  const router = useRouter();
  const { showToast } = useAppShellActions();

  const [notes, setNotes] = useState<QuickNote[]>(initialNotes);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialNotes[0]?.id ?? null
  );
  const active = notes.find((n) => n.id === selectedId) ?? notes[0] ?? null;

  const [title, setTitle] = useState(active?.title ?? "");
  const [content, setContent] = useState(active?.content ?? "");
  const [isPinned, setIsPinned] = useState(active?.is_pinned ?? false);
  const [saveState, setSaveState] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [creating, setCreating] = useState(false);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeIdRef = useRef<string | null>(active?.id ?? null);

  useEffect(() => {
    activeIdRef.current = active?.id ?? null;
  }, [active?.id]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const persist = useCallback(
    async (
      nextTitle: string,
      nextContent: string,
      nextPinned: boolean,
      targetId: string | null
    ) => {
      if (!targetId) return;
      setSaveState("saving");
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from("notes")
          .update({
            title: nextTitle.trim() || "Catatan Matkul",
            content: nextContent,
            is_pinned: nextPinned,
            updated_at: new Date().toISOString(),
          })
          .eq("id", targetId)
          .eq("user_id", userId)
          .select("*")
          .single();

        if (error || !data) {
          setSaveState("error");
          return;
        }

        const updated = data as QuickNote;
        setNotes((prev) =>
          prev
            .map((n) => (n.id === updated.id ? updated : n))
            .sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned))
        );
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    },
    [userId]
  );

  function scheduleSave(
    nextTitle: string,
    nextContent: string,
    nextPinned: boolean
  ) {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setSaveState("saving");
    const targetId = activeIdRef.current;
    debounceRef.current = setTimeout(() => {
      void persist(nextTitle, nextContent, nextPinned, targetId);
    }, 600);
  }

  function handleSelect(note: QuickNote) {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setSelectedId(note.id);
    activeIdRef.current = note.id;
    setTitle(note.title);
    setContent(note.content);
    setIsPinned(note.is_pinned);
    setSaveState("idle");
  }

  async function handleAddNote() {
    setCreating(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("notes")
        .insert({
          user_id: userId,
          course_id: courseId,
          title: `Catatan Pertemuan ${notes.length + 1}`,
          content: "",
          is_pinned: false,
          color_hex: "#EFF6FF",
          updated_at: new Date().toISOString(),
        })
        .select("*")
        .single();

      if (error || !data) {
        showToast("Gagal membuat catatan baru.", "error");
        return;
      }

      const created = data as QuickNote;
      setNotes((prev) => [created, ...prev]);
      handleSelect(created);
      showToast("Catatan baru ditambahkan.", "success");
      router.refresh();
    } finally {
      setCreating(false);
    }
  }

  async function handleDeleteNote(note: QuickNote) {
    if (!window.confirm(`Hapus catatan "${note.title}"?`)) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);

    const supabase = createClient();
    const { error } = await supabase
      .from("notes")
      .delete()
      .eq("id", note.id)
      .eq("user_id", userId);

    if (error) {
      showToast(`Gagal menghapus catatan: ${error.message}`, "error");
      return;
    }

    const remaining = notes.filter((n) => n.id !== note.id);
    setNotes(remaining);
    if (remaining[0]) {
      handleSelect(remaining[0]);
    } else {
      setSelectedId(null);
      activeIdRef.current = null;
      setTitle("");
      setContent("");
      setIsPinned(false);
    }
    showToast("Catatan dihapus.", "success");
    router.refresh();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left Note List */}
      <div className="lg:col-span-4 space-y-2.5">
        <button
          type="button"
          disabled={creating}
          onClick={handleAddNote}
          className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
        >
          {creating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          <span>Catatan Matkul Baru</span>
        </button>

        {notes.length === 0 ? (
          <div className="rounded-2xl bg-surface-recessed p-5 text-center text-xs text-on-surface-muted">
            Belum ada catatan khusus mata kuliah ini.
          </div>
        ) : (
          <div className="space-y-2">
            {notes.map((n) => {
              const isSelected = n.id === active?.id;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => handleSelect(n)}
                  className={cn(
                    "w-full text-left rounded-2xl p-3.5 transition cursor-pointer border",
                    isSelected
                      ? "bg-cobalt-soft/70 border-sky-glass shadow-2xs"
                      : "bg-surface-recessed border-transparent hover:bg-white"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-on-surface truncate">
                      {n.title}
                    </span>
                    {n.is_pinned && (
                      <Pin className="h-3.5 w-3.5 text-primary shrink-0" />
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-on-surface-muted line-clamp-2">
                    {n.content || "Catatan kosong..."}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Editor */}
      <div className="lg:col-span-8">
        {!active ? (
          <div className="rounded-2xl bg-surface-recessed p-10 text-center space-y-2">
            <StickyNote className="mx-auto h-7 w-7 text-on-surface-muted" />
            <p className="text-sm font-semibold text-on-surface">
              Pilih atau buat catatan baru
            </p>
            <p className="text-xs text-on-surface-muted">
              Semua perubahan tersimpan otomatis ke Supabase.
            </p>
          </div>
        ) : (
          <div className="rounded-[20px] bg-surface-recessed p-4 space-y-3 border border-border-subtle/70">
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  const next = e.target.value;
                  setTitle(next);
                  scheduleSave(next, content, isPinned);
                }}
                placeholder="Judul catatan..."
                className="flex-1 bg-transparent text-sm font-bold text-on-surface outline-none"
              />
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const nextPin = !isPinned;
                    setIsPinned(nextPin);
                    if (debounceRef.current) clearTimeout(debounceRef.current);
                    void persist(title, content, nextPin, active.id);
                  }}
                  title={isPinned ? "Lepas pin" : "Pin catatan"}
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full shadow-2xs cursor-pointer",
                    isPinned
                      ? "bg-cobalt-soft text-primary"
                      : "bg-white text-on-surface-muted hover:text-primary"
                  )}
                >
                  <Pin className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteNote(active)}
                  title="Hapus catatan"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-on-surface-muted hover:bg-red-50 hover:text-red-600 shadow-2xs cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <textarea
              rows={10}
              value={content}
              onChange={(e) => {
                const next = e.target.value;
                setContent(next);
                scheduleSave(title, next, isPinned);
              }}
              placeholder="Tulis catatan perkuliahan, rangkuman, atau pertanyaan untuk dosen..."
              className="w-full rounded-2xl bg-white p-3.5 text-sm leading-relaxed text-on-surface outline-none focus:ring-2 focus:ring-cobalt/15 resize-none"
            />

            <div className="flex items-center justify-between text-[11px] text-on-surface-muted">
              <span>Tertaut ke mata kuliah ini</span>
              <span className="inline-flex items-center gap-1 font-semibold">
                {saveState === "saving" && (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin text-primary" />
                    <span>Menyimpan...</span>
                  </>
                )}
                {saveState === "saved" && (
                  <>
                    <Check className="h-3 w-3 text-emerald-start" />
                    <span className="text-emerald-600">Tersimpan</span>
                  </>
                )}
                {saveState === "error" && (
                  <span className="text-red-600">Gagal menyimpan</span>
                )}
                {saveState === "idle" && <span>Auto-save aktif</span>}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function CourseHubClient({
  userId,
  course,
  allActiveCourses,
  schedules,
  materials,
  assignments,
  notes,
  initialTab,
  defaultReminderMin,
  serverNowIso,
}: CourseHubClientProps) {
  const router = useRouter();
  const { showToast, openAddAssignmentModal } = useAppShellActions();

  const [activeTab, setActiveTab] = useState<HubTab>(() =>
    normalizeTab(initialTab)
  );
  const [attendanceBusy, setAttendanceBusy] = useState(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [materialModalOpen, setMaterialModalOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState<{
    path: string;
    name: string;
  } | null>(null);
  const [expandedNoteMaterialId, setExpandedNoteMaterialId] = useState<
    string | null
  >(null);
  const [selectedAssignment, setSelectedAssignment] =
    useState<Assignment | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyMaterialId, setBusyMaterialId] = useState<string | null>(null);

  const completedMaterials = materials.filter((m) => m.is_completed).length;
  const matPct =
    materials.length > 0
      ? Math.round((completedMaterials / materials.length) * 100)
      : 0;
  const attendancePct =
    course.total_meetings > 0
      ? Math.min(
          100,
          Math.round((course.attended_meetings / course.total_meetings) * 100)
        )
      : 0;

  const materialsByWeek = useMemo(() => {
    const grouped = new Map<number, Material[]>();
    for (const mat of materials) {
      const list = grouped.get(mat.week_number) ?? [];
      list.push(mat);
      grouped.set(mat.week_number, list);
    }
    return Array.from(grouped.entries()).sort((a, b) => a[0] - b[0]);
  }, [materials]);

  const upcomingAssignments = useMemo(() => {
    return assignments
      .filter((a) => a.status !== "submitted")
      .sort(
        (a, b) => new Date(a.due_at).getTime() - new Date(b.due_at).getTime()
      );
  }, [assignments]);

  async function handleAttendanceStep(delta: -1 | 1) {
    const nextVal = Math.max(
      0,
      Math.min(course.total_meetings, course.attended_meetings + delta)
    );
    if (nextVal === course.attended_meetings) return;

    setAttendanceBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("courses")
        .update({ attended_meetings: nextVal })
        .eq("id", course.id)
        .eq("user_id", userId);

      if (error) {
        showToast(`Gagal mengubah kehadiran: ${error.message}`, "error");
        return;
      }
      router.refresh();
    } finally {
      setAttendanceBusy(false);
    }
  }

  async function handleToggleMaterialDone(mat: Material) {
    setBusyMaterialId(mat.id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("materials")
        .update({ is_completed: !mat.is_completed })
        .eq("id", mat.id)
        .eq("user_id", userId);

      if (error) {
        showToast(`Gagal memperbarui status materi: ${error.message}`, "error");
        return;
      }
      router.refresh();
    } finally {
      setBusyMaterialId(null);
    }
  }

  async function handleDownloadMaterial(mat: Material) {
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

  async function handleDeleteMaterial(mat: Material) {
    if (!window.confirm(`Hapus materi "${mat.title}"?`)) return;
    setBusyMaterialId(mat.id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("materials")
        .delete()
        .eq("id", mat.id)
        .eq("user_id", userId);

      if (error) {
        showToast(`Gagal menghapus materi: ${error.message}`, "error");
        return;
      }

      if (mat.file_url) {
        await deleteCidyFile(supabase, [mat.file_url]);
      }

      showToast("Materi dihapus.", "success");
      router.refresh();
    } finally {
      setBusyMaterialId(null);
    }
  }

  async function handleCopyMeeting(sch: Schedule) {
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
      showToast("Gagal menyalin.", "error");
    }
  }

  const nowMs = new Date(serverNowIso).getTime();

  const tabs: { key: HubTab; label: string; count?: number }[] = [
    { key: "overview", label: "Ringkasan & Jadwal", count: schedules.length },
    {
      key: "materials",
      label: "Materi Belajar Mandiri",
      count: materials.length,
    },
    { key: "assignments", label: "Tugas Matkul", count: assignments.length },
    { key: "notes", label: "Catatan Matkul", count: notes.length },
  ];

  return (
    <div className="space-y-4 lg:space-y-5">
      {/* Header Detail Matkul */}
      <section className="bento-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <span
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-sm font-bold text-white shadow-sm"
              style={{ backgroundColor: course.color_hex }}
            >
              {course.short_code.slice(0, 4)}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-on-surface">
                  {course.name}
                </h1>
                <span className="rounded-full bg-surface-recessed px-2.5 py-0.5 text-xs font-bold text-on-surface-muted">
                  {course.code ? `${course.code} • ` : ""}
                  {course.credits} SKS
                </span>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-on-surface-muted">
                <span className="inline-flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" />
                  <span>{course.lecturer || "Dosen belum diatur"}</span>
                </span>
                {course.lecturer_contact && (
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" />
                    <span>{course.lecturer_contact}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <Link
            href="/courses"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full floating-pill px-4 text-xs font-semibold text-on-surface self-start"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Semua Matkul</span>
          </Link>
        </div>

        {/* Material Progress + Attendance Control */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-center">
          <div className="md:col-span-7 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-on-surface-muted">
                Progress Materi Belajar
              </span>
              <span className="text-on-surface">
                {completedMaterials}/{materials.length} selesai ({matPct}%)
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-surface-recessed">
              <motion.div
                initial={false}
                animate={{ width: `${matPct}%` }}
                transition={{ duration: 0.35, ease: EASE_SURFACE }}
                className="h-full rounded-full"
                style={{ backgroundColor: course.color_hex }}
              />
            </div>
          </div>

          <div className="md:col-span-5 rounded-2xl bg-surface-recessed px-4 py-2.5 space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold text-on-surface-muted">
                  Kehadiran
                </p>
                <p className="text-sm font-bold text-on-surface">
                  {course.attended_meetings}/{course.total_meetings} sesi{" "}
                  <span
                    className={cn(
                      "text-xs",
                      attendancePct < 65
                        ? "text-red-600"
                        : attendancePct < 75
                        ? "text-amber-600"
                        : "text-emerald-600"
                    )}
                  >
                    ({attendancePct}%)
                  </span>
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  transition={SPRING_TACTILE}
                  disabled={attendanceBusy || course.attended_meetings <= 0}
                  onClick={() => handleAttendanceStep(-1)}
                  aria-label="Kurangi kehadiran"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-on-surface shadow-2xs hover:bg-cobalt-soft disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  transition={SPRING_TACTILE}
                  disabled={
                    attendanceBusy ||
                    course.attended_meetings >= course.total_meetings
                  }
                  onClick={() => handleAttendanceStep(1)}
                  aria-label="Tambah kehadiran"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white shadow-xs hover:bg-blue-700 disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </motion.button>
              </div>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white">
              <motion.div
                initial={false}
                animate={{ width: `${attendancePct}%` }}
                transition={{ duration: 0.35, ease: EASE_SURFACE }}
                className={cn(
                  "h-full rounded-full",
                  attendancePct < 65
                    ? "bg-red-500"
                    : attendancePct < 75
                    ? "bg-amber-500"
                    : "bg-emerald-start"
                )}
              />
            </div>
          </div>
        </div>

        {/* 4 Floating Pill Tabs with shared layoutId */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {tabs.map((t) => {
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key)}
                className={cn(
                  "relative inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs font-semibold cursor-pointer transition-colors",
                  active
                    ? "text-on-surface"
                    : "floating-pill text-on-surface-muted"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="cidy-course-hub-tab"
                    transition={SPRING_TAB}
                    className="absolute inset-0 rounded-full floating-pill-active"
                  />
                )}
                <span className="relative z-10">{t.label}</span>
                <span className="relative z-10 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-bold text-on-surface">
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          variants={tabContentVariants}
          initial="initial"
          animate="animate"
          exit="exit"
        >

      {/* TAB 1: Ringkasan & Jadwal */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5">
          <div className="lg:col-span-6 bento-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-on-surface inline-flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" />
                <span>Jadwal Mata Kuliah</span>
              </h2>
              <button
                type="button"
                onClick={() => setScheduleModalOpen(true)}
                className="inline-flex h-9 items-center gap-1 rounded-full floating-pill px-3.5 text-xs font-semibold text-primary cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Jadwal Cepat</span>
              </button>
            </div>

            {schedules.length === 0 ? (
              <div className="rounded-2xl bg-surface-recessed p-6 text-center text-xs text-on-surface-muted">
                Belum ada jadwal untuk mata kuliah ini.
              </div>
            ) : (
              <div className="space-y-3">
                {schedules.map((sch) => (
                  <div
                    key={sch.id}
                    className="rounded-2xl bg-surface-recessed p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-on-surface shadow-2xs">
                        {DAY_NAMES[sch.day_of_week]} •{" "}
                        {sch.start_time.slice(0, 5)} – {sch.end_time.slice(0, 5)}
                      </span>
                      <span className="text-[11px] font-semibold uppercase text-on-surface-muted">
                        {sch.mode}
                      </span>
                    </div>

                    {sch.room && (
                      <p className="inline-flex items-center gap-1 text-xs text-on-surface-muted">
                        <MapPin className="h-3.5 w-3.5" />
                        <span>{sch.room}</span>
                      </p>
                    )}

                    {(sch.meeting_id || sch.meeting_passcode) && (
                      <p className="text-xs text-on-surface-muted">
                        {sch.meeting_id && <>ID: <strong>{sch.meeting_id}</strong> </>}
                        {sch.meeting_passcode && (
                          <>• Pass: <strong>{sch.meeting_passcode}</strong></>
                        )}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {(() => {
                        const safeMeetingUrl = sanitizeExternalUrl(
                          sch.meeting_url
                        );
                        if (!safeMeetingUrl) return null;
                        return (
                          <a
                            href={safeMeetingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-linear-to-r from-[#7C3AED] to-[#A78BFA] px-4 text-xs font-bold text-white shadow-xs"
                          >
                            <Video className="h-3.5 w-3.5" />
                            <span>Gabung Zoom</span>
                          </a>
                        );
                      })()}
                      {(sch.meeting_id || sch.meeting_passcode) && (
                        <button
                          type="button"
                          onClick={() => handleCopyMeeting(sch)}
                          className="inline-flex h-9 items-center gap-1 rounded-full floating-pill px-3.5 text-xs font-semibold text-on-surface cursor-pointer"
                        >
                          {copiedId === sch.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                              <span>Tersalin!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>Salin ID</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-6 bento-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-on-surface inline-flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4 text-primary" />
                <span>Tugas Terdekat Matkul Ini</span>
              </h2>
              <button
                type="button"
                onClick={() => openAddAssignmentModal(course.id)}
                className="inline-flex h-9 items-center gap-1 rounded-full floating-pill px-3.5 text-xs font-semibold text-primary cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Tugas</span>
              </button>
            </div>

            {upcomingAssignments.length === 0 ? (
              <div className="rounded-2xl bg-surface-recessed p-6 text-center text-xs text-on-surface-muted">
                Tidak ada tugas pending untuk mata kuliah ini.
              </div>
            ) : (
              <div className="space-y-2.5">
                {upcomingAssignments.slice(0, 5).map((asn) => {
                  const diffHours =
                    (new Date(asn.due_at).getTime() - nowMs) / 3600000;
                  return (
                    <button
                      key={asn.id}
                      type="button"
                      onClick={() => setSelectedAssignment(asn)}
                      className="w-full text-left flex items-center justify-between gap-3 rounded-2xl bg-surface-recessed p-3.5 hover:bg-cobalt-soft/60 transition cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-on-surface truncate">
                          {asn.title}
                        </p>
                        <p className="text-xs text-on-surface-muted mt-0.5">
                          Deadline{" "}
                          {new Date(asn.due_at).toLocaleString("id-ID", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold",
                          diffHours <= 24
                            ? "bg-red-50 text-red-700"
                            : diffHours <= 72
                            ? "bg-amber-50 text-amber-800"
                            : "bg-white text-on-surface-muted"
                        )}
                      >
                        {diffHours < 0
                          ? "Terlewat"
                          : diffHours <= 24
                          ? "< 24 jam"
                          : `${Math.ceil(diffHours / 24)} hari`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Materi Belajar Mandiri */}
      {activeTab === "materials" && (
        <section className="bento-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-on-surface inline-flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" />
                <span>Materi Belajar Mandiri (Pertemuan 1–16)</span>
              </h2>
              <p className="text-xs text-on-surface-muted mt-0.5">
                Centang &ldquo;Sudah Dipelajari&rdquo; untuk memperbarui progress mata kuliah secara real-time.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMaterialModalOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-white shadow-sm shadow-primary/25 hover:bg-blue-700 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Materi</span>
            </button>
          </div>

          {materialsByWeek.length === 0 ? (
            <div className="rounded-2xl bg-surface-recessed p-8 text-center space-y-2">
              <FileText className="mx-auto h-7 w-7 text-on-surface-muted" />
              <p className="text-sm font-bold text-on-surface">
                Belum ada materi tersimpan
              </p>
              <p className="text-xs text-on-surface-muted">
                Unggah slide PDF/PPTX, tautkan video YouTube/Drive, atau tulis rangkuman mandiri.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {materialsByWeek.map(([week, items]) => (
                <div
                  key={week}
                  className="rounded-[20px] bg-surface-recessed/75 p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-primary shadow-2xs">
                      Pertemuan {week}
                    </span>
                    <span className="text-[11px] font-semibold text-on-surface-muted">
                      {items.filter((i) => i.is_completed).length}/{items.length}{" "}
                      dipelajari
                    </span>
                  </div>

                  <div className="space-y-2">
                    <AnimatePresence mode="popLayout">
                      {items.map((mat) => {
                        const fileKind = getFileKind(
                          mat.file_name || mat.file_url
                        );
                        const canPreview =
                          mat.type === "file" &&
                          Boolean(mat.file_url) &&
                          (fileKind === "pdf" || fileKind === "image");
                        const isExpanded = expandedNoteMaterialId === mat.id;

                        return (
                          <motion.div
                            key={mat.id}
                            layout
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.96 }}
                            transition={{ duration: 0.18, ease: EASE_SURFACE }}
                            className="rounded-2xl bg-white p-3.5 border border-slate-100 shadow-2xs space-y-2.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.85 }}
                                  transition={SPRING_TACTILE}
                                  disabled={busyMaterialId === mat.id}
                                  onClick={() => handleToggleMaterialDone(mat)}
                                  title={
                                    mat.is_completed
                                      ? "Tandai belum dipelajari"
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
                                      <CheckSquare className="h-4.5 w-4.5 text-emerald-start" />
                                    ) : (
                                      <Square className="h-4.5 w-4.5 text-on-surface-muted hover:text-primary" />
                                    )}
                                  </motion.span>
                                </motion.button>

                                <div className="min-w-0">
                                  <p
                                    className={cn(
                                      "text-sm font-bold leading-snug transition-colors",
                                      mat.is_completed
                                        ? "line-through text-on-surface-muted"
                                        : "text-on-surface"
                                    )}
                                  >
                                    {mat.title}
                                  </p>
                                  <p className="text-[11px] text-on-surface-muted mt-0.5">
                                    {mat.type === "file" &&
                                      (mat.file_name || "Berkas tersimpan")}
                                    {mat.type === "link" &&
                                      (mat.external_url || "Tautan eksternal")}
                                    {mat.type === "note" && "Catatan mandiri"}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {mat.type === "file" && mat.file_url && (
                                  <>
                                    {canPreview && (
                                      <button
                                        type="button"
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
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleDownloadMaterial(mat)}
                                      className="inline-flex h-8 items-center gap-1 rounded-full floating-pill px-3 text-[11px] font-semibold text-on-surface cursor-pointer"
                                    >
                                      <Download className="h-3.5 w-3.5 text-primary" />
                                      <span>Unduh</span>
                                    </button>
                                  </>
                                )}

                                {mat.type === "link" &&
                                  (() => {
                                    const safeExtUrl = sanitizeExternalUrl(
                                      mat.external_url
                                    );
                                    if (!safeExtUrl) return null;
                                    return (
                                      <a
                                        href={safeExtUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex h-8 items-center gap-1 rounded-full bg-cobalt-soft px-3 text-[11px] font-bold text-primary hover:bg-blue-100"
                                      >
                                        <Link2 className="h-3.5 w-3.5" />
                                        <span>Buka Link</span>
                                        <ExternalLink className="h-3 w-3" />
                                      </a>
                                    );
                                  })()}

                                {mat.type === "note" && mat.content_md && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedNoteMaterialId(
                                        isExpanded ? null : mat.id
                                      )
                                    }
                                    className="inline-flex h-8 items-center gap-1 rounded-full floating-pill px-3 text-[11px] font-semibold text-on-surface cursor-pointer"
                                  >
                                    <span>{isExpanded ? "Tutup" : "Baca"}</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  disabled={busyMaterialId === mat.id}
                                  onClick={() => handleDeleteMaterial(mat)}
                                  aria-label={`Hapus materi ${mat.title}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-recessed text-on-surface-muted hover:bg-red-50 hover:text-red-600 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>

                            {mat.type === "note" && isExpanded && mat.content_md && (
                              <div className="rounded-xl bg-surface-recessed p-3 text-xs leading-relaxed text-on-surface whitespace-pre-wrap">
                                {mat.content_md}
                              </div>
                            )}
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: Tugas Matkul */}
      {activeTab === "assignments" && (
        <section className="bento-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-on-surface">
                Tugas {course.name}
              </h2>
              <p className="text-xs text-on-surface-muted">
                Klik tugas untuk membuka detail, upload arsip jawaban, dan submit LMS.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openAddAssignmentModal(course.id)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-white shadow-sm shadow-primary/25 hover:bg-blue-700 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Tugas</span>
            </button>
          </div>

          {assignments.length === 0 ? (
            <div className="rounded-2xl bg-surface-recessed p-8 text-center text-xs text-on-surface-muted">
              Belum ada tugas untuk mata kuliah ini.
            </div>
          ) : (
            <div className="space-y-2.5">
              {assignments.map((asn) => {
                const isDone = asn.status === "submitted";
                return (
                  <button
                    key={asn.id}
                    type="button"
                    onClick={() => setSelectedAssignment(asn)}
                    className="w-full text-left flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface-recessed px-4 py-3.5 hover:bg-cobalt-soft/60 transition cursor-pointer"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      {isDone ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-start shrink-0 mt-0.5" />
                      ) : (
                        <Clock className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-on-surface truncate">
                          {asn.title}
                        </p>
                        <p className="text-xs text-on-surface-muted mt-0.5">
                          Deadline{" "}
                          {new Date(asn.due_at).toLocaleString("id-ID", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                          {asn.submission_file_name &&
                            ` • Jawaban: ${asn.submission_file_name}`}
                        </p>
                      </div>
                    </div>

                    <span
                      className={cn(
                        "rounded-full px-3 py-1 text-[11px] font-bold shrink-0",
                        isDone
                          ? "bg-emerald-50 text-emerald-700"
                          : asn.status === "in_progress"
                          ? "bg-cobalt-soft text-primary"
                          : "bg-white text-on-surface-muted"
                      )}
                    >
                      {isDone
                        ? "Selesai"
                        : asn.status === "in_progress"
                        ? "Dikerjakan"
                        : "Belum Mulai"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: Catatan Matkul */}
      {activeTab === "notes" && (
        <section className="bento-card p-5 sm:p-6">
          <CourseNotesTab
            userId={userId}
            courseId={course.id}
            initialNotes={notes}
          />
        </section>
      )}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {scheduleModalOpen && (
          <ScheduleFormModal
            key="hub-schedule-modal"
            courses={allActiveCourses}
            defaultCourseId={course.id}
            defaultReminderMin={defaultReminderMin}
            onClose={() => setScheduleModalOpen(false)}
            onSuccess={(msg) => showToast(msg, "success")}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {materialModalOpen && (
          <AddMaterialModal
            key="hub-material-modal"
            userId={userId}
            courseId={course.id}
            onClose={() => setMaterialModalOpen(false)}
            onSuccess={(msg) => showToast(msg, "success")}
          />
        )}
      </AnimatePresence>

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

      <AnimatePresence>
        {selectedAssignment && (
          <AssignmentDetailModal
            key={selectedAssignment.id}
            userId={userId}
            assignment={selectedAssignment}
            courses={allActiveCourses}
            onClose={() => setSelectedAssignment(null)}
            onSuccess={(msg) => showToast(msg, "success")}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
