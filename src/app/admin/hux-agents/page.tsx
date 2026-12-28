import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { reviewHuxAgent } from "./actions";

export const metadata: Metadata = { title: "Hux Agent verification", robots: { index: false } };

export default async function AdminHuxAgentsPage() {
  await requireAdmin();
  const admin = createAdminClient();
  const { data, error } = await admin.from("hux_agents")
    .select("user_id,full_name,agency_name,bio,location,service_areas,phone,email,whatsapp,verification_status,verification_document_path,automated_check_status,automated_check_notes,created_at")
    .in("verification_status", ["pending","reviewing","rejected"])
    .order("created_at", { ascending: true });
  if (error) console.error("[admin] Hux Agent queue failed:", error.message);

  const agents = await Promise.all((data ?? []).map(async (agent) => {
    const { data: file } = agent.verification_document_path
      ? await admin.storage.from("hux-agent-verification").createSignedUrl(agent.verification_document_path, 60 * 5)
      : { data: null };
    return { ...agent, documentUrl: file?.signedUrl ?? null };
  }));

  return (
    <section className="space-y-5">
      <div><h1 className="text-2xl font-bold text-stone-950">Hux Agent verification</h1><p className="mt-1 text-sm text-stone-600">Review agent details and private verification documents before approving public profiles.</p></div>
      {agents.length ? <div className="space-y-4">{agents.map((agent) => <article key={agent.user_id} className="rounded-2xl border border-stone-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-bold text-stone-950">{agent.full_name}</h2>{agent.agency_name ? <p className="text-sm text-stone-600">{agent.agency_name}</p> : null}<p className="mt-1 text-xs capitalize text-stone-500">{agent.verification_status} · Submitted {new Date(agent.created_at).toLocaleDateString("en-NG")}</p></div><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold capitalize text-amber-900">{agent.verification_status}</span></div>
        <div className="mt-4 grid gap-2 text-sm text-stone-700 sm:grid-cols-2"><p>Phone: {agent.phone ?? "Not provided"}</p><p>Email: {agent.email ?? "Not provided"}</p><p>Location: {agent.location ?? "Not provided"}</p><p>Areas: {(agent.service_areas ?? []).join(", ") || "Not provided"}</p></div>
        {agent.bio ? <p className="mt-3 text-sm leading-6 text-stone-600">{agent.bio}</p> : null}
        <div className="mt-4 rounded-xl border border-stone-200 bg-stone-50 p-3"><p className="text-xs font-bold uppercase tracking-wide text-stone-700">Automated pre-check: <span className="capitalize">{agent.automated_check_status}</span></p>{agent.automated_check_notes?.length ? <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-amber-900">{agent.automated_check_notes.map((note: string) => <li key={note}>{note}</li>)}</ul> : <p className="mt-1 text-xs text-stone-600">No duplicate profile or document signals were found. Admin review is still required.</p>}</div>
        {agent.documentUrl ? <a href={agent.documentUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-10 items-center rounded-xl border border-brand-200 px-4 text-sm font-semibold text-brand-800 hover:bg-brand-50">Open private verification document</a> : <p className="mt-4 text-sm text-red-700">No verification document submitted.</p>}
        <div className="mt-5 grid gap-3 border-t border-stone-100 pt-4 sm:grid-cols-[1fr_auto_auto]">
          <form action={reviewHuxAgent}><input type="hidden" name="user_id" value={agent.user_id} /><input type="hidden" name="decision" value="approve" /><input name="note" placeholder="Optional approval note" className="min-h-10 w-full rounded-xl border border-stone-200 px-3 text-sm" /><button disabled={!agent.verification_document_path || agent.automated_check_status === "pending"} className="mt-2 min-h-10 rounded-xl bg-emerald-700 px-4 text-sm font-bold text-white disabled:opacity-40 sm:mt-0">Approve agent</button></form>
          <form action={reviewHuxAgent} className="sm:col-span-2"><input type="hidden" name="user_id" value={agent.user_id} /><input type="hidden" name="decision" value="reject" /><input name="note" required minLength={3} placeholder="Reason for rejection (required)" className="min-h-10 w-full rounded-xl border border-stone-200 px-3 text-sm" /><button className="mt-2 min-h-10 rounded-xl border border-red-200 px-4 text-sm font-bold text-red-700 sm:mt-0">Reject</button></form>
        </div>
      </article>)}</div> : <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center"><h2 className="font-bold text-stone-900">No Hux Agent applications waiting</h2><p className="mt-1 text-sm text-stone-600">New verification submissions will appear here.</p></div>}
    </section>
  );
}
