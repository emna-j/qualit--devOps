import { z } from "zod";

const mongoIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");

// CREATE TASK
export const createTaskSchema = z.object({
  title: z
    .string({ required_error: "Title is required" })
    .min(3, "Title must be at least 3 characters"),
  description: z
    .string({ required_error: "Description is required" })
    .min(5, "Description must be at least 10 characters"),
  status: z.enum(["ToDo", "InProgress", "Standby", "Done"]).optional(),
  estimatedHours: z.number().min(0).optional(),
  actualHours: z.number().min(0).optional(),
});

// UPDATE TASK
export const updateTaskSchema = z.object({
  title: z.string().min(3).optional(),
  description: z.string().min(10).optional(),
  status: z.enum(["ToDo", "InProgress", "Standby", "Done"]).optional(),
  estimatedHours: z.number().min(0).optional(),
  actualHours: z.number().min(0).optional(),
  comment: z.string().optional(),
});

// CHANGE STATUS
export const changeStatusSchema = z.object({
  status: z.enum(["ToDo", "InProgress", "Standby", "Done"], {
    required_error: "Status is required",
  }),
  comment: z.string().optional(),
});

// PARAM VALIDATION
export const userStoryParamSchema = z.object({
  id_userstory: mongoIdSchema,
});

export const taskIdParamSchema = z.object({
  id_task: mongoIdSchema,
});
