import express from "express";
import {
  createProject,
  getStudentProject,
  getProjectById,
  getSupervisorProjects,
  updateProject,
  deleteProject,
} from "../controllers/project.js";

import {
  loggedMiddleware,
  isStudent,
  isSupervisor,
} from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
  createProjectSchema,
  updateProjectSchema,
  paramIdSchema,
} from "../validations/projectValidation.js";

const router = express.Router();
/**
 * @swagger
 * components:
 *   schemas:
 *     Project:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *           example: "65d4f8a9c7b3e21f4a8c9b2e"
 *         title:
 *           type: string
 *           example: "AI Learning Platform"
 *         description:
 *           type: string
 *           example: "Developing an intelligent learning management system"
 *         student:
 *           type: string
 *           example: "65d4f8a9c7b3e21f4a8c9b2e"
 */

/**
 * @swagger
 * /api/project:
 *   get:
 *     summary: Get student's own project
 *     tags: [Project]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Project retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 data:
 *                   type: object
 *                   properties:
 *                     project:
 *                       $ref: '#/components/schemas/Project'
 *       401:
 *         description: Not authenticated
 *       404:
 *         description: No project found
 */

/**
 * @swagger
 * /api/project:
 *   post:
 *     summary: Create a new project (Students only)
 *     tags: [Project]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - description
 *               - startDate
 *               - endDate
 *               - universitySupervisor
 *               - companySupervisor
 *             properties:
 *               title:
 *                 type: string
 *                 minLength: 3
 *                 example: "AI Learning Platform"
 *               description:
 *                 type: string
 *                 minLength: 10
 *                 example: "Developing an intelligent learning management system"
 *               startDate:
 *                 type: string
 *                 format: date
 *                 example: "2024-11-01"
 *               endDate:
 *                 type: string
 *                 format: date
 *                 example: "2025-06-30"
 *               universitySupervisor:
 *                 type: string
 *                 example: "65d4f8a9c7b3e21f4a8c9b2e"
 *               companySupervisor:
 *                 type: string
 *                 example: "65d4f8a9c7b3e21f4a8c9b2f"
 *     responses:
 *       201:
 *         description: Project created successfully
 *       400:
 *         description: Validation error
 *       409:
 *         description: Student already has a project
 */
router.use(loggedMiddleware);

router.post("/", isStudent, validate(createProjectSchema), createProject);
router.get("/", isStudent, getStudentProject);

router.patch(
  "/:id",
  isStudent,
  validate(paramIdSchema, "params"),
  validate(updateProjectSchema, "body"),
  updateProject
);

router.delete(
  "/:id",
  isStudent,
  validate(paramIdSchema, "params"),
  deleteProject
);

router.get("/supervisor/all", isSupervisor, getSupervisorProjects);

router.get(
  "/:id",
  isSupervisor,
  validate(paramIdSchema, "params"),
  getProjectById
);

export default router;
