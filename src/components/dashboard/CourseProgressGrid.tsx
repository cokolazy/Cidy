"use client";

import Link from "next/link";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { motion } from "motion/react";
import type { Course } from "@/types/database";
import type { CourseProgress } from "@/lib/data/dashboard";
import { EASE_SURFACE, SPRING_TACTILE } from "@/lib/motion";

interface CourseProgressGridProps {
  courses: Course[];
  courseProgress: Record<string, CourseProgress>;
}

export function CourseProgressGrid({
  courses,
  courseProgress,
}: CourseProgressGridProps) {
  const visibleCourses = courses.slice(0, 4);

  return (
    <section
      aria-label="Progress Mata Kuliah"
      className="bento-card p-4 sm:p-5 lg:p-5 flex flex-col justify-between h-full"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="text-base font-bold text-on-surface">
            Progress Mata Kuliah
          </h2>
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/materials"
              className="lg:hidden inline-flex items-center rounded-full bg-cobalt-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary"
            >
              Materi
            </Link>
            <Link
              href="/courses"
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary hover:underline"
            >
              <span>Semua</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {visibleCourses.length === 0 ? (
          <div className="rounded-[20px] bg-surface-recessed p-6 text-center space-y-2">
            <BookOpen className="mx-auto h-6 w-6 text-on-surface-muted" />
            <p className="text-sm font-semibold text-on-surface">
              Belum ada mata kuliah
            </p>
            <p className="text-xs text-on-surface-muted">
              Progress materi dan absensi tiap mata kuliah akan tampil dalam grid 2x2 di sini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:gap-3">
            {visibleCourses.map((course) => {
              const progress = courseProgress[course.id] ?? {
                completed: 0,
                total: 0,
              };
              const materialPct =
                progress.total > 0
                  ? Math.round((progress.completed / progress.total) * 100)
                  : 0;
              const attendancePct =
                course.total_meetings > 0
                  ? Math.min(
                      100,
                      Math.round(
                        (course.attended_meetings / course.total_meetings) * 100
                      )
                    )
                  : 0;

              return (
                <motion.div
                  key={course.id}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  transition={SPRING_TACTILE}
                  className="h-full"
                >
                  <Link
                    href={`/courses/${course.id}`}
                    className="group flex h-full flex-col justify-between rounded-[18px] lg:rounded-[20px] bg-white p-3 sm:p-4 lg:p-4 border border-slate-100/90 shadow-[0_8px_22px_-10px_rgba(15,23,42,0.09),0_1px_2px_rgba(15,23,42,0.04)] hover:border-sky-glass/80 hover:shadow-[0_14px_28px_-10px_rgba(37,99,235,0.16)] transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1.5 lg:gap-2 mb-2.5 lg:mb-3">
                        <span
                          className="flex h-8 w-8 lg:h-10 lg:w-10 items-center justify-center rounded-xl lg:rounded-2xl text-[11px] lg:text-xs font-bold text-white shadow-xs shrink-0"
                          style={{ backgroundColor: course.color_hex }}
                        >
                          {course.short_code.slice(0, 3)}
                        </span>
                        <span className="rounded-full bg-surface-recessed px-2 py-0.5 lg:px-2.5 lg:py-1 text-[10px] font-bold text-on-surface-muted shrink-0">
                          {course.credits} SKS
                        </span>
                      </div>

                      <h3 className="text-xs sm:text-sm font-bold text-on-surface leading-snug line-clamp-2 group-hover:text-primary transition min-h-[2rem] sm:min-h-[2.5rem]">
                        {course.name}
                      </h3>

                      <p className="mt-1 text-[10px] sm:text-[11px] font-medium text-on-surface-muted truncate">
                        Absensi {attendancePct}% ({course.attended_meetings}/
                        {course.total_meetings})
                      </p>
                    </div>

                    {/* Wide Progress Pill */}
                    <div className="mt-2.5 lg:mt-3.5">
                      <div className="relative h-6 lg:h-7 w-full overflow-hidden rounded-full bg-surface-recessed border border-slate-100">
                        {progress.completed > 0 && materialPct > 0 && (
                          <motion.div
                            initial={false}
                            animate={{ width: `${materialPct}%` }}
                            transition={{ duration: 0.35, ease: EASE_SURFACE }}
                            className="absolute inset-y-0 left-0 rounded-full opacity-22"
                            style={{ backgroundColor: course.color_hex }}
                          />
                        )}
                        <div className="relative z-10 flex h-full items-center justify-between px-2 lg:px-3 text-[10px] lg:text-[11px] font-bold text-on-surface">
                          <span className="truncate">
                            <span className="sm:hidden">
                              {progress.completed}/{progress.total} materi
                            </span>
                            <span className="hidden sm:inline">
                              {progress.completed}/{progress.total} materi selesai
                            </span>
                          </span>
                          <span
                            className="text-[10px] font-bold shrink-0 ml-1"
                            style={{ color: course.color_hex }}
                          >
                            {materialPct}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
