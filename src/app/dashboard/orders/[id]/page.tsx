import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { OrderTracker } from "@/components/dashboard/order-tracker";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/feedback";
import { requireUser } from "@/lib/auth";
import { listBuyerOrders } from "@/lib/data/orders";
import { formatDateTime, formatNaira, sanitizePublicListingText } from "@/lib/utils";

export const metadata: Metadata = { title: "Order details" };

const hints = {
  pending: "Waiting for Paystack to confirm your payment. Do not start another payment if you were already charged.",
  confirmed: "Payment confirmed. The seller can now prepare your order and update its progress.",
  completed: "This order is complete. Thanks for buying on ABSU Trade.",
  cancelled: "This order will not go ahead.",
} as const;

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/dashboard/orders/${id}`);
  // Reuses the buyer query, which is already limited to this buyer's own orders.
  const order = (await listBuyerOrders(user.id)).find((o) => o.id === id);
  if (!order) notFound();

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Link href="/dashboard/orders" className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900">
        <ArrowLeft className="size-4" aria-hidden /> My orders
      </Link>

      <Card className="space-y-5 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-stone-500">Order ID</p>
            <p className="font-mono text-lg font-bold">#{order.id.slice(0, 8).toUpperCase()}</p>
          </div>
          <StatusBadge status={order.status} />
        </div>
        <OrderTracker status={order.status} />
        <p className="text-sm text-stone-600">{hints[order.status]}</p>
      </Card>

      <Card className="space-y-3 p-5">
        <h2 className="font-bold">Order details</h2>
        <dl className="space-y-2 text-sm">

          <div className="flex justify-between gap-3"><dt className="text-stone-500">Placed</dt><dd className="font-medium">{formatDateTime(order.created_at)}</dd></div>
          {order.delivery_address ? <div className="flex justify-between gap-3"><dt className="text-stone-500">Pickup / delivery</dt><dd className="text-right font-medium">{order.delivery_address}</dd></div> : null}
          {order.note ? <div className="flex justify-between gap-3"><dt className="text-stone-500">Your note</dt><dd className="text-right font-medium">{order.note}</dd></div> : null}
          <div className="flex justify-between gap-3"><dt className="text-stone-500">Support</dt><dd className="font-medium">ABSU Trade support</dd></div>
        </dl>
        <p className="text-xs text-stone-500">Seller contact details are kept private. For order issues, contact ABSU Trade support.</p>
        <ul className="divide-y divide-stone-100 border-t border-stone-100 text-sm">
          {(order.order_items ?? []).map((it) => (
            <li key={it.id} className="flex justify-between gap-3 py-2.5">
              <span>{sanitizePublicListingText(it.title)} <span className="text-stone-500">× {it.quantity}</span></span>
              <span>{formatNaira(it.unit_price * it.quantity)}</span>
            </li>
          ))}
        </ul>
        <p className="flex justify-between border-t border-stone-100 pt-3 font-display text-lg font-bold"><span>Total</span><span>{formatNaira(order.total)}</span></p>
      </Card>
    </div>
  );
}
