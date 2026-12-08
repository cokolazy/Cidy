import { Suspense } from "react";
import type { Metadata } from "next";
import { getDashboardData } from "@/lib/data/dashboard";
import { PageSkeleton } from "@/components/layout/PageSkeleton";
import { MaterialsClient } from "@/components/materials/MaterialsClient";

export const metadata: Metadata = {
  title: "Materi Kuliah",
};

async function MaterialsContent({
  searchParams,
}: {
  searchParams: Promise<{ course?: string }>;
}) {
  const [resolvedSearch, data] = await Promise.all([
    searchParams,
    getDashboardData(),
  ]);

  const activeCourseIds = new Set(data.courses.map((c) => c.id));
  const semesterMaterials = data.activeSemester
    ? data.materials.filter((m) => activeCourseIds.has(m.course_id))
    : data.materials;

  return (
    <MaterialsClient
      userId={data.user.id}
      activeSemester={data.activeSemester}
      courses={data.courses}
      materials={semesterMaterials}
      initialCourseId={resolvedSearch.course}
    />
  );
}

export default function MaterialsPage({
  searchParams,
}: {
  searchParams: Promise<{ course?: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton variant="materials" contentOnly />}>
      <MaterialsContent searchParams={searchParams} />
    </Suspense>
  );
}
