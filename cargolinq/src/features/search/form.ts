// Reads the address of the search page and builds addresses back. It lives outside `actions.ts` because a Server
// Action file may export only async functions.

import { NOTICE_AI_OFF, NOTICE_CAP } from "./domain.ts";
import type { Filters } from "./domain.ts";

export type PageParams = Record<string, string | string[] | undefined>;

export type PageQuery = {
  name: string | null;
  cargo: string | null;
  vehicle: string | null;
  minKg: string | null;
  region: string | null;
  cursor: string | null;
  /** "1" when the filters were chosen by the AI. */
  ai: boolean;
  notice: "cap" | "off" | null;
};

const one = (value: string | string[] | undefined): string | null => {
  const text = Array.isArray(value) ? value[0] : value;
  return text === undefined || text.trim() === "" ? null : text.trim();
};

/** The values of the address. Nothing is checked here: the strip checks every filter. */
export function readQuery(params: PageParams): PageQuery {
  const notice = one(params.notice);
  return {
    name: one(params.name),
    cargo: one(params.cargo),
    vehicle: one(params.vehicle),
    minKg: one(params.minKg),
    region: one(params.region),
    cursor: one(params.cursor),
    ai: one(params.ai) === "1",
    notice: notice === "cap" || notice === "off" ? notice : null,
  };
}

/** The address of a manual search with these filters. Empty filters are left out. */
export function searchUrl(filters: Filters, extra: { cursor?: string | null; ai?: boolean; notice?: "cap" | "off" | null } = {}): string {
  const params = new URLSearchParams();
  if (filters.name) params.set("name", filters.name);
  if (filters.cargo) params.set("cargo", filters.cargo);
  if (filters.vehicle) params.set("vehicle", filters.vehicle);
  if (filters.minKg !== null) params.set("minKg", String(filters.minKg));
  if (filters.region) params.set("region", filters.region);
  if (extra.cursor) params.set("cursor", extra.cursor);
  if (extra.ai) params.set("ai", "1");
  if (extra.notice) params.set("notice", extra.notice);
  const text = params.toString();
  return text === "" ? "/search" : `/search?${text}`;
}

/** The short code of a notice, for the address. */
export function noticeCode(notice: string | null): "cap" | "off" | null {
  if (notice === NOTICE_CAP) return "cap";
  if (notice === NOTICE_AI_OFF) return "off";
  return null;
}

/** The sentence a code stands for. */
export function noticeText(code: "cap" | "off" | null): string | null {
  if (code === "cap") return NOTICE_CAP;
  if (code === "off") return NOTICE_AI_OFF;
  return null;
}
