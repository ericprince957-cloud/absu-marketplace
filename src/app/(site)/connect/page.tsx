import type { Metadata } from "next";
import { MessageCircle, Users } from "lucide-react";
import { notFound } from "next/navigation";
import { absuConnectPreviewEnabled } from "@/flags";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "ABSU Connect", robots: { index: false, follow: false } };

export default async function ConnectPreviewPage() {
  if (!(await absuConnectPreviewEnabled())) notFound();
  const supabase = await createClient();
  const { data, error } = await supabase.from("social_posts").select("id,content,media_url,created_at,profiles:author_id(full_name,avatar_url)").order("created_at", { ascending: false }).limit(20);
  if (error) console.error("[connect] preview feed failed:", error.message);
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header className="rounded-2xl bg-gradient-to-br from-brand-900 to-brand-700 p-6 text-white sm:p-8"><p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-400">The campus community</p><h1 className="mt-2 text-3xl font-bold">ABSU Connect</h1><p className="mt-2 text-sm leading-6 text-white/80">A place for campus updates, conversations and community.</p><span className="mt-4 inline-flex rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold">In development · Preview only</span></header>
      <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-900">This preview is read-only. Posting, likes, comments and follows will be enabled after the community experience is fully tested.</div>
      {data?.length ? data.map((post) => {
        const profile = Array.isArray(post.profiles) ? post.profiles[0] : post.profiles;
        return <article key={post.id} className="rounded-2xl border border-stone-200 bg-white p-4"><div className="flex items-center gap-2"><span className="grid size-9 place-items-center rounded-full bg-brand-50 text-brand-800"><Users className="size-4" /></span><div><p className="text-sm font-bold text-stone-900">{profile?.full_name ?? "ABSU student"}</p><p className="text-xs text-stone-500">{new Date(post.created_at).toLocaleDateString("en-NG")}</p></div></div><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-stone-700">{post.content}</p></article>;
      }) : <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center"><MessageCircle className="mx-auto size-8 text-stone-400" /><p className="mt-3 font-bold text-stone-900">Community preview</p><p className="mt-1 text-sm text-stone-600">No public updates are available yet.</p></div>}
    </div>
  );
}
