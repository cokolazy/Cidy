import React from "react";
import {
  Bell,
  BookOpen,
  CalendarDays,
  ChevronDown,
  ClipboardCheck,
  FolderOpen,
  LayoutGrid,
  LogOut,
  Plus,
  Search,
  Settings,
  StickyNote,
} from "lucide-react";
import { BENTO_CARD_STYLE, COLORS, FONT_FAMILY } from "../theme";
import { CAMPUS_LINKS } from "../data/mockData";
import { CidyLogo } from "./CidyLogo";

export type ActiveRoute =
  | "dashboard"
  | "schedule"
  | "courses"
  | "materials"
  | "assignments";

interface AppFrameProps {
  activeRoute: ActiveRoute;
  searchActive?: boolean;
  bellPulse?: boolean;
  children: React.ReactNode;
  overlay?: React.ReactNode;
}

const RAIL_ITEMS: { id: ActiveRoute | "notes"; icon: React.FC<{ size?: number; strokeWidth?: number }> }[] = [
  { id: "dashboard", icon: LayoutGrid },
  { id: "schedule", icon: CalendarDays },
  { id: "courses", icon: BookOpen },
  { id: "materials", icon: FolderOpen },
  { id: "assignments", icon: ClipboardCheck },
  { id: "notes", icon: StickyNote },
];

const HEADER_TABS: { id: ActiveRoute; label: string }[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "courses", label: "Mata Kuliah" },
  { id: "materials", label: "Materi" },
  { id: "assignments", label: "Tugas" },
];

