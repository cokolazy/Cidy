import type { SupabaseClient } from "@supabase/supabase-js";

export const CIDY_BUCKET = "cidy-files";
export const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

const CIDY_STORAGE_PATH_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/(materials|questions|submissions)\/[^/\\\u0000-\u001f]+$/i;

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/zip",
  "application/x-zip-compressed",
  "text/plain",
  "text/markdown",
  "image/png",
  "image/jpeg",
  "image/webp",
]);

const ALLOWED_EXTENSIONS = new Set([
  ".pdf",
  ".doc",
  ".docx",
  ".ppt",
  ".pptx",
  ".xls",
  ".xlsx",
  ".zip",
  ".txt",
  ".md",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
]);

export type StorageFolder = "materials" | "questions" | "submissions";

export function isValidCidyStoragePath(
  path: string | null | undefined
): path is string {
  if (!path || typeof path !== "string") return false;
  if (path.includes("..") || isExternalUrl(path)) return false;
  return CIDY_STORAGE_PATH_PATTERN.test(path);
}

export function sanitizeFileName(name: string): string {
  const trimmed = name.trim() || "file";
  const lastDot = trimmed.lastIndexOf(".");
  const base = lastDot > 0 ? trimmed.slice(0, lastDot) : trimmed;
  const ext = lastDot > 0 ? trimmed.slice(lastDot).toLowerCase() : "";
  const safeBase = base
    .normalize("NFKD")
    .replace(/[^\w.-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
  const safeExt = ext.replace(/[^a-z0-9.]/g, "").slice(0, 10);
  return `${safeBase || "berkas"}${safeExt}`;
}

export function validateStorageFile(file: File): string | null {
  if (!file) return "File tidak ditemukan.";
  if (file.size === 0) return "File kosong tidak dapat diunggah.";
  if (file.size > MAX_FILE_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return `Ukuran file (${sizeMb} MB) melebihi batas maksimal 15 MB.`;
  }

  const lastDot = file.name.lastIndexOf(".");
  const ext = lastDot > 0 ? file.name.slice(lastDot).toLowerCase() : "";
  if (!ext || !ALLOWED_EXTENSIONS.has(ext)) {
    return "Tipe file tidak didukung. Gunakan PDF, Office, ZIP, TXT/MD, atau gambar PNG/JPG/WebP.";
  }

  if (file.type && !ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
    return "Format MIME file tidak diizinkan untuk keamanan penyimpanan.";
  }

  return null;
}

export function isExternalUrl(value: string | null | undefined): boolean {
  if (!value) return false;
  return /^https?:\/\//i.test(value);
}

export function getFileKind(
  fileNameOrPath: string | null | undefined
): "pdf" | "image" | "other" {
  if (!fileNameOrPath) return "other";
  const clean = fileNameOrPath.split("?")[0].toLowerCase();
  if (clean.endsWith(".pdf")) return "pdf";
  if (/\.(png|jpe?g|webp)$/.test(clean)) return "image";
  return "other";
}

export async function uploadCidyFile(
  supabase: SupabaseClient,
  userId: string,
  folder: StorageFolder,
  file: File
): Promise<{ path: string; fileName: string }> {
  const validationError = validateStorageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const sanitized = sanitizeFileName(file.name);
  const path = `${userId}/${folder}/${Date.now()}-${sanitized}`;

  const { error } = await supabase.storage
    .from(CIDY_BUCKET)
    .upload(path, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type || undefined,
    });

  if (error) {
    throw new Error(`Gagal mengunggah file: ${error.message}`);
  }

  return { path, fileName: file.name };
}

export async function createCidySignedUrl(
  supabase: SupabaseClient,
  path: string,
  expiresInSeconds = 3600,
  downloadFileName?: string
): Promise<string> {
  if (!isValidCidyStoragePath(path)) {
    throw new Error("Path berkas tidak valid.");
  }

  const { data, error } = await supabase.storage
    .from(CIDY_BUCKET)
    .createSignedUrl(
      path,
      expiresInSeconds,
      downloadFileName ? { download: downloadFileName } : undefined
    );

  if (error || !data?.signedUrl) {
    throw new Error("Gagal membuat tautan pratinjau. Berkas tidak ditemukan.");
  }

  return data.signedUrl;
}

export async function deleteCidyFile(
  supabase: SupabaseClient,
  paths: Array<string | null | undefined>
): Promise<void> {
  const validPaths = paths.filter((p): p is string => isValidCidyStoragePath(p));
  if (validPaths.length === 0) return;

  const { error } = await supabase.storage.from(CIDY_BUCKET).remove(validPaths);
  if (error) {
    console.error("[storage] Gagal menghapus berkas dari cidy-files:", error.message);
  }
}
