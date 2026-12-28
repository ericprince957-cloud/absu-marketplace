import { randomUUID } from "node:crypto";

const PREFIX = "ABSU-";
const REF_RE = /^ABSU-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HUX_PREFIX = "HUX-";
const HUX_REF_RE = /^HUX-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function generateReference(): string {
  return PREFIX + randomUUID();
}

export function isMembershipReference(value: unknown): value is string {
  return typeof value === "string" && REF_RE.test(value);
}

export function generateHuxReference(): string {
  return HUX_PREFIX + randomUUID();
}

export function isHuxReference(value: unknown): value is string {
  return typeof value === "string" && HUX_REF_RE.test(value);
}

const ORDER_PREFIX = "ORD-";
const ORDER_REF_RE = /^ORD-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function generateMarketplaceReference(): string {
  return ORDER_PREFIX + randomUUID();
}

export function isMarketplaceReference(value: unknown): value is string {
  return typeof value === "string" && ORDER_REF_RE.test(value);
}
