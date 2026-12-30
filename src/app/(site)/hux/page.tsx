import type { Metadata } from "next";
import Link from "next/link";
import { getRoles, getUser } from "@/lib/auth";
import { ArrowRight, BadgeCheck, CalendarCheck, ChartNoAxesCombined, MapPin, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Hux Agents",
  description: "A professional accommodation marketplace for verified agents around ABSU.",
};

const benefits = [
  { Icon: BadgeCheck, title: "Build trust", text: "Create a verified professional profile and choose which contact details customers can see." },
  { Icon: MapPin, title: "Get discovered", text: "Students search by campus, neighbourhood, accommodation type and budget." },
  { Icon: CalendarCheck, title: "Keep listings current", text: "Availability reminders help you remove rented properties and reconfirm active listings." },
  { Icon: ChartNoAxesCombined, title: "Manage your business", text: "Track property views, enquiries, viewing requests and listing performance in one dashboard." },
];

export default async function HuxLandingPage() {
  const user = await getUser();
  const roles = user ? await getRoles(user.id) : [];
  const applyHref = !user ? "/register?role=hux_agent" : roles.includes("hux_agent") ? "/hux/dashboard" : "/hux/apply";
  const applyLabel = !user ? "Register as a Hux Agent" : roles.includes("hux_agent") ? "Open Hux dashboard" : "Apply with existing account";
  return (
    <div className="space-y-14">
      <section className="relative overflow-hidden rounded-[2rem] border border-brand-400/20 bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950 px-6 py-10 text-white shadow-[0_24px_70px_rgba(6,182,212,.12)] sm:px-12 sm:py-16">
        <div aria-hidden className="absolute -right-20 -top-20 size-72 rounded-full bg-emerald-400/15 blur-3xl" />
        <div aria-hidden className="absolute -bottom-24 left-1/3 size-64 rounded-full bg-amber-300/10 blur-3xl" />
        <div className="relative max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold tracking-wide text-emerald-100">
            <ShieldCheck className="size-4" /> Built for accommodation professionals
          </span>
          <h1 className="mt-5 text-4xl font-semibold leading-tight sm:text-6xl">Turn your property listings into a trusted business.</h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-white/75 sm:text-lg">
            Reach students actively searching for accommodation. Build a verified profile, manage enquiries and keep every listing up to date.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href={applyHref} className="cyber-button inline-flex h-12 items-center gap-2 rounded-full px-6 text-sm font-bold hover:brightness-110">
              {applyLabel} <ArrowRight className="size-4" />
            </Link>
            <Link href="/lodges" className="inline-flex h-12 items-center rounded-full border border-white/25 bg-white/5 px-6 text-sm font-semibold text-white hover:bg-white/10">
              Explore accommodation
            </Link>
          </div>
          <p className="mt-5 text-sm text-white/60">₦1,500 per 30 days · Verification required · Renew monthly to keep listings active</p>
        </div>
      </section>
      <section className="grid gap-4 sm:grid-cols-2">
        {benefits.map(({ Icon, title, text }) => (
          <article key={title} className="glass-panel p-6">
            <span className="grid size-12 place-items-center rounded-2xl border border-brand-400/20 bg-brand-500/10 text-brand-500"><Icon className="size-6" /></span>
            <h2 className="mt-4 text-xl font-semibold text-stone-950">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-stone-600">{text}</p>
          </article>
        ))}
      </section>
      <section className="glass-panel p-6 sm:p-9">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">Simple monthly access</p><h2 className="mt-2 text-3xl font-semibold text-stone-950">One plan. Everything you need.</h2></div>
          <div className="text-right"><p className="text-3xl font-bold text-brand-900">₦1,500</p><p className="text-sm text-stone-500">per 30 days</p></div>
        </div>
        <ul className="mt-6 grid gap-3 text-sm text-stone-700 sm:grid-cols-2">
          {["Verified public agent profile","Property listing management","Customer enquiries and viewing requests","Availability reminders and expiry protection","Listing performance analytics","Contact visibility settings"].map((item) => <li key={item} className="flex items-center gap-2"><BadgeCheck className="size-4 text-emerald-700" />{item}</li>)}
        </ul>
        <Link href={applyHref} className="cyber-button mt-7 inline-flex h-12 items-center gap-2 rounded-full px-6 text-sm font-bold">{applyLabel} <ArrowRight className="size-4" /></Link>
      </section>
    </div>
  );
}
