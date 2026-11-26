import express from "express";
import meetingController from "../controllers/meetingController.js";
import { loggedMiddleware, isStudent } from "../middlewares/auth.js";

const router = express.Router();
router.use(loggedMiddleware);

/**
 * @swagger
 * tags:
 *   name: Meetings
 *   description: API for managing meetings
 */

/**
 * @swagger
 * /meetings:
 *   get:
 *     summary: Get all meetings
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of meetings
 *       401:
 *         description: Not authenticated
 */
router.get("/", meetingController.getMeetings);

/**
 * @swagger
 * /meetings/{id}:
 *   get:
 *     summary: Get meeting by ID
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Meeting found
 *       404:
 *         description: Meeting not found
 */
router.get("/:id", meetingController.getMeetingById);

/**
 * @swagger
 * /meetings:
 *   post:
 *     summary: Create a meeting
 *     tags: [Meetings]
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
 *               - agenda
 *               - datePlanned
 *             properties:
 *               title:
 *                 type: string
 *               agenda:
 *                 type: string
 *               datePlanned:
 *                 type: string
 *                 format: date-time
 *               userStory:
 *                 type: string
 *               task:
 *                 type: string
 *               reportVersion:
 *                 type: string
 *     responses:
 *       201:
 *         description: Meeting created successfully
 *       401:
 *         description: Not authenticated
 */
router.post("/", isStudent, meetingController.createMeeting);

/**
 * @swagger
 * /meetings/{id}:
 *   put:
 *     summary: Update a meeting
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               agenda:
 *                 type: string
 *               datePlanned:
 *                 type: string
 *                 format: date-time
 *     responses:
 *       200:
 *         description: Meeting updated successfully
 *       404:
 *         description: Meeting not found
 *       401:
 *         description: Not authenticated
 */
router.put("/:id", isStudent, meetingController.updateMeeting);

/**
 * @swagger
 * /meetings/{id}:
 *   delete:
 *     summary: Delete a meeting
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Meeting deleted successfully
 *       404:
 *         description: Meeting not found
 *       401:
 *         description: Not authenticated
 */
router.delete("/:id", isStudent, meetingController.deleteMeeting);

export default router;
