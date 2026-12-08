import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { COLORS, FONT_FAMILY, SCENES } from "./theme";
import { Scene1Hook } from "./scenes/Scene1Hook";
import { Scene2DashboardSearch } from "./scenes/Scene2DashboardSearch";
import { Scene3CourseHub } from "./scenes/Scene3CourseHub";
import { Scene4Assignments } from "./scenes/Scene4Assignments";
import { Scene5MobileOutro } from "./scenes/Scene5MobileOutro";

export const ECidyPromo: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.canvas,
        fontFamily: FONT_FAMILY,
      }}
    >
      {/* Scene 1 — Hook (0–4 dtk / 0–240f) */}
      <Sequence from={SCENES.hook.from} durationInFrames={SCENES.hook.duration} name="01 Hook & Brand Reveal">
        <Scene1Hook />
      </Sequence>

      {/* Scene 2 — Dashboard & Global Search (4–10 dtk / 240–600f) */}
      <Sequence from={SCENES.dashboard.from} durationInFrames={SCENES.dashboard.duration} name="02 Dashboard & Global Search">
        <Scene2DashboardSearch />
      </Sequence>

      {/* Scene 3 — Course Hub, Jadwal & Materi (10–17 dtk / 600–1020f) */}
      <Sequence from={SCENES.courseHub.from} durationInFrames={SCENES.courseHub.duration} name="03 Jadwal, Course Hub & Materi">
        <Scene3CourseHub />
      </Sequence>

      {/* Scene 4 — Tugas & Pengingat Pintar (17–23 dtk / 1020–1380f) */}
      <Sequence from={SCENES.assignments.from} durationInFrames={SCENES.assignments.duration} name="04 Tugas & Web Push Reminder">
        <Scene4Assignments />
      </Sequence>

      {/* Scene 5 — Pengalaman Mobile PWA & Outro (23–30 dtk / 1380–1800f) */}
      <Sequence from={SCENES.mobileOutro.from} durationInFrames={SCENES.mobileOutro.duration} name="05 Mobile PWA & Clean Outro">
        <Scene5MobileOutro />
      </Sequence>
    </AbsoluteFill>
  );
};
