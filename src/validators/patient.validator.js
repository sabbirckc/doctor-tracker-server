import { z } from "zod";

export const listPatientsQuerySchema = z.object({
  search: z.string().trim().optional().default(""),
  condition: z.string().trim().optional().default(""),
  doctorId: z.string().trim().optional().default(""),
  gender: z
    .enum(["Male", "Female", "Other", ""])
    .optional()
    .default(""),
  startDate: z.string().trim().optional().default(""),
  endDate: z.string().trim().optional().default(""),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
});

export const updatePatientSchema = z
  .object({
    name: z.string().trim().min(2, "Patient name must be at least 2 characters").optional(),
    age: z.coerce
      .number()
      .int("Age must be a whole number")
      .min(0, "Age cannot be negative")
      .max(150, "Please enter a valid age")
      .optional(),
    gender: z
      .enum(["Male", "Female", "Other"], {
        message: "Gender must be Male, Female, or Other",
      })
      .optional(),
    phone: z.string().trim().min(6, "Valid phone number is required").optional(),
    condition: z.string().trim().min(2, "Patient condition is required").optional(),
    notes: z.string().trim().max(1000).optional(),
    doctorId: z.string().trim().min(1, "Doctor ID is required").optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update",
  });
