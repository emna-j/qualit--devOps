import { z } from "zod";

const mongoIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");

// POST /api/project
export const createProjectSchema = z
  .object({
    title: z
      .string({ required_error: "Title is required" })
      .min(3, "Title must be at least 3 characters"),
    description: z
      .string({ required_error: "Description is required" })
      .min(10, "Description must be at least 10 characters"),

    startDate: z.coerce.date({ required_error: "Start date is required" }), // z.coerce.date() converts date string into date object
    endDate: z.coerce.date({ required_error: "End date is required" }),

    universitySupervisor: mongoIdSchema,
    companySupervisor: mongoIdSchema,
  })
  .refine((data) => data.endDate > data.startDate, {
    message: "End date must be after start date",
    path: ["endDate"],
  });

// PATCH /api/project/:id
export const updateProjectSchema = z
  .object({
    title: z.string().min(3, "Title must be at least 3 characters").optional(),
    description: z
      .string()
      .min(10, "Description must be at least 10 characters")
      .optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
    universitySupervisor: mongoIdSchema.optional(),
    companySupervisor: mongoIdSchema.optional(),
  })
  .partial(); // makes all fields optional

// validating URL parameters (/:id etc.)
export const paramIdSchema = z.object({
  id: mongoIdSchema,
});
