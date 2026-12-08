"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  Link2,
  Loader2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { AnimatePresence } from "motion/react";
import { createClient } from "@/lib/supabase/client";
import { sanitizeExternalUrl } from "@/lib/security/url";
import {
  deleteCidyFile,
  uploadCidyFile,
  validateStorageFile,
} from "@/lib/supabase/storage";
import type {
  Assignment,
  AssignmentPriority,
  AssignmentStatus,
  Course,
} from "@/types/database";
import { FilePreviewModal } from "@/components/modals/FilePreviewModal";
import { AnimatedModal } from "@/components/motion/MotionPrimitives";
import { cn } from "@/lib/utils";

interface AssignmentDetailModalProps {
  userId: string;
  assignment: Assignment;
  courses: Course[];
  onClose: () => void;
  onSuccess?: (message: string) => void;
}

const STATUS_OPTIONS: {
  value: AssignmentStatus;
  label: string;
  shortLabel: string;
}[] = [
  { value: "todo", label: "Belum Dikerjakan", shortLabel: "Belum" },
  { value: "in_progress", label: "Sedang Dikerjakan", shortLabel: "Dikerjakan" },
  { value: "submitted", label: "Selesai / Dikumpulkan", shortLabel: "Selesai" },
];

const PRIORITY_OPTIONS: { value: AssignmentPriority; label: string }[] = [
  { value: "low", label: "Rendah" },
  { value: "medium", label: "Sedang" },
  { value: "high", label: "Tinggi" },
];

