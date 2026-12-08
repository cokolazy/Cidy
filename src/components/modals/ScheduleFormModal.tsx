"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Video, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { sanitizeExternalUrl } from "@/lib/security/url";
import type { Course, Schedule, ScheduleMode } from "@/types/database";
import { AnimatedModal } from "@/components/motion/MotionPrimitives";
import { cn } from "@/lib/utils";

interface ScheduleFormModalProps {
  courses: Course[];
  schedule?: Schedule | null;
  defaultCourseId?: string;
  defaultReminderMin?: number;
  onClose: () => void;
  onSuccess?: (message: string) => void;
}

const DAY_OPTIONS = [
  { value: 1, label: "Senin" },
  { value: 2, label: "Selasa" },
  { value: 3, label: "Rabu" },
  { value: 4, label: "Kamis" },
  { value: 5, label: "Jumat" },
  { value: 6, label: "Sabtu" },
  { value: 7, label: "Minggu" },
];

const MODE_OPTIONS: { value: ScheduleMode; label: string }[] = [
  { value: "online", label: "Online (Zoom/Meet)" },
  { value: "offline", label: "Offline (Kampus)" },
  { value: "hybrid", label: "Hybrid" },
];

export function ScheduleFormModal({
  courses,
  schedule = null,
  defaultCourseId,
  defaultReminderMin = 15,
  onClose,
  onSuccess,
}: ScheduleFormModalProps) {
  const router = useRouter();
  const isEdit = Boolean(schedule);

  const [courseId, setCourseId] = useState(
    schedule?.course_id || defaultCourseId || courses[0]?.id || ""
  );
  const [dayOfWeek, setDayOfWeek] = useState(schedule?.day_of_week ?? 1);
  const [startTime, setStartTime] = useState(
    schedule?.start_time?.slice(0, 5) ?? "09:00"
  );
  const [endTime, setEndTime] = useState(
    schedule?.end_time?.slice(0, 5) ?? "10:40"
  );
  const [mode, setMode] = useState<ScheduleMode>(schedule?.mode ?? "online");
  const [room, setRoom] = useState(schedule?.room ?? "");
  const [meetingUrl, setMeetingUrl] = useState(schedule?.meeting_url ?? "");
  const [meetingId, setMeetingId] = useState(schedule?.meeting_id ?? "");
  const [meetingPasscode, setMeetingPasscode] = useState(
    schedule?.meeting_passcode ?? ""
  );
  const [reminderMinutes, setReminderMinutes] = useState(
    schedule?.reminder_minutes ?? defaultReminderMin
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    if (!courseId) {
      setErrorMsg("Pilih mata kuliah terlebih dahulu.");
      return;
    }

    if (endTime <= startTime) {
      setErrorMsg("Jam selesai harus lebih akhir daripada jam mulai.");
      return;
    }

    const cleanUrl = meetingUrl.trim();
    const normalizedUrl = cleanUrl
      ? sanitizeExternalUrl(cleanUrl, { autoHttps: true })
      : null;
    if (cleanUrl && !normalizedUrl) {
      setErrorMsg("URL meeting harus berupa alamat http:// atau https:// yang valid.");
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

      const payload = {
        course_id: courseId,
        day_of_week: dayOfWeek,
        start_time: `${startTime}:00`,
        end_time: `${endTime}:00`,
        mode,
        room: room.trim() || null,
        meeting_url: normalizedUrl,
        meeting_id: meetingId.trim() || null,
        meeting_passcode: meetingPasscode.trim() || null,
        reminder_minutes: Math.max(0, Number(reminderMinutes) || 0),
      };

      const { error } = isEdit && schedule
        ? await supabase
            .from("schedules")
            .update(payload)
            .eq("id", schedule.id)
            .eq("user_id", user.id)
        : await supabase
            .from("schedules")
            .insert({ ...payload, user_id: user.id });

      if (error) {
        setErrorMsg(`Gagal menyimpan jadwal: ${error.message}`);
        return;
      }

      onSuccess?.(
        isEdit ? "Jadwal kuliah diperbarui." : "Jadwal kuliah ditambahkan."
      );
      onClose();
      router.refresh();
    } catch {
      setErrorMsg("Terjadi gangguan jaringan saat menyimpan jadwal.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AnimatedModal
      onClose={onClose}
      ariaLabelledBy="schedule-modal-title"
      panelClassName="max-w-lg max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-1.5rem)] lg:max-h-[90vh] flex flex-col overflow-hidden"
    >
        <div className="shrink-0 flex items-center justify-between gap-2 px-5 pt-5 pb-3.5 sm:px-6 sm:pt-6 border-b border-border-subtle/70">
          <div>
            <h2
              id="schedule-modal-title"
              className="text-lg font-bold text-on-surface"
            >
              {isEdit ? "Edit Jadwal Kuliah" : "Tambah Jadwal Kuliah"}
            </h2>
            <p className="text-xs text-on-surface-muted mt-0.5">
              Simpan jam kuliah, ruang, dan link Zoom/Meet paten di satu tempat.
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

        {courses.length === 0 ? (
          <div className="rounded-2xl bg-surface-recessed p-5 text-center space-y-2">
            <p className="text-sm font-semibold text-on-surface">
              Belum ada mata kuliah aktif
            </p>
            <p className="text-xs text-on-surface-muted">
              Tambahkan mata kuliah terlebih dahulu di menu Mata Kuliah.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 min-w-0 overflow-x-hidden">
            <div className="min-w-0">
              <label
                htmlFor="sch-course"
                className="block text-xs font-semibold text-on-surface mb-1.5"
              >
                Mata Kuliah
              </label>
              <select
                id="sch-course"
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                required
                className="h-11 block w-full min-w-0 max-w-full box-border rounded-2xl border border-border-subtle bg-surface-recessed px-3.5 text-sm outline-none focus:border-cobalt focus:bg-white"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.short_code} — {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 min-w-0">
              <div className="min-w-0">
                <label
                  htmlFor="sch-day"
                  className="block text-xs font-semibold text-on-surface mb-1.5"
                >
                  Hari
                </label>
                <select
                  id="sch-day"
                  value={dayOfWeek}
                  onChange={(e) => setDayOfWeek(Number(e.target.value))}
                  className="h-11 block w-full min-w-0 max-w-full box-border rounded-2xl border border-border-subtle bg-surface-recessed px-3 text-sm outline-none focus:border-cobalt focus:bg-white"
                >
                  {DAY_OPTIONS.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="min-w-0 overflow-x-hidden">
                <label
                  htmlFor="sch-start"
                  className="block text-xs font-semibold text-on-surface mb-1.5"
                >
                  Mulai
                </label>
                <input
                  id="sch-start"
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="h-11 block w-full min-w-0 max-w-full box-border appearance-none rounded-2xl border border-border-subtle bg-surface-recessed px-3 text-sm outline-none focus:border-cobalt focus:bg-white"
                />
              </div>
              <div className="min-w-0 overflow-x-hidden">
                <label
                  htmlFor="sch-end"
                  className="block text-xs font-semibold text-on-surface mb-1.5"
                >
                  Selesai
                </label>
                <input
                  id="sch-end"
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="h-11 block w-full min-w-0 max-w-full box-border appearance-none rounded-2xl border border-border-subtle bg-surface-recessed px-3 text-sm outline-none focus:border-cobalt focus:bg-white"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-on-surface mb-1.5">
                Mode Perkuliahan
              </span>
              <div className="grid grid-cols-3 gap-2">
                {MODE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setMode(opt.value)}
                    className={cn(
                      "h-10 rounded-full text-xs font-semibold cursor-pointer px-2 truncate",
                      mode === opt.value
                        ? "floating-pill-active"
                        : "floating-pill text-on-surface-muted"
                    )}
                  >
                    {opt.label.split(" ")[0]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="sch-room"
                  className="block text-xs font-semibold text-on-surface mb-1.5"
                >
                  Ruang / Label Kelas
                </label>
                <input
                  id="sch-room"
                  type="text"
                  value={room}
                  onChange={(e) => setRoom(e.target.value)}
                  placeholder="Contoh: Zoom A / Lab Lt. 3"
                  className="h-11 w-full rounded-2xl border border-border-subtle bg-surface-recessed px-3.5 text-sm outline-none focus:border-cobalt focus:bg-white"
                />
              </div>
              <div>
                <label
                  htmlFor="sch-reminder"
                  className="block text-xs font-semibold text-on-surface mb-1.5"
                >
                  Pengingat (menit sebelumnya)
                </label>
                <input
                  id="sch-reminder"
                  type="number"
                  min={0}
                  max={180}
                  value={reminderMinutes}
                  onChange={(e) =>
                    setReminderMinutes(Number(e.target.value) || 0)
                  }
                  className="h-11 w-full rounded-2xl border border-border-subtle bg-surface-recessed px-3.5 text-sm outline-none focus:border-cobalt focus:bg-white"
                />
              </div>
            </div>

            <div className="rounded-2xl bg-surface-recessed p-4 space-y-3">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-on-surface">
                <Video className="h-3.5 w-3.5 text-violet-start" />
                <span>Link Zoom / Google Meet Paten (Opsional)</span>
              </p>

              <input
                type="text"
                value={meetingUrl}
                onChange={(e) => setMeetingUrl(e.target.value)}
                placeholder="https://zoom.us/j/... atau https://meet.google.com/..."
                aria-label="URL Meeting"
                className="h-10 w-full rounded-xl border border-border-subtle bg-white px-3 text-sm outline-none focus:border-cobalt"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={meetingId}
                  onChange={(e) => setMeetingId(e.target.value)}
                  placeholder="Meeting ID (mis. 845 2910 4821)"
                  aria-label="Meeting ID"
                  className="h-10 w-full rounded-xl border border-border-subtle bg-white px-3 text-sm outline-none focus:border-cobalt"
                />
                <input
                  type="text"
                  value={meetingPasscode}
                  onChange={(e) => setMeetingPasscode(e.target.value)}
                  placeholder="Passcode (mis. CIDY26)"
                  aria-label="Passcode"
                  className="h-10 w-full rounded-xl border border-border-subtle bg-white px-3 text-sm outline-none focus:border-cobalt"
                />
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
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-5 text-xs font-semibold text-white shadow-sm shadow-primary/25 hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                <span>{isEdit ? "Simpan Perubahan" : "Simpan Jadwal"}</span>
              </button>
            </div>
          </form>
        )}
        </div>
    </AnimatedModal>
  );
}
