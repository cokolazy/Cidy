import type { Transition, Variants } from "motion/react";

export const EASE_SURFACE = [0.2, 0, 0, 1] as const;

export const SPRING_TAB: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

export const SPRING_TACTILE: Transition = {
  type: "spring",
  stiffness: 500,
  damping: 30,
};

export const TRANSITION_STATE: Transition = {
  duration: 0.12,
  ease: EASE_SURFACE,
};

export const TRANSITION_SURFACE: Transition = {
  duration: 0.22,
  ease: EASE_SURFACE,
};

export const pageVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: EASE_SURFACE },
  },
  exit: {
    opacity: 0,
    y: -4,
    transition: { duration: 0.14, ease: EASE_SURFACE },
  },
};

export const bentoContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.045,
      delayChildren: 0.02,
    },
  },
};

export const bentoItemVariants: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.99 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.22, ease: EASE_SURFACE },
  },
};

export const backdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.18, ease: EASE_SURFACE },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.16, ease: EASE_SURFACE },
  },
};

export const modalVariants: Variants = {
  hidden: (isMobile?: boolean) =>
    isMobile
      ? { opacity: 0, y: 36, scale: 1 }
      : { opacity: 0, y: 12, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.22, ease: EASE_SURFACE },
  },
  exit: (isMobile?: boolean) =>
    isMobile
      ? {
          opacity: 0,
          y: 28,
          scale: 1,
          transition: { duration: 0.16, ease: EASE_SURFACE },
        }
      : {
          opacity: 0,
          y: 8,
          scale: 0.97,
          transition: { duration: 0.15, ease: EASE_SURFACE },
        },
};

export const popoverVariants: Variants = {
  hidden: { opacity: 0, y: -8, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.18, ease: EASE_SURFACE },
  },
  exit: {
    opacity: 0,
    y: -6,
    scale: 0.97,
    transition: { duration: 0.14, ease: EASE_SURFACE },
  },
};

export const toastVariants: Variants = {
  hidden: { opacity: 0, y: 18, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.2, ease: EASE_SURFACE },
  },
  exit: {
    opacity: 0,
    y: 12,
    scale: 0.96,
    transition: { duration: 0.15, ease: EASE_SURFACE },
  },
};

export const tabContentVariants: Variants = {
  initial: { opacity: 0, y: 6 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.18, ease: EASE_SURFACE },
  },
  exit: {
    opacity: 0,
    y: -4,
    transition: { duration: 0.12, ease: EASE_SURFACE },
  },
};
