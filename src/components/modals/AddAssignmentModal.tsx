"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Link2, Loader2, Plus, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { sanitizeExternalUrl } from "@/lib/security/url";
import type {
  AssignmentPriority,
  AssignmentStatus,
  Course,
} from "@/types/database";
import { AnimatedModal } from "@/components/motion/MotionPrimitives";
import { cn } from "@/lib/utils";

interface AddAssignmentModalProps {
  open: boolean;
  onClose: () => void;
  courses: Course[];
  defaultCourseId?: string;
  onSuccess?: (message: string) => void;
}

function getDefaultDueLocal(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(23, 59, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

const PRIORITY_OPTIONS: { value: AssignmentPriority; label: string }[] = [
  { value: "low", label: "Rendah" },
  { value: "medium", label: "Sedang" },
  { value: "high", label: "Tinggi" },
];

const STATUS_OPTIONS: { value: AssignmentStatus; label: string }[] = [
  { value: "todo", label: "Belum Mulai" },
  { value: "in_progress", label: "Dikerjakan" },
  { value: "submitted", label: "Selesai" },
];

export function AddAssignmentModal({
  open,
  onClose,
  courses,
  defaultCourseId,
  onSuccess,
}: AddAssignmentModalProps) {
  const router = useRouter();
  const [courseId, setCourseId] = useState(
    defaultCourseId || courses[0]?.id || ""
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueLocal, setDueLocal] = useState(getDefaultDueLocal);
  const [priority, setPriority] = useState<AssignmentPriority>("medium");
  const [status, setStatus] = useState<AssignmentStatus>("todo");
  const [submissionLink, setSubmissionLink] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const effectiveCourseId =
    courses.some((c) => c.id === courseId) ? courseId : (courses[0]?.id ?? "");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    if (!effectiveCourseId) {
      setErrorMsg(
        "Belum ada mata kuliah. Buat semester dan tambahkan mata kuliah terlebih dahulu."
      );
      return;
    }

    if (!title.trim()) {
      setErrorMsg("Judul tugas wajib diisi.");
      return;
    }

    const parsedDue = new Date(dueLocal);
    if (Number.isNaN(parsedDue.getTime())) {
      setErrorMsg("Format tanggal deadline tidak valid.");
      return;
    }

    const rawLink = submissionLink.trim();
    const safeLink = rawLink
      ? sanitizeExternalUrl(rawLink, { autoHttps: true })
      : null;
    if (rawLink && !safeLink) {
      setErrorMsg("Link submit LMS harus berupa URL http:// atau https:// yang valid.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setErrorMsg("Sesi login habis. Silakan masuk kembali.");
        return;
      }

      const { error } = await supabase.from("assignments").insert({
        user_id: user.id,
        course_id: effectiveCourseId,
        title: title.trim(),
        description: description.trim() || null,
        due_at: parsedDue.toISOString(),
        priority,
        status,
        submission_link: safeLink,
        submitted_at: status === "submitted" ? new Date().toISOString() : null,
      });

      if (error) {
        setErrorMsg(`Gagal menyimpan tugas: ${error.message}`);
        return;
      }

      setTitle("");
      setDescription("");
      setSubmissionLink("");
      setPriority("medium");
      setStatus("todo");
      setDueLocal(getDefaultDueLocal());
      onSuccess?.("Tugas baru berhasil ditambahkan.");
      onClose();
      router.refresh();
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan saat menyimpan tugas.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AnimatedModal
      onClose={onClose}
      ariaLabelledBy="add-assignment-title"
      panelClassName="max-w-lg max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-1.5rem)] lg:max-h-[90vh] flex flex-col overflow-hidden"
    >
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 pt-5 pb-3.5 sm:px-6 sm:pt-6 border-b border-border-subtle/70">
          <div>
            <h2
              id="add-assignment-title"
              className="text-lg font-bold text-on-surface"
            >
              Tambah Tugas Baru
            </h2>
            <p className="text-xs text-on-surface-muted mt-0.5">
              Catat deadline agar otomatis masuk timeline & pengingat Cidy.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-recessed text-on-surface-muted hover:bg-slate-200/70 hover:text-on-surface transition cursor-pointer"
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

        {courses.length === 0 ? (
          <div className="rounded-2xl bg-surface-recessed p-5 text-center space-y-2">
            <p className="text-sm font-semibold text-on-surface">
              Belum ada mata kuliah aktif
            </p>
            <p className="text-xs text-on-surface-muted">
              Buat semester baru di banner dashboard atau tambahkan mata kuliah di menu <span className="font-semibold text-primary">Mata Kuliah</span> terlebih dahulu.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 inline-flex h-10 items-center justify-center rounded-full bg-primary px-5 text-xs font-semibold text-white cursor-pointer"
            >
              Mengerti
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 min-w-0 overflow-x-hidden">
            <div className="min-w-0">
              <label
                htmlFor="assignment-course"
                className="block text-xs font-semibold text-on-surface mb-1.5"
              >
                Mata Kuliah
              </label>
              <select
                id="assignment-course"
                value={effectiveCourseId}
                onChange={(e) => setCourseId(e.target.value)}
                required
                className="h-11 block w-full min-w-0 max-w-full box-border rounded-2xl border border-border-subtle bg-surface-recessed px-3.5 text-sm text-on-surface outline-none transition focus:border-cobalt focus:bg-white focus:ring-4 focus:ring-cobalt/10"
              >
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.short_code} — {course.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0">
              <label
                htmlFor="assignment-title"
                className="block text-xs font-semibold text-on-surface mb-1.5"
              >
                Judul Tugas
              </label>
              <input
                id="assignment-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Laporan Praktikum Routing OSPF"
                className="h-11 block w-full min-w-0 max-w-full box-border rounded-2xl border border-border-subtle bg-surface-recessed px-3.5 text-sm text-on-surface placeholder:text-on-surface-muted/70 outline-none transition focus:border-cobalt focus:bg-white focus:ring-4 focus:ring-cobalt/10"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 min-w-0">
              <div className="min-w-0 overflow-x-hidden">
                <label
                  htmlFor="assignment-due"
                  className="block text-xs font-semibold text-on-surface mb-1.5"
                >
                  Deadline
                </label>
                <div className="flex h-11 w-full min-w-0 max-w-full items-center gap-2 overflow-hidden rounded-2xl border border-border-subtle bg-surface-recessed px-3 transition focus-within:border-cobalt focus-within:bg-white focus-within:ring-4 focus-within:ring-cobalt/10">
                  <Calendar className="h-4 w-4 shrink-0 text-on-surface-muted" />
                  <input
                    id="assignment-due"
                    type="datetime-local"
                    required
                    value={dueLocal}
                    onChange={(e) => setDueLocal(e.target.value)}
                    className="h-full block w-full min-w-0 max-w-full flex-1 box-border appearance-none bg-transparent text-sm text-on-surface outline-none"
                  />
                </div>
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="assignment-status"
                  className="block text-xs font-semibold text-on-surface mb-1.5"
                >
                  Status
                </label>
                <select
                  id="assignment-status"
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as AssignmentStatus)
                  }
                  className="h-11 block w-full min-w-0 max-w-full box-border rounded-2xl border border-border-subtle bg-surface-recessed px-3.5 text-sm text-on-surface outline-none transition focus:border-cobalt focus:bg-white focus:ring-4 focus:ring-cobalt/10"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-on-surface mb-1.5">
                Prioritas
              </span>
              <div className="grid grid-cols-3 gap-2">
                {PRIORITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPriority(opt.value)}
                    className={cn(
                      "h-10 rounded-full text-xs font-semibold cursor-pointer",
                      priority === opt.value
                        ? "floating-pill-active"
                        : "floating-pill text-on-surface-muted"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="assignment-link"
                className="block text-xs font-semibold text-on-surface mb-1.5"
              >
                Link Submit LMS (Opsional)
              </label>
              <div className="relative">
                <Link2 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-muted" />
                <input
                  id="assignment-link"
                  type="url"
                  value={submissionLink}
                  onChange={(e) => setSubmissionLink(e.target.value)}
                  placeholder="https://lms.kampus.ac.id/assignment/..."
                  className="h-11 w-full rounded-2xl border border-border-subtle bg-surface-recessed pl-10 pr-3.5 text-sm text-on-surface placeholder:text-on-surface-muted/70 outline-none transition focus:border-cobalt focus:bg-white focus:ring-4 focus:ring-cobalt/10"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="assignment-desc"
                className="block text-xs font-semibold text-on-surface mb-1.5"
              >
                Catatan / Detail Soal (Opsional)
              </label>
              <textarea
                id="assignment-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Format PDF, nama file NIM_Nama.pdf, dikumpulkan di portal LMS..."
                className="w-full rounded-2xl border border-border-subtle bg-surface-recessed p-3.5 text-sm text-on-surface placeholder:text-on-surface-muted/70 outline-none transition focus:border-cobalt focus:bg-white focus:ring-4 focus:ring-cobalt/10 resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="h-11 rounded-full floating-pill px-5 text-xs font-semibold text-on-surface-muted cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-xs font-semibold text-white shadow-md shadow-primary/25 hover:bg-blue-700 disabled:opacity-60 transition cursor-pointer"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    <span>Simpan Tugas</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
        </div>
    </AnimatedModal>
  );
}
