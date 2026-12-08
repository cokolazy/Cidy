import { Suspense } from "react";
import type { Metadata } from "next";
import { getDashboardData } from "@/lib/data/dashboard";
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
    <AssignmentsClient
      userId={data.user.id}
      activeSemester={data.activeSemester}
      courses={data.courses}
      assignments={data.assignments}
      initialOpenId={resolvedSearch.open}
      serverNowIso={data.serverNowIso}
    />
  );
}

export default function AssignmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ open?: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton variant="assignments" contentOnly />}>
      <AssignmentsContent searchParams={searchParams} />
    </Suspense>
  );
}
