import { z } from "zod";

export const addressSchema = z.object({
  line1: z.string().min(1, "Address line 1 is required"),
  line2: z.string().optional(),
  city: z.string().min(1, "City is required"),
  state: z.string().min(1, "State is required"),
  postalCode: z.string().min(3, "Postal code is required"),
  country: z.string().default("India"),
});

export const representativeSchema = z.object({
  name: z.string().min(1, "Representative name is required"),
  designation: z.string().min(1, "Designation is required"),
  phone: z.string().optional(),
  email: z.string().email().optional(),
});

// 1. Worker Assignment
export const assignWorkerSchema = z.object({
  workerId: z.string().uuid("Valid worker user ID is required"),
});

// 2. Worker Enrollment
export const enrollWorkerSchema = z.object({
  workerUserId: z.string().uuid("Valid worker user ID is required"),
});

// 3. Update Company Profile
export const updateCompanyProfileSchema = z.object({
  organizationName: z.string().min(2, "Organization name must be at least 2 characters").optional(),
  companyLogoUrl: z.string().url("Must be a valid URL").optional().nullable(),
  organizationType: z.string().min(2).optional(),
  companyDescription: z.string().optional().nullable(),
  website: z.string().optional().nullable(),
  businessEmail: z.string().email("Valid business email is required").optional(),
  businessPhone: z.string().min(7, "Valid phone number is required").optional(),
  representative: representativeSchema.optional(),
});

// 4. Update Company Settings
export const updateCompanySettingsSchema = z.object({
  autoAssignEnabled: z.boolean().optional(),
  emailNotifications: z.boolean().optional(),
  pushNotifications: z.boolean().optional(),
  smsNotifications: z.boolean().optional(),
  preferredLanguage: z.string().optional(),
  serviceRadiusKm: z.number().int().min(1).max(200).optional(),
});

// 5. Send Workers to Police Verification
export const sendWorkersToPoliceSchema = z.object({
  applicationIds: z.array(z.string()).optional(),
  workerUserIds: z.array(z.string()).optional(),
});
