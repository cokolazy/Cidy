"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  Edit2,
  Loader2,
  Plus,
  Trash2,
  User,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { createClient } from "@/lib/supabase/client";
import { deleteCidyFile } from "@/lib/supabase/storage";
import type { Course, Semester } from "@/types/database";
import type { CourseProgress } from "@/lib/data/dashboard";
import { useAppShellActions } from "@/components/layout/AppShell";
import { AnimatedModal } from "@/components/motion/MotionPrimitives";
import { EASE_SURFACE, SPRING_TAB, SPRING_TACTILE } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface CoursesClientProps {
  userId: string;
  semesters: Semester[];
  activeSemester: Semester | null;
  allCourses: Course[];
  courseProgress: Record<string, CourseProgress>;
}

const COLOR_SWATCHES = [
  "#2563EB",
  "#7C3AED",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#EC4899",
  "#0EA5E9",
  "#475569",
];

function CourseFormModal({
  userId,
  semesterId,
  course,
  onClose,
  onSuccess,
}: {
  userId: string;
  semesterId: string;
  course: Course | null;
  onClose: () => void;
  onSuccess: (msg: string) => void;
}) {
  const router = useRouter();
  const isEdit = Boolean(course);

  const [name, setName] = useState(course?.name ?? "");
  const [code, setCode] = useState(course?.code ?? "");
  const [shortCode, setShortCode] = useState(course?.short_code ?? "");
  const [lecturer, setLecturer] = useState(course?.lecturer ?? "");
  const [lecturerContact, setLecturerContact] = useState(
    course?.lecturer_contact ?? ""
  );
  const [credits, setCredits] = useState(course?.credits ?? 3);
  const [colorHex, setColorHex] = useState(course?.color_hex ?? "#2563EB");
  const [totalMeetings, setTotalMeetings] = useState(
    course?.total_meetings ?? 14
  );
  const [attendedMeetings, setAttendedMeetings] = useState(
    course?.attended_meetings ?? 0
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMsg("Nama mata kuliah wajib diisi.");
      return;
    }

    const derivedShort = (
      shortCode.trim() ||
      trimmedName
        .split(/\s+/)
        .map((w) => w[0])
        .join("")
        .slice(0, 4)
    ).toUpperCase();

    const safeTotal = Math.max(1, Number(totalMeetings) || 14);
    const safeAttended = Math.max(0, Math.min(safeTotal, Number(attendedMeetings) || 0));

    setSaving(true);
    try {
      const supabase = createClient();
      const payload = {
        name: trimmedName,
        code: code.trim() || null,
        short_code: derivedShort.slice(0, 6) || "MK",
        lecturer: lecturer.trim() || null,
        lecturer_contact: lecturerContact.trim() || null,
        credits: Math.max(1, Number(credits) || 3),
        color_hex: colorHex,
        total_meetings: safeTotal,
        attended_meetings: safeAttended,
      };

      const { error } = isEdit && course
        ? await supabase
            .from("courses")
            .update(payload)
            .eq("id", course.id)
            .eq("user_id", userId)
        : await supabase.from("courses").insert({
            ...payload,
            user_id: userId,
            semester_id: semesterId,
            is_archived: false,
          });

      if (error) {
        setErrorMsg(`Gagal menyimpan mata kuliah: ${error.message}`);
        return;
      }

      onSuccess(
        isEdit
          ? `Mata kuliah "${trimmedName}" diperbarui.`
          : `Mata kuliah "${trimmedName}" ditambahkan.`
      );
      onClose();
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <AnimatedModal
      onClose={onClose}
      ariaLabelledBy="course-modal-title"
      panelClassName="max-w-lg max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-1.5rem)] lg:max-h-[90vh] flex flex-col overflow-hidden"
    >
        <div className="shrink-0 flex items-center justify-between gap-2 px-5 pt-5 pb-3.5 sm:px-6 sm:pt-6 border-b border-border-subtle/70">
          <div>
            <h2
              id="course-modal-title"
              className="text-lg font-bold text-on-surface"
            >
              {isEdit ? "Edit Mata Kuliah" : "Tambah Mata Kuliah"}
            </h2>
            <p className="text-xs text-on-surface-muted">
              Atur identitas matkul, dosen pengampu, SKS, dan target pertemuan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-recessed text-on-surface-muted hover:text-on-surface cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden thin-scrollbar px-5 py-4 sm:px-6 sm:py-5">
        {errorMsg && (
          <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 min-w-0 overflow-x-hidden">
          <div className="min-w-0">
            <label
              htmlFor="course-name"
              className="block text-xs font-semibold text-on-surface mb-1"
            >
              Nama Mata Kuliah
            </label>
            <input
              id="course-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Rekayasa Perangkat Lunak"
              className="h-11 block w-full min-w-0 max-w-full box-border rounded-2xl border border-border-subtle bg-surface-recessed px-3.5 text-sm outline-none focus:border-cobalt focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-2.5 min-w-0">
            <div className="min-w-0">
              <label
                htmlFor="course-short"
                className="block text-xs font-semibold text-on-surface mb-1"
              >
                Singkatan
              </label>
              <input
                id="course-short"
                type="text"
                maxLength={6}
                value={shortCode}
                onChange={(e) => setShortCode(e.target.value.toUpperCase())}
                placeholder="RPL"
                className="h-10 block w-full min-w-0 max-w-full box-border rounded-xl border border-border-subtle bg-surface-recessed px-2.5 sm:px-3 text-sm font-semibold uppercase outline-none focus:border-cobalt focus:bg-white"
              />
            </div>
            <div className="min-w-0">
              <label
                htmlFor="course-code"
                className="block text-xs font-semibold text-on-surface mb-1"
              >
                Kode MK
              </label>
              <input
                id="course-code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="IF301"
                className="h-10 block w-full min-w-0 max-w-full box-border rounded-xl border border-border-subtle bg-surface-recessed px-2.5 sm:px-3 text-sm outline-none focus:border-cobalt focus:bg-white"
              />
            </div>
            <div className="min-w-0">
              <label
                htmlFor="course-credits"
                className="block text-xs font-semibold text-on-surface mb-1"
              >
                SKS
              </label>
              <input
                id="course-credits"
                type="number"
                min={1}
                max={8}
                value={credits}
                onChange={(e) => setCredits(Number(e.target.value) || 1)}
                className="h-10 block w-full min-w-0 max-w-full box-border rounded-xl border border-border-subtle bg-surface-recessed px-2.5 sm:px-3 text-sm outline-none focus:border-cobalt focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="course-lecturer"
                className="block text-xs font-semibold text-on-surface mb-1"
              >
                Nama Dosen
              </label>
              <input
                id="course-lecturer"
                type="text"
                value={lecturer}
                onChange={(e) => setLecturer(e.target.value)}
                placeholder="Dr. Ardiansyah, M.Kom."
                className="h-10 w-full rounded-xl border border-border-subtle bg-surface-recessed px-3 text-sm outline-none focus:border-cobalt focus:bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="course-contact"
                className="block text-xs font-semibold text-on-surface mb-1"
              >
                Kontak Dosen (Email/WA)
              </label>
              <input
                id="course-contact"
                type="text"
                value={lecturerContact}
                onChange={(e) => setLecturerContact(e.target.value)}
                placeholder="dosen@kampus.ac.id"
                className="h-10 w-full rounded-xl border border-border-subtle bg-surface-recessed px-3 text-sm outline-none focus:border-cobalt focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 min-w-0">
            <div className="min-w-0">
              <label
                htmlFor="course-attended"
                className="block text-xs font-semibold text-on-surface mb-1"
              >
                Kehadiran Saat Ini
              </label>
              <input
                id="course-attended"
                type="number"
                min={0}
                max={32}
                value={attendedMeetings}
                onChange={(e) =>
                  setAttendedMeetings(Math.max(0, Number(e.target.value) || 0))
                }
                className="h-10 block w-full min-w-0 max-w-full box-border rounded-xl border border-border-subtle bg-surface-recessed px-3 text-sm outline-none focus:border-cobalt focus:bg-white"
              />
            </div>
            <div className="min-w-0">
              <label
                htmlFor="course-total"
                className="block text-xs font-semibold text-on-surface mb-1"
              >
                Total Pertemuan
              </label>
              <input
                id="course-total"
                type="number"
                min={1}
                max={32}
                value={totalMeetings}
                onChange={(e) =>
                  setTotalMeetings(Math.max(1, Number(e.target.value) || 14))
                }
                className="h-10 block w-full min-w-0 max-w-full box-border rounded-xl border border-border-subtle bg-surface-recessed px-3 text-sm outline-none focus:border-cobalt focus:bg-white"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-on-surface mb-1.5">
              Warna Aksen Matkul
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {COLOR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColorHex(hex)}
                  aria-label={`Pilih warna ${hex}`}
                  className={cn(
                    "h-8 w-8 rounded-full transition cursor-pointer",
                    colorHex === hex
                      ? "ring-2 ring-on-surface ring-offset-2 scale-105"
                      : "opacity-80 hover:opacity-100"
                  )}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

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
                <Check className="h-4 w-4" />
              )}
              <span>{isEdit ? "Simpan Perubahan" : "Simpan Matkul"}</span>
            </button>
          </div>
        </form>
        </div>
    </AnimatedModal>
  );
}

