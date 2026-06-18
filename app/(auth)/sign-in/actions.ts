"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { regNumberToEmail } from "@/lib/auth/email";
import { normalizeRegNumber } from "@/lib/auth/regNumber";
import { signInSchema, type SignInInput } from "@/lib/auth/schemas";

export type SignInResult =
  | { ok: true; redirectTo: string }
  | { ok: false; error: string };

export async function signInAction(
  raw: SignInInput,
  next?: string,
): Promise<SignInResult> {
  const parsed = signInSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid form" };
  }

  const canonical = normalizeRegNumber(parsed.data.regNumber);
  if (!canonical) return { ok: false, error: "Invalid registration number" };

  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({
    email: regNumberToEmail(canonical),
    password: parsed.data.password,
  });

  if (error) {
    return { ok: false, error: "Invalid registration number or password." };
  }

  return {
    ok: true,
    redirectTo: next && next.startsWith("/") ? next : "/dashboard",
  };
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/sign-in");
}
