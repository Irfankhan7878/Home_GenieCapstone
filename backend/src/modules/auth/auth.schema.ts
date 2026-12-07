import { z } from "zod";

const phonePreprocessor = z
  .union([z.string(), z.number()])
  .transform((val) => String(val).trim())
  .refine((val) => val.length >= 7, {
    message: "Phone number must be at least 7 digits",
  });

export const signupSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters"),
    email: z.string().trim().email("Invalid email address").toLowerCase(),
    phoneNumber: phonePreprocessor.optional(),
    phone: phonePreprocessor.optional(),
    phone_number: phonePreprocessor.optional(),
    password: z.string().min(6, "Password must be at least 6 characters"),
    username: z
      .string()
      .trim()
      .min(3, "Username must be at least 3 characters")
      .max(30, "Username must be at most 30 characters")
      .regex(/^[a-zA-Z0-9_-]+$/, "Username can only contain alphanumeric characters, underscores, and hyphens")
      .optional(),
  })
  .transform((data) => {
    const resolvedPhone = data.phoneNumber || data.phone || data.phone_number || "";
    return {
      ...data,
      phoneNumber: resolvedPhone,
    };
  })
  .refine((data) => data.phoneNumber.length >= 7, {
    message: "Phone number is required (field can be 'phoneNumber', 'phone', or 'phone_number')",
    path: ["phoneNumber"],
  });

export const loginSchema = z
  .object({
    identifier: z.string().trim().optional(),
    email: z.string().trim().optional(),
    username: z.string().trim().optional(),
    password: z.string().min(1, "Password is required"),
  })
  .refine((data) => !!(data.identifier || data.email || data.username), {
    message: "Must provide either identifier, email, or username",
    path: ["identifier"],
  });

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
