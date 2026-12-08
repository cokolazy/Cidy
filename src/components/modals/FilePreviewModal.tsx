"use client";

import { useEffect, useState } from "react";
import { Download, ExternalLink, FileText, Loader2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { createCidySignedUrl, getFileKind } from "@/lib/supabase/storage";
import { AnimatedModal } from "@/components/motion/MotionPrimitives";

interface FilePreviewModalProps {
  path: string;
  fileName: string;
  onClose: () => void;
}

export function FilePreviewModal({
  path,
  fileName,
  onClose,
}: FilePreviewModalProps) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const kind = getFileKind(fileName || path);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const supabase = createClient();
        const url = await createCidySignedUrl(supabase, path, 3600);
        if (!cancelled) {
          setSignedUrl(url);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error ? err.message : "Gagal memuat berkas."
          );
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [path]);

  return (
    <AnimatedModal
      onClose={onClose}
      ariaLabel={`Pratinjau ${fileName}`}
      backdropClassName="bg-slate-900/45"
      panelClassName="flex flex-col max-w-4xl h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-1.5rem)] lg:h-[85vh] overflow-hidden"
    >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-border-subtle">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cobalt-soft text-primary">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-on-surface truncate">
                {fileName}
              </p>
              <p className="text-[11px] text-on-surface-muted">
                Tautan aman sementara berlaku 1 jam
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {signedUrl && (
              <>
                <a
                  href={signedUrl}
                  download={fileName}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-semibold text-white hover:bg-blue-700 transition"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Unduh</span>
                </a>
                <a
                  href={signedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Buka di tab baru"
                  className="flex h-9 w-9 items-center justify-center rounded-full floating-pill text-on-surface-muted hover:text-primary"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-recessed text-on-surface-muted hover:text-on-surface cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 bg-surface-recessed overflow-auto flex items-center justify-center p-4">
          {loading ? (
            <div className="flex flex-col items-center gap-2 text-xs text-on-surface-muted">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span>Menyiapkan pratinjau aman...</span>
            </div>
          ) : errorMsg ? (
            <div className="rounded-2xl bg-red-50 border border-red-200 px-5 py-4 text-xs font-medium text-red-700 max-w-md text-center">
              {errorMsg}
            </div>
          ) : signedUrl && kind === "pdf" ? (
            <iframe
              src={signedUrl}
              title={fileName}
              referrerPolicy="no-referrer"
              className="h-full w-full rounded-2xl bg-white border border-border-subtle"
            />
          ) : signedUrl && kind === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={signedUrl}
              alt={fileName}
              referrerPolicy="no-referrer"
              className="max-h-full max-w-full rounded-2xl object-contain shadow-sm"
            />
          ) : (
            <div className="bento-card p-6 text-center max-w-sm space-y-3">
              <FileText className="mx-auto h-8 w-8 text-primary" />
              <p className="text-sm font-bold text-on-surface">{fileName}</p>
              <p className="text-xs text-on-surface-muted">
                Pratinjau langsung hanya tersedia untuk PDF dan Gambar. Klik Unduh untuk membuka file ini di perangkat Anda.
              </p>
              {signedUrl && (
                <a
                  href={signedUrl}
                  download={fileName}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-xs font-semibold text-white hover:bg-blue-700 transition"
                >
                  <Download className="h-4 w-4" />
                  <span>Unduh File</span>
                </a>
              )}
            </div>
          )}
        </div>
    </AnimatedModal>
  );
}
