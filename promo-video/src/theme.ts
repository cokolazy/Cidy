import { loadFont } from "@remotion/google-fonts/PlusJakartaSans";

const { fontFamily: plusJakartaFont } = loadFont("normal", {
  weights: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
});

export const FONT_FAMILY = `${plusJakartaFont}, "Plus Jakarta Sans", system-ui, sans-serif`;

export const VIDEO_CONFIG = {
  fps: 60,
  width: 1920,
  height: 1080,
  durationInFrames: 1800,
} as const;

export const SCENES = {
  hook: { from: 0, duration: 240 },          // 0 - 4s
  dashboard: { from: 240, duration: 360 },   // 4 - 10s
  courseHub: { from: 600, duration: 420 },   // 10 - 17s
  assignments: { from: 1020, duration: 360 },// 17 - 23s
  mobileOutro: { from: 1380, duration: 420 },// 23 - 30s
} as const;

export const COLORS = {
  canvas: "#EEF1F6",
  surface: "#FFFFFF",
  surfaceRecessed: "#F5F7FA",
  onSurface: "#111827",
  onSurfaceMuted: "#6B7280",
  borderSubtle: "#E5E7EB",
  primary: "#2563EB",
  cobalt: "#3B82F6",
  cobaltSoft: "#EFF6FF",
  solarYellow: "#FFE033",
  solarYellowStart: "#FFE44D",
  solarYellowEnd: "#FFD426",
  violetStart: "#7C3AED",
  violetEnd: "#A78BFA",
  emeraldStart: "#10B981",
  emeraldEnd: "#34D399",
  skyGlass: "#93C5FD",
  amberSoft: "#FEF3C7",
  amberText: "#D97706",
  roseSoft: "#FFE4E6",
  roseText: "#E11D48",
} as const;

export const SPRING_SNAPPY = {
  damping: 22,
  stiffness: 240,
  mass: 0.75,
} as const;

export const SPRING_GENTLE = {
  damping: 26,
  stiffness: 130,
  mass: 0.95,
} as const;

export const SPRING_POP = {
  damping: 14,
  stiffness: 220,
  mass: 0.7,
} as const;

export const BENTO_CARD_STYLE: React.CSSProperties = {
  background: COLORS.surface,
  borderRadius: 24,
  border: "1px solid rgba(255, 255, 255, 0.92)",
  boxShadow:
    "0 12px 32px -12px rgba(15, 23, 42, 0.08), 0 1px 3px rgba(15, 23, 42, 0.04)",
};
