import React from "react";
import { Composition } from "remotion";
import { SCENES, VIDEO_CONFIG } from "./theme";
import { ECidyPromo } from "./ECidyPromo";
import { Scene1Hook } from "./scenes/Scene1Hook";
import { Scene2DashboardSearch } from "./scenes/Scene2DashboardSearch";
import { Scene3CourseHub } from "./scenes/Scene3CourseHub";
import { Scene4Assignments } from "./scenes/Scene4Assignments";
import { Scene5MobileOutro } from "./scenes/Scene5MobileOutro";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="ECidyPromo"
        component={ECidyPromo}
        durationInFrames={VIDEO_CONFIG.durationInFrames}
        fps={VIDEO_CONFIG.fps}
        width={VIDEO_CONFIG.width}
        height={VIDEO_CONFIG.height}
      />
      <Composition
        id="Scene1Hook"
        component={Scene1Hook}
        durationInFrames={SCENES.hook.duration}
        fps={VIDEO_CONFIG.fps}
        width={VIDEO_CONFIG.width}
        height={VIDEO_CONFIG.height}
      />
      <Composition
        id="Scene2DashboardSearch"
        component={Scene2DashboardSearch}
        durationInFrames={SCENES.dashboard.duration}
        fps={VIDEO_CONFIG.fps}
        width={VIDEO_CONFIG.width}
        height={VIDEO_CONFIG.height}
      />
      <Composition
        id="Scene3CourseHub"
        component={Scene3CourseHub}
        durationInFrames={SCENES.courseHub.duration}
        fps={VIDEO_CONFIG.fps}
        width={VIDEO_CONFIG.width}
        height={VIDEO_CONFIG.height}
      />
      <Composition
        id="Scene4Assignments"
        component={Scene4Assignments}
        durationInFrames={SCENES.assignments.duration}
        fps={VIDEO_CONFIG.fps}
        width={VIDEO_CONFIG.width}
        height={VIDEO_CONFIG.height}
      />
      <Composition
        id="Scene5MobileOutro"
        component={Scene5MobileOutro}
        durationInFrames={SCENES.mobileOutro.duration}
        fps={VIDEO_CONFIG.fps}
        width={VIDEO_CONFIG.width}
        height={VIDEO_CONFIG.height}
      />
    </>
  );
};
