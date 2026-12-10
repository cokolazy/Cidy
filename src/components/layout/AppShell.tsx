"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  BookOpen,
  CalendarDays,
  ChevronDown,
  ClipboardCheck,
  FileText,
  FolderOpen,
  LayoutGrid,
  Link2,
  LogOut,
  Plus,
  Search,
  Settings,
  StickyNote,
  WifiOff,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { createClient } from "@/lib/supabase/client";
import { sanitizeExternalUrl } from "@/lib/security/url";
import type {
  Assignment,
  CampusLink,
  Course,
  Material,
  QuickNote,
  ReminderLog,
  Schedule,
  Semester,
} from "@/types/database";
import { CidyLogo } from "@/components/ui/CidyLogo";
import { AddAssignmentModal } from "@/components/modals/AddAssignmentModal";
import { AddMaterialModal } from "@/components/modals/AddMaterialModal";
import { CampusLinksModal } from "@/components/modals/CampusLinksModal";
import { SettingsModal } from "@/components/modals/SettingsModal";
import { NotificationPopover } from "@/components/pwa/NotificationPopover";
import { usePwaPush } from "@/components/pwa/usePwaPush";
import {
  AnimatedModal,
  AnimatedToast,
  PageTransition,
} from "@/components/motion/MotionPrimitives";
import { EASE_SURFACE, SPRING_TAB } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface AppShellUser {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string | null;
}

interface AppShellContextValue {
  openAddAssignmentModal: (defaultCourseId?: string) => void;
  openAddMaterialModal: (
    defaultCourseId?: string,
    material?: Material | null
  ) => void;
  openCampusLinksModal: () => void;
  openSettingsModal: () => void;
  triggerTestNotification: () => Promise<void>;
  showToast: (message: string, variant?: "info" | "success" | "error") => void;
}

const AppShellContext = createContext<AppShellContextValue | null>(null);

export function useAppShellActions(): AppShellContextValue {
  const ctx = useContext(AppShellContext);
  if (!ctx) {
    throw new Error("useAppShellActions harus dipakai di dalam AppShell");
  }
  return ctx;
}

interface AppShellProps {
  user: AppShellUser;
  campusLinks: CampusLink[];
  courses: Course[];
  schedules?: Schedule[];
  assignments?: Assignment[];
  materials?: Material[];
  notes?: QuickNote[];
  semesters?: Semester[];
  activeSemester?: Semester | null;
  reminderLogs?: ReminderLog[];
  defaultClassReminderMin?: number;
  children: ReactNode;
}

const DESKTOP_RAIL_ITEMS = [
  { label: "Dashboard", href: "/", icon: LayoutGrid },
  { label: "Jadwal", href: "/schedule", icon: CalendarDays },
  { label: "Matkul", href: "/courses", icon: BookOpen },
  { label: "Materi", href: "/materials", icon: FolderOpen },
  { label: "Tugas", href: "/assignments", icon: ClipboardCheck },
  { label: "Catatan", href: "/#quick-notes", icon: StickyNote },
] as const;

const MOBILE_NAV_ITEMS = [
  { label: "Dashboard", href: "/", icon: LayoutGrid },
  { label: "Jadwal", href: "/schedule", icon: CalendarDays },
  { label: "Matkul", href: "/courses", icon: BookOpen },
  { label: "Materi", href: "/materials", icon: FolderOpen },
  { label: "Tugas", href: "/assignments", icon: ClipboardCheck },
] as const;

const HEADER_TABS = [
  { label: "Dashboard", href: "/" },
  { label: "Mata Kuliah", href: "/courses" },
  { label: "Materi", href: "/materials" },
  { label: "Tugas", href: "/assignments" },
] as const;

