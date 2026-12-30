"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronRight, LogOut, Menu, X } from "lucide-react";
import { logout } from "@/app/(auth)/actions";
import { Logo } from "@/components/layout/logo";
import { CountBadge } from "@/components/ui/count-badge";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  links: { href: string; label: string }[];
  categories: { href: string; label: string }[];
  signedIn: boolean;
  attention?: number;
}

export function MobileMenu({ links, categories, signedIn, attention = 0 }: Props) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    // Close the drawer whenever the route changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="mobile-drawer"
        aria-label="Open menu"
        className="relative flex min-h-12 items-center gap-2 rounded-xl border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-900 shadow-sm"
      >
        <Menu className="size-5" aria-hidden />
        <span>Menu</span>
        <CountBadge count={attention} />
      </button>

      <div className={cn("fixed inset-0 z-[70] transition", open ? "visible" : "invisible delay-200")} aria-hidden={!open}>
        <button
          type="button"
          tabIndex={open ? 0 : -1}
          aria-label="Close menu"
          onClick={() => setOpen(false)}
          className={cn("absolute inset-0 bg-brand-950/50 transition-opacity duration-200", open ? "opacity-100" : "opacity-0")}
        />
        <aside
          id="mobile-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Main menu"
          className={cn(
            "absolute inset-y-0 left-0 flex w-[92%] max-w-sm flex-col bg-cream shadow-2xl transition-transform duration-200 ease-out",
            open ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <div className="flex min-h-[68px] shrink-0 items-center justify-between border-b border-stone-200 px-4">
            <Logo />
            <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="grid size-12 place-items-center rounded-xl text-stone-800 hover:bg-stone-200">
              <X className="size-6" aria-hidden />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-5">
            <div className="grid gap-3">
              {signedIn ? (
                <Link href="/dashboard" className={buttonStyles({ size: "lg", className: "min-h-14 text-base" })}>
                  Go to my account
                </Link>
              ) : (
                <>
                  <Link href="/register" className={buttonStyles({ size: "lg", className: "min-h-14 text-base" })}>
                    Create a free account
                  </Link>
                  <Link href="/login" className={buttonStyles({ variant: "outline", size: "lg", className: "min-h-14 text-base" })}>
                    Log in
                  </Link>
                </>
              )}
            </div>

            <section className="mt-7" aria-label="Main pages">
              <h2 className="mb-2 px-1 text-sm font-bold text-stone-700">Where would you like to go?</h2>
              <ul className="overflow-hidden rounded-2xl border border-stone-300 bg-white">
                {links.map((l) => (
                  <li key={l.href} className="border-b border-stone-200 last:border-0">
                    <Link href={l.href} className="flex min-h-14 items-center justify-between gap-3 px-4 text-base font-semibold text-stone-900 hover:bg-brand-50">
                      {l.label}
                      <ChevronRight className="size-5 shrink-0 text-stone-500" aria-hidden />
                    </Link>
                  </li>
                ))}
                {signedIn ? (
                  <>
                    <li className="border-b border-stone-200">
                      <Link href="/dashboard/orders" className="flex min-h-14 items-center justify-between px-4 text-base font-semibold text-stone-900 hover:bg-brand-50">My orders <ChevronRight className="size-5 text-stone-500" aria-hidden /></Link>
                    </li>
                    <li>
                      <Link href="/dashboard/saved" className="flex min-h-14 items-center justify-between px-4 text-base font-semibold text-stone-900 hover:bg-brand-50">Saved items <ChevronRight className="size-5 text-stone-500" aria-hidden /></Link>
                    </li>
                  </>
                ) : (
                  <li>
                    <Link href="/orders" className="flex min-h-14 items-center justify-between px-4 text-base font-semibold text-stone-900 hover:bg-brand-50">Track an order <ChevronRight className="size-5 text-stone-500" aria-hidden /></Link>
                  </li>
                )}
              </ul>
            </section>

            {categories.length > 0 ? (
              <section className="mt-7" aria-label="Product categories">
                <h2 className="mb-2 px-1 text-sm font-bold text-stone-700">Shop by category</h2>
                <ul className="overflow-hidden rounded-2xl border border-stone-300 bg-white">
                  {categories.map((c) => (
                    <li key={c.href} className="border-b border-stone-200 last:border-0">
                      <Link href={c.href} className="flex min-h-14 items-center justify-between px-4 text-base font-medium text-stone-900 hover:bg-brand-50">
                        {c.label}
                        <ChevronRight className="size-5 text-stone-500" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>

          {signedIn ? (
            <form action={logout} className="shrink-0 border-t border-stone-200 p-4 pb-safe">
              <button type="submit" className={buttonStyles({ variant: "outline", size: "lg", className: "min-h-14 w-full text-base" })}>
                <LogOut className="size-5" aria-hidden /> Log out
              </button>
            </form>
          ) : null}
        </aside>
      </div>
    </>
  );
}
