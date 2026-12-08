"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Calendar,
  Check,
  ChevronDown,
  Download,
  Link2,
  Loader2,
  LogOut,
  User,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Semester } from "@/types/database";
import { AnimatedModal } from "@/components/motion/MotionPrimitives";
import { cn } from "@/lib/utils";

interface SettingsModalProps {
  userId: string;
  initialFullName: string;
  initialReminderMin: number;
  semesters: Semester[];
  activeSemesterId: string | null;
  canInstall?: boolean;
  onInstallApp?: () => void;
  onLogout?: () => void;
  onClose: () => void;
  onOpenCampusLinks: () => void;
  onSuccess?: (message: string) => void;
}

const REMINDER_PRESETS = [5, 10, 15, 30, 60];

export function SettingsModal({
  userId,
  initialFullName,
  initialReminderMin,
  semesters,
  activeSemesterId,
  canInstall = false,
  onInstallApp,
  onLogout,
  onClose,
  onOpenCampusLinks,
  onSuccess,
}: SettingsModalProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialFullName);
  const [reminderMin, setReminderMin] = useState(initialReminderMin);
  const [selectedSemesterId, setSelectedSemesterId] = useState(
    activeSemesterId ?? ""
  );
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleLogout() {
    if (onLogout) {
      onClose();
      onLogout();
      return;
    }
    setLoggingOut(true);
    try {
      if (typeof window !== "undefined" && "serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.ready.catch(() => null);
        const sub = await reg?.pushManager.getSubscription().catch(() => null);
        if (sub) {
          await sub.unsubscribe().catch(() => undefined);
          await fetch("/api/push/subscribe", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: sub.endpoint }),
          }).catch(() => undefined);
        }
      }
      if (typeof window !== "undefined" && "caches" in window) {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((key) => key.startsWith("cidy-"))
            .map((key) => caches.delete(key))
        );
      }
      const supabase = createClient();
      await supabase.auth.signOut();
      onClose();
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    const trimmedName = fullName.trim();
    if (!trimmedName) {
      setErrorMsg("Nama lengkap tidak boleh kosong.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();

      const { error: profileErr } = await supabase
        .from("profiles")
        .upsert(
          {
            id: userId,
            full_name: trimmedName,
            default_class_reminder_min: Math.max(0, Number(reminderMin) || 15),
          },
          { onConflict: "id" }
        );

      if (profileErr) {
        setErrorMsg(`Gagal menyimpan profil: ${profileErr.message}`);
        return;
      }

      if (selectedSemesterId && selectedSemesterId !== activeSemesterId) {
        await supabase
          .from("semesters")
          .update({ is_active: false })
          .eq("user_id", userId);

        const { error: semErr } = await supabase
          .from("semesters")
          .update({ is_active: true })
          .eq("id", selectedSemesterId)
          .eq("user_id", userId);

        if (semErr) {
          setErrorMsg(`Gagal mengganti semester aktif: ${semErr.message}`);
          return;
        }
      }

      onSuccess?.("Pengaturan profil dan semester berhasil disimpan.");
      onClose();
      router.refresh();
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan saat menyimpan pengaturan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AnimatedModal
      onClose={onClose}
      ariaLabelledBy="settings-modal-title"
      panelClassName="max-w-md max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-1.5rem)] lg:max-h-[90vh] flex flex-col overflow-hidden"
    >
        <div className="shrink-0 flex items-center justify-between gap-2 px-5 pt-5 pb-3.5 sm:px-6 sm:pt-6 border-b border-border-subtle/70">
          <div>
            <h2
              id="settings-modal-title"
              className="text-lg font-bold text-on-surface"
            >
              Pengaturan Cidy
            </h2>
            <p className="text-xs text-on-surface-muted mt-0.5">
              Ubah profil, pengingat kelas default, dan semester aktif.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan"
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
          <div>
            <label
              htmlFor="settings-fullname"
              className="block text-xs font-semibold text-on-surface mb-1.5"
            >
              Nama Lengkap
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-muted" />
              <input
                id="settings-fullname"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-11 w-full rounded-2xl border border-border-subtle bg-surface-recessed pl-10 pr-3.5 text-sm text-on-surface outline-none focus:border-cobalt focus:bg-white focus:ring-4 focus:ring-cobalt/10"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="settings-reminder"
              className="block text-xs font-semibold text-on-surface mb-1.5"
            >
              Pengingat Kelas Default (Menit Sebelum Mulai)
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {REMINDER_PRESETS.map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => setReminderMin(min)}
                  className={cn(
                    "h-8 rounded-full px-3 text-xs font-semibold cursor-pointer",
                    reminderMin === min
                      ? "floating-pill-active"
                      : "floating-pill text-on-surface-muted"
                  )}
                >
                  {min} mnt
                </button>
              ))}
            </div>
            <div className="relative">
              <Bell className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-muted" />
              <input
                id="settings-reminder"
                type="number"
                min={0}
                max={180}
                value={reminderMin}
                onChange={(e) => setReminderMin(Number(e.target.value) || 0)}
                className="h-10 w-full rounded-2xl border border-border-subtle bg-surface-recessed pl-10 pr-3.5 text-sm text-on-surface outline-none focus:border-cobalt focus:bg-white"
              />
            </div>
          </div>

          {semesters.length > 0 && (
            <div>
              <label
                htmlFor="settings-semester"
                className="block text-xs font-semibold text-on-surface mb-1.5"
              >
                Semester Aktif
              </label>
              <div className="flex h-11 w-full min-w-0 items-center gap-2.5 rounded-2xl border border-border-subtle bg-surface-recessed px-3.5 transition focus-within:border-cobalt focus-within:bg-white focus-within:ring-4 focus-within:ring-cobalt/10">
                <Calendar className="h-4 w-4 shrink-0 text-on-surface-muted" />
                <select
                  id="settings-semester"
                  value={selectedSemesterId}
                  onChange={(e) => setSelectedSemesterId(e.target.value)}
                  className="h-full block w-full min-w-0 flex-1 appearance-none bg-transparent text-sm text-on-surface outline-none truncate"
                >
                  {semesters.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.is_active ? "(Aktif)" : ""}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none h-4 w-4 shrink-0 text-on-surface-muted" />
              </div>
            </div>
          )}

          {canInstall && onInstallApp && (
            <div className="rounded-2xl bg-cobalt-soft border border-sky-glass/60 p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Download className="h-4 w-4 text-primary shrink-0" />
                <span className="text-xs font-bold text-primary truncate">
                  Install Aplikasi Cidy (PWA)
                </span>
              </div>
              <button
                type="button"
                onClick={onInstallApp}
                className="rounded-full bg-primary px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-700 cursor-pointer shrink-0"
              >
                Install
              </button>
            </div>
          )}

          <div className="rounded-2xl bg-surface-recessed p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Link2 className="h-4 w-4 text-primary shrink-0" />
              <span className="text-xs font-semibold text-on-surface truncate">
                Kelola Brankas Link Kampus
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCampusLinks();
              }}
              className="rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-primary shadow-2xs hover:bg-cobalt-soft cursor-pointer shrink-0"
            >
              Buka
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2">
            <button
              type="button"
              disabled={loggingOut}
              onClick={handleLogout}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-red-50 px-3.5 text-xs font-semibold text-red-600 hover:bg-red-100 disabled:opacity-60 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>

            <div className="flex items-center gap-2">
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
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-5 text-xs font-semibold text-white shadow-sm shadow-primary/25 hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                <span>Simpan</span>
              </button>
            </div>
          </div>
        </form>
        </div>
    </AnimatedModal>
  );
}
