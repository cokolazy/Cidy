import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

const IS_PROD = process.env.NODE_ENV === "production";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, {
                ...options,
                secure: IS_PROD,
                sameSite: "lax",
              })
            );
          } catch {
            // Diabaikan ketika dipanggil dari Server Component;
            // src/proxy.ts yang menulis ulang cookie sesi pada setiap request.
          }
        },
      },
    }
  );
}
