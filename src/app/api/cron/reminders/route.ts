import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendPushToUser } from "@/lib/push/webpush";
import { sanitizeExternalUrl } from "@/lib/security/url";
import type { Assignment, Course, Profile, Schedule } from "@/types/database";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };
const SUBSCRIPTION_PAGE_SIZE = 500;

const WEEKDAY_TO_DOW: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

function jsonNoStore(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE_HEADERS });
}

function isAuthorizedCron(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;

  const authHeader = request.headers.get("authorization") ?? "";
  const bearerToken = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const fallbackToken = (request.headers.get("x-cron-secret") ?? "").trim();
  const provided = bearerToken || fallbackToken;

  if (!provided) return false;

  // Bandingkan SHA-256 digest agar panjang CRON_SECRET tidak bocor via timing
  const expectedHash = crypto.createHash("sha256").update(secret).digest();
  const providedHash = crypto.createHash("sha256").update(provided).digest();
  return crypto.timingSafeEqual(expectedHash, providedHash);
}

function getJakartaNow(now: Date): {
  dateStr: string;
  dayOfWeek: number;
  nowMinutes: number;
  timeStr: string;
} {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);

  const pick = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "";

  const year = pick("year");
  const month = pick("month");
  const day = pick("day");
  const weekday = pick("weekday");
  const hour = Number(pick("hour")) || 0;
  const minute = Number(pick("minute")) || 0;

  return {
    dateStr: `${year}-${month}-${day}`,
    dayOfWeek: WEEKDAY_TO_DOW[weekday] ?? 1,
    nowMinutes: hour * 60 + minute,
    timeStr: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
  };
}

function parseTimeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function formatHoursLeft(hoursLeft: number): string {
  if (hoursLeft < 1) {
    return `${Math.max(1, Math.round(hoursLeft * 60))} menit lagi`;
  }
  if (hoursLeft < 24) {
    return `${Math.round(hoursLeft)} jam lagi`;
  }
  const days = Math.floor(hoursLeft / 24);
  const remHours = Math.round(hoursLeft % 24);
  return remHours > 0 ? `${days} hari ${remHours} jam lagi` : `${days} hari lagi`;
}

async function claimReminderLog(
  admin: ReturnType<typeof createAdminClient>,
  params: {
    userId: string;
    referenceType: "schedule" | "assignment";
    referenceId: string;
    reminderKey: string;
  }
): Promise<{ claimed: true; logId: string } | { claimed: false }> {
  const { data, error } = await admin
    .from("reminder_logs")
    .insert({
      user_id: params.userId,
      reference_type: params.referenceType,
      reference_id: params.referenceId,
      reminder_key: params.reminderKey,
    })
    .select("id")
    .single();

  if (error) {
    // 23505 = unique_violation -> pengingat ini sudah diklaim/terkirim sebelumnya
    if (error.code !== "23505") {
      console.error("[cron/reminders] gagal klaim reminder_logs:", error.message);
    }
    return { claimed: false };
  }

  return { claimed: true, logId: String(data.id) };
}

async function releaseReminderClaim(
  admin: ReturnType<typeof createAdminClient>,
  logId: string
) {
  await admin.from("reminder_logs").delete().eq("id", logId);
}

async function listSubscribedUserIds(
  admin: ReturnType<typeof createAdminClient>
): Promise<string[]> {
  const userIds = new Set<string>();
  let from = 0;

  while (true) {
    const { data, error } = await admin
      .from("push_subscriptions")
      .select("user_id")
      .order("id", { ascending: true })
      .range(from, from + SUBSCRIPTION_PAGE_SIZE - 1);

    if (error) {
      throw new Error(`Query push_subscriptions gagal: ${error.message}`);
    }

    const rows = data ?? [];
    for (const row of rows) {
      if (typeof row.user_id === "string" && row.user_id) {
        userIds.add(row.user_id);
      }
    }

    if (rows.length < SUBSCRIPTION_PAGE_SIZE) break;
    from += SUBSCRIPTION_PAGE_SIZE;
  }

  return Array.from(userIds);
}

