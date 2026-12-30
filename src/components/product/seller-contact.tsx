import { ShieldCheck } from "lucide-react";

/** Seller contact details are private; buyers use ABSU Trade's order workflow. */
export function SellerContact() {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-brand-200 bg-brand-50 p-3">
      <ShieldCheck className="mt-0.5 size-5 shrink-0 text-brand-800" aria-hidden />
      <div>
        <p className="text-sm font-semibold text-brand-950">Protected marketplace contact</p>
        <p className="mt-1 text-xs leading-5 text-brand-900">
          Seller phone, email and WhatsApp details stay private. Place an order here and receive updates through ABSU Trade.
        </p>
      </div>
    </div>
  );
}
