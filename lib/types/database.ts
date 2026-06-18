/**
 * Hand-written Database type, mirrored to supabase/uniconnect_schema_and_rls.sql.
 *
 * Shape matches what `supabase gen types typescript` produces, so it can be
 * dropped in later. When the schema changes, update both files in lockstep.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "student" | "rep" | "lecturer" | "platform_admin";

export type Database = {
  public: {
    Tables: {
      valid_reg_numbers: {
        Row: {
          reg_number: string;
          course_code: string;
          is_claimed: boolean;
          claimed_by: string | null;
          claimed_at: string | null;
          created_at: string;
        };
        Insert: {
          reg_number: string;
          course_code: string;
          is_claimed?: boolean;
          claimed_by?: string | null;
          claimed_at?: string | null;
          created_at?: string;
        };
        Update: {
          reg_number?: string;
          course_code?: string;
          is_claimed?: boolean;
          claimed_by?: string | null;
          claimed_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          reg_number: string;
          full_name: string;
          phone: string | null;
          role: UserRole;
          is_verified: boolean;
          verified_by: string | null;
          verified_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          reg_number: string;
          full_name: string;
          phone?: string | null;
          role?: UserRole;
          is_verified?: boolean;
          verified_by?: string | null;
          verified_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          reg_number?: string;
          full_name?: string;
          phone?: string | null;
          role?: UserRole;
          is_verified?: boolean;
          verified_by?: string | null;
          verified_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      verification_codes: {
        Row: {
          id: string;
          profile_id: string;
          code_hash: string;
          expires_at: string;
          used_at: string | null;
          used_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          code_hash: string;
          expires_at: string;
          used_at?: string | null;
          used_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          profile_id?: string;
          code_hash?: string;
          expires_at?: string;
          used_at?: string | null;
          used_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      verify_profile_with_code: {
        Args: { p_code: string };
        Returns: Database["public"]["Tables"]["profiles"]["Row"];
      };
      current_role_is: {
        Args: { target: UserRole };
        Returns: boolean;
      };
    };
    Enums: {
      user_role: UserRole;
    };
    CompositeTypes: Record<string, never>;
  };
};

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type ValidRegNumber =
  Database["public"]["Tables"]["valid_reg_numbers"]["Row"];
export type VerificationCode =
  Database["public"]["Tables"]["verification_codes"]["Row"];
