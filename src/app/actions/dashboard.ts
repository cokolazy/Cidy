"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export interface ActionResult {
  ok: boolean;
  message: string;
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export async function createSemesterAction(payload: {
  name: string;
  startDate?: string;
  endDate?: string;
  firstCourseName?: string;
  firstCourseShortCode?: string;
  firstCourseCredits?: number;
}): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "Sesi login habis. Silakan masuk ulang." };
  }

  const trimmedName =
    typeof payload?.name === "string" ? payload.name.trim() : "";
  if (!trimmedName) {
    return { ok: false, message: "Nama semester wajib diisi." };
  }
  if (trimmedName.length > 80) {
    return { ok: false, message: "Nama semester maksimal 80 karakter." };
  }

  const startDate =
    typeof payload.startDate === "string" && payload.startDate.trim()
      ? payload.startDate.trim()
      : null;
  const endDate =
    typeof payload.endDate === "string" && payload.endDate.trim()
      ? payload.endDate.trim()
      : null;

  if (startDate && !ISO_DATE_PATTERN.test(startDate)) {
    return { ok: false, message: "Format tanggal mulai tidak valid." };
  }
  if (endDate && !ISO_DATE_PATTERN.test(endDate)) {
    return { ok: false, message: "Format tanggal selesai tidak valid." };
  }

  const courseName =
    typeof payload.firstCourseName === "string"
      ? payload.firstCourseName.trim()
      : "";
  if (courseName.length > 120) {
    return { ok: false, message: "Nama mata kuliah maksimal 120 karakter." };
  }

  const rawCredits =
    typeof payload.firstCourseCredits === "number" &&
    Number.isFinite(payload.firstCourseCredits)
      ? Math.round(payload.firstCourseCredits)
      : 3;
  if (courseName && (rawCredits < 1 || rawCredits > 8)) {
    return { ok: false, message: "Jumlah SKS harus antara 1 sampai 8." };
  }

  // Nonaktifkan semester aktif sebelumnya
  const { error: deactivateError } = await supabase
    .from("semesters")
    .update({ is_active: false })
    .eq("user_id", user.id);

  if (deactivateError) {
    console.error("[dashboard] Gagal menonaktifkan semester lama:", deactivateError.message);
    return {
      ok: false,
      message: "Gagal memperbarui status semester sebelumnya.",
    };
  }

  const { data: semester, error: semError } = await supabase
    .from("semesters")
    .insert({
      user_id: user.id,
      name: trimmedName,
      is_active: true,
      start_date: startDate,
      end_date: endDate,
    })
    .select("*")
    .single();

  if (semError || !semester) {
    console.error("[dashboard] Gagal membuat semester:", semError?.message);
    return {
      ok: false,
      message: "Gagal membuat semester baru. Silakan coba lagi.",
    };
  }

  if (courseName) {
    const rawShort =
      typeof payload.firstCourseShortCode === "string"
        ? payload.firstCourseShortCode.trim().slice(0, 12)
        : "";
    const shortCode = (
      rawShort ||
      courseName
        .split(/\s+/)
        .map((w) => w[0])
        .join("")
        .slice(0, 4)
    ).toUpperCase();

    const { error: courseError } = await supabase.from("courses").insert({
      user_id: user.id,
      semester_id: semester.id,
      name: courseName,
      short_code: shortCode || "MK1",
      credits: rawCredits,
      color_hex: "#2563EB",
      total_meetings: 14,
      attended_meetings: 0,
    });

    if (courseError) {
      console.error("[dashboard] Gagal membuat mata kuliah pertama:", courseError.message);
      return {
        ok: false,
        message: `Semester "${trimmedName}" dibuat, tetapi gagal menambah mata kuliah pertama.`,
      };
    }
  }

  revalidatePath("/");
  revalidatePath("/courses");
  revalidatePath("/materials");
  revalidatePath("/schedule");
  revalidatePath("/assignments");

  return { ok: true, message: `Semester "${trimmedName}" berhasil dibuat.` };
}
