import { createBrowserClient } from "@supabase/ssr";

const IS_PROD = process.env.NODE_ENV === "production";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookieOptions: {
        secure: IS_PROD,
        sameSite: "lax",
      },
    }
  );
}
