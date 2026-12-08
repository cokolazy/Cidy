import { Suspense } from "react";
import type { Metadata } from "next";
import { getDashboardData } from "@/lib/data/dashboard";
import { AppShell } from "@/components/layout/AppShell";
import { PageSkeleton } from "@/components/layout/PageSkeleton";
import { AssignmentsClient } from "@/components/assignments/AssignmentsClient";

export const metadata: Metadata = {
  title: "Tugas & Deadline",
};

async function AssignmentsContent({
  searchParams,
}: {
  searchParams: Promise<{ open?: string }>;
}) {
  const [resolvedSearch, data] = await Promise.all([
    searchParams,
    getDashboardData(),
  ]);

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
      <AssignmentsClient
        userId={data.user.id}
        activeSemester={data.activeSemester}
        courses={data.courses}
        assignments={data.assignments}
        initialOpenId={resolvedSearch.open}
        serverNowIso={data.serverNowIso}
      />
    </AppShell>
  );
}

export default function AssignmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ open?: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton variant="assignments" />}>
      <AssignmentsContent searchParams={searchParams} />
    </Suspense>
  );
}
