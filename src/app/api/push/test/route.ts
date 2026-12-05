import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendPushToUser } from "@/lib/push/webpush";

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 3;

// shortcut: in-memory per-instance limiter; upgrade to Redis/Upstash if scaled horizontally
const testPushBuckets = new Map<string, number[]>();

function isRateLimited(userId: string): boolean {
  const now = Date.now();
  const recent = (testPushBuckets.get(userId) ?? []).filter(
    (ts) => now - ts < RATE_WINDOW_MS
  );
  if (recent.length >= RATE_MAX_REQUESTS) {
    testPushBuckets.set(userId, recent);
    return true;
  }
  recent.push(now);
  testPushBuckets.set(userId, recent);
  return false;
}

export async function POST() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Autentikasi diperlukan." },
        { status: 401 }
      );
    }

    if (isRateLimited(user.id)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Terlalu banyak test notifikasi. Tunggu 1 menit sebelum mencoba lagi.",
        },
        { status: 429 }
      );
    }

    // Pakai client SSR milik user (RLS enforced), bukan service_role
    const result = await sendPushToUser(supabase, user.id, {
      title: "Notifikasi Cidy Aktif!",
      body: "Pengingat jadwal Zoom & deadline tugas siap muncul di perangkat ini.",
      url: "/",
      tag: "cidy-test-push",
    });

    if (result.total === 0) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Belum ada perangkat terdaftar. Aktifkan Push Notification terlebih dahulu.",
        },
        { status: 400 }
      );
    }

    if (result.sent === 0) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Subscription perangkat kedaluwarsa atau gagal dikirim. Aktifkan ulang Push Notification.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      sent: result.sent,
      removed: result.removed,
    });
  } catch (err) {
    console.error("[push/test] error:", err);
    return NextResponse.json(
      {
        ok: false,
        error: "Gagal mengirim test push notification.",
      },
      { status: 500 }
    );
  }
}
