import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, House, ShoppingBag } from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { getRoles, getUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "ABSU Trade pricing",
  description: "Browse ABSU Trade for free. Sellers pay a 10% commission on successful sales. Hux Agents pay ₦1,500 per 30 days.",
};

const faqs = [
  { q: "Do buyers pay to use ABSU Trade?", a: "No. Browsing, searching and using the marketplace is free for buyers." },
  { q: "Do sellers pay a monthly membership?", a: "No. Sellers do not pay a recurring membership fee. ABSU Trade earns 10% only when a product sale is successfully paid." },
  { q: "How much does a seller keep?", a: "Sellers receive 90% of the product subtotal. Delivery charges are excluded from the commission calculation. Paystack fees are deducted from ABSU Trade's 10% share." },
  { q: "How much does a Hux Agent pay?", a: "Hux Agent access costs ₦1,500 for 30 days. Agents must complete automated checks and admin verification before their public profile and listings are activated." },
  { q: "Can buyers contact sellers directly?", a: "No. Seller personal contact details remain private. Buyers use ABSU Trade order and support workflows. Hux Agents can choose which professional contact details to display." },
];

export default async function PricingPage() {
  const user = await getUser();
  const roles = user ? await getRoles(user.id) : [];
  const sellerHref = !user ? "/register?role=seller" : roles.includes("seller") ? "/seller" : "/seller/apply";
  const huxHref = !user ? "/register?role=hux_agent" : roles.includes("hux_agent") ? "/hux/dashboard" : "/hux/apply";
  return (
    <>
      <PageHeader title="Simple, transparent pricing" description="Buyers browse for free. Sellers earn from sales. Hux Agents pay for professional accommodation tools." />
      <div className="grid gap-4 md:grid-cols-2">
        <article className="rounded-3xl border border-brand-200 bg-brand-50 p-6">
          <ShoppingBag className="size-8 text-brand-800" />
          <h2 className="mt-4 text-2xl font-bold text-brand-950">Seller</h2>
          <p className="mt-2 text-3xl font-extrabold text-brand-900">Free to join</p>
          <p className="mt-2 text-sm leading-6 text-brand-900">ABSU Trade receives 10% commission on successful product sales. Sellers keep 90%; Paystack fees come from the platform share.</p>
          <Link href={sellerHref} className="mt-5 inline-flex h-11 items-center rounded-full bg-brand-800 px-5 text-sm font-bold text-white">Become a seller</Link>
        </article>
        <article className="rounded-3xl border border-stone-200 bg-white p-6">
          <House className="size-8 text-brand-800" />
          <h2 className="mt-4 text-2xl font-bold text-stone-950">Hux Agent</h2>
          <p className="mt-2 text-3xl font-extrabold text-stone-950">₦1,500 <span className="text-sm font-semibold text-stone-500">/ 30 days</span></p>
          <p className="mt-2 text-sm leading-6 text-stone-600">Verified public profile, accommodation listings, availability reminders, enquiries, viewing requests and performance analytics.</p>
          <Link href={huxHref} className="mt-5 inline-flex h-11 items-center rounded-full bg-brand-800 px-5 text-sm font-bold text-white">Become a Hux Agent</Link>
        </article>
      </div>
      <section className="mt-12" aria-labelledby="faq">
        <h2 id="faq" className="mb-5 text-2xl font-bold text-stone-950">Pricing questions</h2>
        <div className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
          {faqs.map((f) => <details key={f.q} className="group p-5"><summary className="cursor-pointer list-none font-semibold text-stone-900"><span className="flex items-center justify-between gap-4">{f.q}<span aria-hidden className="text-stone-400 transition group-open:rotate-45">+</span></span></summary><p className="mt-2.5 text-sm leading-relaxed text-stone-600">{f.a}</p></details>)}
        </div>
      </section>
    </>
  );
}
