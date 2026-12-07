import { z } from "zod";
import { addressSchema } from "../onboarding/onboarding.schema";

// 1. Profile Update Schema
export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").optional(),
  phoneNumber: z.string().trim().min(7, "Phone number must be at least 7 digits").optional(),
  address: addressSchema.optional(),
  profilePicture: z.string().trim().optional(),
  profilePictureUrl: z.string().trim().optional(),
});

// 2. Booking Creation Schema
export const createBookingSchema = z.object({
  serviceId: z.string().uuid("Invalid service ID"),
  workerId: z.string().uuid("Invalid worker ID").optional(),
  companyId: z.string().uuid("Invalid company ID").optional(),
  bookingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Booking date must be in YYYY-MM-DD format"),
  timeSlot: z.string().trim().min(2, "Time slot is required (e.g., '10:00 AM - 12:00 PM')"),
  address: addressSchema,
  notes: z.string().trim().optional(),
});

// 3. Booking Cancellation Schema
export const cancelBookingSchema = z.object({
  cancellationReason: z.string().trim().min(5, "Please provide a cancellation reason with at least 5 characters"),
});

// 4. Send Message Schema
export const sendMessageSchema = z.object({
  receiverId: z.string().uuid("Invalid receiver ID"),
  bookingId: z.string().uuid("Invalid booking ID").optional(),
  content: z.string().trim().min(1, "Message content cannot be empty").max(2000, "Message too long"),
});

// 5. Submit Review Schema
export const submitReviewSchema = z.object({
  bookingId: z.string().uuid("Invalid booking ID"),
  targetType: z.enum(["worker", "company"]).optional(),
  rating: z.coerce.number().int().min(1, "Rating must be at least 1 star").max(5, "Rating cannot exceed 5 stars"),
  comment: z.string().trim().min(3, "Review comment must be at least 3 characters").max(1000),
});

// 6. Record Payment Schema
export const recordPaymentSchema = z.object({
  bookingId: z.string().uuid("Invalid booking ID"),
  paymentMethod: z.string().transform((val) => {
    const lower = val.toLowerCase();
    if (lower.includes("upi")) return "upi";
    if (lower.includes("card")) return "card";
    if (lower.includes("netbanking") || lower.includes("bank")) return "netbanking";
    if (lower.includes("cash")) return "cash";
    if (lower.includes("wallet")) return "upi";
    return lower;
  }).pipe(z.enum(["upi", "card", "netbanking", "cash"], {
    errorMap: () => ({ message: "Payment method must be 'upi', 'card', 'netbanking', or 'cash'" }),
  })),
});

// 7. Update User Settings Schema
export const updateSettingsSchema = z.object({
  emailNotifications: z.boolean().optional(),
  pushNotifications: z.boolean().optional(),
  smsNotifications: z.boolean().optional(),
  preferredLanguage: z.string().trim().min(2).max(10).optional(),
  theme: z.enum(["light", "dark", "system"]).optional(),
});

// 8. Create Support Ticket Schema
export const createSupportTicketSchema = z.object({
  subject: z.string().trim().min(5, "Subject must be at least 5 characters"),
  category: z.enum(["booking_issue", "payment_issue", "worker_behavior", "technical", "general"], {
    errorMap: () => ({ message: "Category must be booking_issue, payment_issue, worker_behavior, technical, or general" }),
  }),
  message: z.string().trim().min(10, "Message must be at least 10 characters"),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type CancelBookingInput = z.infer<typeof cancelBookingSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type SubmitReviewInput = z.infer<typeof submitReviewSchema>;
export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;
export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
export type CreateSupportTicketInput = z.infer<typeof createSupportTicketSchema>;
