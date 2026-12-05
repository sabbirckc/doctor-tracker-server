import { z } from "zod";

export const createDoctorSchema = z.object({
  name: z.string().trim().min(2, "Doctor name must be at least 2 characters"),
  specialization: z
    .string()
    .trim()
    .min(2, "Specialization is required"),
  hospital: z.string().trim().min(2, "Hospital name is required"),
  phone: z.string().trim().min(6, "Valid phone number is required"),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .transform((val) => val.toLowerCase()),
});

export const listDoctorsQuerySchema = z.object({
  search: z.string().trim().optional().default(""),
  specialization: z.string().trim().optional().default(""),
  hospital: z.string().trim().optional().default(""),
  startDate: z.string().trim().optional().default(""),
  endDate: z.string().trim().optional().default(""),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
});

export const createDoctorPatientSchema = z.object({
  name: z.string().trim().min(2, "Patient name must be at least 2 characters"),
  age: z.coerce
    .number()
    .int("Age must be a whole number")
    .min(0, "Age cannot be negative")
    .max(150, "Please enter a valid age"),
  gender: z.enum(["Male", "Female", "Other"], {
    message: "Gender must be Male, Female, or Other",
  }),
  phone: z.string().trim().min(6, "Valid phone number is required"),
  condition: z.string().trim().min(2, "Patient condition is required"),
  notes: z.string().trim().max(1000).optional().default(""),
});

export const listDoctorPatientsQuerySchema = z.object({
  search: z.string().trim().optional().default(""),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
});
