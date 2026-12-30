import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/utils";
import { Card, PageHeader, Stat, TableWrap, Td, Th } from "@/components/ui/card";
import { setCommissionStatus } from "./actions";

export const metadata: Metadata = { title: "Marketplace commissions", robots: { index: false } };

function money(kobo: number) { return formatNaira(kobo / 100); }

export default async function AdminCommissionsPage() {
  await requireAdmin();
  const admin = createAdminClient();
  const session = await createClient();
  const [{ data: summaryData, error: summaryError }, { data, error }] = await Promise.all([
    session.rpc("admin_commission_summary"),
    admin.from("marketplace_commissions")
    .select("id,order_id,seller_id,buyer_id,product_subtotal_kobo,platform_commission_kobo,seller_earnings_kobo,paystack_fee_kobo,net_platform_commission_kobo,status,paystack_reference,created_at,settled_at")
     .order("created_at", { ascending: false }).limit(1000),
  ]);
  if (error) console.error("[admin] commissions failed:", error.message);
  if (summaryError) console.error("[admin] commission summary failed:", summaryError.message);
  const rows = data ?? [];
  const summary = Array.isArray(summaryData) ? summaryData[0] : summaryData;
  const grossCommission = Number(summary?.gross_commission_kobo ?? 0);
  const paystackFees = Number(summary?.paystack_fees_kobo ?? 0);
  const netPlatform = Number(summary?.net_platform_commission_kobo ?? 0);
  const sellerEarnings = Number(summary?.seller_earnings_kobo ?? 0);
  const pending = Number(summary?.pending_count ?? 0);
  const processing = Number(summary?.processing_count ?? 0);
  const paid = Number(summary?.paid_count ?? 0);
  const failed = Number(summary?.failed_count ?? 0);
  const refunded = Number(summary?.refunded_count ?? 0) + Number(summary?.adjusted_count ?? 0);

  return <div className="space-y-5">
    <PageHeader title="Marketplace commissions" description="Track the 10% ABSU Trade share, seller earnings, Paystack fees and settlement status. A payment being successful does not automatically mean the platform settlement is reconciled." />
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat label="Gross commission" value={money(grossCommission)} />
      <Stat label="Paystack fees" value={money(paystackFees)} />
      <Stat label="Net platform share" value={money(netPlatform)} />
      <Stat label="Seller earnings" value={money(sellerEarnings)} />
    </div>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      <Stat label="Pending" value={pending} />
      <Stat label="Processing" value={processing} />
      <Stat label="Paid" value={paid} />
      <Stat label="Failed" value={failed} />
      <Stat label="Refunded / adjusted" value={refunded} />
    </div>
    {rows.length ? <TableWrap><thead><tr><Th>Date</Th><Th>Order</Th><Th>Product subtotal</Th><Th>Commission</Th><Th>Fees</Th><Th>Net platform</Th><Th>Seller share</Th><Th>Status</Th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}>
      <Td>{new Date(row.created_at).toLocaleDateString("en-NG")}</Td>
      <Td className="font-mono text-xs">{row.order_id.slice(0,8)}</Td>
      <Td>{money(Number(row.product_subtotal_kobo))}</Td>
      <Td>{money(Number(row.platform_commission_kobo))}</Td>
      <Td>{money(Number(row.paystack_fee_kobo))}</Td>
      <Td>{money(Number(row.net_platform_commission_kobo))}</Td>
      <Td>{money(Number(row.seller_earnings_kobo))}</Td>
      <Td><div className="space-y-2"><span className="text-xs font-bold capitalize">{row.status}</span>{["processing","failed","paid"].includes(row.status) ? <details><summary className="cursor-pointer text-xs font-semibold text-brand-700">Update status</summary><form action={setCommissionStatus} className="mt-2 min-w-48 space-y-2"><input type="hidden" name="commission_id" value={row.id} /><select name="status" className="min-h-9 w-full rounded-lg border border-stone-200 px-2 text-xs">{row.status === "paid" ? <><option value="refunded">Refunded</option><option value="adjusted">Adjusted</option></> : row.status === "failed" ? <><option value="paid">Paid</option><option value="refunded">Refunded</option><option value="adjusted">Adjusted</option></> : <><option value="paid">Paid</option><option value="failed">Failed</option><option value="refunded">Refunded</option><option value="adjusted">Adjusted</option></>}</select><input name="note" required minLength={3} placeholder="Settlement / refund reference" className="min-h-9 w-full rounded-lg border border-stone-200 px-2 text-xs" /><button className="h-9 rounded-lg bg-brand-800 px-3 text-xs font-bold text-white">Save</button></form></details> : null}</div></Td>
    </tr>)}</tbody></TableWrap> : <Card>No marketplace commissions have been recorded yet.</Card>}
  </div>;
}
