import { z } from "zod";

/** Extracts canonical digits for duplicate phone number detection across formats (e.g. +91 / 0 prefixes). */
export function canonicalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

/** Checks whether two phone numbers refer to the same number. */
export function arePhonesSame(
  a: string | null | undefined,
  b: string | null | undefined
): boolean {
  if (!a || !b) return false;
  const ca = canonicalizePhone(a);
  const cb = canonicalizePhone(b);
  return ca.length > 0 && ca === cb;
}

export const phoneSchema = z
  .string()
  .trim()
  .refine((val) => {
    const digits = val.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) return false;
    if (!/^[+\d][\d\s()-]+$/.test(val)) return false;
    // Reject obvious placeholder repeated-digit numbers like 0000000000 or 9999999999
    if (/^(\d)\1+$/.test(digits)) return false;
    return true;
  }, "Enter a valid phone number (10 to 15 digits)");

const personNameSchema = (label: string) =>
  z
    .string()
    .trim()
    .min(2, `${label} must be at least 2 characters`)
    .max(120, `${label} must be 120 characters or fewer`)
    .refine((val) => /[A-Za-z]/.test(val), `${label} must include letters`);

const departmentSchema = (label: string) =>
  z
    .string()
    .trim()
    .min(2, `${label} must be at least 2 characters`)
    .max(100, `${label} must be 100 characters or fewer`)
    .refine(
      (val) => /[A-Za-z0-9]/.test(val),
      `${label} must contain letters or numbers`
    );

const yearSchema = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .max(40, `${label} must be 40 characters or fewer`)
    .refine(
      (val) => /[A-Za-z0-9]/.test(val),
      `${label} must contain letters or numbers`
    );

export const profileSchema = z.object({
  name: personNameSchema("Full name"),
  institution: z
    .string()
    .trim()
    .min(2, "Institution name must be at least 2 characters")
    .max(180, "Institution name must be 180 characters or fewer")
    .refine((val) => /[A-Za-z]/.test(val), "Institution name must include letters"),
  department: departmentSchema("Department"),
  year: yearSchema("Year of study"),
});

export const studentProfileSchema = profileSchema.extend({
  phone: phoneSchema,
});

export const travelOriginSchema = z.object({
  optedIn: z.boolean(),
  town: z.string().trim().max(120).optional().default(""),
  state: z.string().trim().max(100).optional().default(""),
  pinCode: z
    .string()
    .trim()
    .regex(/^(\d{6})?$/, "PIN code must be 6 digits if provided")
    .optional()
    .default(""),
});

export const institutionFriendSchema = z.object({
  friendName: personNameSchema("Friend's name"),
  department: departmentSchema("Friend's department"),
  year: yearSchema("Friend's year of study"),
  rollOrEmail: z
    .string()
    .trim()
    .min(3, "Friend's roll number must be at least 3 characters")
    .max(40, "Friend's roll number must be 40 characters or fewer")
    .regex(
      /^[A-Za-z0-9/_-]+$/,
      "Roll number may only contain letters, numbers, hyphens, underscores, or slashes"
    )
    .transform((val) => val.toUpperCase()),
  phone: phoneSchema,
});

export type ProfileInput = z.infer<typeof profileSchema>;
export type StudentProfileInput = z.infer<typeof studentProfileSchema>;
export type TravelOriginInput = z.infer<typeof travelOriginSchema>;
export type InstitutionFriendInput = z.infer<typeof institutionFriendSchema>;
