import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getDashboardData } from "@/lib/data/dashboard";
import { PageSkeleton } from "@/components/layout/PageSkeleton";
import { CourseHubClient } from "@/components/courses/CourseHubClient";

export const metadata: Metadata = {
  title: "Course Hub",
};

async function CourseDetailContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const [{ id }, resolvedSearch, data] = await Promise.all([
    params,
    searchParams,
    getDashboardData(),
  ]);

  const course = data.allCourses.find((c) => c.id === id) ?? null;
  const courseSchedules = data.schedules.filter((s) => s.course_id === id);
  const courseMaterials = data.materials.filter((m) => m.course_id === id);
  const courseAssignments = data.assignments.filter((a) => a.course_id === id);
  const courseNotes = data.notes.filter((n) => n.course_id === id);

  if (!course) {
    return (
      <div className="bento-card p-8 text-center space-y-3">
        <h1 className="text-lg font-bold text-on-surface">
          Mata Kuliah Tidak Ditemukan
        </h1>
        <p className="text-xs text-on-surface-muted">
          Mata kuliah mungkin sudah dihapus atau berasal dari akun berbeda.
        </p>
        <Link
          href="/courses"
          className="inline-flex h-10 items-center gap-1.5 rounded-full floating-pill px-4 text-xs font-semibold text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Daftar Mata Kuliah</span>
        </Link>
      </div>
    );
  }

  return (
    <CourseHubClient
      userId={data.user.id}
      course={course}
      allActiveCourses={
        data.courses.some((c) => c.id === course.id)
          ? data.courses
          : [course, ...data.courses]
      }
      schedules={courseSchedules}
      materials={courseMaterials}
      assignments={courseAssignments}
      notes={courseNotes}
      initialTab={resolvedSearch.tab}
      defaultReminderMin={data.profile?.default_class_reminder_min ?? 15}
      serverNowIso={data.serverNowIso}
    />
  );
}

export default function CourseDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton variant="course-hub" contentOnly />}>
      <CourseDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
