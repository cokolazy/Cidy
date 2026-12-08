"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { CidyLogo } from "@/components/ui/CidyLogo";
import { EASE_SURFACE } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type PageSkeletonVariant =
  | "dashboard"
  | "schedule"
  | "courses"
  | "course-hub"
  | "materials"
  | "assignments";

interface PageSkeletonProps {
  variant?: PageSkeletonVariant;
  contentOnly?: boolean;
}

const SHIMMER_EASE = [0.4, 0, 0.2, 1] as const;

const skeletonContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.045,
    },
  },
};

const skeletonCardVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: EASE_SURFACE },
  },
};

function ShimmerBlock({
  className,
  delay = 0,
  reducedMotion = false,
}: {
  className?: string;
  delay?: number;
  reducedMotion?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative overflow-hidden rounded-xl bg-[#E9EEF5]/80",
        className
      )}
    >
      {!reducedMotion && (
        <motion.div
          initial={{ x: "-120%" }}
          animate={{ x: "140%" }}
          transition={{
            duration: 1.75,
            repeat: Infinity,
            ease: SHIMMER_EASE,
            delay,
          }}
          style={{
            background:
              "linear-gradient(105deg, transparent 15%, rgba(255,255,255,0.82) 50%, transparent 85%)",
          }}
          className="pointer-events-none absolute inset-0"
        />
      )}
    </div>
  );
}

function SkeletonCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div variants={skeletonCardVariants} className={className}>
      {children}
    </motion.div>
  );
}

function getActiveIndices(variant: PageSkeletonVariant) {
  switch (variant) {
    case "schedule":
      return { desktopRail: 1, desktopHeader: -1, mobileNav: 1 };
    case "courses":
    case "course-hub":
      return { desktopRail: 2, desktopHeader: 1, mobileNav: 2 };
    case "materials":
      return { desktopRail: 3, desktopHeader: 2, mobileNav: 3 };
    case "assignments":
      return { desktopRail: 4, desktopHeader: 3, mobileNav: 4 };
    case "dashboard":
    default:
      return { desktopRail: 0, desktopHeader: 0, mobileNav: 0 };
  }
}

