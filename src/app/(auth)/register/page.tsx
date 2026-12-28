import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth/auth-forms";
import { getUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Create account",
  description: "Join ABSU Trade as a student, seller, or Hux accommodation agent.",
  robots: { index: false, follow: true, googleBot: { index: false, follow: true } },
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  if (await getUser()) redirect("/dashboard");
  const { role } = await searchParams;
  const initialRole = role === "seller" || role === "hux_agent" ? role : "student";

  return (
    <>
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-700">Join the campus marketplace</p>
      <h1 className="mt-2 text-3xl font-semibold text-stone-950">Create your ABSU Trade account</h1>
      <p className="mt-2 text-sm leading-6 text-stone-600">
        One account gives you access to campus shopping, selling, and Hux accommodation tools.
      </p>
      <div className="mt-6">
        <RegisterForm initialRole={initialRole} />
      </div>
      <p className="mt-6 text-center text-sm text-stone-600">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand-700 hover:underline">Log in</Link>
      </p>
    </>
  );
}