function toDatetimeLocalValue(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function extractBaseName(path: string): string {
  const seg = path.split("/").pop() || path;
  return seg.replace(/^\d+-/, "");
}

export function AssignmentDetailModal({
  userId,
  assignment,
  courses,
  onClose,
  onSuccess,
}: AssignmentDetailModalProps) {
  const router = useRouter();

  const [courseId, setCourseId] = useState(assignment.course_id);
  const [title, setTitle] = useState(assignment.title);
  const [description, setDescription] = useState(assignment.description ?? "");
  const [dueLocal, setDueLocal] = useState(() =>
    toDatetimeLocalValue(assignment.due_at)
  );
  const [priority, setPriority] = useState<AssignmentPriority>(
    assignment.priority
  );
  const [status, setStatus] = useState<AssignmentStatus>(assignment.status);
  const [submissionLink, setSubmissionLink] = useState(
    assignment.submission_link ?? ""
  );
  const [questionPath, setQuestionPath] = useState<string | null>(
    assignment.question_file_url
  );
  const [submissionPath, setSubmissionPath] = useState<string | null>(
    assignment.submission_file_url
  );
  const [submissionFileName, setSubmissionFileName] = useState<string | null>(
    assignment.submission_file_name
  );

  const [uploadingKind, setUploadingKind] = useState<
    "question" | "submission" | null
  >(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<{
    path: string;
    name: string;
  } | null>(null);

  async function handleQuickStatus(nextStatus: AssignmentStatus) {
    setErrorMsg(null);
    setStatus(nextStatus);
    const supabase = createClient();
    const submittedAt =
      nextStatus === "submitted"
        ? assignment.submitted_at || new Date().toISOString()
        : null;

    const { error } = await supabase
      .from("assignments")
      .update({ status: nextStatus, submitted_at: submittedAt })
      .eq("id", assignment.id)
      .eq("user_id", userId);

    if (error) {
      setErrorMsg(`Gagal memperbarui status: ${error.message}`);
      return;
    }

    onSuccess?.(
      nextStatus === "submitted"
        ? "Tugas ditandai selesai & dikumpulkan."
        : "Status tugas diperbarui."
    );
    router.refresh();
  }

  async function handleUploadFile(
    e: ChangeEvent<HTMLInputElement>,
    kind: "question" | "submission"
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setErrorMsg(null);
    const validation = validateStorageFile(file);
    if (validation) {
      setErrorMsg(validation);
      return;
    }

    setUploadingKind(kind);
    try {
      const supabase = createClient();
      const folder = kind === "question" ? "questions" : "submissions";
      const uploaded = await uploadCidyFile(supabase, userId, folder, file);

      const oldPath = kind === "question" ? questionPath : submissionPath;
      const updatePayload =
        kind === "question"
          ? { question_file_url: uploaded.path }
          : {
              submission_file_url: uploaded.path,
              submission_file_name: uploaded.fileName,
            };

      const { error } = await supabase
        .from("assignments")
        .update(updatePayload)
        .eq("id", assignment.id)
        .eq("user_id", userId);

      if (error) {
        await deleteCidyFile(supabase, [uploaded.path]);
        setErrorMsg(`Gagal menautkan file: ${error.message}`);
        return;
      }

      if (oldPath) {
        await deleteCidyFile(supabase, [oldPath]);
      }

      if (kind === "question") {
        setQuestionPath(uploaded.path);
        onSuccess?.("File soal berhasil diunggah.");
      } else {
        setSubmissionPath(uploaded.path);
        setSubmissionFileName(uploaded.fileName);
        onSuccess?.("File jawaban final berhasil diarsipkan.");
      }
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal mengunggah berkas."
      );
    } finally {
      setUploadingKind(null);
    }
  }

  async function handleSaveDetails(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    if (!title.trim()) {
      setErrorMsg("Judul tugas wajib diisi.");
      return;
    }

    const parsedDue = new Date(dueLocal);
    if (Number.isNaN(parsedDue.getTime())) {
      setErrorMsg("Format deadline tidak valid.");
      return;
    }

    const cleanLink = submissionLink.trim();
    const normalizedLink = cleanLink
      ? sanitizeExternalUrl(cleanLink, { autoHttps: true })
      : null;
    if (cleanLink && !normalizedLink) {
      setErrorMsg("Link pengumpulan LMS harus berupa URL http:// atau https:// yang valid.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const submittedAt =
        status === "submitted"
          ? assignment.submitted_at || new Date().toISOString()
          : null;

      const { error } = await supabase
        .from("assignments")
        .update({
          course_id: courseId,
          title: title.trim(),
          description: description.trim() || null,
          due_at: parsedDue.toISOString(),
          priority,
          status,
          submission_link: normalizedLink,
          submitted_at: submittedAt,
        })
        .eq("id", assignment.id)
        .eq("user_id", userId);

      if (error) {
        setErrorMsg(`Gagal menyimpan perubahan: ${error.message}`);
        return;
      }

      onSuccess?.("Perubahan tugas tersimpan.");
      onClose();
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (
      !window.confirm(
        `Hapus tugas "${assignment.title}" beserta file soal/jawaban yang tersimpan?`
      )
    ) {
      return;
    }

    setDeleting(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("assignments")
        .delete()
        .eq("id", assignment.id)
        .eq("user_id", userId);

      if (error) {
        setErrorMsg(`Gagal menghapus tugas: ${error.message}`);
        return;
      }

      await deleteCidyFile(supabase, [questionPath, submissionPath]);
      onSuccess?.("Tugas dan berkas terkait berhasil dihapus.");
      onClose();
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <AnimatedModal
        onClose={onClose}
        ariaLabelledBy="assignment-detail-title"
        panelClassName="max-w-2xl max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-1.5rem)] lg:max-h-[90vh] flex flex-col overflow-hidden"
      >
          {/* Header (shrink-0 agar tidak pernah terpotong status bar iOS) */}
          <div className="shrink-0 flex items-start justify-between gap-3 px-4 pt-4 pb-3 sm:px-6 sm:pt-5 sm:pb-3.5 border-b border-border-subtle/70">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="rounded-full bg-cobalt-soft px-2.5 py-0.5 text-[11px] font-bold text-primary">
                  {assignment.course?.short_code ?? "TUGAS"}
                </span>
                {status === "submitted" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" />
                    Dikumpulkan
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                    <Clock className="h-3 w-3" />
                    {status === "in_progress" ? "Dikerjakan" : "Belum Mulai"}
                  </span>
                )}
              </div>
              <h2
                id="assignment-detail-title"
                className="text-base sm:text-lg font-bold text-on-surface"
              >
                Detail &amp; Pengumpulan Tugas
              </h2>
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

          {/* Scrollable Body */}
          <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden thin-scrollbar px-4 py-4 sm:px-6 sm:py-5 space-y-4 sm:space-y-5">
          {errorMsg && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          {/* Quick Status Switcher */}
          <div>
            <span className="block text-xs font-semibold text-on-surface-muted mb-2">
              Ubah Status Cepat
            </span>
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleQuickStatus(opt.value)}
                  className={cn(
                    "h-9 sm:h-10 rounded-full px-2 sm:px-3 text-xs font-semibold cursor-pointer truncate",
                    status === opt.value
                      ? opt.value === "submitted"
                        ? "bg-linear-to-r from-[#10B981] to-[#34D399] text-white shadow-sm"
                        : "floating-pill-active"
                      : "floating-pill text-on-surface-muted"
                  )}
                >
                  <span className="sm:hidden">{opt.shortLabel}</span>
                  <span className="hidden sm:inline">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Storage Section: Question File + Final Submission Archive */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Lampiran File Soal */}
            <div className="rounded-2xl bg-surface-recessed p-4 space-y-2.5">
              <p className="text-xs font-bold text-on-surface">
                Lampiran File Soal
              </p>
              {questionPath ? (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 border border-border-subtle">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-on-surface truncate">
                    <FileText className="h-3.5 w-3.5 text-primary shrink-0" />
                    <span className="truncate">
                      {extractBaseName(questionPath)}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewFile({
                        path: questionPath,
                        name: extractBaseName(questionPath),
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-cobalt-soft px-2.5 py-1 text-[11px] font-bold text-primary shrink-0 cursor-pointer"
                  >
                    <Eye className="h-3 w-3" />
                    Buka
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-on-surface-muted">
                  Belum ada file soal dilampirkan.
                </p>
              )}

              <label className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full floating-pill px-3 text-xs font-semibold text-on-surface cursor-pointer">
                {uploadingKind === "question" ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                    <span>Mengunggah...</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-3.5 w-3.5 text-primary" />
                    <span>
                      {questionPath ? "Ganti File Soal" : "Upload File Soal"}
                    </span>
                  </>
                )}
                <input
                  type="file"
                  className="hidden"
                  disabled={uploadingKind !== null}
                  onChange={(e) => handleUploadFile(e, "question")}
                />
              </label>
            </div>

            {/* Arsip Jawaban Final */}
            <div className="rounded-2xl bg-cobalt-soft/60 border border-sky-glass/50 p-4 space-y-2.5">
              <p className="text-xs font-bold text-on-surface">
                Arsip Jawaban Final (Maks 15 MB)
              </p>
              {submissionPath ? (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 border border-sky-glass/60">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-on-surface truncate">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-start shrink-0" />
                    <span className="truncate">
                      {submissionFileName || extractBaseName(submissionPath)}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewFile({
                        path: submissionPath,
                        name:
                          submissionFileName || extractBaseName(submissionPath),
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-cobalt-soft px-2.5 py-1 text-[11px] font-bold text-primary shrink-0 cursor-pointer"
                  >
                    <Eye className="h-3 w-3" />
                    Buka
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-on-surface-muted">
                  Simpan backup PDF/DOCX/ZIP jawaban final Anda di sini.
                </p>
              )}

              <label className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-white border border-sky-glass/70 px-3 text-xs font-bold text-primary hover:bg-cobalt-soft transition cursor-pointer">
                {uploadingKind === "submission" ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Mengunggah...</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-3.5 w-3.5" />
                    <span>
                      {submissionPath ? "Ganti File Jawaban" : "Upload Jawaban"}
                    </span>
                  </>
                )}
                <input
                  type="file"
                  className="hidden"
                  disabled={uploadingKind !== null}
                  onChange={(e) => handleUploadFile(e, "submission")}
                />
              </label>
            </div>
          </div>

          {/* Edit Details & LMS Link Form */}
          <form onSubmit={handleSaveDetails} className="space-y-3.5 min-w-0 overflow-x-hidden">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
              <div className="min-w-0">
                <label
                  htmlFor="edit-asn-course"
                  className="block text-xs font-semibold text-on-surface mb-1"
                >
                  Mata Kuliah
                </label>
                <select
                  id="edit-asn-course"
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="h-10 block w-full min-w-0 max-w-full box-border rounded-xl border border-border-subtle bg-surface-recessed px-3 text-sm outline-none focus:border-cobalt focus:bg-white"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.short_code} — {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="min-w-0 overflow-x-hidden">
                <label
                  htmlFor="edit-asn-due"
                  className="block text-xs font-semibold text-on-surface mb-1"
                >
                  Deadline
                </label>
                <input
                  id="edit-asn-due"
                  type="datetime-local"
                  required
                  value={dueLocal}
                  onChange={(e) => setDueLocal(e.target.value)}
                  className="h-10 block w-full min-w-0 max-w-full box-border appearance-none rounded-xl border border-border-subtle bg-surface-recessed px-3 text-sm outline-none focus:border-cobalt focus:bg-white"
                />
              </div>
            </div>

            <div className="min-w-0">
              <label
                htmlFor="edit-asn-title"
                className="block text-xs font-semibold text-on-surface mb-1"
              >
                Judul Tugas
              </label>
              <input
                id="edit-asn-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-10 block w-full min-w-0 max-w-full box-border rounded-xl border border-border-subtle bg-surface-recessed px-3 text-sm outline-none focus:border-cobalt focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              {PRIORITY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPriority(opt.value)}
                  className={cn(
                    "h-9 rounded-full px-2 text-xs font-semibold cursor-pointer truncate",
                    priority === opt.value
                      ? "floating-pill-active"
                      : "floating-pill text-on-surface-muted"
                  )}
                >
                  <span className="sm:hidden">{opt.label}</span>
                  <span className="hidden sm:inline">Prioritas {opt.label}</span>
                </button>
              ))}
            </div>

            <div className="min-w-0">
              <label
                htmlFor="edit-asn-link"
                className="block text-xs font-semibold text-on-surface mb-1"
              >
                Link Pengumpulan LMS Kampus
              </label>
              <div className="flex items-center gap-2 min-w-0">
                <div className="relative flex-1 min-w-0">
                  <Link2 className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-muted" />
                  <input
                    id="edit-asn-link"
                    type="text"
                    value={submissionLink}
                    onChange={(e) => setSubmissionLink(e.target.value)}
                    placeholder="https://lms.kampus.ac.id/..."
                    className="h-10 block w-full min-w-0 max-w-full box-border rounded-xl border border-border-subtle bg-surface-recessed pl-9 pr-3 text-sm outline-none focus:border-cobalt focus:bg-white"
                  />
                </div>
                {(() => {
                  const safePreviewLink = sanitizeExternalUrl(submissionLink, {
                    autoHttps: true,
                  });
                  if (!safePreviewLink) return null;
                  return (
                    <a
                      href={safePreviewLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-white hover:bg-blue-700 transition"
                    >
                      <span>Buka LMS</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  );
                })()}
              </div>
            </div>

            <div>
              <label
                htmlFor="edit-asn-desc"
                className="block text-xs font-semibold text-on-surface mb-1"
              >
                Deskripsi &amp; Catatan Tugas
              </label>
              <textarea
                id="edit-asn-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-2xl border border-border-subtle bg-surface-recessed p-3 text-sm outline-none focus:border-cobalt focus:bg-white resize-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-subtle/70">
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-red-50 px-4 text-xs font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
              >
                {deleting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                <span>Hapus Tugas</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 rounded-full floating-pill px-4 text-xs font-semibold text-on-surface-muted cursor-pointer"
                >
                  Tutup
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
                  <span>Simpan Perubahan</span>
                </button>
              </div>
            </div>
          </form>
          </div>
      </AnimatedModal>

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
    </>
  );
}
