"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type VerifyResult =
  | { ok: true; profileId: string; fullName: string; regNumber: string }
  | { ok: false; error: string };

export async function verifyCodeAction(code: string): Promise<VerifyResult> {
  if (!/^\d{6}$/.test(code)) {
    return { ok: false, error: "Verification codes are 6 digits." };
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return { ok: false, error: "You must be signed in." };
  }

  // Authorization is enforced inside verify_profile_with_code (rep / admin only)
  // and bubbles back as a Postgres error if the caller is not allowed.
  const { data, error } = await supabase.rpc("verify_profile_with_code", {
    p_code: code,
  });

  if (error) {
    return {
      ok: false,
      error: error.message.includes("forbidden")
        ? "Only class reps and platform admins can verify accounts."
        : "Code not found, already used, or expired.",
    };
  }
  if (!data) {
    return { ok: false, error: "Verification failed." };
  }

  revalidatePath(`/verify/${code}`);

  return {
    ok: true,
    profileId: data.id,
    fullName: data.full_name,
    regNumber: data.reg_number,
  };
}
