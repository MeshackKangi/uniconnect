"use server";

import { createHash, randomInt } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { regNumberToEmail } from "@/lib/auth/email";
import { normalizeRegNumber } from "@/lib/auth/regNumber";
import { signUpSchema, type SignUpInput } from "@/lib/auth/schemas";

const VERIFICATION_TTL_HOURS = 24;

export type SignUpResult =
  | { ok: true; code: string; regNumber: string; expiresAt: string }
  | { ok: false; error: string };

export async function signUpAction(
  raw: SignUpInput,
): Promise<SignUpResult> {
  const parsed = signUpSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid form" };
  }

  const canonical = normalizeRegNumber(parsed.data.regNumber);
  if (!canonical) return { ok: false, error: "Invalid registration number" };

  const supabase = await createClient();

  // Step 1: gate on the admissions roster.
  const { data: validRow, error: validErr } = await supabase
    .from("valid_reg_numbers")
    .select("reg_number, is_claimed")
    .eq("reg_number", canonical)
    .maybeSingle();

  if (validErr) {
    return { ok: false, error: "Could not verify your registration number." };
  }
  if (!validRow) {
    return {
      ok: false,
      error: "We don't have that registration number on file. Check with your class rep.",
    };
  }
  if (validRow.is_claimed) {
    return {
      ok: false,
      error: "This registration number has already been used to create an account.",
    };
  }

  // Step 2: Supabase Auth sign-up.
  const email = regNumberToEmail(canonical);
  const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
    email,
    password: parsed.data.password,
    options: {
      data: {
        reg_number: canonical,
        full_name: parsed.data.fullName,
      },
    },
  });

  if (signUpError) return { ok: false, error: signUpError.message };
  const userId = signUpData.user?.id;
  if (!userId) return { ok: false, error: "Sign up failed. Try again." };

  // Step 3: profile row.
  const { error: profileError } = await supabase.from("profiles").insert({
    id: userId,
    reg_number: canonical,
    full_name: parsed.data.fullName,
    phone: parsed.data.phone ?? null,
    role: "student",
    is_verified: false,
  });
  if (profileError) {
    return { ok: false, error: `Could not create profile: ${profileError.message}` };
  }

  // Step 4: claim the roster row.
  await supabase
    .from("valid_reg_numbers")
    .update({
      is_claimed: true,
      claimed_by: userId,
      claimed_at: new Date().toISOString(),
    })
    .eq("reg_number", canonical);

  // Step 5: 6-digit verification code (placeholder mechanism — see README).
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const codeHash = createHash("sha256").update(code).digest("hex");
  const expiresAt = new Date(
    Date.now() + VERIFICATION_TTL_HOURS * 60 * 60 * 1000,
  ).toISOString();

  const { error: codeError } = await supabase
    .from("verification_codes")
    .insert({
      profile_id: userId,
      code_hash: codeHash,
      expires_at: expiresAt,
    });
  if (codeError) {
    return {
      ok: false,
      error: `Account created but failed to issue verification code: ${codeError.message}`,
    };
  }

  return { ok: true, code, regNumber: canonical, expiresAt };
}
