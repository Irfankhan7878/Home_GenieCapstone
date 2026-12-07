import { z } from "zod";

export const approveVerificationSchema = z.object({
  remarks: z.string().optional(),
});

export const rejectVerificationSchema = z.object({
  reason: z.string().min(3, "A valid reason for rejection is required"),
  remarks: z.string().optional(),
});

export type ApproveVerificationInput = z.infer<typeof approveVerificationSchema>;
export type RejectVerificationInput = z.infer<typeof rejectVerificationSchema>;
