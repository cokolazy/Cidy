import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  MAX_SUBSCRIPTIONS_PER_USER,
  validatePushSubscriptionInput,
} from "@/lib/push/validation";

interface SubscribeBody {
  endpoint?: string;
  p256dh?: string;
  auth?: string;
  device_name?: string;
  deviceName?: string;
  keys?: {
    p256dh?: string;
    auth?: string;
  };
}

export async function POST(request: NextRequest) {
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

    const body = (await request.json()) as SubscribeBody;
    const endpoint = body.endpoint?.trim() ?? "";
    const p256dh = (body.keys?.p256dh || body.p256dh)?.trim() ?? "";
    const auth = (body.keys?.auth || body.auth)?.trim() ?? "";
    const deviceName = (body.device_name || body.deviceName || "")
      .trim()
      .slice(0, 120);

    const check = validatePushSubscriptionInput({ endpoint, p256dh, auth });
    if (!check.ok) {
      return NextResponse.json(
        { ok: false, error: check.error },
        { status: 400 }
      );
    }

    // Batasi maksimal 10 perangkat terdaftar per user (hanya tolak jika endpoint baru)
    const { data: existingRows, error: countErr } = await supabase
      .from("push_subscriptions")
      .select("endpoint")
      .eq("user_id", user.id);

    if (countErr) {
      console.error("[push/subscribe] gagal cek kuota:", countErr.message);
      return NextResponse.json(
        { ok: false, error: "Gagal memverifikasi kuota perangkat." },
        { status: 500 }
      );
    }

    const existingList = existingRows ?? [];
    const alreadyExists = existingList.some((row) => row.endpoint === endpoint);
    if (!alreadyExists && existingList.length >= MAX_SUBSCRIPTIONS_PER_USER) {
      return NextResponse.json(
        {
          ok: false,
          error: `Batas maksimal ${MAX_SUBSCRIPTIONS_PER_USER} perangkat notifikasi per akun tercapai.`,
        },
        { status: 400 }
      );
    }

    const { error } = await supabase.from("push_subscriptions").upsert(
      {
        user_id: user.id,
        endpoint,
        p256dh,
        auth,
        device_name: deviceName || null,
      },
      { onConflict: "user_id,endpoint" }
    );

    if (error) {
      console.error("[push/subscribe] gagal upsert:", error.message);
      return NextResponse.json(
        { ok: false, error: "Gagal menyimpan langganan notifikasi." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Permintaan tidak valid." },
      { status: 400 }
    );
  }
}

export async function DELETE(request: NextRequest) {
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

    const body = (await request.json().catch(() => ({}))) as {
      endpoint?: string;
    };
    const endpoint = body.endpoint?.trim();

    if (!endpoint) {
      return NextResponse.json(
        { ok: false, error: "Endpoint perangkat wajib disertakan." },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("push_subscriptions")
      .delete()
      .eq("user_id", user.id)
      .eq("endpoint", endpoint);

    if (error) {
      console.error("[push/subscribe] gagal delete:", error.message);
      return NextResponse.json(
        { ok: false, error: "Gagal menonaktifkan langganan notifikasi." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Permintaan tidak valid." },
      { status: 400 }
    );
  }
}
