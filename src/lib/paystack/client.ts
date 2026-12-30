import "server-only";
import type { PaystackTransaction } from "@/lib/paystack/evaluate";

const BASE_URL = "https://api.paystack.co";

export class PaystackNotConfiguredError extends Error {
  constructor() {
    super("PAYSTACK_SECRET_KEY is not set.");
    this.name = "PaystackNotConfiguredError";
  }
}

export function getPaystackSecret(): string {
  const key = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (!key) throw new PaystackNotConfiguredError();
  return key;
}

export function isPaystackConfigured(): boolean {
  return Boolean(process.env.PAYSTACK_SECRET_KEY?.trim());
}

async function paystackFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(BASE_URL + path, {
    ...init,
    headers: {
      Authorization: "Bearer " + getPaystackSecret(),
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });

  const json = (await res.json().catch(() => null)) as { status?: boolean; message?: string; data?: T } | null;
  if (!res.ok || !json?.status || json.data === undefined) {
    throw new Error("Paystack " + path + " failed (" + res.status + "): " + (json?.message ?? "no message"));
  }
  return json.data;
}

export interface InitializeInput {
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl: string;
  cancelUrl: string;
  userId: string;
  purpose?: string;
  orderId?: string;
  subaccount?: string;
}

export function initializeTransaction(input: InitializeInput) {
  const body: Record<string, unknown> = {
    email: input.email,
    amount: input.amountKobo,
    currency: "NGN",
    reference: input.reference,
    callback_url: input.callbackUrl,
    metadata: {
      user_id: input.userId,
      purpose: input.purpose ?? "membership",
      ...(input.orderId ? { order_id: input.orderId } : {}),
      custom_fields: [{ display_name: "Purpose", variable_name: "purpose", value: input.purpose ?? "ABSU Trade payment" }],
      cancel_action: input.cancelUrl,
    },
  };
  if (input.subaccount) {
    body.subaccount = input.subaccount;
    body.bearer = "account"; // ABSU Trade pays Paystack fees from its 10% share.
  }
  return paystackFetch<{ authorization_url: string; access_code: string; reference: string }>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export interface PaystackBank {
  name: string;
  code: string;
  currency?: string;
  active?: boolean;
  type?: string;
}

export function listNigerianBanks() {
  return paystackFetch<PaystackBank[]>("/bank?country=nigeria&perPage=100");
}

export function resolveAccountNumber(accountNumber: string, bankCode: string) {
  const path = "/bank/resolve?account_number=" + encodeURIComponent(accountNumber) + "&bank_code=" + encodeURIComponent(bankCode);
  return paystackFetch<{ account_number: string; account_name: string }>(path);
}

export function createPaystackSubaccount(input: {
  businessName: string;
  bankCode: string;
  accountNumber: string;
  primaryContactName?: string;
  primaryContactEmail?: string;
  primaryContactPhone?: string;
}) {
  return paystackFetch<{
    id: number;
    subaccount_code: string;
    account_name: string;
    settlement_bank: string;
    percentage_charge: number;
    active: boolean;
  }>("/subaccount", {
    method: "POST",
    body: JSON.stringify({
      business_name: input.businessName,
      settlement_bank: input.bankCode,
      account_number: input.accountNumber,
      // Paystack's percentage_charge is the MAIN PLATFORM's share.
      // 10% to ABSU Trade means the subaccount receives the remaining 90%.
      percentage_charge: 10,
      description: "ABSU Trade seller payout account",
      primary_contact_name: input.primaryContactName,
      primary_contact_email: input.primaryContactEmail,
      primary_contact_phone: input.primaryContactPhone,
    }),
  });
}

export function deactivatePaystackSubaccount(code: string) {
  return paystackFetch<{ subaccount_code: string; active: boolean }>("/subaccount/" + encodeURIComponent(code), {
    method: "PUT",
    body: JSON.stringify({ active: false }),
  });
}

/** Ask Paystack directly for the real status of a payment. Never trust the browser or a redirect. */
export function verifyTransaction(reference: string) {
  return paystackFetch<PaystackTransaction>("/transaction/verify/" + encodeURIComponent(reference));
}
