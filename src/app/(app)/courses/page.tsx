import { Suspense } from "react";
import type { Metadata } from "next";
import { getDashboardData } from "@/lib/data/dashboard";
import { PageSkeleton } from "@/components/layout/PageSkeleton";
import { CoursesClient } from "@/components/courses/CoursesClient";

export const metadata: Metadata = {
  title: "Mata Kuliah",
};

async function CoursesContent() {
  const data = await getDashboardData();

  return (
    <CoursesClient
      userId={data.user.id}
      semesters={data.semesters}
      activeSemester={data.activeSemester}
      allCourses={data.allCourses}
      courseProgress={data.courseProgress}
    />
  );
}

export default function CoursesPage() {
  return (
    <Suspense fallback={<PageSkeleton variant="courses" contentOnly />}>
      <CoursesContent />
    </Suspense>
  );
}
