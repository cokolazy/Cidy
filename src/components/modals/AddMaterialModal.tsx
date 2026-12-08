"use client";

import { useState, type DragEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  FileText,
  Link2,
  Loader2,
  Plus,
  StickyNote,
  Upload,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { createClient } from "@/lib/supabase/client";
import { sanitizeExternalUrl } from "@/lib/security/url";
import {
  deleteCidyFile,
  uploadCidyFile,
  validateStorageFile,
} from "@/lib/supabase/storage";
import type { Course, Material, MaterialType } from "@/types/database";
import { AnimatedModal } from "@/components/motion/MotionPrimitives";
import { SPRING_TAB } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface AddMaterialModalProps {
  open: boolean;
  onClose: () => void;
  courses: Course[];
  defaultCourseId?: string;
  material?: Material | null;
  onSuccess?: (message: string) => void;
}

const MATERIAL_TYPES: {
  value: MaterialType;
  label: string;
  icon: typeof Upload;
}[] = [
  { value: "file", label: "File", icon: FileText },
  { value: "link", label: "Link", icon: Link2 },
  { value: "note", label: "Catatan", icon: StickyNote },
];

const ACCEPTED_FILE_EXTENSIONS =
  ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.txt,.md,.png,.jpg,.jpeg,.webp";

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AddMaterialModal({
  open,
  onClose,
  courses,
  defaultCourseId,
  material = null,
  onSuccess,
}: AddMaterialModalProps) {
  const router = useRouter();
  const isEdit = Boolean(material);

  const [courseId, setCourseId] = useState(
    material?.course_id || defaultCourseId || courses[0]?.id || ""
  );
  const [weekNumber, setWeekNumber] = useState(material?.week_number ?? 1);
  const [title, setTitle] = useState(material?.title ?? "");
  const [type, setType] = useState<MaterialType>(material?.type ?? "file");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [externalUrl, setExternalUrl] = useState(material?.external_url ?? "");
  const [contentMd, setContentMd] = useState(material?.content_md ?? "");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const effectiveCourseId = courses.some((c) => c.id === courseId)
    ? courseId
    : (courses[0]?.id ?? "");

  function handleSelectFile(file: File | null) {
    setErrorMsg(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const validationErr = validateStorageFile(file);
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }
    setSelectedFile(file);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, ""));
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0] ?? null;
    handleSelectFile(file);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    if (!effectiveCourseId) {
      setErrorMsg(
        "Belum ada mata kuliah aktif. Buat semester dan tambahkan mata kuliah terlebih dahulu."
      );
      return;
    }

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setErrorMsg("Judul materi wajib diisi.");
      return;
    }

    const safeWeek = Math.max(1, Math.min(16, Math.round(Number(weekNumber) || 1)));

    const existingFileUrl =
      isEdit && material?.type === "file" ? material.file_url : null;
    const existingFileName =
      isEdit && material?.type === "file" ? material.file_name : null;

    if (type === "file") {
      if (!selectedFile && !existingFileUrl) {
        setErrorMsg("Pilih file PDF, PPTX, DOCX, XLSX, ZIP, TXT/MD, atau Gambar (maks 15 MB).");
        return;
      }
      if (selectedFile) {
        const validationErr = validateStorageFile(selectedFile);
        if (validationErr) {
          setErrorMsg(validationErr);
          return;
        }
      }
    }

    const normalizedUrl =
      type === "link"
        ? sanitizeExternalUrl(externalUrl.trim(), { autoHttps: true })
        : null;
    if (type === "link" && !normalizedUrl) {
      setErrorMsg(
        "URL tautan harus berupa alamat http:// atau https:// yang valid."
      );
      return;
    }

    const trimmedContent = type === "note" ? contentMd.trim() : "";
    if (type === "note" && !trimmedContent) {
      setErrorMsg("Isi catatan materi wajib diisi.");
      return;
    }

    setSaving(true);
    let newlyUploadedPath: string | null = null;

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setErrorMsg("Sesi login habis. Silakan masuk kembali.");
        return;
      }

      let nextFileUrl: string | null = null;
      let nextFileName: string | null = null;

      if (type === "file") {
        if (selectedFile) {
          const uploaded = await uploadCidyFile(
            supabase,
            user.id,
            "materials",
            selectedFile
          );
          newlyUploadedPath = uploaded.path;
          nextFileUrl = uploaded.path;
          nextFileName = uploaded.fileName;
        } else {
          nextFileUrl = existingFileUrl;
          nextFileName = existingFileName;
        }
      }

      const payload = {
        course_id: effectiveCourseId,
        week_number: safeWeek,
        title: trimmedTitle,
        type,
        file_url: nextFileUrl,
        file_name: nextFileName,
        external_url: normalizedUrl,
        content_md: type === "note" ? trimmedContent : null,
      };

      const { error } =
        isEdit && material
          ? await supabase
              .from("materials")
              .update(payload)
              .eq("id", material.id)
              .eq("user_id", user.id)
          : await supabase.from("materials").insert({
              ...payload,
              user_id: user.id,
              is_completed: false,
            });

      if (error) {
        if (newlyUploadedPath) {
          await deleteCidyFile(supabase, [newlyUploadedPath]);
        }
        setErrorMsg("Gagal menyimpan materi. Silakan coba lagi.");
        return;
      }

      // Bersihkan file lama di Storage jika file diganti atau tipe berubah dari file
      if (
        isEdit &&
        material?.file_url &&
        material.file_url !== nextFileUrl
      ) {
        await deleteCidyFile(supabase, [material.file_url]);
      }

      onSuccess?.(
        isEdit
          ? `Materi "${trimmedTitle}" diperbarui.`
          : `Materi "${trimmedTitle}" ditambahkan.`
      );
      onClose();
      router.refresh();
    } catch (err) {
      if (newlyUploadedPath) {
        const supabase = createClient();
        await deleteCidyFile(supabase, [newlyUploadedPath]);
      }
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menyimpan materi."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <AnimatedModal
      onClose={onClose}
      ariaLabelledBy="global-material-modal-title"
      panelClassName="max-w-lg max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-1.5rem)] lg:max-h-[90vh] flex flex-col overflow-hidden"
    >
      <div className="shrink-0 flex items-center justify-between gap-3 px-5 pt-5 pb-3.5 sm:px-6 sm:pt-6 border-b border-border-subtle/70">
        <div>
          <h2
            id="global-material-modal-title"
            className="text-lg font-bold text-on-surface"
          >
            {isEdit ? "Edit Materi Kuliah" : "Tambah Materi Kuliah"}
          </h2>
          <p className="text-xs text-on-surface-muted mt-0.5">
            Unggah slide/PDF (maks 15 MB), tautan video/Drive, atau catatan belajar mandiri.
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
        <div className="rounded-2xl bg-surface-recessed p-5 text-center space-y-2.5">
          <p className="text-sm font-semibold text-on-surface">
            Belum ada mata kuliah aktif
          </p>
          <p className="text-xs text-on-surface-muted">
            Buat semester dan tambahkan mata kuliah di menu{" "}
            <span className="font-semibold text-primary">Mata Kuliah</span>{" "}
            terlebih dahulu sebelum menambahkan materi.
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            <Link
              href="/courses"
              onClick={onClose}
              className="inline-flex h-10 items-center justify-center rounded-full bg-primary px-5 text-xs font-semibold text-white hover:bg-blue-700 transition"
            >
              Buka Mata Kuliah
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center justify-center rounded-full floating-pill px-4 text-xs font-semibold text-on-surface-muted cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Segmented Type Picker */}
          <div className="grid grid-cols-3 gap-2">
            {MATERIAL_TYPES.map((opt) => {
              const Icon = opt.icon;
              const active = type === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setType(opt.value);
                    setErrorMsg(null);
                  }}
                  className={cn(
                    "relative inline-flex h-10 items-center justify-center gap-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors",
                    active
                      ? "text-on-surface"
                      : "floating-pill text-on-surface-muted"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="cidy-material-modal-type"
                      transition={SPRING_TAB}
                      className="absolute inset-0 rounded-full floating-pill-active"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5 text-primary" />
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Course & Week Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="global-mat-course"
                className="block text-xs font-semibold text-on-surface mb-1.5"
              >
                Mata Kuliah
              </label>
              <select
                id="global-mat-course"
                value={effectiveCourseId}
                onChange={(e) => setCourseId(e.target.value)}
                required
                className="h-11 w-full rounded-2xl border border-border-subtle bg-surface-recessed px-3.5 text-sm text-on-surface outline-none transition focus:border-cobalt focus:bg-white focus:ring-4 focus:ring-cobalt/10"
              >
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.short_code} — {course.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="global-mat-week"
                className="block text-xs font-semibold text-on-surface mb-1.5"
              >
                Pertemuan Ke-
              </label>
              <select
                id="global-mat-week"
                value={weekNumber}
                onChange={(e) => setWeekNumber(Number(e.target.value))}
                className="h-11 w-full rounded-2xl border border-border-subtle bg-surface-recessed px-3 text-sm text-on-surface outline-none transition focus:border-cobalt focus:bg-white focus:ring-4 focus:ring-cobalt/10"
              >
                {Array.from({ length: 16 }, (_, i) => i + 1).map((w) => (
                  <option key={w} value={w}>
                    Pertemuan {w}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Title */}
          <div>
            <label
              htmlFor="global-mat-title"
              className="block text-xs font-semibold text-on-surface mb-1.5"
            >
              Judul Materi
            </label>
            <input
              id="global-mat-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Slide Bab 4 — Normalisasi Basis Data"
              className="h-11 w-full rounded-2xl border border-border-subtle bg-surface-recessed px-3.5 text-sm text-on-surface placeholder:text-on-surface-muted/70 outline-none transition focus:border-cobalt focus:bg-white focus:ring-4 focus:ring-cobalt/10"
            />
          </div>

          {/* Type-specific Input */}
          {type === "file" && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={cn(
                "rounded-2xl border border-dashed p-5 text-center space-y-2 transition-colors",
                isDragging
                  ? "border-primary bg-cobalt-soft/80"
                  : "border-sky-glass bg-cobalt-soft/40"
              )}
            >
              <Upload className="mx-auto h-6 w-6 text-primary" />
              {selectedFile ? (
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-on-surface break-all">
                    {selectedFile.name}
                  </p>
                  <p className="text-[11px] font-semibold text-primary">
                    {formatFileSize(selectedFile.size)} • Siap diunggah
                  </p>
                </div>
              ) : isEdit && material?.type === "file" && material.file_name ? (
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-on-surface break-all">
                    Berkas saat ini: {material.file_name}
                  </p>
                  <p className="text-[11px] text-on-surface-muted">
                    Tarik file baru ke sini atau klik tombol di bawah untuk mengganti
                  </p>
                </div>
              ) : (
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-on-surface">
                    Tarik &amp; lepas file di sini, atau pilih dari perangkat
                  </p>
                  <p className="text-[11px] text-on-surface-muted">
                    PDF, PPTX, DOCX, XLSX, PNG/JPG/WebP, TXT/MD, ZIP • Maks 15 MB
                  </p>
                </div>
              )}

              <div className="flex items-center justify-center gap-2 pt-1">
                <label className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white border border-border-subtle px-4 text-xs font-semibold text-primary shadow-2xs hover:bg-cobalt-soft transition cursor-pointer">
                  <span>
                    {selectedFile || (isEdit && material?.file_url)
                      ? "Ganti File"
                      : "Pilih File"}
                  </span>
                  <input
                    type="file"
                    accept={ACCEPTED_FILE_EXTENSIONS}
                    className="hidden"
                    onChange={(e) => {
                      handleSelectFile(e.target.files?.[0] ?? null);
                      e.target.value = "";
                    }}
                  />
                </label>
                {selectedFile && (
                  <button
                    type="button"
                    onClick={() => setSelectedFile(null)}
                    className="inline-flex h-9 items-center rounded-full bg-surface-recessed px-3 text-xs font-semibold text-on-surface-muted hover:text-red-600 cursor-pointer"
                  >
                    Hapus Pilihan
                  </button>
                )}
              </div>
            </div>
          )}

          {type === "link" && (
            <div>
              <label
                htmlFor="global-mat-url"
                className="block text-xs font-semibold text-on-surface mb-1.5"
              >
                Tautan Eksternal (YouTube, Drive, Notion, GitHub, Artikel)
              </label>
              <div className="relative">
                <Link2 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-muted" />
                <input
                  id="global-mat-url"
                  type="text"
                  required
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                  placeholder="https://youtube.com/... atau https://drive.google.com/..."
                  className="h-11 w-full rounded-2xl border border-border-subtle bg-surface-recessed pl-10 pr-3.5 text-sm text-on-surface placeholder:text-on-surface-muted/70 outline-none transition focus:border-cobalt focus:bg-white focus:ring-4 focus:ring-cobalt/10"
                />
              </div>
            </div>
          )}

          {type === "note" && (
            <div>
              <label
                htmlFor="global-mat-note"
                className="block text-xs font-semibold text-on-surface mb-1.5"
              >
                Ringkasan / Catatan Belajar Mandiri
              </label>
              <textarea
                id="global-mat-note"
                rows={5}
                required
                value={contentMd}
                onChange={(e) => setContentMd(e.target.value)}
                placeholder="Tulis poin penting, rumus, atau rangkuman pertemuan..."
                className="w-full rounded-2xl border border-border-subtle bg-surface-recessed p-3.5 text-sm text-on-surface placeholder:text-on-surface-muted/70 outline-none transition focus:border-cobalt focus:bg-white focus:ring-4 focus:ring-cobalt/10 resize-none"
              />
            </div>
          )}

          {/* Submit Row */}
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
              ) : isEdit ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Simpan Perubahan</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  <span>Simpan Materi</span>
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
