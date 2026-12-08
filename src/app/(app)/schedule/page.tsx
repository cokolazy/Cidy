import { Suspense } from "react";
import type { Metadata } from "next";
import { getDashboardData } from "@/lib/data/dashboard";
import { PageSkeleton } from "@/components/layout/PageSkeleton";
import { ScheduleClient } from "@/components/schedule/ScheduleClient";

export const metadata: Metadata = {
  title: "Jadwal Kuliah",
};

async function ScheduleContent() {
  const data = await getDashboardData();

  return (
    <ScheduleClient
      activeSemester={data.activeSemester}
      courses={data.courses}
      schedules={data.schedules}
      defaultReminderMin={data.profile?.default_class_reminder_min ?? 15}
      serverNowIso={data.serverNowIso}
    />
  );
}

export default function SchedulePage() {
  return (
    <Suspense fallback={<PageSkeleton variant="schedule" contentOnly />}>
      <ScheduleContent />
    </Suspense>
  );
}