async function runReminders(request: NextRequest) {
  if (!isAuthorizedCron(request)) {
    return jsonNoStore({ ok: false, error: "Unauthorized cron request." }, 401);
  }

  try {
    const admin = createAdminClient();
    const now = new Date();
    const nowMs = now.getTime();
    const nowIso = now.toISOString();
    const wib = getJakartaNow(now);
    const maxDueIso = new Date(nowMs + 72 * 3600 * 1000).toISOString();

    const subscribedUserIds = await listSubscribedUserIds(admin);

    let classRemindersSent = 0;
    let taskRemindersSent = 0;

    for (const userId of subscribedUserIds) {
      const [profileRes, semestersRes] = await Promise.all([
        admin
          .from("profiles")
          .select(
            "id, default_class_reminder_min, default_task_reminders_hours"
          )
          .eq("id", userId)
          .maybeSingle(),
        admin
          .from("semesters")
          .select("id")
          .eq("user_id", userId)
          .eq("is_active", true),
      ]);

      if (profileRes.error || semestersRes.error) {
        console.error(
          "[cron/reminders] gagal memuat profil/semester user:",
          profileRes.error?.message || semestersRes.error?.message
        );
        continue;
      }

      const activeSemesterIds = (semestersRes.data ?? []).map((s) => s.id);
      if (activeSemesterIds.length === 0) continue;

      const { data: activeCoursesData, error: coursesErr } = await admin
        .from("courses")
        .select("id, user_id, semester_id, name, short_code")
        .eq("user_id", userId)
        .eq("is_archived", false)
        .in("semester_id", activeSemesterIds);

      if (coursesErr) {
        console.error("[cron/reminders] gagal memuat courses:", coursesErr.message);
        continue;
      }

      const activeCourses = (activeCoursesData as Pick<
        Course,
        "id" | "user_id" | "semester_id" | "name" | "short_code"
      >[] | null) ?? [];

      if (activeCourses.length === 0) continue;

      const courseMap = new Map(activeCourses.map((c) => [c.id, c]));
      const activeCourseIds = activeCourses.map((c) => c.id);

      const [schedulesRes, assignmentsRes] = await Promise.all([
        admin
          .from("schedules")
          .select(
            "id, user_id, course_id, day_of_week, start_time, room, meeting_url, meeting_id, reminder_minutes"
          )
          .eq("user_id", userId)
          .eq("day_of_week", wib.dayOfWeek)
          .in("course_id", activeCourseIds),
        admin
          .from("assignments")
          .select("id, user_id, course_id, title, due_at, status")
          .eq("user_id", userId)
          .neq("status", "submitted")
          .gte("due_at", nowIso)
          .lte("due_at", maxDueIso)
          .in("course_id", activeCourseIds),
      ]);

      if (schedulesRes.error || assignmentsRes.error) {
        console.error(
          "[cron/reminders] gagal memuat jadwal/tugas:",
          schedulesRes.error?.message || assignmentsRes.error?.message
        );
        continue;
      }

      const profile = (profileRes.data as Pick<
        Profile,
        "id" | "default_class_reminder_min" | "default_task_reminders_hours"
      > | null) ?? null;

      const schedules = (schedulesRes.data as Pick<
        Schedule,
        | "id"
        | "user_id"
        | "course_id"
        | "day_of_week"
        | "start_time"
        | "room"
        | "meeting_url"
        | "meeting_id"
        | "reminder_minutes"
      >[] | null) ?? [];

      const assignments = (assignmentsRes.data as Pick<
        Assignment,
        "id" | "user_id" | "course_id" | "title" | "due_at" | "status"
      >[] | null) ?? [];

      // 1. Cek Pengingat Kelas (schedules)
      for (const sch of schedules) {
        const course = courseMap.get(sch.course_id);
        if (!course || course.user_id !== sch.user_id) continue;

        const reminderWindow =
          sch.reminder_minutes ?? profile?.default_class_reminder_min ?? 15;
        const startMinutes = parseTimeToMinutes(sch.start_time);
        const diffMin = startMinutes - wib.nowMinutes;

        if (diffMin < 0 || diffMin > reminderWindow) continue;

        const startLabel = sch.start_time.slice(0, 5);
        const reminderKey = `${wib.dateStr}_${startLabel}`;

        const claim = await claimReminderLog(admin, {
          userId,
          referenceType: "schedule",
          referenceId: sch.id,
          reminderKey,
        });
        if (!claim.claimed) continue;

        const pushRes = await sendPushToUser(admin, userId, {
          title:
            diffMin === 0
              ? `Kelas ${course.name} dimulai sekarang`
              : `Kelas ${course.name} mulai ${diffMin} menit lagi`,
          body: `${startLabel} WIB${sch.room ? ` • ${sch.room}` : ""}${
            sch.meeting_id ? ` • ID: ${sch.meeting_id}` : ""
          }`,
          url: "/schedule",
          meetingUrl: sanitizeExternalUrl(sch.meeting_url),
          tag: `class-${sch.id}-${reminderKey}`,
        });

        if (pushRes.sent > 0) {
          classRemindersSent += 1;
        } else {
          await releaseReminderClaim(admin, claim.logId);
        }
      }

      // 2. Cek Pengingat Tugas (assignments jatuh tempo <= 72 jam)
      const rawThresholds =
        Array.isArray(profile?.default_task_reminders_hours) &&
        profile.default_task_reminders_hours.length > 0
          ? profile.default_task_reminders_hours.slice(0, 10)
          : [72, 24, 3];

      const sortedAsc = [...rawThresholds]
        .filter((h) => Number.isFinite(h) && h > 0)
        .sort((a, b) => a - b);

      for (const asn of assignments) {
        const course = courseMap.get(asn.course_id);
        if (!course || course.user_id !== asn.user_id) continue;

        const dueMs = new Date(asn.due_at).getTime();
        const hoursLeft = (dueMs - nowMs) / 3600000;
        if (hoursLeft <= 0) continue;

        const matchedThreshold = sortedAsc.find((h) => hoursLeft <= h);
        if (!matchedThreshold) continue;

        const reminderKey = `${matchedThreshold}h`;
        const claim = await claimReminderLog(admin, {
          userId,
          referenceType: "assignment",
          referenceId: asn.id,
          reminderKey,
        });
        if (!claim.claimed) continue;

        const pushRes = await sendPushToUser(admin, userId, {
          title: `Deadline Tugas: ${asn.title}`,
          body: `${course.short_code} • Jatuh tempo ${formatHoursLeft(hoursLeft)}`,
          url: `/assignments?open=${asn.id}`,
          tag: `task-${asn.id}-${reminderKey}`,
        });

        if (pushRes.sent > 0) {
          taskRemindersSent += 1;
        } else {
          await releaseReminderClaim(admin, claim.logId);
        }
      }
    }

    return jsonNoStore({
      ok: true,
      checkedAt: nowIso,
      wib: `${wib.dateStr} ${wib.timeStr} (day ${wib.dayOfWeek})`,
      usersChecked: subscribedUserIds.length,
      classRemindersSent,
      taskRemindersSent,
    });
  } catch (err) {
    console.error("[cron/reminders] error:", err);
    return jsonNoStore(
      { ok: false, error: "Terjadi kesalahan pada Cron Reminder Engine." },
      500
    );
  }
}

export async function GET(request: NextRequest) {
  return runReminders(request);
}

export async function POST(request: NextRequest) {
  return runReminders(request);
}
