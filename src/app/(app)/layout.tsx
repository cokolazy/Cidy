import { Suspense, type ReactNode } from "react";
import { loadShellData } from "@/lib/data/dashboard";
import { AppShell } from "@/components/layout/AppShell";
import { PageSkeleton } from "@/components/layout/PageSkeleton";

async function PersistentShell({ children }: { children: ReactNode }) {
  const shell = await loadShellData();

  return (
    <AppShell
      user={shell.user}
      campusLinks={shell.campusLinks}
      courses={shell.courses}
      schedules={shell.schedules}
      assignments={shell.assignments}
      materials={shell.materials}
      notes={shell.notes}
      semesters={shell.semesters}
      activeSemester={shell.activeSemester}
      reminderLogs={shell.reminderLogs}
      defaultClassReminderMin={shell.defaultClassReminderMin}
    >
      {children}
    </AppShell>
  );
}

export default function AppGroupLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<PageSkeleton variant="dashboard" />}>
      <PersistentShell>{children}</PersistentShell>
    </Suspense>
  );
}
