import { Suspense } from "react";
import type { Metadata } from "next";
import { getDashboardData } from "@/lib/data/dashboard";
import { AppShell } from "@/components/layout/AppShell";
import { PageSkeleton } from "@/components/layout/PageSkeleton";
import { ScheduleClient } from "@/components/schedule/ScheduleClient";

export const metadata: Metadata = {
  title: "Jadwal Kuliah",
};

async function ScheduleContent() {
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
      <ScheduleClient
        activeSemester={data.activeSemester}
        courses={data.courses}
        schedules={data.schedules}
        defaultReminderMin={data.profile?.default_class_reminder_min ?? 15}
        serverNowIso={data.serverNowIso}
      />
    </AppShell>
  );
}

export default function SchedulePage() {
  return (
    <Suspense fallback={<PageSkeleton variant="schedule" />}>
      <ScheduleContent />
    </Suspense>
  );
}