function SemesterManagerModal({
  userId,
  semesters,
  onClose,
  onSuccess,
}: {
  userId: string;
  semesters: Semester[];
  onClose: () => void;
  onSuccess: (msg: string) => void;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    const trimmed = name.trim();
    if (!trimmed) {
      setErrorMsg("Nama semester wajib diisi.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      await supabase
        .from("semesters")
        .update({ is_active: false })
        .eq("user_id", userId);

      const { error } = await supabase.from("semesters").insert({
        user_id: userId,
        name: trimmed,
        is_active: true,
        start_date: startDate || null,
        end_date: endDate || null,
      });

      if (error) {
        setErrorMsg(`Gagal membuat semester: ${error.message}`);
        return;
      }

      setName("");
      setStartDate("");
      setEndDate("");
      onSuccess(`Semester "${trimmed}" dibuat dan diaktifkan.`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleSetActive(sem: Semester) {
    setBusyId(sem.id);
    try {
      const supabase = createClient();
      await supabase
        .from("semesters")
        .update({ is_active: false })
        .eq("user_id", userId);
      await supabase
        .from("semesters")
        .update({ is_active: true })
        .eq("id", sem.id)
        .eq("user_id", userId);

      onSuccess(`Semester aktif diubah ke "${sem.name}".`);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(sem: Semester) {
    if (
      !window.confirm(
        `Hapus semester "${sem.name}" beserta seluruh mata kuliah, jadwal, dan tugas di dalamnya?`
      )
    ) {
      return;
    }

    setBusyId(sem.id);
    try {
      const supabase = createClient();

      // Kumpulkan seluruh path Storage milik semua matkul pada semester ini sebelum cascade delete
      const { data: semCourses } = await supabase
        .from("courses")
        .select("id")
        .eq("semester_id", sem.id)
        .eq("user_id", userId);

      const courseIds = (semCourses ?? []).map((c) => c.id);
      const orphanPaths: Array<string | null | undefined> = [];

      if (courseIds.length > 0) {
        const [matsRes, asnsRes] = await Promise.all([
          supabase
            .from("materials")
            .select("file_url")
            .in("course_id", courseIds)
            .eq("user_id", userId),
          supabase
            .from("assignments")
            .select("question_file_url, submission_file_url")
            .in("course_id", courseIds)
            .eq("user_id", userId),
        ]);

        for (const m of matsRes.data ?? []) {
          orphanPaths.push(m.file_url);
        }
        for (const a of asnsRes.data ?? []) {
          orphanPaths.push(a.question_file_url, a.submission_file_url);
        }
      }

      const { error } = await supabase
        .from("semesters")
        .delete()
        .eq("id", sem.id)
        .eq("user_id", userId);

      if (error) {
        setErrorMsg(`Gagal menghapus semester: ${error.message}`);
        return;
      }

      await deleteCidyFile(supabase, orphanPaths);
      onSuccess(`Semester "${sem.name}" beserta berkas terkait dihapus.`);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AnimatedModal
      onClose={onClose}
      ariaLabelledBy="semester-manager-title"
      panelClassName="max-w-lg max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-1.5rem)] lg:max-h-[90vh] flex flex-col overflow-hidden"
    >
        <div className="shrink-0 flex items-center justify-between gap-2 px-5 pt-5 pb-3.5 sm:px-6 sm:pt-6 border-b border-border-subtle/70">
          <div>
            <h2
              id="semester-manager-title"
              className="text-lg font-bold text-on-surface"
            >
              Kelola Semester
            </h2>
            <p className="text-xs text-on-surface-muted">
              Buat semester baru atau ganti semester aktif yang tampil di dashboard.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-recessed text-on-surface-muted hover:text-on-surface cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden thin-scrollbar px-5 py-4 sm:px-6 sm:py-5 space-y-5">
        {errorMsg && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {errorMsg}
          </div>
        )}

        <div className="space-y-2">
          {semesters.length === 0 ? (
            <p className="rounded-2xl bg-surface-recessed p-4 text-center text-xs text-on-surface-muted">
              Belum ada semester. Tambahkan semester pertama di bawah.
            </p>
          ) : (
            semesters.map((sem) => (
              <div
                key={sem.id}
                className="flex items-center justify-between gap-2 rounded-2xl bg-surface-recessed px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-on-surface truncate">
                      {sem.name}
                    </p>
                    {sem.is_active && (
                      <span className="rounded-full bg-cobalt-soft px-2 py-0.5 text-[10px] font-bold text-primary">
                        Aktif
                      </span>
                    )}
                  </div>
                  {(sem.start_date || sem.end_date) && (
                    <p className="text-[11px] text-on-surface-muted">
                      {sem.start_date ?? "?"} s.d. {sem.end_date ?? "?"}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {!sem.is_active && (
                    <button
                      type="button"
                      disabled={busyId === sem.id}
                      onClick={() => handleSetActive(sem)}
                      className="rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-primary shadow-2xs hover:bg-cobalt-soft cursor-pointer"
                    >
                      Aktifkan
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyId === sem.id}
                    onClick={() => handleDelete(sem)}
                    aria-label={`Hapus ${sem.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-on-surface-muted hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-border-subtle bg-white p-4 space-y-3 min-w-0 overflow-x-hidden"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-on-surface-muted">
            Buat Semester Baru
          </p>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Semester Ganjil 2027/2028"
            className="h-10 block w-full min-w-0 max-w-full box-border rounded-xl border border-border-subtle bg-surface-recessed px-3 text-sm outline-none focus:border-cobalt focus:bg-white"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 min-w-0">
            <div className="min-w-0 overflow-x-hidden">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                aria-label="Tanggal mulai semester"
                className="h-10 block w-full min-w-0 max-w-full box-border appearance-none rounded-xl border border-border-subtle bg-surface-recessed px-3 text-xs outline-none focus:border-cobalt focus:bg-white"
              />
            </div>
            <div className="min-w-0 overflow-x-hidden">
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                aria-label="Tanggal selesai semester"
                className="h-10 block w-full min-w-0 max-w-full box-border appearance-none rounded-xl border border-border-subtle bg-surface-recessed px-3 text-xs outline-none focus:border-cobalt focus:bg-white"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            <span>Buat &amp; Aktifkan Semester</span>
          </button>
        </form>
        </div>
    </AnimatedModal>
  );
}

export function CoursesClient({
  userId,
  semesters,
  activeSemester,
  allCourses,
  courseProgress,
}: CoursesClientProps) {
  const router = useRouter();
  const { showToast } = useAppShellActions();

  const [tab, setTab] = useState<"active" | "archived">("active");
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [semesterModalOpen, setSemesterModalOpen] = useState(false);
  const [busyCourseId, setBusyCourseId] = useState<string | null>(null);
  const [switchingSemester, setSwitchingSemester] = useState(false);

  const semesterCourses = useMemo(() => {
    if (!activeSemester) return allCourses;
    return allCourses.filter((c) => c.semester_id === activeSemester.id);
  }, [allCourses, activeSemester]);

  const activeList = useMemo(
    () => semesterCourses.filter((c) => !c.is_archived),
    [semesterCourses]
  );
  const archivedList = useMemo(
    () => semesterCourses.filter((c) => c.is_archived),
    [semesterCourses]
  );
  const visibleCourses = tab === "active" ? activeList : archivedList;

  async function handleQuickSwitchSemester(nextId: string) {
    if (!nextId || nextId === activeSemester?.id) return;
    setSwitchingSemester(true);
    try {
      const supabase = createClient();
      await supabase
        .from("semesters")
        .update({ is_active: false })
        .eq("user_id", userId);
      const { error } = await supabase
        .from("semesters")
        .update({ is_active: true })
        .eq("id", nextId)
        .eq("user_id", userId);

      if (error) {
        showToast(`Gagal mengganti semester: ${error.message}`, "error");
        return;
      }
      showToast("Semester aktif diperbarui.", "success");
      router.refresh();
    } finally {
      setSwitchingSemester(false);
    }
  }

  async function handleIncrementAttendance(course: Course) {
    if (course.attended_meetings >= course.total_meetings) {
      showToast("Kehadiran sudah mencapai target maksimal.", "info");
      return;
    }

    setBusyCourseId(course.id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("courses")
        .update({ attended_meetings: course.attended_meetings + 1 })
        .eq("id", course.id)
        .eq("user_id", userId);

      if (error) {
        showToast(`Gagal mencatat kehadiran: ${error.message}`, "error");
        return;
      }
      showToast(`+1 hadir dicatat untuk ${course.short_code}.`, "success");
      router.refresh();
    } finally {
      setBusyCourseId(null);
    }
  }

  async function handleToggleArchive(course: Course) {
    setBusyCourseId(course.id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("courses")
        .update({ is_archived: !course.is_archived })
        .eq("id", course.id)
        .eq("user_id", userId);

      if (error) {
        showToast(`Gagal memperbarui arsip: ${error.message}`, "error");
        return;
      }
      showToast(
        course.is_archived
          ? `"${course.name}" diaktifkan kembali.`
          : `"${course.name}" dipindahkan ke arsip.`,
        "success"
      );
      router.refresh();
    } finally {
      setBusyCourseId(null);
    }
  }

  async function handleDeleteCourse(course: Course) {
    if (
      !window.confirm(
        `Hapus mata kuliah "${course.name}" beserta seluruh jadwal, materi, dan tugas di dalamnya?`
      )
    ) {
      return;
    }

    setBusyCourseId(course.id);
    try {
      const supabase = createClient();

      // Kumpulkan seluruh path Storage milik matkul sebelum cascade delete agar tidak jadi orphan files
      const [matsRes, asnsRes] = await Promise.all([
        supabase
          .from("materials")
          .select("file_url")
          .eq("course_id", course.id)
          .eq("user_id", userId),
        supabase
          .from("assignments")
          .select("question_file_url, submission_file_url")
          .eq("course_id", course.id)
          .eq("user_id", userId),
      ]);

      const orphanPaths: Array<string | null | undefined> = [];
      for (const m of matsRes.data ?? []) {
        orphanPaths.push(m.file_url);
      }
      for (const a of asnsRes.data ?? []) {
        orphanPaths.push(a.question_file_url, a.submission_file_url);
      }

      const { error } = await supabase
        .from("courses")
        .delete()
        .eq("id", course.id)
        .eq("user_id", userId);

      if (error) {
        showToast(`Gagal menghapus matkul: ${error.message}`, "error");
        return;
      }

      await deleteCidyFile(supabase, orphanPaths);
      showToast(
        `Mata kuliah "${course.name}" beserta berkas terkait dihapus.`,
        "success"
      );
      router.refresh();
    } finally {
      setBusyCourseId(null);
    }
  }

  return (
    <div className="space-y-4 lg:space-y-5">
      {/* Header Bento */}
      <section className="bento-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cobalt-soft text-primary">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-on-surface">
                Mata Kuliah &amp; Kehadiran
              </h1>
              <p className="text-xs text-on-surface-muted mt-0.5">
                {activeList.length} aktif ({activeList.reduce((sum, c) => sum + c.credits, 0)} SKS) •{" "}
                {archivedList.length} arsip
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Active Semester Selector */}
            {semesters.length > 0 && (
              <div className="inline-flex h-10 max-w-full min-w-0 items-center gap-2 rounded-full floating-pill px-3.5">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-primary" />
                <select
                  aria-label="Pilih Semester Aktif"
                  disabled={switchingSemester}
                  value={activeSemester?.id ?? ""}
                  onChange={(e) => handleQuickSwitchSemester(e.target.value)}
                  className="h-full min-w-0 max-w-full flex-1 appearance-none bg-transparent text-xs font-semibold text-on-surface outline-none cursor-pointer truncate"
                >
                  {semesters.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none h-3.5 w-3.5 shrink-0 text-on-surface-muted" />
              </div>
            )}

            <button
              type="button"
              onClick={() => setSemesterModalOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full floating-pill px-4 text-xs font-semibold text-on-surface cursor-pointer"
            >
              <span>Kelola Semester</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!activeSemester) {
                  setSemesterModalOpen(true);
                  showToast("Buat semester terlebih dahulu.", "info");
                  return;
                }
                setEditingCourse(null);
                setCourseModalOpen(true);
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-white shadow-sm shadow-primary/25 hover:bg-blue-700 transition cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Mata Kuliah</span>
            </button>
          </div>
        </div>

        {/* Active vs Archive Pills with layoutId */}
        <div className="flex items-center gap-2">
          {(
            [
              { key: "active", label: `Aktif (${activeList.length})` },
              { key: "archived", label: `Arsip (${archivedList.length})` },
            ] as const
          ).map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={cn(
                  "relative h-9 rounded-full px-4 text-xs font-semibold cursor-pointer transition-colors",
                  active
                    ? "text-on-surface"
                    : "floating-pill text-on-surface-muted"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="cidy-courses-tab"
                    transition={SPRING_TAB}
                    className="absolute inset-0 rounded-full floating-pill-active"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Course Cards Grid */}
      {visibleCourses.length === 0 ? (
        <div className="bento-card p-10 text-center space-y-2">
          <BookOpen className="mx-auto h-7 w-7 text-on-surface-muted" />
          <p className="text-sm font-bold text-on-surface">
            {tab === "active"
              ? "Belum ada mata kuliah aktif di semester ini"
              : "Tidak ada mata kuliah yang diarsipkan"}
          </p>
          <p className="text-xs text-on-surface-muted">
            {tab === "active"
              ? "Klik + Tambah Mata Kuliah untuk mulai mencatat perkuliahan."
              : "Mata kuliah yang sudah selesai atau diarsipkan akan tampil di sini."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <AnimatePresence mode="popLayout">
            {visibleCourses.map((course) => {
              const prog = courseProgress[course.id] ?? {
                completed: 0,
                total: 0,
              };
              const matPct =
                prog.total > 0
                  ? Math.round((prog.completed / prog.total) * 100)
                  : 0;
              const attendancePct =
                course.total_meetings > 0
                  ? Math.min(
                      100,
                      Math.round(
                        (course.attended_meetings / course.total_meetings) * 100
                      )
                    )
                  : 0;

              const attendanceTone =
                attendancePct < 65
                  ? "bg-red-50 text-red-700 border-red-200"
                  : attendancePct < 75
                  ? "bg-amber-50 text-amber-800 border-amber-200"
                  : "bg-emerald-50 text-emerald-700 border-emerald-200";

              const attendanceBarColor =
                attendancePct < 65
                  ? "#EF4444"
                  : attendancePct < 75
                  ? "#F59E0B"
                  : "#10B981";

              const isBusy = busyCourseId === course.id;

              return (
                <motion.article
                  key={course.id}
                  layout
                  initial={{ opacity: 0, scale: 0.96, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.2, ease: EASE_SURFACE }}
                  className="bento-card p-5 flex flex-col justify-between gap-4 hover:border-sky-glass/80 transition-colors"
                >
                  <div className="space-y-3">
                    {/* Top Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <span
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-xs font-bold text-white shadow-xs"
                          style={{ backgroundColor: course.color_hex }}
                        >
                          {course.short_code.slice(0, 4)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/courses/${course.id}`}
                            className="block text-sm font-bold text-on-surface leading-snug line-clamp-2 hover:text-primary transition"
                          >
                            {course.name}
                          </Link>
                          <p className="mt-0.5 text-[11px] text-on-surface-muted truncate">
                            {course.code ? `${course.code} • ` : ""}
                            {course.credits} SKS
                          </p>
                        </div>
                      </div>

                      {/* Quick CRUD Icon Buttons (Desktop lg+ di kanan atas) */}
                      <div className="hidden lg:flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCourse(course);
                            setCourseModalOpen(true);
                          }}
                          aria-label={`Edit ${course.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-recessed text-on-surface-muted hover:bg-cobalt-soft hover:text-primary cursor-pointer"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleArchive(course)}
                          title={
                            course.is_archived ? "Aktifkan kembali" : "Arsipkan"
                          }
                          aria-label={
                            course.is_archived ? "Aktifkan kembali" : "Arsipkan"
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-recessed text-on-surface-muted hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                        >
                          {course.is_archived ? (
                            <ArchiveRestore className="h-3.5 w-3.5" />
                          ) : (
                            <Archive className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDeleteCourse(course)}
                          aria-label={`Hapus ${course.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-recessed text-on-surface-muted hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Lecturer + Mobile Compact CRUD Actions */}
                    <div className="flex items-center justify-between gap-2">
                      <p className="inline-flex items-center gap-1.5 text-xs text-on-surface-muted min-w-0">
                        <User className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                          {course.lecturer || "Dosen belum diatur"}
                        </span>
                      </p>

                      <div className="flex lg:hidden items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCourse(course);
                            setCourseModalOpen(true);
                          }}
                          aria-label={`Edit ${course.name}`}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-recessed text-on-surface-muted hover:bg-cobalt-soft hover:text-primary cursor-pointer"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleArchive(course)}
                          title={
                            course.is_archived ? "Aktifkan kembali" : "Arsipkan"
                          }
                          aria-label={
                            course.is_archived ? "Aktifkan kembali" : "Arsipkan"
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-recessed text-on-surface-muted hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                        >
                          {course.is_archived ? (
                            <ArchiveRestore className="h-3.5 w-3.5" />
                          ) : (
                            <Archive className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDeleteCourse(course)}
                          aria-label={`Hapus ${course.name}`}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-recessed text-on-surface-muted hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Animated Material Progress Bar */}
                    <div className="relative h-7 w-full overflow-hidden rounded-full bg-surface-recessed border border-slate-100">
                      {prog.completed > 0 && matPct > 0 && (
                        <motion.div
                          initial={false}
                          animate={{ width: `${matPct}%` }}
                          transition={{ duration: 0.35, ease: EASE_SURFACE }}
                          className="absolute inset-y-0 left-0 rounded-full opacity-22"
                          style={{ backgroundColor: course.color_hex }}
                        />
                      )}
                      <div className="relative z-10 flex h-full items-center justify-between px-3 text-[11px] font-bold text-on-surface">
                        <span>
                          {prog.completed}/{prog.total} materi selesai
                        </span>
                        <span style={{ color: course.color_hex }}>
                          {matPct}%
                        </span>
                      </div>
                    </div>

                    {/* Smooth Attendance Progress Strip */}
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-recessed">
                      {attendancePct > 0 && (
                        <motion.div
                          initial={false}
                          animate={{ width: `${attendancePct}%` }}
                          transition={{ duration: 0.35, ease: EASE_SURFACE }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: attendanceBarColor }}
                        />
                      )}
                    </div>
                  </div>

                  {/* Attendance Tracker + +1 Hadir */}
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-border-subtle/70">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 text-[11px] font-bold",
                          attendanceTone
                        )}
                      >
                        {attendancePct}% hadir
                      </span>
                      <span className="text-[11px] font-semibold text-on-surface-muted">
                        {course.attended_meetings}/{course.total_meetings} sesi
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!course.is_archived && (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.94 }}
                          transition={SPRING_TACTILE}
                          disabled={
                            isBusy ||
                            course.attended_meetings >= course.total_meetings
                          }
                          onClick={() => handleIncrementAttendance(course)}
                          className="inline-flex h-8 items-center gap-1 rounded-full floating-pill px-3 text-[11px] font-bold text-primary hover:bg-cobalt-soft disabled:opacity-45 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                          <span>1 Hadir</span>
                        </motion.button>
                      )}
                      <Link
                        href={`/courses/${course.id}`}
                        className="inline-flex h-8 items-center rounded-full bg-surface-recessed px-3 text-[11px] font-bold text-on-surface hover:bg-cobalt-soft hover:text-primary transition"
                      >
                        Buka Hub
                      </Link>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <AnimatePresence>
        {courseModalOpen && activeSemester && (
          <CourseFormModal
            key={editingCourse?.id ?? "new-course"}
            userId={userId}
            semesterId={activeSemester.id}
            course={editingCourse}
            onClose={() => {
              setCourseModalOpen(false);
              setEditingCourse(null);
            }}
            onSuccess={(msg) => showToast(msg, "success")}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {semesterModalOpen && (
          <SemesterManagerModal
            key="semester-manager-modal"
            userId={userId}
            semesters={semesters}
            onClose={() => setSemesterModalOpen(false)}
            onSuccess={(msg) => showToast(msg, "success")}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
