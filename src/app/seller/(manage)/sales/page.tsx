import type { Metadata } from "next";
import { Card, PageHeader, Stat, TableWrap, Td, Th } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/utils";
import { BarChart3 } from "lucide-react";

export const metadata: Metadata = { title: "Sales & earnings" };
function money(kobo: number) { return formatNaira(kobo / 100); }

export default async function SalesPage() {
  const user = await requireUser("/seller/sales");
  const supabase = await createClient();
  const [{ data: summaryData, error: summaryError }, { data, error }] = await Promise.all([
    supabase.rpc("seller_commission_summary"),
    supabase.from("marketplace_commissions")
    .select("id,order_id,product_subtotal_kobo,seller_earnings_kobo,platform_commission_kobo,status,created_at")
     .eq("seller_id", user.id).in("status", ["processing","paid"]).order("created_at", { ascending: false }).limit(500),
  ]);
  if (error) console.error("[seller] commission ledger failed:", error.message);
  if (summaryError) console.error("[seller] commission summary failed:", summaryError.message);
  const rows = data ?? [];
  const summary = Array.isArray(summaryData) ? summaryData[0] : summaryData;
  const gross = Number(summary?.gross_sales_kobo ?? 0);
  const earnings = Number(summary?.seller_earnings_kobo ?? 0);
  const platformShare = Number(summary?.platform_commission_kobo ?? 0);

  return <div className="space-y-5">
    <PageHeader title="Sales & earnings" description="Your share is 90% of eligible product sales. ABSU Trade's 10% commission and payment fees are tracked separately." />
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <Stat label="Product sales" value={money(gross)} />
      <Stat label="Your 90% share" value={money(earnings)} />
      <Stat label="ABSU Trade commission" value={money(platformShare)} />
    </div>
    {rows.length ? <Card className="p-0 sm:p-0"><h2 className="px-5 pt-5 text-lg font-bold">Commission history</h2><TableWrap><thead><tr><Th>Date</Th><Th>Order</Th><Th>Product subtotal</Th><Th>Your share</Th><Th>Status</Th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><Td>{new Date(row.created_at).toLocaleDateString("en-NG")}</Td><Td className="font-mono text-xs">{row.order_id.slice(0,8)}</Td><Td>{money(Number(row.product_subtotal_kobo))}</Td><Td>{money(Number(row.seller_earnings_kobo))}</Td><Td className="capitalize">{row.status}</Td></tr>)}</tbody></TableWrap></Card> : <EmptyState icon={<BarChart3 className="size-10" />} title="No paid sales yet" description="Your product sales and 90% earnings will appear here after a customer completes Paystack checkout." />}
  </div>;
}
