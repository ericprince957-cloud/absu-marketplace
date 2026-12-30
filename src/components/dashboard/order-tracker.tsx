import { Check, X } from "lucide-react";
import type { OrderStatus } from "@/types";

const STEPS: { key: OrderStatus; label: string }[] = [
  { key: "pending", label: "Awaiting payment" },
  { key: "confirmed", label: "Paid / processing" },
  { key: "completed", label: "Completed" },
];

/** Progress stepper driven only by the real order status. Cancelled orders show a stopped state. */
export function OrderTracker({ status }: { status: OrderStatus }) {
  if (status === "cancelled") {
    return (
      <div className="flex items-center gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="status">
        <X className="size-4" aria-hidden /> This order was cancelled.
      </div>
    );
  }
  const current = STEPS.findIndex((s) => s.key === status);
  return (
    <ol className="flex items-start" aria-label="Order progress">
      {STEPS.map((s, i) => {
        const done = i < current || status === "completed";
        const active = i === current && status !== "completed";
        return (
          <li key={s.key} className="relative flex flex-1 flex-col items-center text-center" aria-current={active ? "step" : undefined}>
            {i > 0 ? <span aria-hidden className={`absolute right-1/2 top-3.5 h-0.5 w-full ${i <= current || status === "completed" ? "bg-stone-900" : "bg-stone-200"}`} /> : null}
            <span className={`relative z-10 grid size-7 place-items-center rounded-full text-xs font-bold ${done ? "bg-stone-900 text-white" : active ? "bg-brand-600 text-white ring-4 ring-brand-100" : "bg-stone-200 text-stone-500"}`}>
              {done ? <Check className="size-4" aria-hidden /> : i + 1}
            </span>
            <span className={`mt-2 text-xs font-medium ${done || active ? "text-stone-900" : "text-stone-400"}`}>{s.label}</span>
          </li>
        );
      })}
    </ol>
  );
}
