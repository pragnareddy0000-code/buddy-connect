import { z } from "zod";

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
  institution: z.string().trim().min(2, "Institution name is required").max(180),
  department: z.string().trim().min(1, "Department is required").max(100),
  year: z.string().trim().min(1, "Year of study is required").max(40),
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

export type ProfileInput = z.infer<typeof profileSchema>;
export type TravelOriginInput = z.infer<typeof travelOriginSchema>;