function getInitials(name: string, email: string): string {
  const source = name.trim() || email.split("@")[0] || "CD";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function AppShell({
  user,
  campusLinks,
  courses,
  schedules = [],
  assignments = [],
  materials = [],
  notes = [],
  semesters = [],
  activeSemester = null,
  reminderLogs = [],
  defaultClassReminderMin = 15,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const pwa = usePwaPush();

  const [addAssignmentOpen, setAddAssignmentOpen] = useState(false);
  const [defaultAssignmentCourseId, setDefaultAssignmentCourseId] = useState<
    string | undefined
  >(undefined);
  const [addMaterialOpen, setAddMaterialOpen] = useState(false);
  const [defaultMaterialCourseId, setDefaultMaterialCourseId] = useState<
    string | undefined
  >(undefined);
  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null);
  const [quickAddMenu, setQuickAddMenu] = useState<"desktop" | "mobile" | null>(
    null
  );
  const [campusLinksOpen, setCampusLinksOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    variant: "info" | "success" | "error";
  } | null>(null);

  const desktopQuickAddRef = useRef<HTMLDivElement | null>(null);
  const mobileQuickAddRef = useRef<HTMLDivElement | null>(null);

  // Shortcut Ctrl+K / Cmd+K untuk pencarian global
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setNotifOpen(false);
        setQuickAddMenu(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!quickAddMenu) return;
    function onPointerDown(e: PointerEvent) {
      const target = e.target as Node | null;
      if (
        desktopQuickAddRef.current?.contains(target) ||
        mobileQuickAddRef.current?.contains(target)
      ) {
        return;
      }
      setQuickAddMenu(null);
    }
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [quickAddMenu]);

  const showToast = useCallback(
    (message: string, variant: "info" | "success" | "error" = "success") => {
      setToast({ message, variant });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(timer);
  }, [toast]);

  const triggerTestNotification = useCallback(async () => {
    const res = await pwa.sendTestPush();
    showToast(res.message, res.ok ? "success" : "error");
  }, [pwa, showToast]);

  const handleEnablePush = useCallback(async () => {
    const res = await pwa.enablePush();
    showToast(res.message, res.ok ? "success" : "error");
  }, [pwa, showToast]);

  const handleDisablePush = useCallback(async () => {
    const res = await pwa.disablePush();
    showToast(res.message, res.ok ? "success" : "error");
  }, [pwa, showToast]);

  const handleInstallApp = useCallback(async () => {
    const res = await pwa.promptInstall();
    showToast(res.message, res.ok ? "success" : "info");
  }, [pwa, showToast]);

  const handleLogout = useCallback(async () => {
    setLoggingOut(true);
    try {
      await pwa.disablePush().catch(() => undefined);
      if (typeof window !== "undefined" && "caches" in window) {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((key) => key.startsWith("cidy-"))
            .map((key) => caches.delete(key))
        );
      }
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }, [pwa, router]);

  const isPathActive = useCallback(
    (href: string) => {
      if (href === "/") return pathname === "/";
      if (href.startsWith("/#")) return false;
      return pathname === href || pathname.startsWith(`${href}/`);
    },
    [pathname]
  );

  const courseById = useMemo(() => {
    const map = new Map<string, Course>();
    for (const c of courses) map.set(c.id, c);
    return map;
  }, [courses]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return {
        matchedCourses: courses.slice(0, 4),
        matchedMaterials: [],
        matchedAssignments: assignments
          .filter((a) => a.status !== "submitted")
          .slice(0, 4),
        matchedNotes: [],
      };
    }

    const matchedCourses = courses
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.short_code.toLowerCase().includes(q) ||
          (c.code?.toLowerCase().includes(q) ?? false) ||
          (c.lecturer?.toLowerCase().includes(q) ?? false)
      )
      .slice(0, 5);

    const matchedMaterials = materials
      .filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          (m.file_name?.toLowerCase().includes(q) ?? false) ||
          (m.content_md?.toLowerCase().includes(q) ?? false)
      )
      .slice(0, 5);

    const matchedAssignments = assignments
      .filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          (a.description?.toLowerCase().includes(q) ?? false)
      )
      .slice(0, 5);

    const matchedNotes = notes
      .filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q)
      )
      .slice(0, 5);

    return {
      matchedCourses,
      matchedMaterials,
      matchedAssignments,
      matchedNotes,
    };
  }, [searchQuery, courses, materials, assignments, notes]);

  const openAddAssignmentModal = useCallback((courseId?: string) => {
    setQuickAddMenu(null);
    setDefaultAssignmentCourseId(courseId);
    setAddAssignmentOpen(true);
  }, []);

  const openAddMaterialModal = useCallback(
    (courseId?: string, material?: Material | null) => {
      setQuickAddMenu(null);
      setDefaultMaterialCourseId(courseId);
      setEditingMaterial(material ?? null);
      setAddMaterialOpen(true);
    },
    []
  );

  const contextValue = useMemo<AppShellContextValue>(
    () => ({
      openAddAssignmentModal,
      openAddMaterialModal,
      openCampusLinksModal: () => setCampusLinksOpen(true),
      openSettingsModal: () => setSettingsOpen(true),
      triggerTestNotification,
      showToast,
    }),
    [
      openAddAssignmentModal,
      openAddMaterialModal,
      triggerTestNotification,
      showToast,
    ]
  );

  const initials = getInitials(user.fullName, user.email);
  const hasAnySearchHit =
    searchResults.matchedCourses.length > 0 ||
    searchResults.matchedMaterials.length > 0 ||
    searchResults.matchedAssignments.length > 0 ||
    searchResults.matchedNotes.length > 0;

  return (
    <AppShellContext.Provider value={contextValue}>
      <div className="min-h-screen w-full bg-canvas text-on-surface">
        {/* Offline Status Thin Banner */}
        <AnimatePresence>
          {!pwa.isOnline && (
            <motion.div
              key="offline-banner"
              initial={{ opacity: 0, y: -16 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: { duration: 0.2, ease: EASE_SURFACE },
              }}
              exit={{
                opacity: 0,
                y: -16,
                transition: { duration: 0.16, ease: EASE_SURFACE },
              }}
              role="status"
              className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-amber-100 border-b border-amber-200 px-4 py-1.5 text-xs font-semibold text-amber-900"
            >
              <WifiOff className="h-3.5 w-3.5 shrink-0" />
              <span>
                Mode Offline — menampilkan jadwal &amp; data terakhir yang tersimpan di perangkat.
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mx-auto flex max-w-[1480px] gap-3.5 px-3 pt-3 pb-[calc(7rem+env(safe-area-inset-bottom))] sm:px-5 sm:pt-4 sm:pb-[calc(7rem+env(safe-area-inset-bottom))] lg:gap-5 lg:px-6 lg:pt-5 lg:pb-6">
          {/* Desktop Left Slim Floating Icon Rail */}
          <aside
            aria-label="Navigasi utama"
            className="hidden lg:flex w-[68px] shrink-0 flex-col items-center justify-between bento-card py-4 sticky top-5 h-[calc(100vh-2.5rem)]"
          >
            <Link
              href="/"
              title="Cidy Dashboard"
              className="flex h-11 w-11 items-center justify-center rounded-2xl hover:bg-surface-recessed transition"
            >
              <CidyLogo size={26} />
            </Link>

            <nav className="flex flex-col items-center gap-2.5">
              {DESKTOP_RAIL_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isPathActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={item.label}
                    aria-label={item.label}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex h-11 w-11 items-center justify-center rounded-full transition-colors",
                      active
                        ? "text-primary"
                        : "text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="cidy-rail-active"
                        transition={SPRING_TAB}
                        className="absolute inset-0 rounded-full rail-btn-active"
                      />
                    )}
                    <Icon className="relative z-10 h-[19px] w-[19px]" strokeWidth={2} />
                  </Link>
                );
              })}
            </nav>

            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                title="Pengaturan Profil & Semester"
                aria-label="Pengaturan"
                className="flex h-10 w-10 items-center justify-center rounded-full text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface transition cursor-pointer"
              >
                <Settings className="h-[18px] w-[18px]" />
              </button>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                title="Keluar"
                aria-label="Keluar dari akun"
                className="flex h-10 w-10 items-center justify-center rounded-full text-on-surface-muted hover:bg-red-50 hover:text-red-600 transition disabled:opacity-50 cursor-pointer"
              >
                <LogOut className="h-[18px] w-[18px]" />
              </button>
            </div>
          </aside>

          {/* Main Column */}
          <div className="flex-1 min-w-0 flex flex-col gap-3.5 lg:gap-5">
            {/* Desktop Top Floating Header Bar (rounded-[22px]) */}
            <header className="hidden lg:flex items-center justify-between gap-4 bento-card rounded-[22px]! px-4 py-3 relative z-30">
              <div className="flex items-center gap-2.5">
                {HEADER_TABS.map((tab) => {
                  const active = isPathActive(tab.href);
                  return (
                    <Link
                      key={tab.href}
                      href={tab.href}
                      className={cn(
                        "relative inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold transition-colors",
                        active
                          ? "text-on-surface"
                          : "floating-pill text-on-surface-muted hover:text-on-surface"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="cidy-top-tab"
                          transition={SPRING_TAB}
                          className="absolute inset-0 rounded-full floating-pill-active"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </Link>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  title="Pencarian Global (Ctrl+K)"
                  aria-label="Buka pencarian global (Ctrl+K)"
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-full cursor-pointer",
                    searchOpen
                      ? "floating-pill-active text-primary"
                      : "floating-pill text-on-surface-muted hover:text-on-surface"
                  )}
                >
                  <Search className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-3">
                {/* Brankas Link Kampus overlapping circles */}
                <div className="flex items-center -space-x-2">
                  {campusLinks.slice(0, 4).map((link) => {
                    const safeHref = sanitizeExternalUrl(link.url);
                    if (!safeHref) return null;
                    return (
                      <a
                        key={link.id}
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`${link.label} — buka portal`}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-[10px] font-bold tracking-tight ring-2 ring-white shadow-xs transition hover:-translate-y-0.5 hover:z-10"
                        style={{
                          backgroundColor: link.bg_hex,
                          color: link.text_hex,
                        }}
                      >
                        {link.short_code.slice(0, 3)}
                      </a>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setCampusLinksOpen(true)}
                    title="Kelola Brankas Link Kampus"
                    aria-label="Kelola Brankas Link Kampus"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-recessed text-on-surface-muted ring-2 ring-white hover:bg-cobalt-soft hover:text-primary transition cursor-pointer"
                  >
                    {campusLinks.length === 0 ? (
                      <Link2 className="h-4 w-4" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                  </button>
                </div>

                {/* Quick Add Menu (+ Tambah Materi / + Tambah Tugas) */}
                <div ref={desktopQuickAddRef} className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setQuickAddMenu((prev) =>
                        prev === "desktop" ? null : "desktop"
                      )
                    }
                    aria-expanded={quickAddMenu === "desktop"}
                    aria-haspopup="menu"
                    className={cn(
                      "inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-on-surface cursor-pointer",
                      quickAddMenu === "desktop"
                        ? "floating-pill-active"
                        : "floating-pill"
                    )}
                  >
                    <Plus className="h-4 w-4 text-primary" />
                    <span>Tambah</span>
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 text-on-surface-muted transition-transform duration-150",
                        quickAddMenu === "desktop" && "rotate-180"
                      )}
                    />
                  </button>

                  <AnimatePresence>
                    {quickAddMenu === "desktop" && (
                      <motion.div
                        key="desktop-quick-add-menu"
                        role="menu"
                        initial={{ opacity: 0, y: 6, scale: 0.97 }}
                        animate={{
                          opacity: 1,
                          y: 0,
                          scale: 1,
                          transition: { duration: 0.16, ease: EASE_SURFACE },
                        }}
                        exit={{
                          opacity: 0,
                          y: 4,
                          scale: 0.97,
                          transition: { duration: 0.12, ease: EASE_SURFACE },
                        }}
                        className="absolute right-0 top-full mt-2 w-60 rounded-[20px] bg-white border border-slate-100 shadow-[0_18px_40px_-12px_rgba(15,23,42,0.18)] p-1.5 z-50 space-y-1"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => openAddMaterialModal()}
                          className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-cobalt-soft/65 transition cursor-pointer"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cobalt-soft text-primary">
                            <FolderOpen className="h-4 w-4" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-xs font-bold text-on-surface">
                              + Tambah Materi
                            </span>
                            <span className="block text-[11px] text-on-surface-muted truncate">
                              Upload file, link, atau catatan
                            </span>
                          </span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => openAddAssignmentModal()}
                          className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-surface-recessed transition cursor-pointer"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                            <ClipboardCheck className="h-4 w-4" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-xs font-bold text-on-surface">
                              + Tambah Tugas
                            </span>
                            <span className="block text-[11px] text-on-surface-muted truncate">
                              Catat deadline &amp; link LMS
                            </span>
                          </span>
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Profile Avatar -> opens Settings */}
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  title={`${user.fullName} (${user.email}) — Pengaturan`}
                  aria-label="Buka pengaturan profil"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-linear-to-br from-cobalt-soft to-sky-glass/45 border border-white text-xs font-bold text-primary shadow-xs cursor-pointer hover:ring-2 hover:ring-cobalt/30 transition"
                >
                  {initials}
                </button>

                {/* PWA Notification Bell -> opens Pusat Notifikasi */}
                <button
                  type="button"
                  onClick={() => setNotifOpen(true)}
                  title="Pusat Notifikasi PWA"
                  aria-label="Pusat Notifikasi PWA"
                  className={cn(
                    "relative flex h-10 w-10 items-center justify-center rounded-full cursor-pointer",
                    notifOpen
                      ? "floating-pill-active text-primary"
                      : "floating-pill text-on-surface-muted hover:text-primary"
                  )}
                >
                  <Bell className="h-[18px] w-[18px]" />
                  <span
                    className={cn(
                      "absolute top-2 right-2.5 h-2 w-2 rounded-full ring-2 ring-white",
                      pwa.pushState.subscribed ? "bg-emerald-start" : "bg-cobalt"
                    )}
                  />
                </button>
              </div>
            </header>

            {/* Mobile PWA Compact Header (< lg) */}
            <header className="flex lg:hidden items-center justify-between gap-2 bento-card rounded-[20px]! px-3 py-2 sm:px-3.5 sm:py-2.5 sticky top-3 z-30">
              <Link href="/" className="flex items-center gap-2 min-w-0 flex-1">
                <span className="shrink-0">
                  <CidyLogo size={24} />
                </span>
                <div className="min-w-0 flex-1">
                  <span className="block text-sm font-bold leading-tight text-on-surface">
                    Cidy
                  </span>
                  <span className="block text-[10px] text-on-surface-muted truncate">
                    {user.fullName}
                  </span>
                </div>
              </Link>

              <div className="flex items-center gap-1 min-[380px]:gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  aria-label="Cari global"
                  className="flex h-9 w-9 min-[380px]:h-10 min-[380px]:w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full floating-pill text-on-surface-muted cursor-pointer"
                >
                  <Search className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setNotifOpen(true)}
                  aria-label="Pusat Notifikasi"
                  className="relative flex h-9 w-9 min-[380px]:h-10 min-[380px]:w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full floating-pill text-on-surface-muted cursor-pointer"
                >
                  <Bell className="h-4 w-4" />
                  <span
                    className={cn(
                      "absolute top-2 right-2 sm:top-2.5 sm:right-2.5 h-2 w-2 rounded-full ring-2 ring-white",
                      pwa.pushState.subscribed ? "bg-emerald-start" : "bg-cobalt"
                    )}
                  />
                </button>
                <div ref={mobileQuickAddRef} className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setQuickAddMenu((prev) =>
                        prev === "mobile" ? null : "mobile"
                      )
                    }
                    aria-label="Menu tambah cepat"
                    aria-expanded={quickAddMenu === "mobile"}
                    aria-haspopup="menu"
                    className="flex h-9 w-9 min-[380px]:h-10 min-[380px]:w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-primary text-white shadow-sm shadow-primary/30 cursor-pointer"
                  >
                    <Plus
                      className={cn(
                        "h-4 w-4 transition-transform duration-150",
                        quickAddMenu === "mobile" && "rotate-45"
                      )}
                    />
                  </button>

                  <AnimatePresence>
                    {quickAddMenu === "mobile" && (
                      <motion.div
                        key="mobile-quick-add-menu"
                        role="menu"
                        initial={{ opacity: 0, y: 6, scale: 0.96 }}
                        animate={{
                          opacity: 1,
                          y: 0,
                          scale: 1,
                          transition: { duration: 0.16, ease: EASE_SURFACE },
                        }}
                        exit={{
                          opacity: 0,
                          y: 4,
                          scale: 0.96,
                          transition: { duration: 0.12, ease: EASE_SURFACE },
                        }}
                        className="absolute right-0 top-full mt-2 w-56 rounded-[20px] bg-white border border-slate-100 shadow-[0_18px_40px_-12px_rgba(15,23,42,0.2)] p-1.5 z-50 space-y-1"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => openAddMaterialModal()}
                          className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left hover:bg-cobalt-soft/65 transition cursor-pointer"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-cobalt-soft text-primary">
                            <FolderOpen className="h-4 w-4" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-xs font-bold text-on-surface">
                              + Tambah Materi
                            </span>
                            <span className="block text-[10px] text-on-surface-muted truncate">
                              File, link, atau catatan
                            </span>
                          </span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => openAddAssignmentModal()}
                          className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left hover:bg-surface-recessed transition cursor-pointer"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                            <ClipboardCheck className="h-4 w-4" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-xs font-bold text-on-surface">
                              + Tambah Tugas
                            </span>
                            <span className="block text-[10px] text-on-surface-muted truncate">
                              Deadline &amp; link LMS
                            </span>
                          </span>
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  aria-label="Pengaturan"
                  className="flex h-9 w-9 min-[380px]:h-10 min-[380px]:w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full floating-pill text-on-surface-muted cursor-pointer"
                >
                  <Settings className="h-4 w-4" />
                </button>
              </div>
            </header>

            {/* Page Content with smooth PageTransition */}
            <main className="flex-1 min-w-0">
              <PageTransition>{children}</PageTransition>
            </main>
          </div>
        </div>

        {/* Mobile Floating Bottom Navigation Bar — Swiss Expanding Pill (< lg) */}
        <nav
          aria-label="Navigasi bawah mobile"
          className="lg:hidden fixed inset-x-3 min-[390px]:inset-x-4 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-[400px]"
        >
          <div className="flex items-center justify-between gap-1 rounded-full bg-white/92 backdrop-blur-xl border border-[#E2E8F0]/90 ring-1 ring-inset ring-white/80 shadow-[0_10px_28px_rgba(15,23,42,0.07),0_2px_6px_rgba(37,99,235,0.05)] p-1.5">
            {MOBILE_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isPathActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-label={item.label}
                  title={item.label}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex items-center justify-center rounded-full shrink-0 transition-colors",
                    active
                      ? "h-11 gap-1.5 px-3 min-[380px]:px-3.5 text-white"
                      : "h-11 w-11 text-[#64748B] hover:text-[#2563EB] active:text-[#2563EB] active:scale-95"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="cidy-mobile-nav"
                      transition={{
                        type: "spring",
                        stiffness: 460,
                        damping: 34,
                      }}
                      className="absolute inset-0 rounded-full bg-[#2563EB] shadow-[0_4px_12px_rgba(37,99,235,0.22)]"
                    />
                  )}
                  <Icon
                    className={cn(
                      "relative z-10 shrink-0",
                      active ? "h-[18px] w-[18px]" : "h-[19px] w-[19px]"
                    )}
                    strokeWidth={active ? 2.2 : 1.9}
                  />
                  {active && (
                    <motion.span
                      initial={{ opacity: 0, x: -4 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.16, ease: EASE_SURFACE }}
                      className="relative z-10 text-[12px] font-semibold leading-none tracking-[-0.01em] whitespace-nowrap"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Global Search Modal (Ctrl+K / Cmd+K) */}
        <AnimatePresence>
          {searchOpen && (
            <AnimatedModal
              key="global-search-modal"
              onClose={() => setSearchOpen(false)}
              ariaLabel="Pencarian global Cidy"
              align="top"
              panelClassName="max-w-xl overflow-hidden"
            >
              <div className="flex items-center gap-3 px-4 py-3.5 border-b border-border-subtle">
                <Search className="h-4 w-4 text-primary shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari mata kuliah, materi, tugas, atau catatan..."
                  className="min-w-0 flex-1 bg-transparent text-sm text-on-surface placeholder:text-on-surface-muted/75 outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Bersihkan kata kunci"
                    className="text-on-surface-muted hover:text-on-surface cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
                <kbd className="hidden sm:inline-flex rounded-lg bg-surface-recessed px-2 py-0.5 text-[10px] font-semibold text-on-surface-muted border border-border-subtle">
                  ESC
                </kbd>
              </div>

              <div className="max-h-[60vh] overflow-y-auto thin-scrollbar p-3 space-y-3">
                {!hasAnySearchHit ? (
                  <p className="py-8 text-center text-xs text-on-surface-muted">
                    Tidak ada hasil untuk &ldquo;{searchQuery}&rdquo;.
                  </p>
                ) : (
                  <>
                    {searchResults.matchedCourses.length > 0 && (
                      <div>
                        <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-on-surface-muted">
                          Mata Kuliah
                        </p>
                        {searchResults.matchedCourses.map((c) => (
                          <Link
                            key={c.id}
                            href={`/courses/${c.id}`}
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center justify-between gap-2.5 rounded-2xl px-3 py-2 text-xs hover:bg-surface-recessed transition"
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <span
                                className="h-3 w-3 rounded-full shrink-0"
                                style={{ backgroundColor: c.color_hex }}
                              />
                              <span className="font-bold text-on-surface truncate">
                                {c.name}
                              </span>
                            </span>
                            <span className="text-[11px] text-on-surface-muted shrink-0">
                              {c.short_code}
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}

                    {searchResults.matchedMaterials.length > 0 && (
                      <div>
                        <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-on-surface-muted">
                          Materi Belajar
                        </p>
                        {searchResults.matchedMaterials.map((m) => (
                          <Link
                            key={m.id}
                            href={`/courses/${m.course_id}?tab=materials`}
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center justify-between gap-2.5 rounded-2xl px-3 py-2 text-xs hover:bg-surface-recessed transition"
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <FileText className="h-3.5 w-3.5 text-primary shrink-0" />
                              <span className="font-semibold text-on-surface truncate">
                                {m.title}
                              </span>
                            </span>
                            <span className="text-[10px] text-on-surface-muted shrink-0">
                              {courseById.get(m.course_id)?.short_code ?? "MK"} •
                              M{m.week_number}
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}

                    {searchResults.matchedAssignments.length > 0 && (
                      <div>
                        <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-on-surface-muted">
                          Tugas
                        </p>
                        {searchResults.matchedAssignments.map((a) => (
                          <Link
                            key={a.id}
                            href={`/assignments?open=${a.id}`}
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center justify-between gap-2.5 rounded-2xl px-3 py-2 text-xs hover:bg-surface-recessed transition"
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <ClipboardCheck className="h-3.5 w-3.5 text-violet-start shrink-0" />
                              <span className="font-semibold text-on-surface truncate">
                                {a.title}
                              </span>
                            </span>
                            <span className="text-[10px] font-semibold text-on-surface-muted shrink-0">
                              {a.status === "submitted" ? "Selesai" : "Aktif"}
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}

                    {searchResults.matchedNotes.length > 0 && (
                      <div>
                        <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-on-surface-muted">
                          Catatan
                        </p>
                        {searchResults.matchedNotes.map((n) => (
                          <Link
                            key={n.id}
                            href={
                              n.course_id
                                ? `/courses/${n.course_id}?tab=notes`
                                : "/#quick-notes"
                            }
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center justify-between gap-2.5 rounded-2xl px-3 py-2 text-xs hover:bg-surface-recessed transition"
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <StickyNote className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                              <span className="font-semibold text-on-surface truncate">
                                {n.title}
                              </span>
                            </span>
                            <span className="text-[10px] text-on-surface-muted shrink-0">
                              {n.course_id
                                ? courseById.get(n.course_id)?.short_code ?? "MK"
                                : "Umum"}
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="flex items-center justify-between px-4 py-2.5 bg-surface-recessed text-[11px] text-on-surface-muted">
                <span>Tekan Ctrl+K / Cmd+K kapan saja untuk mencari</span>
                <span>
                  {courses.length} matkul • {materials.length} materi •{" "}
                  {assignments.length} tugas
                </span>
              </div>
            </AnimatedModal>
          )}
        </AnimatePresence>

        {/* Global Floating Toast */}
        <AnimatedToast toast={toast} />

        {/* Interactive Modals with AnimatePresence exit transitions */}
        <AnimatePresence>
          {addMaterialOpen && (
            <AddMaterialModal
              key={editingMaterial?.id ?? "new-material-modal"}
              open={addMaterialOpen}
              onClose={() => {
                setAddMaterialOpen(false);
                setEditingMaterial(null);
              }}
              courses={courses}
              defaultCourseId={defaultMaterialCourseId}
              material={editingMaterial}
              onSuccess={(msg) => showToast(msg, "success")}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {addAssignmentOpen && (
            <AddAssignmentModal
              key="add-assignment-modal"
              open={addAssignmentOpen}
              onClose={() => setAddAssignmentOpen(false)}
              courses={courses}
              defaultCourseId={defaultAssignmentCourseId}
              onSuccess={(msg) => showToast(msg, "success")}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {campusLinksOpen && (
            <CampusLinksModal
              key="campus-links-modal"
              open={campusLinksOpen}
              onClose={() => setCampusLinksOpen(false)}
              links={campusLinks}
              onSuccess={(msg) => showToast(msg, "success")}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {settingsOpen && (
            <SettingsModal
              key="settings-modal"
              userId={user.id}
              initialFullName={user.fullName}
              initialReminderMin={defaultClassReminderMin}
              semesters={semesters}
              activeSemesterId={activeSemester?.id ?? null}
              canInstall={pwa.canInstall}
              onInstallApp={() => void handleInstallApp()}
              onClose={() => setSettingsOpen(false)}
              onOpenCampusLinks={() => setCampusLinksOpen(true)}
              onLogout={() => void handleLogout()}
              onSuccess={(msg) => showToast(msg, "success")}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {notifOpen && (
            <NotificationPopover
              key="notification-popover"
              pushState={pwa.pushState}
              busy={pwa.busy}
              canInstall={pwa.canInstall}
              reminderLogs={reminderLogs}
              schedules={schedules}
              assignments={assignments}
              onEnablePush={() => void handleEnablePush()}
              onDisablePush={() => void handleDisablePush()}
              onSendTestPush={() => void triggerTestNotification()}
              onInstallApp={() => void handleInstallApp()}
              onClose={() => setNotifOpen(false)}
            />
          )}
        </AnimatePresence>
      </div>
    </AppShellContext.Provider>
  );
}
