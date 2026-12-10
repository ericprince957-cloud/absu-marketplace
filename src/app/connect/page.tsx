import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Bell, Compass, Heart, MessageCircle, Plus, ShoppingBag, Users } from "lucide-react";
import { getUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createSocialPost } from "./actions";

export const metadata: Metadata = {
  title: "ABSU Connect",
  description: "Connect with the ABSU and Uturu community. Share updates, ideas, memes and marketplace finds.",
};

type SocialPost = {
  id: string;
  content: string;
  created_at: string;
  profiles: { display_name: string | null; avatar_url: string | null; bio: string | null } | null;
};

type MarketplacePost = {
  id: string;
  title: string;
  description: string;
  price: number;
  location: string | null;
  created_at: string;
};

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "A";
}

function timeAgo(value: string) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

export default async function ConnectPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [user, params] = await Promise.all([getUser(), searchParams]);
  const supabase = await createClient();

  const [socialResult, productResult] = await Promise.all([
    supabase
      .from("social_posts")
      .select("id,content,created_at,author_id")
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("products")
      .select("id,title,description,price,location,created_at")
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const rawSocialPosts = (socialResult.data ?? []) as unknown as { id: string; author_id: string; content: string; created_at: string }[];
  const authorIds = [...new Set(rawSocialPosts.map((post) => post.author_id))];
  const profileResult = authorIds.length
    ? await supabase.from("seller_public").select("id,display_name,avatar_url,bio").in("id", authorIds)
    : { data: [] };
  const publicProfiles = new Map(
    (profileResult.data ?? []).map((profile: { id: string; display_name: string | null; avatar_url: string | null; bio: string | null }) => [profile.id, profile]),
  );
  const socialPosts: SocialPost[] = rawSocialPosts.map((post) => ({
    id: post.id,
    content: post.content,
    created_at: post.created_at,
    profiles: publicProfiles.get(post.author_id) ?? null,
  }));
  const marketplacePosts = (productResult.data ?? []) as MarketplacePost[];
  const feed = [
    ...socialPosts.map((post) => ({ kind: "social" as const, date: post.created_at, post })),
    ...marketplacePosts.map((product) => ({ kind: "marketplace" as const, date: product.created_at, product })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const error = typeof params.error === "string" ? params.error : "";
  const posted = params.posted === "1";

  return (
    <div className="min-h-screen bg-[#f7f8f6] text-stone-900">
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/connect" className="flex items-center gap-2.5" aria-label="ABSU Connect home">
            <span className="grid size-9 place-items-center rounded-xl bg-[#153d32] text-white"><Users className="size-5" /></span>
            <span className="text-lg font-black tracking-tight">ABSU <span className="text-[#27765d]">Connect</span></span>
          </Link>
          <details className="relative">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-stone-200 px-3 py-2 text-sm font-semibold marker:hidden">
              Switch page <ArrowRight className="size-4 rotate-90" />
            </summary>
            <div className="absolute right-0 top-12 z-50 w-52 rounded-2xl border border-stone-200 bg-white p-2 shadow-xl">
              <Link href="/connect" className="block rounded-xl bg-[#edf5f0] px-3 py-2.5 text-sm font-semibold text-[#153d32]">ABSU Connect</Link>
              <Link href="/marketplace" className="mt-1 block rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-stone-100">ABSU Trade</Link>
            </div>
          </details>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[220px_minmax(0,680px)_260px] lg:gap-8">
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-2">
            <p className="px-3 pb-2 text-xs font-bold uppercase tracking-[0.16em] text-stone-400">Your space</p>
            <Link href="/connect" className="flex items-center gap-3 rounded-xl bg-[#eaf2ed] px-3 py-3 text-sm font-bold text-[#153d32]"><Compass className="size-5" /> Community feed</Link>
            <Link href="/marketplace" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-stone-600 hover:bg-white"><ShoppingBag className="size-5" /> Marketplace</Link>
            <Link href={user ? "/dashboard/notifications" : "/login"} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-stone-600 hover:bg-white"><Bell className="size-5" /> Notifications</Link>
            <div className="mt-5 rounded-2xl bg-[#153d32] p-4 text-white">
              <p className="text-sm font-bold">One campus. One community.</p>
              <p className="mt-2 text-xs leading-5 text-white/75">Meet people, share what is happening and discover what students are offering.</p>
            </div>
          </div>
        </aside>

        <main className="min-w-0 space-y-5">
          <section className="rounded-3xl bg-gradient-to-br from-[#153d32] to-[#286a53] p-5 text-white sm:p-7">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-100">ABSU community</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">What’s happening around you?</h1>
            <p className="mt-2 max-w-lg text-sm leading-6 text-white/80">A shared space for conversations, campus updates, memes and discoveries from the ABSU community.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold">Share an update</span>
              <span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold">Discover campus finds</span>
            </div>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
            {posted ? <p className="mb-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800">Your post has been published.</p> : null}
            {error === "setup" ? <p className="mb-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">Posting is being connected to the community database. Please try again after setup is complete.</p> : null}
            {error === "invalid" ? <p className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800">Write between 1 and 2,000 characters.</p> : null}
            {user ? (
              <form action={createSocialPost}>
                <label htmlFor="connect-post" className="mb-3 block text-sm font-bold">Create a post</label>
                <textarea id="connect-post" name="content" required maxLength={2000} rows={3} placeholder="Share something with the ABSU community…" className="w-full resize-y rounded-xl border border-stone-200 bg-stone-50 p-3 text-sm outline-none transition placeholder:text-stone-400 focus:border-[#34775e] focus:bg-white focus:ring-2 focus:ring-[#34775e]/15" />
                <div className="mt-3 flex items-center justify-between gap-3">
                  <p className="text-xs text-stone-400">Be respectful. Keep the community useful.</p>
                  <button type="submit" className="inline-flex h-10 items-center gap-2 rounded-full bg-[#153d32] px-5 text-sm font-bold text-white transition hover:bg-[#205743]"><Plus className="size-4" /> Publish</button>
                </div>
              </form>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div><p className="font-bold">Join the conversation</p><p className="mt-1 text-sm text-stone-500">Create a free account to publish posts and interact.</p></div>
                <Link href="/register" className="inline-flex h-10 items-center justify-center rounded-full bg-[#153d32] px-5 text-sm font-bold text-white">Create account</Link>
              </div>
            )}
          </section>

          <div className="flex items-center justify-between px-1">
            <h2 className="text-lg font-extrabold tracking-tight">Community feed</h2>
            <span className="text-xs font-medium text-stone-400">Latest activity</span>
          </div>

          {feed.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-5 py-12 text-center">
              <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#edf5f0] text-[#153d32]"><Users className="size-6" /></div>
              <h3 className="mt-4 font-bold">The community starts here</h3>
              <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-stone-500">Be among the first to share an update. New approved ABSU Trade listings will also appear in this feed.</p>
            </div>
          ) : feed.map((item) => item.kind === "social" ? (
            <article key={`post-${item.post.id}`} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex items-center gap-3">
                <div className="grid size-10 shrink-0 place-items-center rounded-full bg-[#eaf2ed] text-sm font-extrabold text-[#153d32]">{initials(item.post.profiles?.display_name || "ABSU user")}</div>
                <div className="min-w-0"><p className="truncate text-sm font-bold">{item.post.profiles?.display_name || "ABSU community member"}</p><p className="text-xs text-stone-400">{}{timeAgo(item.post.created_at)}</p></div>
                <span className="ml-auto rounded-full bg-[#edf5f0] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#286a53]">Community</span>
              </div>
              <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-stone-700">{item.post.content}</p>
              <div className="mt-4 flex items-center gap-5 border-t border-stone-100 pt-3 text-xs font-semibold text-stone-400"><span className="inline-flex items-center gap-1.5"><Heart className="size-4" /> Likes</span><span className="inline-flex items-center gap-1.5"><MessageCircle className="size-4" /> Comments</span></div>
            </article>
          ) : (
            <article key={`market-${item.product.id}`} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex items-center justify-between gap-3"><span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#286a53]"><ShoppingBag className="size-4" /> From ABSU Trade</span><span className="text-xs text-stone-400">{timeAgo(item.product.created_at)}</span></div>
              <h3 className="mt-3 text-base font-extrabold">{item.product.title}</h3>
              <p className="mt-1 line-clamp-3 text-sm leading-6 text-stone-600">{item.product.description}</p>
              <div className="mt-4 flex items-center justify-between gap-3"><p className="font-extrabold text-[#153d32]">₦{Number(item.product.price).toLocaleString("en-NG")}</p><Link href={`/product/${item.product.id}`} className="inline-flex items-center gap-1 text-sm font-bold text-[#286a53]">View listing <ArrowRight className="size-4" /></Link></div>
            </article>
          ))}
        </main>

        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-4">
            <section className="rounded-2xl border border-stone-200 bg-white p-4">
              <h2 className="font-extrabold">Explore ABSU Trade</h2>
              <p className="mt-1 text-sm leading-6 text-stone-500">Find products and services posted by sellers around campus.</p>
              <Link href="/marketplace" className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#286a53]">Open marketplace <ArrowRight className="size-4" /></Link>
            </section>
            <section className="rounded-2xl border border-stone-200 bg-white p-4">
              <h2 className="font-extrabold">Community guidelines</h2>
              <ul className="mt-3 space-y-2 text-xs leading-5 text-stone-500"><li>• Treat people with respect.</li><li>• Do not post scams or impersonate others.</li><li>• Protect private information.</li><li>• Report harmful or misleading content.</li></ul>
            </section>
          </div>
        </aside>
      </div>
    </div>
  );
}
