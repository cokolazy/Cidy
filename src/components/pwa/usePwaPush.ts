"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export interface PwaPushState {
  ready: boolean;
  supported: boolean;
  permission: NotificationPermission | "unsupported";
  subscribed: boolean;
  endpoint: string | null;
}

function subscribeOnlineStatus(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot() {
  return navigator.onLine;
}

function getOnlineServerSnapshot() {
  return true;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const output = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i += 1) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

function detectDeviceName(): string {
  if (typeof navigator === "undefined") return "Perangkat Cidy";
  const ua = navigator.userAgent;
  const os = /Android/i.test(ua)
    ? "Android"
    : /iPhone|iPad|iPod/i.test(ua)
    ? "iOS"
    : /Windows/i.test(ua)
    ? "Windows"
    : /Mac OS/i.test(ua)
    ? "macOS"
    : /Linux/i.test(ua)
    ? "Linux"
    : "Browser";

  const browser = /Edg\//i.test(ua)
    ? "Edge"
    : /Chrome\//i.test(ua)
    ? "Chrome"
    : /Firefox\//i.test(ua)
    ? "Firefox"
    : /Safari\//i.test(ua)
    ? "Safari"
    : "Web";

  return `${browser} di ${os}`;
}

export function usePwaPush() {
  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineSnapshot,
    getOnlineServerSnapshot
  );

  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [busy, setBusy] = useState(false);
  const [pushState, setPushState] = useState<PwaPushState>({
    ready: false,
    supported: true,
    permission: "default",
    subscribed: false,
    endpoint: null,
  });

  // Registrasi Service Worker & cek status PushManager saat mount
  useEffect(() => {
    let cancelled = false;
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    navigator.serviceWorker
      .register("/sw.js")
      .then(async (reg) => {
        const supported = "PushManager" in window && "Notification" in window;
        const permission: NotificationPermission | "unsupported" = supported
          ? Notification.permission
          : "unsupported";
        const sub = supported ? await reg.pushManager.getSubscription() : null;

        if (!cancelled) {
          setPushState({
            ready: true,
            supported,
            permission,
            subscribed: Boolean(sub),
            endpoint: sub?.endpoint ?? null,
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPushState({
            ready: true,
            supported: false,
            permission: "unsupported",
            subscribed: false,
            endpoint: null,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Tangkap event install PWA (beforeinstallprompt)
  useEffect(() => {
    function handleBeforeInstall(e: Event) {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    }
    function handleInstalled() {
      setDeferredPrompt(null);
    }
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<{
    ok: boolean;
    message: string;
  }> => {
    if (!deferredPrompt) {
      return {
        ok: false,
        message:
          "Browser belum menawarkan prompt install otomatis. Gunakan menu 'Install App' / 'Add to Home Screen' di browser.",
      };
    }

    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    setDeferredPrompt(null);

    if (choice.outcome === "accepted") {
      return { ok: true, message: "Aplikasi Cidy sedang dipasang ke perangkat." };
    }
    return { ok: false, message: "Pemasangan aplikasi dibatalkan." };
  }, [deferredPrompt]);

  const enablePush = useCallback(async (): Promise<{
    ok: boolean;
    message: string;
  }> => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
      return {
        ok: false,
        message: "Browser ini belum mendukung Web Push Notification.",
      };
    }

    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapidKey) {
      return {
        ok: false,
        message: "NEXT_PUBLIC_VAPID_PUBLIC_KEY belum dikonfigurasi.",
      };
    }

    setBusy(true);
    try {
      let permission = Notification.permission;
      if (permission === "default") {
        permission = await Notification.requestPermission();
      }

      if (permission !== "granted") {
        setPushState((prev) => ({ ...prev, permission }));
        return {
          ok: false,
          message:
            "Izin notifikasi ditolak. Aktifkan izin notifikasi di pengaturan browser.",
        };
      }

      const reg = await navigator.serviceWorker.ready;
      let subscription = await reg.pushManager.getSubscription();

      if (!subscription) {
        subscription = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidKey),
        });
      }

      const subJson = subscription.toJSON();
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: subJson.endpoint,
          keys: subJson.keys,
          device_name: detectDeviceName(),
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!res.ok || !payload.ok) {
        return {
          ok: false,
          message: payload.error || "Gagal menyimpan langganan push ke server.",
        };
      }

      setPushState({
        ready: true,
        supported: true,
        permission: "granted",
        subscribed: true,
        endpoint: subscription.endpoint,
      });

      return {
        ok: true,
        message: "Push Notification aktif untuk perangkat ini!",
      };
    } catch (err) {
      return {
        ok: false,
        message:
          err instanceof Error
            ? `Gagal mengaktifkan push: ${err.message}`
            : "Gagal mengaktifkan push notification.",
      };
    } finally {
      setBusy(false);
    }
  }, []);

  const disablePush = useCallback(async (): Promise<{
    ok: boolean;
    message: string;
  }> => {
    setBusy(true);
    try {
      let endpoint = pushState.endpoint;
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          endpoint = sub.endpoint;
          await sub.unsubscribe();
        }
      }

      if (endpoint) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint }),
        });
      }

      setPushState((prev) => ({
        ...prev,
        subscribed: false,
        endpoint: null,
      }));

      return { ok: true, message: "Push Notification dinonaktifkan." };
    } catch {
      return { ok: false, message: "Gagal menonaktifkan push notification." };
    } finally {
      setBusy(false);
    }
  }, [pushState.endpoint]);

  const sendTestPush = useCallback(async (): Promise<{
    ok: boolean;
    message: string;
  }> => {
    setBusy(true);
    try {
      if (!pushState.subscribed) {
        const enabled = await enablePush();
        if (!enabled.ok) return enabled;
      }

      const res = await fetch("/api/push/test", { method: "POST" });
      const payload = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        sent?: number;
        error?: string;
      };

      if (!res.ok || !payload.ok) {
        return {
          ok: false,
          message: payload.error || "Gagal mengirim test push notification.",
        };
      }

      return {
        ok: true,
        message: `Test Push terkirim ke ${payload.sent ?? 1} perangkat!`,
      };
    } catch {
      return {
        ok: false,
        message: "Gagal menghubungi server untuk mengirim test push.",
      };
    } finally {
      setBusy(false);
    }
  }, [pushState.subscribed, enablePush]);

  return {
    isOnline,
    canInstall: Boolean(deferredPrompt),
    busy,
    pushState,
    promptInstall,
    enablePush,
    disablePush,
    sendTestPush,
  };
}
