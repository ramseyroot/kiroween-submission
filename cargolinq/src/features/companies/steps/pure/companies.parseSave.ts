import { err, makeError } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { CheckedSaveSchema, ProfileInputSchema, SaveRequestSchema } from "../../domain.ts";


const LABELS: Record<string, string> = {
  name: "company name",
  phones: "phone numbers",
  email: "email",
  address: "address",
  city: "city",
  region: "region",
  vehicles: "vehicles",
  services: "services",
};

const PHONE = /^[0-9+\s-]{7,20}$/;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const orNull = (text: string): string | null => (text.trim() === "" ? null : text.trim());
const numberOrNull = (text: string): number | null => (text.trim() === "" ? null : Number(text.trim()));

function refuse(stripId: string, field: string, message: string) {
  return err(
    makeError("validation", "pure.companies.parseSave", stripId, `${field}: ${message}`, {
      audience: "user",
      userMessage: `Please check the ${LABELS[field] ?? field}.`,
    }),
  );
}

/**
 * Turns the text of the profile form into a checked profile. The result has no `status` field: a company cannot
 * set its own. The error names the field, never the typed value.
 */
export const parseCompanySave = defineStep({
  name: "pure.companies.parseSave",
  class: "pure",
  input: SaveRequestSchema,
  output: CheckedSaveSchema,
  permissions: { reads: [], writes: [], storage: [] },
  errors: ["validation"],
  run: (input, ctx) => {
    const { raw } = input;
    const phones = raw.phones
      .split(/[,\n]/)
      .map((p) => p.trim())
      .filter((p) => p !== "");
    if (phones.some((p) => !PHONE.test(p))) return refuse(ctx.stripId, "phones", "a phone number is not valid");
    const email = orNull(raw.email);
    if (email !== null && !EMAIL.test(email)) return refuse(ctx.stripId, "email", "not an email address");
    const parsed = ProfileInputSchema.safeParse({
      name: raw.name.trim(),
      phones,
      email,
      address: orNull(raw.address),
      city: raw.city.trim(),
      region: raw.region.trim(),
      vehicles: raw.vehicles.map((v) => ({ type: v.type, capacityKg: Number(v.capacityKg), volumeM3: numberOrNull(v.volumeM3), refrigerated: v.refrigerated })),
      services: raw.services.map((s) => ({ cargoTypes: s.cargoTypes, regions: s.regions, priceRule: s.priceRule.trim() })),
    });
    if (!parsed.success) {
      const field = String(parsed.error.issues[0]?.path[0] ?? "profile");
      return refuse(ctx.stripId, field, parsed.error.issues[0]?.message ?? "not valid");
    }
    return { accountId: input.accountId, profile: parsed.data };
  },
});
