"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { sanitizeNextPath } from "@/lib/security/url";
import { CidyLogo } from "@/components/ui/CidyLogo";
import { cn } from "@/lib/utils";

type AuthMode = "login" | "register";

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Email atau kata sandi salah. Periksa kembali lalu coba lagi.";
  }
  if (lower.includes("email not confirmed")) {
    return "Email belum diverifikasi. Silakan cek kotak masuk atau folder spam Anda.";
  }
  if (
    lower.includes("user already registered") ||
    lower.includes("already been registered")
  ) {
    return "Email ini sudah terdaftar. Silakan masuk dengan akun Anda.";
  }
  if (lower.includes("password should be at least")) {
    return "Kata sandi minimal terdiri dari 6 karakter.";
  }
  if (lower.includes("unable to validate email") || lower.includes("invalid email")) {
    return "Format alamat email tidak valid.";
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "Terlalu banyak percobaan. Tunggu beberapa saat sebelum mencoba lagi.";
  }
  if (lower.includes("signup is disabled")) {
    return "Pendaftaran akun baru sedang dinonaktifkan di Supabase.";
  }
  return "Gagal memproses autentikasi. Periksa kembali data Anda lalu coba lagi.";
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";
  const callbackError = searchParams.get("error");

  const [mode, setMode] = useState<AuthMode>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    callbackError === "auth_callback_failed"
      ? "Verifikasi tautan masuk gagal atau sudah kedaluwarsa. Silakan masuk ulang."
      : null
  );
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg("Email dan kata sandi wajib diisi.");
      return;
    }

    if (mode === "register" && !fullName.trim()) {
      setErrorMsg("Nama lengkap wajib diisi untuk pendaftaran.");
      return;
    }

    if (password.length < 6) {
      setErrorMsg("Kata sandi minimal 6 karakter.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();

      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (error) {
          setErrorMsg(translateAuthError(error.message));
          return;
        }

        const safeNext = sanitizeNextPath(nextPath);
        router.push(safeNext);
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: {
              full_name: fullName.trim(),
            },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });

        if (error) {
          setErrorMsg(translateAuthError(error.message));
          return;
        }

        if (data.session) {
          router.push("/");
          router.refresh();
        } else {
          setSuccessMsg(
            "Akun berhasil dibuat! Silakan periksa email Anda untuk verifikasi sebelum masuk."
          );
          setMode("login");
          setPassword("");
        }
      }
    } catch {
      setErrorMsg("Terjadi gangguan koneksi. Periksa internet Anda lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-canvas flex items-center justify-center p-4 sm:p-6">
      {/* Ambient Soft Glass Orb Accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full opacity-45 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(147,197,253,0.75) 0%, rgba(59,130,246,0.18) 65%, transparent 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-24 h-80 w-80 rounded-full opacity-40 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(255,224,51,0.45) 0%, rgba(147,197,253,0.22) 60%, transparent 100%)",
        }}
      />

      <div className="relative z-10 w-full max-w-[440px]">
        <div className="bento-card p-6 sm:p-8 relative overflow-hidden">
          {/* Subtle decorative 3D Glass Orb */}
          <div className="flex flex-col items-center text-center mb-6">
            <div className="relative mb-4 flex items-center justify-center">
              <div
                aria-hidden="true"
                className="glass-orb-3d h-16 w-16 rounded-full opacity-95"
              />
              <div className="absolute -bottom-1.5 -right-1.5 flex h-9 w-9 items-center justify-center rounded-2xl bg-white shadow-md border border-white/90">
                <CidyLogo size={20} />
              </div>
            </div>

            <div className="inline-flex items-center gap-2 mb-1.5">
              <span className="text-xl font-bold tracking-tight text-on-surface">
                Cidy
              </span>
              <span className="rounded-full bg-cobalt-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                PWA
              </span>
            </div>
            <p className="text-sm text-on-surface-muted max-w-xs">
              Personal Academic Command Center untuk jadwal kuliah, Zoom, materi, dan tugas.
            </p>
          </div>

          {/* Mode Toggle Pills */}
          <div className="grid grid-cols-2 gap-2.5 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setErrorMsg(null);
              }}
              className={cn(
                "h-11 rounded-full text-sm font-semibold cursor-pointer",
                mode === "login"
                  ? "floating-pill-active"
                  : "floating-pill text-on-surface-muted"
              )}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={cn(
                "h-11 rounded-full text-sm font-semibold cursor-pointer",
                mode === "register"
                  ? "floating-pill-active"
                  : "floating-pill text-on-surface-muted"
              )}
            >
              Daftar Akun Baru
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-2xl border border-red-200 bg-red-50/90 px-4 py-3 text-xs font-medium text-red-700 leading-relaxed"
            >
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="mb-4 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-xs font-medium text-emerald-800 leading-relaxed"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div>
                <label
                  htmlFor="full-name"
                  className="block text-xs font-semibold text-on-surface mb-1.5"
                >
                  Nama Lengkap
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-muted" />
                  <input
                    id="full-name"
                    type="text"
                    autoComplete="name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Nadia Pratama"
                    className="h-11 w-full rounded-2xl border border-border-subtle bg-surface-recessed pl-10 pr-4 text-sm text-on-surface placeholder:text-on-surface-muted/70 outline-none transition focus:border-cobalt focus:bg-white focus:ring-4 focus:ring-cobalt/10"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-on-surface mb-1.5"
              >
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-muted" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@kampus.ac.id"
                  className="h-11 w-full rounded-2xl border border-border-subtle bg-surface-recessed pl-10 pr-4 text-sm text-on-surface placeholder:text-on-surface-muted/70 outline-none transition focus:border-cobalt focus:bg-white focus:ring-4 focus:ring-cobalt/10"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-on-surface mb-1.5"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-muted" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="h-11 w-full rounded-2xl border border-border-subtle bg-surface-recessed pl-10 pr-11 text-sm text-on-surface placeholder:text-on-surface-muted/70 outline-none transition focus:border-cobalt focus:bg-white focus:ring-4 focus:ring-cobalt/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-xl text-on-surface-muted hover:bg-white hover:text-on-surface transition cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition hover:bg-blue-700 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>
                    {mode === "login" ? "Memproses masuk..." : "Mendaftarkan akun..."}
                  </span>
                </>
              ) : (
                <>
                  <span>
                    {mode === "login" ? "Masuk ke Cidy" : "Buat Akun Cidy"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>

        <p className="mt-4 text-center text-xs text-on-surface-muted">
          Data akademik tersimpan aman & privat dengan Supabase Row Level Security.
        </p>
      </div>
    </div>
  );
}
