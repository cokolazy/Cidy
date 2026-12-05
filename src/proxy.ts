import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { sanitizeNextPath } from "@/lib/security/url";

const PUBLIC_EXACT_PATHS = new Set([
  "/login",
  "/auth/callback",
  "/manifest.webmanifest",
  "/sw.js",
  "/offline.html",
  "/favicon.ico",
  "/icon.svg",
  "/apple-icon.png",
]);

const PUBLIC_PREFIX_PATHS = ["/icons/", "/api/cron/"];

const IS_PROD = process.env.NODE_ENV === "production";

function isPublicRoute(pathname: string): boolean {
  if (PUBLIC_EXACT_PATHS.has(pathname)) return true;
  return PUBLIC_PREFIX_PATHS.some((prefix) => pathname.startsWith(prefix));
}

function copyCookies(source: NextResponse, target: NextResponse): NextResponse {
  for (const cookie of source.cookies.getAll()) {
    target.cookies.set(cookie);
  }
  return target;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Lewati rute publik statis & cron tanpa cek sesi Supabase
  if (
    pathname === "/manifest.webmanifest" ||
    pathname === "/sw.js" ||
    pathname === "/offline.html" ||
    pathname === "/favicon.ico" ||
    pathname === "/icon.svg" ||
    pathname === "/apple-icon.png" ||
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/api/cron/")
  ) {
    return NextResponse.next();
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, {
              ...options,
              secure: IS_PROD,
              sameSite: "lax",
            })
          );
        },
      },
    }
  );

  // Wajib memanggil getUser() agar sesi Supabase ter-refresh di server
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && !isPublicRoute(pathname)) {
    if (pathname.startsWith("/api/")) {
      return copyCookies(
        supabaseResponse,
        NextResponse.json(
          { ok: false, error: "Autentikasi diperlukan." },
          { status: 401 }
        )
      );
    }

    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") {
      loginUrl.searchParams.set("next", sanitizeNextPath(pathname));
    }
    return copyCookies(supabaseResponse, NextResponse.redirect(loginUrl));
  }

  if (user && pathname === "/login") {
    const homeUrl = new URL("/", request.url);
    return copyCookies(supabaseResponse, NextResponse.redirect(homeUrl));
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Jalankan proxy pada semua rute kecuali aset internal Next.js dan aset publik statis eksplisit.
     */
    "/((?!_next/static|_next/image|favicon\\.ico|icon\\.svg|apple-icon\\.png|icons/|manifest\\.webmanifest|sw\\.js|offline\\.html|file\\.svg|globe\\.svg|next\\.svg|vercel\\.svg|window\\.svg).*)",
  ],
};
