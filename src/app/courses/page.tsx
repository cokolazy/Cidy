import { Suspense } from "react";
import type { Metadata } from "next";
import { getDashboardData } from "@/lib/data/dashboard";
import { AppShell } from "@/components/layout/AppShell";
import { PageSkeleton } from "@/components/layout/PageSkeleton";
import { CoursesClient } from "@/components/courses/CoursesClient";

export const metadata: Metadata = {
  title: "Mata Kuliah",
};

async function CoursesContent() {
  const data = await getDashboardData();

  return (
    <AppShell
      user={data.user}
      campusLinks={data.campusLinks}
      courses={data.courses}
      schedules={data.schedules}
      assignments={data.assignments}
      materials={data.materials}
      notes={data.notes}
      semesters={data.semesters}
      activeSemester={data.activeSemester}
      reminderLogs={data.reminderLogs}
      defaultClassReminderMin={data.profile?.default_class_reminder_min ?? 15}
    >
      <CoursesClient
        userId={data.user.id}
        semesters={data.semesters}
        activeSemester={data.activeSemester}
        allCourses={data.allCourses}
        courseProgress={data.courseProgress}
      />
    </AppShell>
  );
}

export default function CoursesPage() {
  return (
    <Suspense fallback={<PageSkeleton variant="courses" />}>
      <CoursesContent />
    </Suspense>
  );
}
