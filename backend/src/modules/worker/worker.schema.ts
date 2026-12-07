import { z } from "zod";

// Helper Address Schema
export const addressSchema = z.object({
  line1: z.string().min(1, "Address line 1 is required"),
  line2: z.string().optional(),
  city: z.string().min(1, "City is required"),
  state: z.string().min(1, "State is required"),
  postalCode: z.string().min(3, "Postal code is required"),
  country: z.string().default("India"),
});

// 1. Profile Update
export const updateWorkerProfileSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").optional(),
  phoneNumber: z.string().min(7, "Valid phone number is required").optional(),
  profession: z.string().min(2).optional(),
  profile: z.string().min(10, "Profile bio must be at least 10 characters").optional(),
  experience: z.number().int().min(0).max(60).optional(),
  serviceRadius: z.number().int().min(1).max(100).optional(),
  address: addressSchema.optional(),
  profilePictureUrl: z.string().url("Must be a valid URL").optional(),
  profilePicture: z.string().optional(), // alias
});

// 2. Services Offered
export const createWorkerServiceSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  category: z.string().min(2, "Category is required"),
  description: z.string().min(5, "Description must be at least 5 characters"),
  hourlyRate: z.number().int().min(10, "Hourly rate must be at least ₹10"),
  durationMinutes: z.number().int().min(15).default(60),
  serviceId: z.string().uuid().optional(),
  isActive: z.boolean().default(true),
});

export const updateWorkerServiceSchema = z.object({
  title: z.string().min(3).optional(),
  category: z.string().min(2).optional(),
  description: z.string().min(5).optional(),
  hourlyRate: z.number().int().min(10).optional(),
  durationMinutes: z.number().int().min(15).optional(),
  isActive: z.boolean().optional(),
});

// 3. Availability
export const updateAvailabilitySchema = z.object({
  isAvailableManual: z.boolean().optional(),
  autoShiftEnabled: z.boolean().optional(),
  shiftStart: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Format must be HH:mm (e.g. 10:00)").optional(),
  shiftEnd: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Format must be HH:mm (e.g. 22:00)").optional(),
  workingDays: z.array(z.string()).optional(),
});

// 4. Job Status Update
export const updateJobStatusSchema = z.object({
  status: z.enum(["in_progress", "completed", "cancelled"], {
    errorMap: () => ({ message: "Status must be 'in_progress', 'completed', or 'cancelled'" }),
  }),
  notes: z.string().optional(),
});

// 5. Withdrawal Request
export const createWithdrawalSchema = z.object({
  amount: z.number().int().min(100, "Minimum withdrawal amount is ₹100"),
  payoutMethod: z.enum(["upi", "bank_transfer"], {
    errorMap: () => ({ message: "Payout method must be 'upi' or 'bank_transfer'" }),
  }),
  payoutDetails: z.record(z.any()),
});

// 6. Messages
export const sendWorkerMessageSchema = z.object({
  receiverId: z.string().uuid("Receiver ID must be a valid UUID"),
  bookingId: z.string().uuid().optional(),
  content: z.string().min(1, "Message content cannot be empty"),
});

// 7. Documents
export const uploadDocumentSchema = z.object({
  documentType: z.enum(
    [
      "aadhaar",
      "pan",
      "address_proof",
      "police_verification",
      "skill_certificate",
      "experience_letter",
      "trade_license",
      "driving_license",
      "voter_id",
      "ration_card",
      "other",
    ],
    { errorMap: () => ({ message: "Invalid document type" }) }
  ),
  documentNumber: z.string().min(3, "Document number must be at least 3 characters"),
  fileName: z.string().min(1, "File name is required"),
  fileUrl: z.string().min(1, "File URL is required"),
});

// 8. Verification Submission
export const submitVerificationSchema = z.object({
  notes: z.string().optional(),
});

// 9. Worker Settings
export const updateWorkerSettingsSchema = z.object({
  emailNotifications: z.boolean().optional(),
  pushNotifications: z.boolean().optional(),
  smsNotifications: z.boolean().optional(),
  autoAcceptJobs: z.boolean().optional(),
  instantBooking: z.boolean().optional(),
  preferredLanguage: z.string().min(2).max(10).optional(),
  maxRadiusKm: z.number().int().min(1).max(100).optional(),
});

// 10. Help & Support Ticket
export const createWorkerTicketSchema = z.object({
  subject: z.string().min(3, "Subject must be at least 3 characters"),
  category: z.string().min(2, "Category is required"),
  message: z.string().min(5, "Message must be at least 5 characters"),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
});

export type UpdateWorkerProfileInput = z.infer<typeof updateWorkerProfileSchema>;
export type CreateWorkerServiceInput = z.infer<typeof createWorkerServiceSchema>;
export type UpdateWorkerServiceInput = z.infer<typeof updateWorkerServiceSchema>;
export type UpdateAvailabilityInput = z.infer<typeof updateAvailabilitySchema>;
export type UpdateJobStatusInput = z.infer<typeof updateJobStatusSchema>;
export type CreateWithdrawalInput = z.infer<typeof createWithdrawalSchema>;
export type SendWorkerMessageInput = z.infer<typeof sendWorkerMessageSchema>;
export type UploadDocumentInput = z.infer<typeof uploadDocumentSchema>;
export type SubmitVerificationInput = z.infer<typeof submitVerificationSchema>;
export type UpdateWorkerSettingsInput = z.infer<typeof updateWorkerSettingsSchema>;
export type CreateWorkerTicketInput = z.infer<typeof createWorkerTicketSchema>;

// 11. Apply to Company
export const applyToCompanySchema = z.object({
  companyUserId: z.string().uuid("Valid company ID is required"),
  jobRole: z.string().optional(),
  coverNote: z.string().optional(),
});
export type ApplyToCompanyInput = z.infer<typeof applyToCompanySchema>;

// 12. Biometric Face Presence & Arrival Verification
export const verifyArrivalSchema = z.object({
  image: z.string().min(1, "Arrival presence selfie or photo is required"),
  embedding: z.array(z.number()).optional(),
  latitude: z.string().optional(),
  longitude: z.string().optional(),
  notes: z.string().optional(),
});
export type VerifyArrivalInput = z.infer<typeof verifyArrivalSchema>;

// 13. Register / Update Worker Face Profile
export const registerFaceSchema = z.object({
  image: z.string().min(1, "Face photo is required"),
  embedding: z.array(z.number()).min(1, "Biometric vector embedding is required"),
});
export type RegisterFaceInput = z.infer<typeof registerFaceSchema>;

