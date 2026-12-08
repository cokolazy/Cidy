"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Globe, Loader2, Plus, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { sanitizeExternalUrl } from "@/lib/security/url";
import type { CampusLink } from "@/types/database";
import { AnimatedModal } from "@/components/motion/MotionPrimitives";
import { cn } from "@/lib/utils";

interface CampusLinksModalProps {
  open: boolean;
  onClose: () => void;
  links: CampusLink[];
  onSuccess?: (message: string) => void;
}

const COLOR_PRESETS = [
  { name: "Cobalt", bg: "#EFF6FF", text: "#2563EB" },
  { name: "Violet", bg: "#F5F3FF", text: "#7C3AED" },
  { name: "Emerald", bg: "#ECFDF5", text: "#059669" },
  { name: "Solar", bg: "#FEF9C3", text: "#A16207" },
  { name: "Rose", bg: "#FFF1F2", text: "#E11D48" },
  { name: "Slate", bg: "#F1F5F9", text: "#334155" },
];

export function CampusLinksModal({
  open,
  onClose,
  links,
  onSuccess,
}: CampusLinksModalProps) {
  const router = useRouter();
  const [label, setLabel] = useState("");
  const [shortCode, setShortCode] = useState("");
  const [url, setUrl] = useState("");
  const [selectedColor, setSelectedColor] = useState(0);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  async function handleAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedLabel = label.trim();
    const trimmedUrl = url.trim();
    const derivedShort = (
      shortCode.trim() ||
      trimmedLabel
        .split(/\s+/)
        .map((w) => w[0])
        .join("")
        .slice(0, 3)
    ).toUpperCase();

    if (!trimmedLabel || !trimmedUrl) {
      setErrorMsg("Nama portal dan URL wajib diisi.");
      return;
    }

    const normalizedUrl = sanitizeExternalUrl(trimmedUrl, { autoHttps: true });
    if (!normalizedUrl) {
      setErrorMsg("URL portal harus berupa alamat http:// atau https:// yang valid.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setErrorMsg("Sesi login habis. Silakan masuk ulang.");
        return;
      }

      const preset = COLOR_PRESETS[selectedColor] ?? COLOR_PRESETS[0];
      const { error } = await supabase.from("campus_links").insert({
        user_id: user.id,
        label: trimmedLabel,
        short_code: derivedShort.slice(0, 4) || "WEB",
        url: normalizedUrl,
        bg_hex: preset.bg,
        text_hex: preset.text,
      });

      if (error) {
        setErrorMsg(`Gagal menambahkan link: ${error.message}`);
        return;
      }

      setLabel("");
      setShortCode("");
      setUrl("");
      onSuccess?.(`Link "${trimmedLabel}" tersimpan ke Brankas.`);
      router.refresh();
    } catch {
      setErrorMsg("Terjadi gangguan koneksi saat menyimpan link.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setErrorMsg(null);
    setDeletingId(id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("campus_links")
        .delete()
        .eq("id", id);

      if (error) {
        setErrorMsg(`Gagal menghapus link: ${error.message}`);
        return;
      }

      onSuccess?.("Link kampus dihapus.");
      router.refresh();
    } catch {
      setErrorMsg("Terjadi kesalahan saat menghapus link.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <AnimatedModal
      onClose={onClose}
      ariaLabelledBy="campus-links-title"
      panelClassName="max-w-lg max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-1.5rem)] lg:max-h-[90vh] flex flex-col overflow-hidden"
    >
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 pt-5 pb-3.5 sm:px-6 sm:pt-6 border-b border-border-subtle/70">
          <div>
            <h2
              id="campus-links-title"
              className="text-lg font-bold text-on-surface"
            >
              Brankas Link Kampus
            </h2>
            <p className="text-xs text-on-surface-muted mt-0.5">
              Akses cepat SIAKAD, LMS, Google Drive, dan portal kuliah langsung dari header.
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

        {/* Existing Links */}
        <div className="space-y-2 mb-6">
          {links.length === 0 ? (
            <div className="rounded-2xl bg-surface-recessed px-4 py-5 text-center text-xs text-on-surface-muted">
              Belum ada link kampus tersimpan. Tambahkan SIAKAD, LMS, atau Drive di bawah.
            </div>
          ) : (
            links.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-2xl bg-surface-recessed px-3.5 py-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tracking-tight border border-white shadow-xs"
                    style={{
                      backgroundColor: item.bg_hex,
                      color: item.text_hex,
                    }}
                  >
                    {item.short_code}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-on-surface truncate">
                      {item.label}
                    </p>
                    {(() => {
                      const safeHref = sanitizeExternalUrl(item.url);
                      if (!safeHref) {
                        return (
                          <span className="text-xs text-on-surface-muted truncate block">
                            URL tidak valid
                          </span>
                        );
                      }
                      return (
                        <a
                          href={safeHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-primary hover:underline max-w-full truncate"
                        >
                          <span className="truncate">{item.url}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      );
                    })()}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={deletingId === item.id}
                  onClick={() => handleDelete(item.id)}
                  aria-label={`Hapus ${item.label}`}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-on-surface-muted hover:bg-red-50 hover:text-red-600 transition disabled:opacity-50 cursor-pointer"
                >
                  {deletingId === item.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                </button>
              </div>
            ))
          )}
        </div>

        {/* Add New Link Form */}
        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-border-subtle bg-white p-4 space-y-3.5"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-on-surface-muted">
            Tambah Link Baru
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="link-label"
                className="block text-xs font-semibold text-on-surface mb-1"
              >
                Nama Portal
              </label>
              <input
                id="link-label"
                type="text"
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Contoh: SIAKAD"
                className="h-10 w-full rounded-xl border border-border-subtle bg-surface-recessed px-3 text-sm text-on-surface outline-none focus:border-cobalt focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="link-code"
                className="block text-xs font-semibold text-on-surface mb-1"
              >
                Kode (2-4 huruf)
              </label>
              <input
                id="link-code"
                type="text"
                maxLength={4}
                value={shortCode}
                onChange={(e) => setShortCode(e.target.value.toUpperCase())}
                placeholder="SIA"
                className="h-10 w-full rounded-xl border border-border-subtle bg-surface-recessed px-3 text-sm font-semibold uppercase text-on-surface outline-none focus:border-cobalt focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="link-url"
              className="block text-xs font-semibold text-on-surface mb-1"
            >
              URL Portal
            </label>
            <div className="relative">
              <Globe className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-muted" />
              <input
                id="link-url"
                type="text"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://siakad.kampus.ac.id"
                className="h-10 w-full rounded-xl border border-border-subtle bg-surface-recessed pl-9 pr-3 text-sm text-on-surface outline-none focus:border-cobalt focus:bg-white"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-on-surface mb-1.5">
              Warna Lencana
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              {COLOR_PRESETS.map((preset, idx) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => setSelectedColor(idx)}
                  aria-label={`Warna ${preset.name}`}
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-full text-[10px] font-bold transition cursor-pointer",
                    selectedColor === idx
                      ? "ring-2 ring-primary ring-offset-2"
                      : "opacity-80 hover:opacity-100"
                  )}
                  style={{
                    backgroundColor: preset.bg,
                    color: preset.text,
                  }}
                >
                  {shortCode.slice(0, 3) || preset.name.slice(0, 2).toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-xs font-semibold text-white shadow-sm shadow-primary/25 hover:bg-blue-700 disabled:opacity-60 transition cursor-pointer"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Menyimpan...</span>
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                <span>Tambahkan ke Brankas</span>
              </>
            )}
          </button>
        </form>
        </div>
    </AnimatedModal>
  );
}
