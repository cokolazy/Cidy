import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Masuk",
  description: "Masuk atau daftar akun personal Cidy Command Center",
};

function LoginSkeleton() {
  return (
    <div className="min-h-screen w-full bg-canvas flex items-center justify-center p-4">
      <div className="bento-card w-full max-w-[440px] p-8 space-y-5 animate-pulse">
        <div className="mx-auto h-16 w-16 rounded-full bg-surface-recessed" />
        <div className="mx-auto h-5 w-32 rounded-full bg-surface-recessed" />
        <div className="grid grid-cols-2 gap-2.5">
          <div className="h-11 rounded-full bg-surface-recessed" />
          <div className="h-11 rounded-full bg-surface-recessed" />
        </div>
        <div className="space-y-3">
          <div className="h-11 rounded-2xl bg-surface-recessed" />
          <div className="h-11 rounded-2xl bg-surface-recessed" />
          <div className="h-12 rounded-2xl bg-cobalt/20" />
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginSkeleton />}>
      <LoginForm />
    </Suspense>
  );
}
