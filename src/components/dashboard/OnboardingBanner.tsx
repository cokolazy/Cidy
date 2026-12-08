"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Loader2, X } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { createSemesterAction } from "@/app/actions/dashboard";
import { useAppShellActions } from "@/components/layout/AppShell";
import { AnimatedModal } from "@/components/motion/MotionPrimitives";

export function OnboardingBanner() {
  const router = useRouter();
  const { showToast } = useAppShellActions();
  const [isCreating, startCreateTransition] = useTransition();
  const [modalOpen, setModalOpen] = useState(false);

  const [semesterName, setSemesterName] = useState("Semester Genap 2026/2027");
  const [firstCourseName, setFirstCourseName] = useState("");
  const [firstCourseShortCode, setFirstCourseShortCode] = useState("");
  const [firstCourseCredits, setFirstCourseCredits] = useState(3);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function handleCreateSemester(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    startCreateTransition(async () => {
      const res = await createSemesterAction({
        name: semesterName,
        firstCourseName: firstCourseName.trim() || undefined,
        firstCourseShortCode: firstCourseShortCode.trim() || undefined,
        firstCourseCredits,
      });
      if (res.ok) {
        setModalOpen(false);
        showToast(res.message, "success");
        router.refresh();
      } else {
        setErrorMsg(res.message);
      }
    });
  }

  return (
    <>
      <section
        aria-label="Mulai semester baru"
        className="bento-card p-4 sm:p-5 lg:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-cobalt/20 bg-linear-to-r from-white via-[#F7FAFF] to-[#EFF6FF]"
      >
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cobalt-soft text-primary">
            <CalendarPlus className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-on-surface">
              Selamat datang di Command Center Cidy!
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-muted mt-0.5 max-w-xl">
              Belum ada semester atau mata kuliah aktif. Buat semester baru untuk mulai mengatur jadwal Zoom, materi belajar, dan deadline tugas Anda.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-primary px-5 text-xs font-semibold text-white shadow-md shadow-primary/25 hover:bg-blue-700 transition cursor-pointer self-start md:self-auto"
        >
          <CalendarPlus className="h-4 w-4" />
          <span>Buat Semester Baru</span>
        </button>
      </section>

      <AnimatePresence>
        {modalOpen && (
          <AnimatedModal
            key="create-semester-modal"
            onClose={() => setModalOpen(false)}
            ariaLabelledBy="create-semester-title"
            panelClassName="max-w-md max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-1.5rem)] lg:max-h-[90vh] overflow-y-auto overflow-x-hidden thin-scrollbar p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h3
                  id="create-semester-title"
                  className="text-base font-bold text-on-surface"
                >
                  Buat Semester Baru
                </h3>
                <p className="text-xs text-on-surface-muted">
                  Otomatis diaktifkan sebagai semester utama Anda.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-recessed text-on-surface-muted hover:text-on-surface cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="mb-3 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleCreateSemester} className="space-y-3.5">
              <div>
                <label
                  htmlFor="semester-name"
                  className="block text-xs font-semibold text-on-surface mb-1"
                >
                  Nama Semester
                </label>
                <input
                  id="semester-name"
                  type="text"
                  required
                  value={semesterName}
                  onChange={(e) => setSemesterName(e.target.value)}
                  placeholder="Contoh: Semester Genap 2026/2027"
                  className="h-11 w-full rounded-2xl border border-border-subtle bg-surface-recessed px-3.5 text-sm outline-none focus:border-cobalt focus:bg-white"
                />
              </div>

              <div className="rounded-2xl bg-surface-recessed p-3.5 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-muted">
                  Mata Kuliah Pertama (Opsional)
                </p>
                <input
                  type="text"
                  value={firstCourseName}
                  onChange={(e) => setFirstCourseName(e.target.value)}
                  placeholder="Contoh: Rekayasa Perangkat Lunak"
                  className="h-10 w-full rounded-xl border border-border-subtle bg-white px-3 text-sm outline-none focus:border-cobalt"
                />
                <div className="grid grid-cols-2 gap-2.5 min-w-0">
                  <input
                    type="text"
                    maxLength={6}
                    value={firstCourseShortCode}
                    onChange={(e) =>
                      setFirstCourseShortCode(e.target.value.toUpperCase())
                    }
                    placeholder="Kode singkat (RPL)"
                    className="h-10 block w-full min-w-0 max-w-full box-border rounded-xl border border-border-subtle bg-white px-3 text-sm uppercase outline-none focus:border-cobalt"
                  />
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={firstCourseCredits}
                    onChange={(e) =>
                      setFirstCourseCredits(Number(e.target.value) || 3)
                    }
                    placeholder="SKS"
                    className="h-10 block w-full min-w-0 max-w-full box-border rounded-xl border border-border-subtle bg-white px-3 text-sm outline-none focus:border-cobalt"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-10 rounded-full floating-pill px-4 text-xs font-semibold text-on-surface-muted cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
                >
                  {isCreating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Simpan Semester</span>
                </button>
              </div>
            </form>
          </AnimatedModal>
        )}
      </AnimatePresence>
    </>
  );
}
