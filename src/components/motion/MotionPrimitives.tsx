"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2 } from "lucide-react";
import {
  backdropVariants,
  bentoContainerVariants,
  bentoItemVariants,
  modalVariants,
  pageVariants,
  popoverVariants,
  toastVariants,
} from "@/lib/motion";
import { cn } from "@/lib/utils";

function subscribeMobileMedia(callback: () => void) {
  const mq = window.matchMedia("(max-width: 639px)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getMobileSnapshot() {
  return window.matchMedia("(max-width: 639px)").matches;
}

function getMobileServerSnapshot() {
  return false;
}

export function useIsMobileViewport(): boolean {
  return useSyncExternalStore(
    subscribeMobileMedia,
    getMobileSnapshot,
    getMobileServerSnapshot
  );
}

export function PageTransition({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const pathname = usePathname();
  return (
    <motion.div
      key={pathname}
      variants={pageVariants}
      initial="initial"
      animate="animate"
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface AnimatedModalProps {
  open?: boolean;
  onClose: () => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  align?: "center" | "top" | "end";
  variant?: "modal" | "popover";
  backdropClassName?: string;
  panelClassName?: string;
  children: ReactNode;
}

function AnimatedModalFrame({
  onClose,
  ariaLabel,
  ariaLabelledBy,
  align = "center",
  variant = "modal",
  backdropClassName,
  panelClassName,
  children,
}: Omit<AnimatedModalProps, "open">) {
  const isMobile = useIsMobileViewport();

  const alignClass =
    align === "top"
      ? "items-start justify-center px-3 sm:px-4 pt-[max(4rem,calc(env(safe-area-inset-top)+1rem))] pb-[max(1rem,env(safe-area-inset-bottom))] lg:pt-24 lg:p-4"
      : align === "end"
      ? "items-start justify-end px-3 pt-[max(4rem,calc(env(safe-area-inset-top)+1rem))] pb-[max(1rem,env(safe-area-inset-bottom))] lg:p-5 lg:pt-20"
      : "items-end sm:items-center justify-center px-2.5 sm:px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] lg:p-4";

  return (
    <motion.div
      variants={backdropVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      onClick={onClose}
      className={cn(
        "fixed inset-0 z-50 flex bg-slate-900/35 backdrop-blur-sm",
        alignClass,
        backdropClassName
      )}
    >
      <motion.div
        custom={isMobile}
        variants={variant === "popover" ? popoverVariants : modalVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        onClick={(e) => e.stopPropagation()}
        className={cn("bento-card w-full", panelClassName)}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

export function AnimatedModal({ open, ...rest }: AnimatedModalProps) {
  if (typeof open === "boolean") {
    return (
      <AnimatePresence>
        {open && <AnimatedModalFrame key="animated-modal" {...rest} />}
      </AnimatePresence>
    );
  }
  return <AnimatedModalFrame {...rest} />;
}

export function AnimatedToast({
  toast,
}: {
  toast: { message: string; variant: "info" | "success" | "error" } | null;
}) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={`${toast.variant}-${toast.message}`}
          role="status"
          variants={toastVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed bottom-24 lg:bottom-6 right-4 lg:right-6 z-50 flex items-center gap-2.5 rounded-2xl bg-on-surface px-4 py-3 text-xs font-medium text-white shadow-xl"
        >
          <CheckCircle2
            className={cn(
              "h-4 w-4 shrink-0",
              toast.variant === "error"
                ? "text-red-400"
                : toast.variant === "info"
                ? "text-sky-glass"
                : "text-emerald-end"
            )}
          />
          <span>{toast.message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function BentoStagger({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={bentoContainerVariants}
      initial="hidden"
      animate="visible"
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function BentoCardItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div variants={bentoItemVariants} className={className}>
      {children}
    </motion.div>
  );
}
