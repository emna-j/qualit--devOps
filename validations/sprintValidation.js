import { z } from "zod";

// Custom validator for MongoDB ObjectId
const objectIdSchema = z
  .string()
  .refine((val) => /^[0-9a-fA-F]{24}$/.test(val), {
    message: "Invalid ObjectId format",
  });

//  create Sprint Schema validation
export const createSprintSchema = z
  .object({
    title: z
      .string({
        required_error: "Sprint title is required.",
      })
      .min(3, "Sprint title must be at least 3 characters long.")
      .trim(),

    description: z.string().optional().default(""),

    startDate: z.coerce.date({
      errorMap: () => ({ message: "Start date must be a valid ISO date!" }),
    }),

    endDate: z.coerce.date({
      errorMap: () => ({ message: "End date must be a valid ISO date!" }),
    }),

    status: z
      .enum(["planned", "in progress", "completed", "cancelled"])
      .optional()
      .default("planned"),

    userStories: z.array(objectIdSchema).optional().default([]),
  })
  .refine(
    (data) => {
      const start = new Date(data.startDate);
      const end = new Date(data.endDate);
      return end > start;
    },
    {
      message: "End date must be after start date.",
      path: ["endDate"],
    }
  );

// update Sprint Schema validation
export const updateSprintSchema = z
  .object({
    title: z
      .string()
      .min(3, "Sprint title must be at least 3 characters long.")
      .trim()
      .optional(),

    description: z.string().optional(),

    startDate: z.coerce
      .date({
        errorMap: () => ({ message: "Start date must be a valid ISO date!" }),
      })
      .optional(),

    endDate: z.coerce
      .date({
        errorMap: () => ({ message: "End date must be a valid ISO date!" }),
      })
      .optional(),

    status: z
      .enum(["planned", "in progress", "completed", "cancelled"])
      .optional(),

    userStories: z.array(objectIdSchema).optional(),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        const start = new Date(data.startDate);
        const end = new Date(data.endDate);
        return end > start;
      }
      return true;
    },
    {
      message: "End date must be after start date!!",
      path: ["endDate"],
    }
  );

// Param ID Schema (for route params)
export const paramIdSchema = z.object({
  id: objectIdSchema,
});

// Project ID Schema (for getting sprints by project)
export const projectIdParamSchema = z.object({
  projectId: objectIdSchema,
});
// Params schema for sprint routes
export const sprintParamsSchema = z.object({
  // id: objectIdSchema, // project ID
  id_sprint: objectIdSchema, // sprint ID
});
