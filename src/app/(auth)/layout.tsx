import type { ReactNode } from "react";
import Link from "next/link";
import { ConfigNotice } from "@/components/layout/config-notice";
import { Logo } from "@/components/layout/logo";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-white">
      <ConfigNotice />
      <div className="pt-safe pb-safe mx-auto flex min-h-dvh max-w-md flex-col px-6 py-6">
        <Link href="/" className="inline-flex min-h-11 items-center self-start text-sm font-bold text-brand-900">← Back</Link>
        <div className="mb-8 mt-6 flex">
          <Logo />
        </div>
        <main id="main" >
          {children}
        </main>
      </div>
    </div>
  );
}
