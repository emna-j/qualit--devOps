import { z } from "zod";

export const signupSchema = z.object({
  email: z
    .string({ required_error: "Email is required" })
    .email("Please enter a valid email"),

  password: z
    .string({ required_error: "Password is required" })
    .min(6, "Password must be at least 6 characters"),

  // Public signup only creates students: supervisor roles must never be
  // self-assigned from the request body (SEC-05).
  role: z.enum(["student"], {
    errorMap: () => ({
      message:
        "Public signup only allows the student role. Supervisor accounts must be provisioned by an administrator.",
    }),
  }),
});

export const signinSchema = z.object({
  email: z
    .string({ required_error: "Email is required" })
    .email("Please enter a valid email"),

  password: z
    .string({ required_error: "Password is required" })
    .min(1, "Password is required"),
});
