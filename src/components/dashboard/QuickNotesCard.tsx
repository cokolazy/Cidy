"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Check,
  CheckSquare,
  Edit3,
  Link2,
  Loader2,
  Pin,
  Plus,
  Square,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { createClient } from "@/lib/supabase/client";
import type { QuickNote } from "@/types/database";
import { useAppShellActions } from "@/components/layout/AppShell";
import { SPRING_TACTILE, TRANSITION_STATE } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface QuickNotesCardProps {
  firstName: string;
  initialNotes: QuickNote[];
}

type SaveState = "idle" | "saving" | "saved" | "error";

export function QuickNotesCard({
  firstName,
  initialNotes,
}: QuickNotesCardProps) {
  const router = useRouter();
  const { openCampusLinksModal, triggerTestNotification, showToast } =
    useAppShellActions();

  const [notes, setNotes] = useState<QuickNote[]>(initialNotes);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(
    initialNotes[0]?.id ?? null
  );

  const currentNote = notes.find((n) => n.id === activeNoteId) ?? notes[0] ?? null;

  const [title, setTitle] = useState(currentNote?.title ?? "Catatan Hari Ini");
  const [content, setContent] = useState(currentNote?.content ?? "");
  const [isPinned, setIsPinned] = useState(currentNote?.is_pinned ?? false);
  const [checklistView, setChecklistView] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [creatingNote, setCreatingNote] = useState(false);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeNoteIdRef = useRef<string | null>(currentNote?.id ?? null);

  useEffect(() => {
    activeNoteIdRef.current = activeNoteId;
  }, [activeNoteId]);

  const selectNote = useCallback((note: QuickNote) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setActiveNoteId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setIsPinned(note.is_pinned);
    setSaveState("idle");
  }, []);

  const persistNote = useCallback(
    async (
      nextTitle: string,
      nextContent: string,
      nextPinned: boolean,
      targetId: string | null
    ) => {
      setSaveState("saving");
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
          setSaveState("error");
          return;
        }

        const safeTitle = nextTitle.trim() || "Catatan Tanpa Judul";

        if (targetId) {
          const { data, error } = await supabase
            .from("notes")
            .update({
              title: safeTitle,
              content: nextContent,
              is_pinned: nextPinned,
              updated_at: new Date().toISOString(),
            })
            .eq("id", targetId)
            .select("*")
            .single();

          if (error || !data) {
            setSaveState("error");
            return;
          }

          const updated = data as QuickNote;
          setNotes((prev) =>
            prev
              .map((n) => (n.id === updated.id ? updated : n))
              .sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned))
          );
          setSaveState("saved");
        } else {
          const { data, error } = await supabase
            .from("notes")
            .insert({
              user_id: user.id,
              title: safeTitle,
              content: nextContent,
              is_pinned: nextPinned,
              color_hex: "#EFF6FF",
              updated_at: new Date().toISOString(),
            })
            .select("*")
            .single();

          if (error || !data) {
            setSaveState("error");
            return;
          }

          const created = data as QuickNote;
          setActiveNoteId(created.id);
          activeNoteIdRef.current = created.id;
          setNotes((prev) => [created, ...prev]);
          setSaveState("saved");
          router.refresh();
        }
      } catch {
        setSaveState("error");
      }
    },
    [router]
  );

  const scheduleAutoSave = useCallback(
    (nextTitle: string, nextContent: string, nextPinned: boolean) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      setSaveState("saving");
      const targetId = activeNoteIdRef.current;
      debounceRef.current = setTimeout(() => {
        void persistNote(nextTitle, nextContent, nextPinned, targetId);
      }, 650);
    },
    [persistNote]
  );

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  async function handleCreateNewNote() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setCreatingNote(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("notes")
        .insert({
          user_id: user.id,
          title: `Catatan Baru ${notes.length + 1}`,
          content: "- [ ] ",
          is_pinned: false,
          color_hex: "#EFF6FF",
          updated_at: new Date().toISOString(),
        })
        .select("*")
        .single();

      if (error || !data) {
        showToast("Gagal membuat catatan baru.", "error");
        return;
      }

      const created = data as QuickNote;
      setNotes((prev) => [created, ...prev]);
      setActiveNoteId(created.id);
      setTitle(created.title);
      setContent(created.content);
      setIsPinned(created.is_pinned);
      setChecklistView(false);
      setSaveState("saved");
      showToast("Catatan baru dibuat.", "success");
    } finally {
      setCreatingNote(false);
    }
  }

  function handleTogglePin() {
    const nextPinned = !isPinned;
    setIsPinned(nextPinned);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    void persistNote(title, content, nextPinned, activeNoteIdRef.current);
  }

  function handleInsertChecklistItem() {
    const prefix = content.length > 0 && !content.endsWith("\n") ? "\n" : "";
    const nextContent = `${content}${prefix}- [ ] `;
    setContent(nextContent);
    setChecklistView(false);
    scheduleAutoSave(title, nextContent, isPinned);
  }

  function handleToggleChecklistLine(lineIndex: number) {
    const lines = content.split("\n");
    const line = lines[lineIndex];
    if (line === undefined) return;

    if (/^\s*-\s*\[ \]\s?/.test(line)) {
      lines[lineIndex] = line.replace(/^(\s*-\s*)\[ \]/, "$1[x]");
    } else if (/^\s*-\s*\[[xX]\]\s?/.test(line)) {
      lines[lineIndex] = line.replace(/^(\s*-\s*)\[[xX]\]/, "$1[ ]");
    } else {
      lines[lineIndex] = `- [x] ${line}`;
    }

    const nextContent = lines.join("\n");
    setContent(nextContent);
    scheduleAutoSave(title, nextContent, isPinned);
  }

  const lines = content.split("\n");

  return (
    <section
      id="quick-notes"
      aria-label="Catatan Cepat"
      className="bento-card p-4 sm:p-5 lg:p-6 flex flex-col justify-between gap-3.5 lg:gap-4 h-full scroll-mt-24"
    >
      {/* Top Open Airy Companion Area — TANPA judul header agar glass-orb-3d melayang lapang */}
      <div className="flex flex-col items-center text-center pt-2">
        <motion.div
          aria-hidden="true"
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
          className="glass-orb-3d h-[84px] w-[84px] rounded-full mb-4"
        />

        <p className="text-base font-bold text-on-surface leading-snug">
          Halo, {firstName}!
        </p>
        <p className="text-xs text-on-surface-muted mt-0.5">
          Mau catat apa hari ini?
        </p>

        {/* 3 Quick Action Pills */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            transition={SPRING_TACTILE}
            onClick={handleCreateNewNote}
            disabled={creatingNote}
            className="inline-flex h-9 items-center gap-1.5 rounded-full floating-pill px-3.5 text-xs font-semibold text-on-surface cursor-pointer disabled:opacity-60"
          >
            {creatingNote ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
            ) : (
              <Plus className="h-3.5 w-3.5 text-primary" />
            )}
            <span>Catatan</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            transition={SPRING_TACTILE}
            onClick={openCampusLinksModal}
            className="inline-flex h-9 items-center gap-1.5 rounded-full floating-pill px-3.5 text-xs font-semibold text-on-surface cursor-pointer"
          >
            <Link2 className="h-3.5 w-3.5 text-primary" />
            <span>Link Kampus</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            transition={SPRING_TACTILE}
            onClick={() => void triggerTestNotification()}
            className="inline-flex h-9 items-center gap-1.5 rounded-full floating-pill px-3.5 text-xs font-semibold text-on-surface cursor-pointer"
          >
            <Bell className="h-3.5 w-3.5 text-primary" />
            <span>Test Notif</span>
          </motion.button>
        </div>
      </div>

      {/* Quick Note Scratchpad */}
      <div className="rounded-[20px] bg-surface-recessed p-3.5 space-y-2.5 border border-slate-200/60">
        {/* Note Switcher Chips if >1 note */}
        {notes.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto thin-scrollbar pb-1">
            {notes.slice(0, 5).map((note) => {
              const active = note.id === (currentNote?.id ?? null);
              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => selectNote(note)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer",
                    active
                      ? "bg-white text-primary shadow-2xs border border-sky-glass/60"
                      : "text-on-surface-muted hover:bg-white/70"
                  )}
                >
                  {note.is_pinned && <Pin className="h-2.5 w-2.5" />}
                  <span className="max-w-[100px] truncate">{note.title}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Scratchpad Header Controls */}
        <div className="flex items-center justify-between gap-2">
          <input
            type="text"
            value={title}
            onChange={(e) => {
              const next = e.target.value;
              setTitle(next);
              scheduleAutoSave(next, content, isPinned);
            }}
            placeholder="Judul catatan..."
            aria-label="Judul catatan cepat"
            className="min-w-0 flex-1 bg-transparent text-xs font-bold text-on-surface placeholder:text-on-surface-muted/70 outline-none"
          />

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleInsertChecklistItem}
              title="Tambah item checklist"
              aria-label="Tambah item checklist"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-on-surface-muted hover:text-primary shadow-2xs transition cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setChecklistView((prev) => !prev)}
              title={
                checklistView ? "Mode edit teks" : "Mode checklist interaktif"
              }
              aria-label="Toggle mode checklist"
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-full shadow-2xs transition cursor-pointer",
                checklistView
                  ? "bg-primary text-white"
                  : "bg-white text-on-surface-muted hover:text-primary"
              )}
            >
              {checklistView ? (
                <Edit3 className="h-3.5 w-3.5" />
              ) : (
                <CheckSquare className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={handleTogglePin}
              title={isPinned ? "Lepas pin catatan" : "Pin catatan"}
              aria-label="Pin catatan"
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-full shadow-2xs transition cursor-pointer",
                isPinned
                  ? "bg-cobalt-soft text-primary"
                  : "bg-white text-on-surface-muted hover:text-primary"
              )}
            >
              <Pin className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Scratchpad Body: Textarea OR Interactive Checklist */}
        {checklistView ? (
          <div className="min-h-[124px] max-h-[168px] overflow-y-auto thin-scrollbar rounded-2xl bg-white p-3 space-y-1.5">
            {lines.filter((l) => l.trim().length > 0).length === 0 ? (
              <p className="text-xs text-on-surface-muted">
                Belum ada item. Klik ikon + untuk menambah checklist.
              </p>
            ) : (
              lines.map((line, idx) => {
                if (!line.trim()) return null;
                const isChecked = /^\s*-\s*\[[xX]\]\s?/.test(line);
                const cleanText = line.replace(/^\s*-\s*\[[ xX]\]\s?/, "");
                return (
                  <motion.button
                    key={idx}
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    transition={SPRING_TACTILE}
                    onClick={() => handleToggleChecklistLine(idx)}
                    className="flex w-full items-start gap-2 rounded-xl px-1.5 py-1 text-left text-xs hover:bg-surface-recessed transition-colors cursor-pointer"
                  >
                    <motion.span
                      key={isChecked ? "checked" : "unchecked"}
                      initial={{ scale: 0.8 }}
                      animate={{ scale: 1 }}
                      transition={SPRING_TACTILE}
                      className="shrink-0 mt-0.5"
                    >
                      {isChecked ? (
                        <CheckSquare className="h-4 w-4 text-emerald-start" />
                      ) : (
                        <Square className="h-4 w-4 text-on-surface-muted" />
                      )}
                    </motion.span>
                    <span
                      className={cn(
                        "leading-relaxed transition-colors",
                        isChecked
                          ? "line-through text-on-surface-muted"
                          : "text-on-surface"
                      )}
                    >
                      {cleanText}
                    </span>
                  </motion.button>
                );
              })
            )}
          </div>
        ) : (
          <textarea
            rows={5}
            value={content}
            onChange={(e) => {
              const next = e.target.value;
              setContent(next);
              scheduleAutoSave(title, next, isPinned);
            }}
            placeholder={"Tulis catatan cepat atau checklist...\n- [ ] Siapkan materi presentasi"}
            className="w-full rounded-2xl bg-white p-3 text-xs leading-relaxed text-on-surface placeholder:text-on-surface-muted/70 outline-none focus:ring-2 focus:ring-cobalt/15 resize-none thin-scrollbar"
          />
        )}

        {/* Footer Auto-Save Status */}
        <div className="flex items-center justify-between text-[10px] text-on-surface-muted px-0.5">
          <span>
            {checklistView
              ? "Klik item untuk mencentang"
              : "Gunakan - [ ] untuk checklist"}
          </span>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={saveState}
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={TRANSITION_STATE}
              className="inline-flex items-center gap-1 font-semibold"
            >
              {saveState === "saving" && (
                <>
                  <Loader2 className="h-3 w-3 animate-spin text-primary" />
                  <span>Menyimpan...</span>
                </>
              )}
              {saveState === "saved" && (
                <>
                  <Check className="h-3 w-3 text-emerald-start" />
                  <span className="text-emerald-600">Tersimpan</span>
                </>
              )}
              {saveState === "error" && (
                <span className="text-red-600">Gagal menyimpan</span>
              )}
              {saveState === "idle" && <span>Auto-save aktif</span>}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
