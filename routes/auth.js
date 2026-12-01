import express from "express";
import rateLimit from "express-rate-limit";
import { signup, signin } from "../controllers/auth.js";
import { validate } from "../middlewares/validate.js";
import { signupSchema, signinSchema } from "../validations/userValidation.js";

const signinLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts per window
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: "error", message: "Too many login attempts. Please try again later." },
  statusCode: 429,
});

const router = express.Router();

/**
 * @swagger
 * /api/auth/signup:
 *   post:
 *     summary: Create a new user account
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - role
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: student@school.com
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 6
 *                 example: "123456"
 *               role:
 *                 type: string
 *                 enum: [student, company_supervisor, university_supervisor]
 *                 example: student
 *     responses:
 *       201:
 *         description: User created successfully
 *       400:
 *         description: Validation error
 *       409:
 *         description: Email already exists
 */
router.post("/signup", validate(signupSchema), signup);

/**
 * @swagger
 * /api/auth/signin:
 *   post:
 *     summary: Login user and get JWT token
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: student@school.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 userId:
 *                   type: string
 *                   example: "65d4f8a9c7b3e21f4a8c9b2e"
 *                 token:
 *                   type: string
 *                   example: "eyJhbGciOiJ..."
 *       401:
 *         description: Invalid credentials
 */
router.post("/signin", signinLimiter, validate(signinSchema), signin);

export { signinLimiter, router };
export default router;
