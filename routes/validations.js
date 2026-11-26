import express from "express";
import {
    createTaskValidation,
    getTaskValidations,
    validateMeeting
} from "../controllers/ValidationController.js";
import { loggedMiddleware, isSupervisor, isUniversitySupervisor } from "../middlewares/auth.js";

const router = express.Router();

/**
 * @swagger
 * /api/validations:
 *   post:
 *     summary: Create a new task validation
 *     description: Allows company or university supervisors to validate a task (can be done with or without a meeting)
 *     tags: [Task Validations]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - taskId
 *               - decision
 *             properties:
 *               taskId:
 *                 type: string
 *                 description: ID of the task to validate
 *                 example: "507f1f77bcf86cd799439011"
 *               meetingId:
 *                 type: string
 *                 description: ID of the meeting (optional if outOfMeeting is true)
 *                 example: "507f1f77bcf86cd799439012"
 *               decision:
 *                 type: string
 *                 enum: [VALIDATED, INVALIDATED]
 *                 example: "VALIDATED"
 *               comment:
 *                 type: string
 *                 description: Optional comment about the validation
 *                 example: "Good work on this task!"
 *               outOfMeeting:
 *                 type: boolean
 *                 description: Whether validation is done outside of a meeting
 *                 default: false
 *     responses:
 *       201:
 *         description: Task validation created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "success"
 *                 data:
 *                   $ref: '#/components/schemas/TaskValidation'
 *       400:
 *         description: Bad request (missing fields or invalid data)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden (not authorized to validate this task)
 *       404:
 *         description: Task or meeting not found
 */
router.post("/", loggedMiddleware, isSupervisor, createTaskValidation);

/**
 * @swagger
 * /api/validations/task/{taskId}:
 *   get:
 *     summary: Get all validations for a specific task
 *     description: Retrieve all validation records for a given task
 *     tags: [Task Validations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: taskId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the task
 *         example: "507f1f77bcf86cd799439011"
 *     responses:
 *       200:
 *         description: List of task validations
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "success"
 *                 results:
 *                   type: integer
 *                   example: 3
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/TaskValidation'
 *       404:
 *         description: Task not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get(
    "/task/:taskId",
    loggedMiddleware,
    isSupervisor,
    getTaskValidations
);

/**
 * @swagger
 * /api/validations/meeting/{id}/validate:
 *   patch:
 *     summary: Validate a meeting
 *     description: Allows university supervisors to validate a meeting
 *     tags: [Task Validations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the meeting to validate
 *         example: "507f1f77bcf86cd799439013"
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               validationComment:
 *                 type: string
 *                 description: Optional comment about the meeting validation
 *                 example: "Meeting was productive and well-organized"
 *     responses:
 *       200:
 *         description: Meeting validated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "success"
 *                 data:
 *                   type: object
 *                   properties:
 *                     _id:
 *                       type: string
 *                     validatedBy:
 *                       type: string
 *                     validationComment:
 *                       type: string
 *       403:
 *         description: Forbidden (not authorized to validate this meeting)
 *       404:
 *         description: Meeting not found
 */
router.patch(
    "/meeting/:id/validate",
    loggedMiddleware,
    isUniversitySupervisor,
    validateMeeting
);

export default router;