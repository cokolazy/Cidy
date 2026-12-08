import { Suspense } from "react";
import { getDashboardData } from "@/lib/data/dashboard";
import { AppShell } from "@/components/layout/AppShell";
import { PageSkeleton } from "@/components/layout/PageSkeleton";
import { OnboardingBanner } from "@/components/dashboard/OnboardingBanner";
import { TimelineHeroCard } from "@/components/dashboard/TimelineHeroCard";
import { UrgentScheduleCard } from "@/components/dashboard/UrgentScheduleCard";
import { CourseProgressGrid } from "@/components/dashboard/CourseProgressGrid";
import { QuickNotesCard } from "@/components/dashboard/QuickNotesCard";
import {
  BentoCardItem,
  BentoStagger,
} from "@/components/motion/MotionPrimitives";

async function DashboardContent() {
  const data = await getDashboardData();
  const showOnboarding = !data.activeSemester || data.courses.length === 0;
  const firstName = data.user.fullName.split(/\s+/)[0] || "Kamu";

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
      <BentoStagger className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 lg:gap-5 items-stretch pb-6 lg:pb-0">
        {/* State Kosong / Onboarding Cepat */}
        {showOnboarding && (
          <BentoCardItem className="order-0 lg:order-none lg:col-span-12">
            <OnboardingBanner />
          </BentoCardItem>
        )}

        {/* Row 1 — Full-Width Hero Bento Card (mobile urutan ke-2 di bawah Urgent Card) */}
        <BentoCardItem className="order-2 lg:order-none lg:col-span-12">
          <TimelineHeroCard
            activeSemester={data.activeSemester}
            courses={data.courses}
            schedules={data.schedules}
            assignments={data.assignments}
            serverNowIso={data.serverNowIso}
          />
        </BentoCardItem>

        {/* Row 2 — 3-Column Bento Grid (mobile collapse ke 1 kolom dengan Urgent Card paling atas) */}
        <BentoCardItem className="order-1 lg:order-none lg:col-span-4">
          <UrgentScheduleCard
            schedules={data.schedules}
            assignments={data.assignments}
            serverNowIso={data.serverNowIso}
          />
        </BentoCardItem>

        <BentoCardItem className="order-3 lg:order-none lg:col-span-4">
          <CourseProgressGrid
            courses={data.courses}
            courseProgress={data.courseProgress}
          />
        </BentoCardItem>

        <BentoCardItem className="order-4 lg:order-none lg:col-span-4">
          <QuickNotesCard
            firstName={firstName}
            initialNotes={data.notes}
          />
        </BentoCardItem>
      </BentoStagger>
    </AppShell>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton variant="dashboard" />}>
      <DashboardContent />
    </Suspense>
  );
}
