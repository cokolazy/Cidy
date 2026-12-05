import "server-only";
import { sendNotification, setVapidDetails } from "web-push";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PushSubscriptionRecord } from "@/types/database";
import {
  isAllowedPushEndpoint,
  isValidPushKey,
  MAX_SUBSCRIPTIONS_PER_USER,
} from "@/lib/push/validation";

export interface PushNotificationPayload {
  title: string;
  body: string;
  url?: string;
  meetingUrl?: string | null;
  tag?: string;
}

export interface SendPushResult {
  total: number;
  sent: number;
  failed: number;
  removed: number;
}

const PUSH_TIMEOUT_MS = 5000;
let vapidConfigured = false;

function ensureVapidConfigured() {
  if (vapidConfigured) return;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:admin@cidy.app";

  if (!publicKey || !privateKey) {
    throw new Error("Konfigurasi VAPID server belum lengkap.");
  }

  setVapidDetails(subject, publicKey, privateKey);
  vapidConfigured = true;
}

export async function sendPushToUser(
  supabaseClient: SupabaseClient,
  userId: string,
  payload: PushNotificationPayload
): Promise<SendPushResult> {
  ensureVapidConfigured();

  const { data, error } = await supabaseClient
    .from("push_subscriptions")
    .select("id, user_id, endpoint, p256dh, auth, device_name, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(MAX_SUBSCRIPTIONS_PER_USER);

  if (error) {
    console.error("[webpush] gagal membaca push_subscriptions:", error.message);
    throw new Error("Gagal memuat daftar perangkat push.");
  }

  const subscriptions = (data as PushSubscriptionRecord[] | null) ?? [];
  if (subscriptions.length === 0) {
    return { total: 0, sent: 0, failed: 0, removed: 0 };
  }

  const bodyString = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url || "/",
    meetingUrl: payload.meetingUrl ?? null,
    tag: payload.tag || "cidy-reminder",
  });

  let sent = 0;
  let failed = 0;
  const invalidOrExpiredIds: string[] = [];

  await Promise.all(
    subscriptions.map(async (sub) => {
      if (
        !isAllowedPushEndpoint(sub.endpoint) ||
        !isValidPushKey(sub.p256dh, 64) ||
        !isValidPushKey(sub.auth, 16)
      ) {
        failed += 1;
        invalidOrExpiredIds.push(sub.id);
        return;
      }

      try {
        await sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.p256dh,
              auth: sub.auth,
            },
          },
          bodyString,
          { timeout: PUSH_TIMEOUT_MS }
        );
        sent += 1;
      } catch (err: unknown) {
        failed += 1;
        const statusCode =
          typeof err === "object" && err !== null && "statusCode" in err
            ? Number((err as { statusCode?: unknown }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          invalidOrExpiredIds.push(sub.id);
        }
      }
    })
  );

  let removed = 0;
  if (invalidOrExpiredIds.length > 0) {
    const { error: deleteErr } = await supabaseClient
      .from("push_subscriptions")
      .delete()
      .eq("user_id", userId)
      .in("id", invalidOrExpiredIds);

    if (deleteErr) {
      console.error("[webpush] gagal membersihkan subscription:", deleteErr.message);
    } else {
      removed = invalidOrExpiredIds.length;
    }
  }

  return {
    total: subscriptions.length,
    sent,
    failed,
    removed,
  };
}
