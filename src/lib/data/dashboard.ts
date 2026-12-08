import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type {
  Assignment,
  CampusLink,
  Course,
  Material,
  Profile,
  QuickNote,
  ReminderLog,
  Schedule,
  Semester,
} from "@/types/database";
import type { AppShellUser } from "@/components/layout/AppShell";

export interface CourseProgress {
  completed: number;
  total: number;
}

export interface DashboardData {
  user: AppShellUser;
  profile: Profile | null;
  activeSemester: Semester | null;
  semesters: Semester[];
  allCourses: Course[];
  courses: Course[];
  schedules: Schedule[];
  materials: Material[];
  courseProgress: Record<string, CourseProgress>;
  assignments: Assignment[];
  notes: QuickNote[];
  campusLinks: CampusLink[];
  reminderLogs: ReminderLog[];
  serverNowIso: string;
}

const fetchDashboardData = cache(async (): Promise<DashboardData> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    profileRes,
    semestersRes,
    coursesRes,
    schedulesRes,
    materialsRes,
    assignmentsRes,
    notesRes,
    campusLinksRes,
    reminderLogsRes,
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("semesters")
      .select("*")
      .eq("user_id", user.id)
      .order("is_active", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("courses")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("schedules")
      .select("*")
      .eq("user_id", user.id)
      .order("day_of_week", { ascending: true })
      .order("start_time", { ascending: true }),
    supabase
      .from("materials")
      .select("*")
      .eq("user_id", user.id)
      .order("week_number", { ascending: true }),
    supabase
      .from("assignments")
      .select("*")
      .eq("user_id", user.id)
      .order("due_at", { ascending: true }),
    supabase
      .from("notes")
      .select("*")
      .eq("user_id", user.id)
      .order("is_pinned", { ascending: false })
      .order("updated_at", { ascending: false }),
    supabase
      .from("campus_links")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("reminder_logs")
      .select("id, user_id, reference_type, reference_id, reminder_key, sent_at")
      .eq("user_id", user.id)
      .order("sent_at", { ascending: false })
      .limit(5),
  ]);

  const profile = (profileRes.data as Profile | null) ?? null;
  const semesters = (semestersRes.data as Semester[] | null) ?? [];
  const activeSemester =
    semesters.find((s) => s.is_active) ?? semesters[0] ?? null;

  const allCourses = (coursesRes.data as Course[] | null) ?? [];
  const activeCoursesInSemester = activeSemester
    ? allCourses.filter(
        (c) => c.semester_id === activeSemester.id && !c.is_archived
      )
    : allCourses.filter((c) => !c.is_archived);
  const courses = activeCoursesInSemester;

  const courseMap = new Map<string, Course>();
  for (const c of allCourses) {
    courseMap.set(c.id, c);
  }

  const courseIdSet = new Set(courses.map((c) => c.id));

  const rawSchedules = (schedulesRes.data as Schedule[] | null) ?? [];
  const schedules: Schedule[] = rawSchedules
    .filter((s) => (activeSemester ? courseIdSet.has(s.course_id) : true))
    .map((s) => ({
      ...s,
      course: courseMap.get(s.course_id),
    }));

  const materials = (materialsRes.data as Material[] | null) ?? [];
  const courseProgress: Record<string, CourseProgress> = {};
  for (const course of allCourses) {
    courseProgress[course.id] = { completed: 0, total: 0 };
  }
  for (const mat of materials) {
    if (!courseProgress[mat.course_id]) {
      courseProgress[mat.course_id] = { completed: 0, total: 0 };
    }
    courseProgress[mat.course_id].total += 1;
    if (mat.is_completed) {
      courseProgress[mat.course_id].completed += 1;
    }
  }

  const rawAssignments = (assignmentsRes.data as Assignment[] | null) ?? [];
  const assignments: Assignment[] = rawAssignments
    .filter((a) => (activeSemester ? courseIdSet.has(a.course_id) : true))
    .map((a) => ({
      ...a,
      course: courseMap.get(a.course_id),
    }));

  const notes = (notesRes.data as QuickNote[] | null) ?? [];
  const campusLinks = (campusLinksRes.data as CampusLink[] | null) ?? [];
  const reminderLogs = (reminderLogsRes.data as ReminderLog[] | null) ?? [];

  const fullName =
    profile?.full_name?.trim() ||
    (user.user_metadata?.full_name as string | undefined)?.trim() ||
    user.email?.split("@")[0] ||
    "Mahasiswa";

  return {
    user: {
      id: user.id,
      email: user.email ?? "",
      fullName,
      avatarUrl: profile?.avatar_url ?? null,
    },
    profile,
    activeSemester,
    semesters,
    allCourses,
    courses,
    schedules,
    materials,
    courseProgress,
    assignments,
    notes,
    campusLinks,
    reminderLogs,
    serverNowIso: new Date().toISOString(),
  };
});

export async function getDashboardData(): Promise<DashboardData> {
  // Hentikan runtime prefetch sebelum auth/Date.now() agar tidak memicu error prerender
  await io();
  return fetchDashboardData();
}

/**
 * Loader ringan untuk Persistent AppShell di src/app/(app)/layout.tsx.
 * Berbagi cache per-request dengan getDashboardData() agar tidak menduplikasi query Supabase saat initial load.
 */
export async function loadShellData() {
  const data = await getDashboardData();
  return {
    user: data.user,
    campusLinks: data.campusLinks,
    courses: data.courses,
    schedules: data.schedules,
    assignments: data.assignments,
    materials: data.materials,
    notes: data.notes,
    semesters: data.semesters,
    activeSemester: data.activeSemester,
    reminderLogs: data.reminderLogs,
    defaultClassReminderMin: data.profile?.default_class_reminder_min ?? 15,
  };
}
