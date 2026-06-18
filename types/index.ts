// Shared application-level types live here. Database types live in
// lib/types/database.ts so they sit next to the Supabase clients that consume
// them.

export type {
  Database,
  Profile,
  ValidRegNumber,
  VerificationCode,
  UserRole,
  Json,
} from "@/lib/types/database";
