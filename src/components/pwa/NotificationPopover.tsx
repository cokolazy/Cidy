"use client";

import Link from "next/link";
import {
  Bell,
  BellOff,
  Calendar,
  ClipboardCheck,
  Download,
  Loader2,
  Send,
  X,
} from "lucide-react";
import type { Assignment, ReminderLog, Schedule } from "@/types/database";
import type { PwaPushState } from "@/components/pwa/usePwaPush";
import { AnimatedModal } from "@/components/motion/MotionPrimitives";
import { cn } from "@/lib/utils";

interface NotificationPopoverProps {
  pushState: PwaPushState;
  busy: boolean;
  canInstall: boolean;
  reminderLogs: ReminderLog[];
  schedules: Schedule[];
  assignments: Assignment[];
  onEnablePush: () => void;
  onDisablePush: () => void;
  onSendTestPush: () => void;
  onInstallApp: () => void;
  onClose: () => void;
}

function getStatusBadge(pushState: PwaPushState) {
  if (!pushState.supported || pushState.permission === "unsupported") {
    return {
      label: "Tidak Didukung",
      cls: "bg-slate-100 text-slate-600",
    };
  }
  if (pushState.permission === "denied") {
    return {
      label: "Diblokir",
      cls: "bg-red-50 text-red-700",
    };
  }
  if (pushState.subscribed && pushState.permission === "granted") {
    return {
      label: "Aktif",
      cls: "bg-emerald-50 text-emerald-700",
    };
  }
  return {
    label: "Belum Aktif",
    cls: "bg-amber-50 text-amber-800",
  };
}

export function NotificationPopover({
  pushState,
  busy,
  canInstall,
  reminderLogs,
  schedules,
  assignments,
  onEnablePush,
  onDisablePush,
  onSendTestPush,
  onInstallApp,
  onClose,
}: NotificationPopoverProps) {
  const status = getStatusBadge(pushState);
  const scheduleById = new Map(schedules.map((s) => [s.id, s]));
  const assignmentById = new Map(assignments.map((a) => [a.id, a]));

  const upcomingFallback = assignments
    .filter((a) => a.status !== "submitted")
    .slice(0, 4);

  return (
    <AnimatedModal
      onClose={onClose}
      ariaLabel="Pusat Notifikasi Cidy"
      align="end"
      variant="popover"
      backdropClassName="bg-slate-900/20 backdrop-blur-[2px]"
      panelClassName="max-w-sm p-5 space-y-4 max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-5rem)] lg:max-h-[80vh] overflow-y-auto overflow-x-hidden thin-scrollbar"
    >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-bold text-on-surface">
              Pusat Notifikasi
            </h2>
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                status.cls
              )}
            >
              {status.label}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pusat notifikasi"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-recessed text-on-surface-muted hover:text-on-surface cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Push Controls */}
        <div className="rounded-2xl bg-surface-recessed p-3.5 space-y-2.5">
          <p className="text-xs text-on-surface-muted leading-relaxed">
            {pushState.permission === "denied"
              ? "Izin notifikasi diblokir di browser. Buka pengaturan situs browser untuk mengizinkan notifikasi."
              : pushState.subscribed
              ? "Perangkat ini terdaftar untuk menerima pengingat kelas Zoom dan deadline tugas secara otomatis."
              : "Aktifkan Web Push agar pengingat kelas Zoom & deadline tugas muncul meski tab Cidy ditutup."}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {pushState.subscribed ? (
              <button
                type="button"
                disabled={busy}
                onClick={onDisablePush}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full floating-pill px-3 text-xs font-semibold text-on-surface-muted hover:text-red-600 disabled:opacity-50 cursor-pointer"
              >
                {busy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <BellOff className="h-3.5 w-3.5" />
                )}
                <span>Nonaktifkan</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={busy || !pushState.supported}
                onClick={onEnablePush}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
              >
                {busy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Bell className="h-3.5 w-3.5" />
                )}
                <span>Aktifkan Push Notification</span>
              </button>
            )}

            <button
              type="button"
              disabled={busy || !pushState.supported}
              onClick={onSendTestPush}
              className="inline-flex h-9 items-center gap-1.5 rounded-full floating-pill px-3.5 text-xs font-semibold text-primary disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Kirim Test Push</span>
            </button>
          </div>
        </div>

        {/* Optional Install App CTA */}
        {canInstall && (
          <button
            type="button"
            onClick={onInstallApp}
            className="flex w-full items-center justify-between gap-2 rounded-2xl bg-cobalt-soft border border-sky-glass/60 px-3.5 py-2.5 text-xs font-bold text-primary hover:bg-blue-100/70 transition cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Download className="h-4 w-4" />
              <span>Install Aplikasi Cidy</span>
            </span>
            <span className="rounded-full bg-white px-2 py-0.5 text-[10px]">
              PWA
            </span>
          </button>
        )}

        {/* Recent Reminder Logs OR Urgent Agenda Fallback */}
        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-muted">
            {reminderLogs.length > 0
              ? "5 Riwayat Pengingat Terakhir"
              : "Agenda Mendesak Terdekat"}
          </p>

          {reminderLogs.length > 0 ? (
            <div className="space-y-2">
              {reminderLogs.slice(0, 5).map((log) => {
                const isSchedule = log.reference_type === "schedule";
                const sch = isSchedule
                  ? scheduleById.get(log.reference_id)
                  : undefined;
                const asn = !isSchedule
                  ? assignmentById.get(log.reference_id)
                  : undefined;

                const label = isSchedule
                  ? sch?.course?.name || "Pengingat Kelas"
                  : asn?.title || "Pengingat Tugas";
                const sentTime = new Date(log.sent_at).toLocaleString("id-ID", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                });

                return (
                  <Link
                    key={log.id}
                    href={isSchedule ? "/schedule" : "/assignments"}
                    onClick={onClose}
                    className="flex items-start gap-2.5 rounded-2xl bg-surface-recessed px-3 py-2.5 hover:bg-cobalt-soft/60 transition"
                  >
                    {isSchedule ? (
                      <Calendar className="h-4 w-4 text-violet-start shrink-0 mt-0.5" />
                    ) : (
                      <ClipboardCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-on-surface truncate">
                        {label}
                      </p>
                      <p className="text-[10px] text-on-surface-muted">
                        Terkirim {sentTime} • Key {log.reminder_key}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : upcomingFallback.length > 0 ? (
            <div className="space-y-2">
              {upcomingFallback.map((asn) => (
                <Link
                  key={asn.id}
                  href={`/assignments?open=${asn.id}`}
                  onClick={onClose}
                  className="flex items-start gap-2.5 rounded-2xl bg-surface-recessed px-3 py-2.5 hover:bg-cobalt-soft/60 transition"
                >
                  <ClipboardCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-on-surface truncate">
                      {asn.title}
                    </p>
                    <p className="text-[10px] text-on-surface-muted">
                      {asn.course?.short_code ?? "Tugas"} • Deadline{" "}
                      {new Date(asn.due_at).toLocaleString("id-ID", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="rounded-2xl bg-surface-recessed p-4 text-center text-xs text-on-surface-muted">
              Belum ada riwayat pengingat terkirim.
            </p>
          )}
        </div>
    </AnimatedModal>
  );
}
