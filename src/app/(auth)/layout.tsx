import type { ReactNode } from "react";
import { ConfigNotice } from "@/components/layout/config-notice";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-cream">
      <ConfigNotice />
      <div className="pt-safe pb-safe mx-auto flex min-h-dvh max-w-[430px] flex-col justify-center px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <Logo />
          <ThemeToggle />
        </div>
        <main id="main" className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