export const AppFrame: React.FC<AppFrameProps> = ({
  activeRoute,
  searchActive = false,
  bellPulse = false,
  children,
  overlay,
}) => {
  return (
    <div
      style={{
        width: 1460,
        height: 840,
        borderRadius: 32,
        background: COLORS.canvas,
        boxShadow:
          "0 40px 100px -24px rgba(15, 23, 42, 0.24), 0 0 0 1px rgba(255, 255, 255, 0.85), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
        padding: 20,
        display: "flex",
        gap: 18,
        position: "relative",
        overflow: "hidden",
        fontFamily: FONT_FAMILY,
        color: COLORS.onSurface,
      }}
    >
      {/* Left Slim Floating Icon Rail (68px) */}
      <aside
        style={{
          ...BENTO_CARD_STYLE,
          width: 68,
          height: "100%",
          flexShrink: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "16px 0",
        }}
      >
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 16,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <CidyLogo size={26} />
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 10,
          }}
        >
          {RAIL_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.id === activeRoute;
            return (
              <div
                key={item.id}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: active
                    ? "linear-gradient(180deg, #F0F6FF 0%, #E0ECFF 100%)"
                    : "transparent",
                  border: active
                    ? "1px solid rgba(147, 197, 253, 0.85)"
                    : "1px solid transparent",
                  boxShadow: active
                    ? "0 0 0 5px rgba(59, 130, 246, 0.1)"
                    : "none",
                  color: active ? COLORS.primary : COLORS.onSurfaceMuted,
                }}
              >
                <Icon size={19} strokeWidth={2} />
              </div>
            );
          })}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 8,
            color: COLORS.onSurfaceMuted,
          }}
        >
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Settings size={18} />
          </div>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <LogOut size={18} />
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div
        style={{
          flex: 1,
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          gap: 18,
          height: "100%",
        }}
      >
        {/* Top Floating Header Bar */}
        <header
          style={{
            ...BENTO_CARD_STYLE,
            borderRadius: 22,
            padding: "12px 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {HEADER_TABS.map((tab) => {
              const active = tab.id === activeRoute;
              return (
                <div
                  key={tab.id}
                  style={{
                    height: 40,
                    padding: "0 18px",
                    borderRadius: 999,
                    display: "inline-flex",
                    alignItems: "center",
                    fontSize: 14,
                    fontWeight: 600,
                    background: active
                      ? "linear-gradient(180deg, #F4F8FF 0%, #EAF2FF 100%)"
                      : COLORS.surface,
                    border: active
                      ? "1px solid rgba(147, 197, 253, 0.75)"
                      : "1px solid rgba(229, 231, 235, 0.85)",
                    boxShadow: active
                      ? "inset 0 1px 2px rgba(59,130,246,0.1), 0 2px 8px rgba(59,130,246,0.08)"
                      : "0 4px 12px -2px rgba(15,23,42,0.04)",
                    color: active ? COLORS.onSurface : COLORS.onSurfaceMuted,
                  }}
                >
                  {tab.label}
                </div>
              );
            })}

            {/* Search button */}
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: searchActive
                  ? "linear-gradient(180deg, #F4F8FF 0%, #EAF2FF 100%)"
                  : COLORS.surface,
                border: searchActive
                  ? "1px solid rgba(147, 197, 253, 0.9)"
                  : "1px solid rgba(229, 231, 235, 0.85)",
                boxShadow: searchActive
                  ? "0 0 0 4px rgba(59, 130, 246, 0.14)"
                  : "0 4px 12px -2px rgba(15,23,42,0.04)",
                color: searchActive ? COLORS.primary : COLORS.onSurfaceMuted,
              }}
            >
              <Search size={16} />
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {/* Brankas Link Kampus circles */}
            <div style={{ display: "flex", alignItems: "center" }}>
              {CAMPUS_LINKS.map((link, idx) => (
                <div
                  key={link.shortCode}
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: "50%",
                    background: link.bgHex,
                    color: link.textHex,
                    fontSize: 10,
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: "2.5px solid #FFFFFF",
                    marginLeft: idx === 0 ? 0 : -8,
                    boxShadow: "0 2px 6px rgba(15,23,42,0.1)",
                  }}
                >
                  {link.shortCode}
                </div>
              ))}
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: "50%",
                  background: COLORS.surfaceRecessed,
                  color: COLORS.onSurfaceMuted,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "2.5px solid #FFFFFF",
                  marginLeft: -8,
                }}
              >
                <Plus size={14} />
              </div>
            </div>

            {/* + Tambah pill */}
            <div
              style={{
                height: 40,
                padding: "0 16px",
                borderRadius: 999,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                fontSize: 13,
                fontWeight: 600,
                background: COLORS.surface,
                border: "1px solid rgba(229, 231, 235, 0.85)",
                boxShadow: "0 4px 12px -2px rgba(15,23,42,0.04)",
              }}
            >
              <Plus size={15} color={COLORS.primary} />
              <span>Tambah</span>
              <ChevronDown size={14} color={COLORS.onSurfaceMuted} />
            </div>

            {/* Avatar */}
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: "50%",
                background: "linear-gradient(135deg, #EFF6FF 0%, #BFDBFE 100%)",
                border: "1.5px solid #FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 12,
                fontWeight: 700,
                color: COLORS.primary,
                boxShadow: "0 2px 8px rgba(37,99,235,0.15)",
              }}
            >
              RA
            </div>

            {/* Notification Bell */}
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: "50%",
                background: bellPulse ? COLORS.cobaltSoft : COLORS.surface,
                border: bellPulse
                  ? "1px solid rgba(147,197,253,0.9)"
                  : "1px solid rgba(229, 231, 235, 0.85)",
                boxShadow: bellPulse
                  ? "0 0 0 5px rgba(37,99,235,0.15)"
                  : "0 4px 12px -2px rgba(15,23,42,0.04)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
                color: bellPulse ? COLORS.primary : COLORS.onSurfaceMuted,
              }}
            >
              <Bell size={18} />
              <span
                style={{
                  position: "absolute",
                  top: 8,
                  right: 9,
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: COLORS.emeraldStart,
                  border: "2px solid #FFFFFF",
                }}
              />
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main
          style={{
            flex: 1,
            minHeight: 0,
            position: "relative",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {children}
        </main>
      </div>

      {/* Optional Modal / Glass Overlay inside AppFrame */}
      {overlay}
    </div>
  );
};