function DashboardWireframe({ reducedMotion }: { reducedMotion: boolean }) {
  const timelineRows = [
    {
      bar1: { start: 1, span: 2, tint: "bg-[#EDE9FE]/55" },
      bar2: { start: 5, span: 3, tint: "bg-[#DBEAFE]/60" },
      bar3: { start: 10, span: 2, tint: "bg-[#DCFCE7]/55" },
    },
    {
      bar1: { start: 2, span: 2, tint: "bg-[#EDE9FE]/55" },
      bar2: { start: 7, span: 3, tint: "bg-[#DCFCE7]/55" },
      bar3: { start: 11, span: 3, tint: "bg-[#DBEAFE]/60" },
    },
    {
      bar1: { start: 1, span: 3, tint: "bg-[#DBEAFE]/60" },
      bar2: { start: 6, span: 2, tint: "bg-[#EDE9FE]/55" },
      bar3: { start: 9, span: 3, tint: "bg-[#EDE9FE]/55" },
    },
    {
      bar1: { start: 3, span: 2, tint: "bg-[#DCFCE7]/55" },
      bar2: { start: 8, span: 3, tint: "bg-[#DBEAFE]/60" },
      bar3: null,
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 lg:gap-5 items-stretch pb-6 lg:pb-0">
      {/* Row 1 Hero Timeline (desktop order 1, mobile order 2) */}
      <SkeletonCard className="order-2 lg:order-none lg:col-span-12">
        <div className="bento-card p-4 sm:p-5 lg:p-6 overflow-hidden">
          {/* Mobile Native Timeline Skeleton (< lg) */}
          <div className="lg:hidden space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <ShimmerBlock
                className="h-5 w-36 rounded-lg"
                delay={0.05}
                reducedMotion={reducedMotion}
              />
              <ShimmerBlock
                className="h-4 w-20 rounded-full"
                delay={0.1}
                reducedMotion={reducedMotion}
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <ShimmerBlock
                className="h-6 w-40 rounded-full bg-cobalt-soft/80"
                delay={0.12}
                reducedMotion={reducedMotion}
              />
              <ShimmerBlock
                className="h-8 w-20 rounded-full"
                delay={0.16}
                reducedMotion={reducedMotion}
              />
            </div>

            {/* 6 Date Strip Pills */}
            <div className="grid grid-cols-6 gap-1.5">
              {Array.from({ length: 6 }).map((_, idx) => (
                <ShimmerBlock
                  key={idx}
                  className={cn(
                    "h-14 rounded-2xl",
                    idx === 1 ? "bg-[#3B82F6]/25" : "bg-[#E9EEF5]/80"
                  )}
                  delay={0.06 * idx}
                  reducedMotion={reducedMotion}
                />
              ))}
            </div>

            {/* 2 Daily Agenda Cards */}
            <div className="space-y-2.5">
              {[
                "bg-[#EDE9FE]/45 border-[#DDD6FE]/60",
                "bg-[#DBEAFE]/45 border-[#BFDBFE]/70",
              ].map((tint, idx) => (
                <div
                  key={idx}
                  className={cn("rounded-[18px] p-3.5 border space-y-2", tint)}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ShimmerBlock
                        className="h-5 w-11 rounded-lg bg-white/80"
                        delay={0.15 + idx * 0.1}
                        reducedMotion={reducedMotion}
                      />
                      <ShimmerBlock
                        className="h-3.5 w-24 rounded-md bg-white/75"
                        delay={0.2 + idx * 0.1}
                        reducedMotion={reducedMotion}
                      />
                    </div>
                    <ShimmerBlock
                      className="h-5 w-14 rounded-full bg-white/85"
                      delay={0.22 + idx * 0.1}
                      reducedMotion={reducedMotion}
                    />
                  </div>
                  <ShimmerBlock
                    className="h-4 w-3/4 rounded-md bg-white/80"
                    delay={0.25 + idx * 0.1}
                    reducedMotion={reducedMotion}
                  />
                  <ShimmerBlock
                    className="h-3 w-1/2 rounded-md bg-white/70"
                    delay={0.28 + idx * 0.1}
                    reducedMotion={reducedMotion}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Desktop 14-Day Matrix Skeleton (lg+) */}
          <div className="hidden lg:block space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ShimmerBlock
                  className="h-6 w-52 rounded-lg"
                  delay={0.04}
                  reducedMotion={reducedMotion}
                />
                <ShimmerBlock
                  className="h-6 w-36 rounded-full bg-cobalt-soft/80"
                  delay={0.08}
                  reducedMotion={reducedMotion}
                />
              </div>
              <div className="flex items-center gap-2">
                <ShimmerBlock
                  className="h-9 w-28 rounded-full"
                  delay={0.12}
                  reducedMotion={reducedMotion}
                />
                <ShimmerBlock
                  className="h-9 w-24 rounded-full"
                  delay={0.16}
                  reducedMotion={reducedMotion}
                />
                <ShimmerBlock
                  className="h-9 w-28 rounded-full"
                  delay={0.2}
                  reducedMotion={reducedMotion}
                />
              </div>
            </div>

            {/* Date Headers */}
            <div className="grid grid-cols-[164px_1fr] items-end gap-3">
              <ShimmerBlock
                className="h-3.5 w-24 rounded-md"
                delay={0.06}
                reducedMotion={reducedMotion}
              />
              <div className="grid grid-cols-14 gap-1.5">
                {Array.from({ length: 14 }).map((_, idx) => (
                  <div key={idx} className="flex justify-center">
                    <ShimmerBlock
                      className={cn(
                        "h-11 w-11 rounded-2xl",
                        idx === 2 ? "bg-[#3B82F6]/25" : "bg-[#E9EEF5]/70"
                      )}
                      delay={0.03 * idx}
                      reducedMotion={reducedMotion}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Matrix Rows */}
            <div className="space-y-2.5">
              {timelineRows.map((row, rowIdx) => (
                <div
                  key={rowIdx}
                  className="grid grid-cols-[164px_1fr] items-center gap-3"
                >
                  <div className="flex items-center gap-2.5 px-2">
                    <ShimmerBlock
                      className="h-8 w-8 shrink-0 rounded-xl"
                      delay={0.08 * rowIdx}
                      reducedMotion={reducedMotion}
                    />
                    <div className="flex-1 space-y-1.5 min-w-0">
                      <ShimmerBlock
                        className="h-3.5 w-24 rounded-md"
                        delay={0.08 * rowIdx + 0.04}
                        reducedMotion={reducedMotion}
                      />
                      <ShimmerBlock
                        className="h-2.5 w-16 rounded-md"
                        delay={0.08 * rowIdx + 0.08}
                        reducedMotion={reducedMotion}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-14 gap-1.5 h-11 items-center rounded-xl bg-[#F5F7FA]/75 px-1">
                    <div
                      style={{
                        gridColumn: `${row.bar1.start} / span ${row.bar1.span}`,
                      }}
                    >
                      <ShimmerBlock
                        className={cn("h-9 w-full rounded-[14px]", row.bar1.tint)}
                        delay={0.1 + rowIdx * 0.09}
                        reducedMotion={reducedMotion}
                      />
                    </div>
                    <div
                      style={{
                        gridColumn: `${row.bar2.start} / span ${row.bar2.span}`,
                      }}
                    >
                      <ShimmerBlock
                        className={cn("h-9 w-full rounded-[14px]", row.bar2.tint)}
                        delay={0.18 + rowIdx * 0.09}
                        reducedMotion={reducedMotion}
                      />
                    </div>
                    {row.bar3 && (
                      <div
                        style={{
                          gridColumn: `${row.bar3.start} / span ${row.bar3.span}`,
                        }}
                      >
                        <ShimmerBlock
                          className={cn(
                            "h-9 w-full rounded-[14px]",
                            row.bar3.tint
                          )}
                          delay={0.26 + rowIdx * 0.09}
                          reducedMotion={reducedMotion}
                        />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </SkeletonCard>

      {/* Row 2 Col 1 — Urgent Schedule (mobile order 1) */}
      <SkeletonCard className="order-1 lg:order-none lg:col-span-4">
        <div className="bento-card p-4 sm:p-5 lg:p-5 h-full flex flex-col gap-3.5 lg:gap-4">
          <div className="flex items-center justify-between gap-2">
            <ShimmerBlock
              className="h-5 w-44 rounded-lg"
              delay={0.05}
              reducedMotion={reducedMotion}
            />
            <ShimmerBlock
              className="h-4 w-12 rounded-full"
              delay={0.1}
              reducedMotion={reducedMotion}
            />
          </div>

          {/* Warm Pastel Solar Highlight Card */}
          <div className="rounded-[22px] bg-[#FEF9C3]/70 border border-[#FDE68A]/50 p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <ShimmerBlock
                className="h-6 w-28 rounded-full bg-white/85"
                delay={0.08}
                reducedMotion={reducedMotion}
              />
              <ShimmerBlock
                className="h-5 w-12 rounded-full bg-[#FDE047]/45"
                delay={0.12}
                reducedMotion={reducedMotion}
              />
            </div>
            <div className="space-y-1.5">
              <ShimmerBlock
                className="h-5 w-4/5 rounded-lg bg-white/70"
                delay={0.14}
                reducedMotion={reducedMotion}
              />
              <ShimmerBlock
                className="h-3.5 w-1/2 rounded-md bg-white/55"
                delay={0.18}
                reducedMotion={reducedMotion}
              />
            </div>
            <div className="flex items-center gap-2">
              <ShimmerBlock
                className="h-7 w-28 rounded-full bg-white/75"
                delay={0.2}
                reducedMotion={reducedMotion}
              />
              <ShimmerBlock
                className="h-7 w-24 rounded-full bg-white/75"
                delay={0.24}
                reducedMotion={reducedMotion}
              />
            </div>
            <ShimmerBlock
              className="h-10 w-full rounded-full bg-white/90"
              delay={0.28}
              reducedMotion={reducedMotion}
            />
          </div>

          {/* 2 Secondary Upcoming Cards */}
          <div className="space-y-2.5">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-3 rounded-[18px] bg-[#F5F7FA] px-3.5 py-3"
              >
                <div className="flex-1 space-y-1.5 min-w-0">
                  <ShimmerBlock
                    className="h-3.5 w-32 rounded-md"
                    delay={0.24 + idx * 0.08}
                    reducedMotion={reducedMotion}
                  />
                  <ShimmerBlock
                    className="h-3.5 w-3/4 rounded-md"
                    delay={0.28 + idx * 0.08}
                    reducedMotion={reducedMotion}
                  />
                </div>
                <ShimmerBlock
                  className="h-9 w-9 shrink-0 rounded-full bg-white"
                  delay={0.32 + idx * 0.08}
                  reducedMotion={reducedMotion}
                />
              </div>
            ))}
          </div>
        </div>
      </SkeletonCard>

      {/* Row 2 Col 2 — Progress Mata Kuliah 2x2 Grid (mobile order 3) */}
      <SkeletonCard className="order-3 lg:order-none lg:col-span-4">
        <div className="bento-card p-4 sm:p-5 lg:p-5 h-full space-y-4">
          <div className="flex items-center justify-between gap-2">
            <ShimmerBlock
              className="h-5 w-40 rounded-lg"
              delay={0.1}
              reducedMotion={reducedMotion}
            />
            <ShimmerBlock
              className="h-4 w-14 rounded-full"
              delay={0.14}
              reducedMotion={reducedMotion}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-[18px] lg:rounded-[20px] bg-white border border-slate-100/90 p-3 sm:p-4 space-y-3 shadow-[0_8px_22px_-12px_rgba(15,23,42,0.08)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <ShimmerBlock
                    className="h-8 w-8 lg:h-10 lg:w-10 rounded-xl lg:rounded-2xl bg-cobalt-soft/90"
                    delay={0.12 + idx * 0.06}
                    reducedMotion={reducedMotion}
                  />
                  <ShimmerBlock
                    className="h-5 w-11 rounded-full"
                    delay={0.16 + idx * 0.06}
                    reducedMotion={reducedMotion}
                  />
                </div>
                <div className="space-y-1.5">
                  <ShimmerBlock
                    className="h-3.5 w-full rounded-md"
                    delay={0.18 + idx * 0.06}
                    reducedMotion={reducedMotion}
                  />
                  <ShimmerBlock
                    className="h-3 w-2/3 rounded-md"
                    delay={0.22 + idx * 0.06}
                    reducedMotion={reducedMotion}
                  />
                </div>
                <ShimmerBlock
                  className="h-6 lg:h-7 w-full rounded-full"
                  delay={0.26 + idx * 0.06}
                  reducedMotion={reducedMotion}
                />
              </div>
            ))}
          </div>
        </div>
      </SkeletonCard>

      {/* Row 2 Col 3 — Quick Notes with Breathing Glass Orb (mobile order 4) */}
      <SkeletonCard className="order-4 lg:order-none lg:col-span-4">
        <div className="bento-card p-4 sm:p-5 lg:p-6 h-full flex flex-col justify-between gap-4">
          <div className="flex flex-col items-center text-center pt-2">
            <motion.div
              aria-hidden="true"
              animate={
                reducedMotion
                  ? undefined
                  : { scale: [1, 1.04, 1], y: [0, -3, 0] }
              }
              transition={{
                duration: 2.6,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="glass-orb-3d h-[84px] w-[84px] rounded-full mb-4 opacity-90"
            />
            <ShimmerBlock
              className="h-5 w-28 rounded-lg"
              delay={0.14}
              reducedMotion={reducedMotion}
            />
            <ShimmerBlock
              className="mt-1.5 h-3.5 w-40 rounded-md"
              delay={0.18}
              reducedMotion={reducedMotion}
            />
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {[0, 1, 2].map((idx) => (
                <ShimmerBlock
                  key={idx}
                  className="h-9 w-24 rounded-full"
                  delay={0.2 + idx * 0.06}
                  reducedMotion={reducedMotion}
                />
              ))}
            </div>
          </div>

          <div className="rounded-[20px] bg-surface-recessed p-3.5 space-y-2.5 border border-slate-200/60">
            <div className="flex items-center justify-between gap-2">
              <ShimmerBlock
                className="h-4 w-32 rounded-md bg-white/80"
                delay={0.24}
                reducedMotion={reducedMotion}
              />
              <div className="flex items-center gap-1">
                {[0, 1, 2].map((idx) => (
                  <ShimmerBlock
                    key={idx}
                    className="h-7 w-7 rounded-full bg-white"
                    delay={0.28 + idx * 0.05}
                    reducedMotion={reducedMotion}
                  />
                ))}
              </div>
            </div>
            <ShimmerBlock
              className="h-28 w-full rounded-2xl bg-white"
              delay={0.32}
              reducedMotion={reducedMotion}
            />
          </div>
        </div>
      </SkeletonCard>
    </div>
  );
}

function ScheduleWireframe({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <div className="space-y-4 lg:space-y-5">
      <SkeletonCard>
        <div className="bento-card p-4 sm:p-5 lg:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <ShimmerBlock
              className="h-11 w-11 rounded-2xl bg-cobalt-soft/90 shrink-0"
              delay={0.04}
              reducedMotion={reducedMotion}
            />
            <div className="space-y-1.5">
              <ShimmerBlock
                className="h-5 w-48 rounded-lg"
                delay={0.08}
                reducedMotion={reducedMotion}
              />
              <ShimmerBlock
                className="h-3.5 w-60 rounded-md"
                delay={0.12}
                reducedMotion={reducedMotion}
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ShimmerBlock
              className="h-10 w-20 rounded-full"
              delay={0.14}
              reducedMotion={reducedMotion}
            />
            <ShimmerBlock
              className="h-10 w-24 rounded-full"
              delay={0.18}
              reducedMotion={reducedMotion}
            />
            <ShimmerBlock
              className="h-10 w-32 rounded-full bg-cobalt-soft/90"
              delay={0.22}
              reducedMotion={reducedMotion}
            />
          </div>
        </div>
      </SkeletonCard>

      {/* Mobile List Skeleton (< lg) */}
      <div className="lg:hidden space-y-3.5">
        {Array.from({ length: 3 }).map((_, dayIdx) => (
          <SkeletonCard key={dayIdx}>
            <div className="bento-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <ShimmerBlock
                  className={cn(
                    "h-6 w-20 rounded-full",
                    dayIdx === 0 ? "bg-[#3B82F6]/25" : ""
                  )}
                  delay={0.06 * dayIdx}
                  reducedMotion={reducedMotion}
                />
                <ShimmerBlock
                  className="h-4 w-14 rounded-full"
                  delay={0.06 * dayIdx + 0.04}
                  reducedMotion={reducedMotion}
                />
              </div>
              {[0, 1].map((cardIdx) => (
                <div
                  key={cardIdx}
                  className="rounded-[18px] bg-surface-recessed p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <ShimmerBlock
                      className="h-4 w-24 rounded-md bg-white"
                      delay={0.12 + cardIdx * 0.08}
                      reducedMotion={reducedMotion}
                    />
                    <ShimmerBlock
                      className="h-5 w-16 rounded-full bg-[#EDE9FE]/70"
                      delay={0.16 + cardIdx * 0.08}
                      reducedMotion={reducedMotion}
                    />
                  </div>
                  <div className="flex items-center gap-2.5">
                    <ShimmerBlock
                      className="h-8 w-8 rounded-xl bg-white"
                      delay={0.2 + cardIdx * 0.08}
                      reducedMotion={reducedMotion}
                    />
                    <ShimmerBlock
                      className="h-4 w-2/3 rounded-md bg-white"
                      delay={0.24 + cardIdx * 0.08}
                      reducedMotion={reducedMotion}
                    />
                  </div>
                </div>
              ))}
            </div>
          </SkeletonCard>
        ))}
      </div>

      {/* Desktop 7-Day Timetable Grid Skeleton (lg+) */}
      <SkeletonCard className="hidden lg:block">
        <div className="bento-card p-5">
          <div className="grid grid-cols-7 gap-3">
            {Array.from({ length: 7 }).map((_, colIdx) => (
              <div key={colIdx} className="space-y-2.5">
                <ShimmerBlock
                  className={cn(
                    "h-10 w-full rounded-2xl",
                    colIdx === 1 ? "bg-[#3B82F6]/25" : ""
                  )}
                  delay={0.04 * colIdx}
                  reducedMotion={reducedMotion}
                />
                {colIdx < 5 ? (
                  Array.from({ length: colIdx % 2 === 0 ? 2 : 1 }).map(
                    (_, cIdx) => (
                      <div
                        key={cIdx}
                        className="rounded-[20px] bg-surface-recessed p-3.5 space-y-2.5"
                      >
                        <ShimmerBlock
                          className="h-3.5 w-20 rounded-md bg-white"
                          delay={0.1 + colIdx * 0.05 + cIdx * 0.08}
                          reducedMotion={reducedMotion}
                        />
                        <ShimmerBlock
                          className="h-4 w-full rounded-md bg-white"
                          delay={0.14 + colIdx * 0.05 + cIdx * 0.08}
                          reducedMotion={reducedMotion}
                        />
                        <ShimmerBlock
                          className="h-7 w-24 rounded-full bg-[#EDE9FE]/65"
                          delay={0.18 + colIdx * 0.05 + cIdx * 0.08}
                          reducedMotion={reducedMotion}
                        />
                      </div>
                    )
                  )
                ) : (
                  <ShimmerBlock
                    className="h-44 w-full rounded-2xl bg-[#EFF2F7]/70"
                    delay={0.22 + colIdx * 0.04}
                    reducedMotion={reducedMotion}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </SkeletonCard>
    </div>
  );
}

function CoursesWireframe({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <div className="space-y-4 lg:space-y-5">
      <SkeletonCard>
        <div className="bento-card p-4 sm:p-5 lg:p-6 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <ShimmerBlock
                className="h-11 w-11 rounded-2xl bg-cobalt-soft/90 shrink-0"
                delay={0.04}
                reducedMotion={reducedMotion}
              />
              <div className="space-y-1.5">
                <ShimmerBlock
                  className="h-5 w-48 rounded-lg"
                  delay={0.08}
                  reducedMotion={reducedMotion}
                />
                <ShimmerBlock
                  className="h-3.5 w-36 rounded-md"
                  delay={0.12}
                  reducedMotion={reducedMotion}
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ShimmerBlock
                className="h-10 w-44 rounded-full"
                delay={0.14}
                reducedMotion={reducedMotion}
              />
              <ShimmerBlock
                className="h-10 w-32 rounded-full"
                delay={0.18}
                reducedMotion={reducedMotion}
              />
              <ShimmerBlock
                className="h-10 w-40 rounded-full bg-cobalt-soft/90"
                delay={0.22}
                reducedMotion={reducedMotion}
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ShimmerBlock
              className="h-9 w-24 rounded-full bg-cobalt-soft/80"
              delay={0.24}
              reducedMotion={reducedMotion}
            />
            <ShimmerBlock
              className="h-9 w-24 rounded-full"
              delay={0.28}
              reducedMotion={reducedMotion}
            />
          </div>
        </div>
      </SkeletonCard>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, idx) => (
          <SkeletonCard key={idx}>
            <div className="bento-card p-5 space-y-3.5">
              <div className="flex items-start gap-3">
                <ShimmerBlock
                  className="h-11 w-11 rounded-2xl bg-cobalt-soft/90 shrink-0"
                  delay={0.05 * idx}
                  reducedMotion={reducedMotion}
                />
                <div className="flex-1 space-y-1.5 min-w-0">
                  <ShimmerBlock
                    className="h-4 w-4/5 rounded-md"
                    delay={0.05 * idx + 0.04}
                    reducedMotion={reducedMotion}
                  />
                  <ShimmerBlock
                    className="h-3.5 w-3/5 rounded-md"
                    delay={0.05 * idx + 0.08}
                    reducedMotion={reducedMotion}
                  />
                </div>
              </div>
              <ShimmerBlock
                className="h-3.5 w-44 rounded-md"
                delay={0.05 * idx + 0.12}
                reducedMotion={reducedMotion}
              />
              <ShimmerBlock
                className="h-7 w-full rounded-full"
                delay={0.05 * idx + 0.16}
                reducedMotion={reducedMotion}
              />
              <ShimmerBlock
                className="h-1.5 w-full rounded-full"
                delay={0.05 * idx + 0.2}
                reducedMotion={reducedMotion}
              />
              <div className="flex items-center justify-between pt-3 border-t border-border-subtle/60">
                <ShimmerBlock
                  className="h-6 w-24 rounded-full bg-[#DCFCE7]/60"
                  delay={0.05 * idx + 0.24}
                  reducedMotion={reducedMotion}
                />
                <div className="flex items-center gap-1.5">
                  <ShimmerBlock
                    className="h-8 w-20 rounded-full"
                    delay={0.05 * idx + 0.28}
                    reducedMotion={reducedMotion}
                  />
                  <ShimmerBlock
                    className="h-8 w-20 rounded-full"
                    delay={0.05 * idx + 0.32}
                    reducedMotion={reducedMotion}
                  />
                </div>
              </div>
            </div>
          </SkeletonCard>
        ))}
      </div>
    </div>
  );
}

function CourseHubWireframe({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <div className="space-y-4 lg:space-y-5">
      <SkeletonCard>
        <div className="bento-card p-4 sm:p-5 lg:p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <ShimmerBlock
                className="h-14 w-14 rounded-2xl bg-cobalt-soft/90 shrink-0"
                delay={0.04}
                reducedMotion={reducedMotion}
              />
              <div className="space-y-2">
                <ShimmerBlock
                  className="h-6 w-56 rounded-lg"
                  delay={0.08}
                  reducedMotion={reducedMotion}
                />
                <ShimmerBlock
                  className="h-3.5 w-44 rounded-md"
                  delay={0.12}
                  reducedMotion={reducedMotion}
                />
              </div>
            </div>
            <ShimmerBlock
              className="h-10 w-32 rounded-full"
              delay={0.16}
              reducedMotion={reducedMotion}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
            <div className="md:col-span-7 space-y-2">
              <ShimmerBlock
                className="h-3.5 w-40 rounded-md"
                delay={0.18}
                reducedMotion={reducedMotion}
              />
              <ShimmerBlock
                className="h-3 w-full rounded-full"
                delay={0.22}
                reducedMotion={reducedMotion}
              />
            </div>
            <ShimmerBlock
              className="md:col-span-5 h-16 rounded-2xl"
              delay={0.24}
              reducedMotion={reducedMotion}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[0, 1, 2, 3].map((idx) => (
              <ShimmerBlock
                key={idx}
                className={cn(
                  "h-10 w-32 rounded-full",
                  idx === 0 ? "bg-cobalt-soft/80" : ""
                )}
                delay={0.24 + idx * 0.05}
                reducedMotion={reducedMotion}
              />
            ))}
          </div>
        </div>
      </SkeletonCard>

      <SkeletonCard>
        <div className="bento-card p-4 sm:p-5 lg:p-6 space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <ShimmerBlock
              className="h-5 w-48 rounded-lg"
              delay={0.1}
              reducedMotion={reducedMotion}
            />
            <ShimmerBlock
              className="h-10 w-32 rounded-full bg-cobalt-soft/90"
              delay={0.14}
              reducedMotion={reducedMotion}
            />
          </div>

          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-[20px] bg-surface-recessed p-4 space-y-2.5"
            >
              <ShimmerBlock
                className="h-6 w-28 rounded-full bg-white"
                delay={0.14 + idx * 0.08}
                reducedMotion={reducedMotion}
              />
              <div className="rounded-2xl bg-white p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 flex-1 min-w-0">
                  <ShimmerBlock
                    className="h-5 w-5 rounded-md shrink-0"
                    delay={0.18 + idx * 0.08}
                    reducedMotion={reducedMotion}
                  />
                  <div className="space-y-1.5 flex-1">
                    <ShimmerBlock
                      className="h-4 w-3/5 rounded-md"
                      delay={0.2 + idx * 0.08}
                      reducedMotion={reducedMotion}
                    />
                    <ShimmerBlock
                      className="h-3 w-2/5 rounded-md"
                      delay={0.24 + idx * 0.08}
                      reducedMotion={reducedMotion}
                    />
                  </div>
                </div>
                <ShimmerBlock
                  className="h-8 w-20 rounded-full bg-cobalt-soft/80 shrink-0"
                  delay={0.26 + idx * 0.08}
                  reducedMotion={reducedMotion}
                />
              </div>
            </div>
          ))}
        </div>
      </SkeletonCard>
    </div>
  );
}

function MaterialsWireframe({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <div className="space-y-4 lg:space-y-5">
      <SkeletonCard>
        <div className="bento-card p-4 sm:p-5 lg:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <ShimmerBlock
                className="h-11 w-11 rounded-2xl bg-cobalt-soft/90 shrink-0"
                delay={0.04}
                reducedMotion={reducedMotion}
              />
              <div className="space-y-1.5">
                <ShimmerBlock
                  className="h-5 w-40 rounded-lg"
                  delay={0.08}
                  reducedMotion={reducedMotion}
                />
                <ShimmerBlock
                  className="h-3.5 w-56 rounded-md"
                  delay={0.12}
                  reducedMotion={reducedMotion}
                />
              </div>
            </div>
            <ShimmerBlock
              className="h-10 w-36 rounded-full bg-cobalt-soft/90"
              delay={0.16}
              reducedMotion={reducedMotion}
            />
          </div>

          <ShimmerBlock
            className="h-2 w-full rounded-full"
            delay={0.18}
            reducedMotion={reducedMotion}
          />

          <div className="flex flex-wrap items-center gap-2">
            {Array.from({ length: 5 }).map((_, idx) => (
              <ShimmerBlock
                key={idx}
                className={cn(
                  "h-8 rounded-full",
                  idx === 0 ? "w-28 bg-cobalt-soft/80" : "w-20"
                )}
                delay={0.2 + idx * 0.04}
                reducedMotion={reducedMotion}
              />
            ))}
          </div>

          <div className="flex flex-col lg:flex-row gap-3">
            <div className="flex flex-wrap gap-1.5">
              {[0, 1, 2, 3].map((idx) => (
                <ShimmerBlock
                  key={idx}
                  className="h-9 w-16 rounded-full"
                  delay={0.24 + idx * 0.04}
                  reducedMotion={reducedMotion}
                />
              ))}
            </div>
            <ShimmerBlock
              className="h-9 flex-1 rounded-full"
              delay={0.34}
              reducedMotion={reducedMotion}
            />
          </div>
        </div>
      </SkeletonCard>

      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, idx) => (
          <SkeletonCard key={idx}>
            <div className="bento-card p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3.5">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <ShimmerBlock
                  className="mt-0.5 h-5 w-5 rounded-md shrink-0"
                  delay={0.06 * idx}
                  reducedMotion={reducedMotion}
                />
                <div className="flex-1 space-y-2 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <ShimmerBlock
                      className="h-5 w-12 rounded-full bg-cobalt-soft/90"
                      delay={0.06 * idx + 0.04}
                      reducedMotion={reducedMotion}
                    />
                    <ShimmerBlock
                      className="h-5 w-24 rounded-full"
                      delay={0.06 * idx + 0.08}
                      reducedMotion={reducedMotion}
                    />
                    <ShimmerBlock
                      className="h-5 w-14 rounded-full"
                      delay={0.06 * idx + 0.12}
                      reducedMotion={reducedMotion}
                    />
                  </div>
                  <ShimmerBlock
                    className="h-4 w-3/4 rounded-md"
                    delay={0.06 * idx + 0.16}
                    reducedMotion={reducedMotion}
                  />
                  <ShimmerBlock
                    className="h-3 w-1/2 rounded-md"
                    delay={0.06 * idx + 0.2}
                    reducedMotion={reducedMotion}
                  />
                </div>
              </div>
              <div className="flex items-center gap-1.5 pl-8 md:pl-0 shrink-0">
                <ShimmerBlock
                  className="h-8 w-20 rounded-full bg-cobalt-soft/80"
                  delay={0.06 * idx + 0.22}
                  reducedMotion={reducedMotion}
                />
                <ShimmerBlock
                  className="h-8 w-8 rounded-full"
                  delay={0.06 * idx + 0.26}
                  reducedMotion={reducedMotion}
                />
                <ShimmerBlock
                  className="h-8 w-8 rounded-full"
                  delay={0.06 * idx + 0.3}
                  reducedMotion={reducedMotion}
                />
              </div>
            </div>
          </SkeletonCard>
        ))}
      </div>
    </div>
  );
}

function AssignmentsWireframe({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <div className="space-y-4 lg:space-y-5">
      <SkeletonCard>
        <div className="bento-card p-4 sm:p-5 lg:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <ShimmerBlock
                className="h-11 w-11 rounded-2xl bg-cobalt-soft/90 shrink-0"
                delay={0.04}
                reducedMotion={reducedMotion}
              />
              <div className="space-y-1.5">
                <ShimmerBlock
                  className="h-5 w-48 rounded-lg"
                  delay={0.08}
                  reducedMotion={reducedMotion}
                />
                <ShimmerBlock
                  className="h-3.5 w-56 rounded-md"
                  delay={0.12}
                  reducedMotion={reducedMotion}
                />
              </div>
            </div>
            <ShimmerBlock
              className="h-10 w-36 rounded-full bg-cobalt-soft/90"
              delay={0.16}
              reducedMotion={reducedMotion}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[0, 1, 2, 3].map((idx) => (
              <ShimmerBlock
                key={idx}
                className={cn(
                  "h-9 rounded-full",
                  idx === 0 ? "w-24 bg-cobalt-soft/80" : "w-28"
                )}
                delay={0.18 + idx * 0.04}
                reducedMotion={reducedMotion}
              />
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <ShimmerBlock
              className="sm:col-span-5 h-10 rounded-full"
              delay={0.28}
              reducedMotion={reducedMotion}
            />
            <ShimmerBlock
              className="sm:col-span-7 h-10 rounded-full"
              delay={0.32}
              reducedMotion={reducedMotion}
            />
          </div>
        </div>
      </SkeletonCard>

      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, idx) => (
          <SkeletonCard key={idx}>
            <div className="bento-card p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <ShimmerBlock
                  className="mt-0.5 h-9 w-9 rounded-full shrink-0"
                  delay={0.06 * idx}
                  reducedMotion={reducedMotion}
                />
                <div className="flex-1 space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <ShimmerBlock
                      className="h-5 w-12 rounded-full bg-cobalt-soft/90"
                      delay={0.06 * idx + 0.04}
                      reducedMotion={reducedMotion}
                    />
                    <ShimmerBlock
                      className={cn(
                        "h-5 w-24 rounded-full",
                        idx === 0 ? "bg-[#FEF9C3]/80" : "bg-[#DBEAFE]/60"
                      )}
                      delay={0.06 * idx + 0.08}
                      reducedMotion={reducedMotion}
                    />
                    <ShimmerBlock
                      className="h-5 w-20 rounded-full"
                      delay={0.06 * idx + 0.12}
                      reducedMotion={reducedMotion}
                    />
                  </div>
                  <ShimmerBlock
                    className="h-4 w-3/4 rounded-md"
                    delay={0.06 * idx + 0.16}
                    reducedMotion={reducedMotion}
                  />
                  <ShimmerBlock
                    className="h-3 w-48 rounded-md"
                    delay={0.06 * idx + 0.2}
                    reducedMotion={reducedMotion}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pl-12 md:pl-0 shrink-0">
                <ShimmerBlock
                  className="h-9 w-16 rounded-full"
                  delay={0.06 * idx + 0.22}
                  reducedMotion={reducedMotion}
                />
                <ShimmerBlock
                  className="h-9 w-28 rounded-full bg-cobalt-soft/85"
                  delay={0.06 * idx + 0.26}
                  reducedMotion={reducedMotion}
                />
              </div>
            </div>
          </SkeletonCard>
        ))}
      </div>
    </div>
  );
}

export function PageSkeleton({
  variant = "dashboard",
  contentOnly = false,
}: PageSkeletonProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const active = getActiveIndices(variant);

  const progressBar = (
    <div
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-50 h-[2.5px] overflow-hidden pointer-events-none"
    >
      {prefersReducedMotion ? (
        <div className="h-full w-full bg-linear-to-r from-[#3B82F6] to-[#93C5FD] opacity-65" />
      ) : (
        <motion.div
          initial={{ x: "-100%" }}
          animate={{ x: "260%" }}
          transition={{
            duration: 1.35,
            repeat: Infinity,
            ease: SHIMMER_EASE,
          }}
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, #3B82F6 35%, #93C5FD 70%, transparent 100%)",
          }}
          className="h-full w-[42%] rounded-full"
        />
      )}
    </div>
  );

  const variantWireframe = (
    <>
      {variant === "dashboard" && (
        <DashboardWireframe reducedMotion={prefersReducedMotion} />
      )}
      {variant === "schedule" && (
        <ScheduleWireframe reducedMotion={prefersReducedMotion} />
      )}
      {variant === "courses" && (
        <CoursesWireframe reducedMotion={prefersReducedMotion} />
      )}
      {variant === "course-hub" && (
        <CourseHubWireframe reducedMotion={prefersReducedMotion} />
      )}
      {variant === "materials" && (
        <MaterialsWireframe reducedMotion={prefersReducedMotion} />
      )}
      {variant === "assignments" && (
        <AssignmentsWireframe reducedMotion={prefersReducedMotion} />
      )}
    </>
  );

  if (contentOnly) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Memuat konten halaman Cidy"
        className="w-full"
      >
        {progressBar}
        <motion.div
          variants={skeletonContainerVariants}
          initial={prefersReducedMotion ? false : "hidden"}
          animate="visible"
          className="w-full"
        >
          {variantWireframe}
        </motion.div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Memuat halaman Cidy"
      className="min-h-screen w-full bg-canvas text-on-surface"
    >
      {/* Top Micro Progress Bar */}
      {progressBar}

      {/* ShellSkeleton matching AppShell desktop (lg+) & mobile (< lg) safe areas */}
      <div className="mx-auto flex max-w-[1480px] gap-3.5 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[calc(7rem+env(safe-area-inset-bottom))] sm:px-5 sm:pt-[max(1rem,env(safe-area-inset-top))] sm:pb-[calc(7rem+env(safe-area-inset-bottom))] lg:gap-5 lg:px-6 lg:pt-5 lg:pb-6">
        {/* Desktop Left Slim Rail (hidden lg:flex) */}
        <aside
          aria-hidden="true"
          className="hidden lg:flex w-[68px] shrink-0 flex-col items-center justify-between bento-card py-4 sticky top-5 h-[calc(100vh-2.5rem)]"
        >
          <motion.div
            animate={
              prefersReducedMotion
                ? undefined
                : { scale: [1, 1.04, 1], opacity: [0.85, 1, 0.85] }
            }
            transition={{
              duration: 2.2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="flex h-11 w-11 items-center justify-center rounded-2xl"
          >
            <CidyLogo size={26} />
          </motion.div>

          <div className="flex flex-col items-center gap-2.5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <ShimmerBlock
                key={idx}
                className={cn(
                  "h-11 w-11 rounded-full",
                  idx === active.desktopRail
                    ? "bg-cobalt-soft border border-sky-glass/50"
                    : ""
                )}
                delay={0.05 * idx}
                reducedMotion={prefersReducedMotion}
              />
            ))}
          </div>

          <ShimmerBlock
            className="h-10 w-10 rounded-full"
            delay={0.32}
            reducedMotion={prefersReducedMotion}
          />
        </aside>

        {/* Main Column */}
        <div className="flex-1 min-w-0 flex flex-col gap-3.5 lg:gap-5">
          {/* Desktop Top Floating Header Bar (rounded-[22px]) */}
          <div
            aria-hidden="true"
            className="hidden lg:flex items-center justify-between gap-4 bento-card rounded-[22px]! px-4 py-3"
          >
            <div className="flex items-center gap-2.5">
              {["w-24", "w-28", "w-20", "w-20"].map((widthClass, idx) => (
                <ShimmerBlock
                  key={idx}
                  className={cn(
                    "h-10 rounded-full",
                    widthClass,
                    idx === active.desktopHeader
                      ? "bg-cobalt-soft border border-sky-glass/50"
                      : ""
                  )}
                  delay={0.04 * idx}
                  reducedMotion={prefersReducedMotion}
                />
              ))}
              <ShimmerBlock
                className="h-10 w-10 rounded-full"
                delay={0.18}
                reducedMotion={prefersReducedMotion}
              />
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center -space-x-2">
                {[0, 1, 2].map((idx) => (
                  <ShimmerBlock
                    key={idx}
                    className="h-9 w-9 rounded-full ring-2 ring-white"
                    delay={0.14 + idx * 0.05}
                    reducedMotion={prefersReducedMotion}
                  />
                ))}
              </div>
              <ShimmerBlock
                className="h-10 w-24 rounded-full"
                delay={0.24}
                reducedMotion={prefersReducedMotion}
              />
              <ShimmerBlock
                className="h-10 w-10 rounded-full bg-cobalt-soft/90"
                delay={0.28}
                reducedMotion={prefersReducedMotion}
              />
              <ShimmerBlock
                className="h-10 w-10 rounded-full"
                delay={0.32}
                reducedMotion={prefersReducedMotion}
              />
            </div>
          </div>

          {/* Mobile Compact Header (< lg) */}
          <div
            aria-hidden="true"
            className="flex lg:hidden items-center justify-between gap-2 bento-card rounded-[20px]! px-3 py-2 sm:px-3.5 sm:py-2.5 sticky top-[max(0.75rem,env(safe-area-inset-top))] z-30"
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <motion.div
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { scale: [1, 1.04, 1], opacity: [0.85, 1, 0.85] }
                }
                transition={{
                  duration: 2.2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="shrink-0"
              >
                <CidyLogo size={24} />
              </motion.div>
              <div className="space-y-1 min-w-0">
                <ShimmerBlock
                  className="h-3.5 w-11 rounded-md"
                  delay={0.04}
                  reducedMotion={prefersReducedMotion}
                />
                <ShimmerBlock
                  className="h-2.5 w-20 rounded-md"
                  delay={0.08}
                  reducedMotion={prefersReducedMotion}
                />
              </div>
            </div>

            <div className="flex items-center gap-1 min-[380px]:gap-1.5 shrink-0">
              {[0, 1, 2, 3].map((idx) => (
                <ShimmerBlock
                  key={idx}
                  className={cn(
                    "h-9 w-9 min-[380px]:h-10 min-[380px]:w-10 sm:h-11 sm:w-11 rounded-full",
                    idx === 2 ? "bg-[#3B82F6]/25" : ""
                  )}
                  delay={0.06 * idx}
                  reducedMotion={prefersReducedMotion}
                />
              ))}
            </div>
          </div>

          {/* Staggered Page Variant Wireframe */}
          <motion.main
            variants={skeletonContainerVariants}
            initial={prefersReducedMotion ? false : "hidden"}
            animate="visible"
            className="flex-1 min-w-0"
          >
            {variantWireframe}
          </motion.main>
        </div>
      </div>

      {/* Mobile Floating Bottom Navigation Skeleton (< lg) */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 bottom-0 z-40 lg:hidden px-3 pt-1 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pointer-events-none"
      >
        <div className="mx-auto grid grid-cols-5 max-w-md items-center rounded-[24px] bg-white/92 backdrop-blur-md border border-white/80 shadow-[0_10px_30px_rgba(17,24,39,0.10)] px-2 py-1.5">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className={cn(
                "flex min-h-[46px] flex-col items-center justify-center gap-1 rounded-2xl px-1",
                idx === active.mobileNav
                  ? "bg-linear-to-b from-[#F0F6FF] to-[#E2EEFF] border border-sky-glass/45"
                  : ""
              )}
            >
              <ShimmerBlock
                className="h-4.5 w-4.5 rounded-md"
                delay={0.05 * idx}
                reducedMotion={prefersReducedMotion}
              />
              <ShimmerBlock
                className="h-2 w-10 rounded-full"
                delay={0.05 * idx + 0.04}
                reducedMotion={prefersReducedMotion}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
