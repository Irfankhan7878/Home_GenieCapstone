import { z } from "zod";

export const addressSchema = z.object({
  line1: z.string().trim().min(2, "Address line 1 must be at least 2 characters"),
  line2: z.string().trim().optional(),
  city: z.string().trim().min(2, "City must be at least 2 characters"),
  state: z.string().trim().min(2, "State must be at least 2 characters"),
  postalCode: z.string().trim().min(3, "Postal code must be at least 3 characters"),
  country: z.string().trim().min(2, "Country must be at least 2 characters"),
});

// 1. Normal User Onboarding Schema
export const userOnboardingSchema = z.object({
  role: z.literal("user"),
  address: addressSchema,
  profilePicture: z.string().trim().optional(),
  profilePictureUrl: z.string().trim().optional(),
});

// 2. Worker Onboarding Schema
export const workerOnboardingSchema = z.object({
  role: z.literal("worker"),
  address: addressSchema,
  profession: z.string().trim().min(2, "Profession must be at least 2 characters"),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date of birth must be in YYYY-MM-DD format"),
  gender: z.enum(["male", "female", "other", "prefer_not_to_say"], {
    errorMap: () => ({ message: "Gender must be 'male', 'female', 'other', or 'prefer_not_to_say'" }),
  }),
  profile: z.string().trim().min(10, "Professional profile must be at least 10 characters"),
  experience: z.coerce.number().int().min(0, "Experience years cannot be negative").max(70, "Invalid experience value"),
  serviceRadius: z.coerce.number().positive("Service radius must be a positive number in kilometers"),
  profilePicture: z.string().trim().optional(),
  profilePictureUrl: z.string().trim().optional(),
  faceEmbedding: z.array(z.number()).optional(),
  facePhotoUrl: z.string().trim().optional(),
});

// 3. Company Location Schema
export const companyLocationSchema = z.object({
  label: z.string().trim().min(2, "Location label is required (e.g. 'Head Office', 'Branch Office')"),
  address: addressSchema,
});

// 4. Company Representative Schema
export const representativeSchema = z.object({
  name: z.string().trim().min(2, "Representative name must be at least 2 characters"),
  designation: z.string().trim().min(2, "Representative designation must be at least 2 characters"),
  phone: z.string().trim().optional(),
  email: z.string().trim().email("Invalid representative email address").optional(),
});

// 5. Company Onboarding Schema
export const companyOnboardingSchema = z.object({
  role: z.literal("company"),
  organizationName: z.string().trim().min(2, "Organization name must be at least 2 characters"),
  companyLogo: z.string().trim().optional(),
  companyLogoUrl: z.string().trim().optional(),
  organizationType: z.string().trim().min(2, "Organization type is required (e.g. 'private_company', 'cooperative')"),
  companyDescription: z.string().trim().optional(),
  website: z.string().trim().url("Website must be a valid URL").optional().or(z.literal("")),
  businessEmail: z.string().trim().email("Invalid business email address"),
  businessPhone: z.string().trim().min(7, "Business phone number must be at least 7 digits"),
  locations: z
    .array(companyLocationSchema)
    .min(1, "Company must have at least one location")
    .max(20, "Maximum 20 locations allowed during initial onboarding"),
  representative: representativeSchema,
});

// Discriminated Union on "role" with mandatory photo validation
export const submitOnboardingSchema = z
  .discriminatedUnion("role", [
    userOnboardingSchema,
    workerOnboardingSchema,
    companyOnboardingSchema,
  ])
  .superRefine((data, ctx) => {
    if (data.role === "user" && !data.profilePictureUrl && !(data as any).profilePicture) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Profile picture is mandatory for user registration",
        path: ["profilePictureUrl"],
      });
    }
    if (data.role === "worker" && !data.profilePictureUrl && !data.facePhotoUrl && !(data as any).profilePicture) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Specialist face photo is mandatory for worker registration",
        path: ["profilePictureUrl"],
      });
    }
  });

export type UserOnboardingInput = z.infer<typeof userOnboardingSchema>;
export type WorkerOnboardingInput = z.infer<typeof workerOnboardingSchema>;
export type CompanyOnboardingInput = z.infer<typeof companyOnboardingSchema>;
export type SubmitOnboardingInput = z.infer<typeof submitOnboardingSchema>;
