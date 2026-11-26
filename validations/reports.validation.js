import { z } from "zod";

// ------------------- Upload PDF / Word -------------------
export const uploadReportSchema = z.object({
  body: z.object({
    projectId: z.string().min(1, "projectId est obligatoire"),
    version: z.string().min(1, "version est obligatoire"),
    notes: z.string().optional(),
  }),
});

// ------------------- Rapport HTML Sprint -------------------
export const generateSprintReportSchema = z.object({
  params: z.object({
    sprintId: z.string().min(1, "sprintId est obligatoire"),
  }),
  body: z.object({
    projectId: z.string().min(1, "projectId est obligatoire"),
  }),
});

// ------------------- Rapport HTML Global -------------------
export const generateGlobalReportSchema = z.object({
  params: z.object({
    projectId: z.string().min(1, "projectId est obligatoire"),
  }),
});
