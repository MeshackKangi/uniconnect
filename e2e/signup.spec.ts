import { test, expect } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import path from "node:path";
import type { Database } from "../lib/types/database";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env.test") });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SUPABASE_SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;

const HAS_BACKEND = !!(SUPABASE_URL && SUPABASE_ANON && SUPABASE_SERVICE);

function makeAdmin(): SupabaseClient<Database> {
  return createClient<Database>(SUPABASE_URL!, SUPABASE_SERVICE!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function uniqueRegNumber() {
  // 6-digit serial, year 2024 — unique per run.
  const serial = String(Math.floor(100000 + Math.random() * 900000));
  return `CCS/${serial}/2024`;
}

test.describe("sign-up flow", () => {
  test.skip(
    !HAS_BACKEND,
    "Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY to run e2e tests.",
  );

  let regNumber: string;
  let userId: string | undefined;
  let admin: SupabaseClient<Database>;

  test.beforeAll(async () => {
    admin = makeAdmin();
    regNumber = uniqueRegNumber();
    const { error } = await admin
      .from("valid_reg_numbers")
      .insert({ reg_number: regNumber, course_code: "CCS" });
    if (error) throw error;
  });

  test.afterAll(async () => {
    if (userId) {
      try {
        await admin.auth.admin.deleteUser(userId);
      } catch {
        // best-effort cleanup
      }
    }
    try {
      await admin
        .from("valid_reg_numbers")
        .delete()
        .eq("reg_number", regNumber);
    } catch {
      // best-effort cleanup
    }
  });

  test("a student with a seeded reg number can sign up and see a 6-digit code", async ({
    page,
  }) => {
    await page.goto("/sign-up");

    await page.getByLabel(/full name/i).fill("Test Student");
    await page.getByLabel(/registration number/i).fill(regNumber);
    await page.getByLabel(/^password$/i).fill("hunter2hunter2");
    await page.getByLabel(/confirm password/i).fill("hunter2hunter2");

    await page.getByRole("button", { name: /create account/i }).click();

    const codeEl = page.getByTestId("verification-code");
    await expect(codeEl).toBeVisible({ timeout: 15_000 });
    const code = (await codeEl.textContent())?.trim() ?? "";
    expect(code).toMatch(/^\d{6}$/);

    // Capture the new auth user id for cleanup.
    const { data } = await admin
      .from("profiles")
      .select("id")
      .eq("reg_number", regNumber)
      .single();
    userId = data?.id ?? undefined;
  });
});
