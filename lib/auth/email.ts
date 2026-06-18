/**
 * Convert a canonical registration number to the placeholder email that
 * Supabase Auth uses internally. The mapping is reversible: every reg
 * number maps to exactly one email and vice versa.
 *
 * Example: "CCS/000545/2022" -> "ccs.000545.2022@students.maseno.placeholder"
 *
 * This is a placeholder until the real Maseno email integration lands; the
 * domain is configurable via NEXT_PUBLIC_REG_EMAIL_DOMAIN.
 */
const FALLBACK_DOMAIN = "students.maseno.placeholder";

export function regNumberToEmail(canonicalReg: string): string {
  const domain =
    process.env.NEXT_PUBLIC_REG_EMAIL_DOMAIN?.trim() || FALLBACK_DOMAIN;
  const local = canonicalReg.toLowerCase().replaceAll("/", ".");
  return `${local}@${domain}`;
}
