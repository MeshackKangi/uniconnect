import { z } from "zod";
import { validateRegNumberFormat } from "./regNumber";

export const regNumberField = z
  .string()
  .min(1, "Registration number is required")
  .refine(validateRegNumberFormat, {
    message: "Use the format COURSE/SERIAL/YEAR (e.g. CCS/000545/022)",
  });

export const passwordField = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password is too long");

export const signUpSchema = z
  .object({
    fullName: z
      .string()
      .min(2, "Enter your full name")
      .max(120, "Full name is too long"),
    regNumber: regNumberField,
    phone: z
      .string()
      .trim()
      .max(20, "Phone number is too long")
      .optional()
      .or(z.literal("").transform(() => undefined)),
    password: passwordField,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export type SignUpInput = z.infer<typeof signUpSchema>;

export const signInSchema = z.object({
  regNumber: regNumberField,
  password: z.string().min(1, "Enter your password"),
});

export type SignInInput = z.infer<typeof signInSchema>;
