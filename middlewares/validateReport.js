import { ZodError } from "zod";
import AppError from "../utils/appError.js";

export const validateReport = (schema) => (req, res, next) => {
  try {
    schema.parse({
      body: req.body,
      params: req.params,
      query: req.query,
    });
    next();
  } catch (err) {
    // Erreur Zod
    if (err instanceof ZodError) {
      return res.status(400).json({
        status: "fail",
        message: "Validation error in reports module",
        errors: err.errors.map((e) => ({
          field: e.path.join("."),
          message: e.message,
        })),
      });
    }

    // Autre erreur (rare)
    next(new AppError("Unexpected validation error", 500));
  }
};
