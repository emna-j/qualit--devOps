import express from "express";
import {
  createTask,
  getTaskById,
  updateTask,
  getAllTasks,
  getAllTasksBySprint,
  deleteTask,
  getTaskHistory,
  changeTaskStatus,
} from "../controllers/task.js";
import { loggedMiddleware, isStudent } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
  createTaskSchema,
  updateTaskSchema,
  changeStatusSchema,
  userStoryParamSchema,
  taskIdParamSchema,
} from "../validations/taskValidation.js";

const router = express.Router();

router.use(loggedMiddleware);

/**
 * @swagger
 * components:
 *   schemas:
 *     Task:
 *       type: object
 *       required:
 *         - title
 *         - userStory
 *         - status
 *       properties:
 *         _id:
 *           type: string
 *           description: ID unique de la tâche
 *         title:
 *           type: string
 *           description: Titre de la tâche
 *         description:
 *           type: string
 *           description: Description de la tâche
 *         status:
 *           type: string
 *           enum: [ToDo, InProgress, Standby, Done]
 *           description: Statut actuel de la tâche
 *         userStory:
 *           type: string
 *           description: ID de la user story associée
 *         assignedTo:
 *           type: string
 *           description: ID de l'utilisateur assigné
 *         estimatedHours:
 *           type: number
 *           description: Heures estimées pour réaliser la tâche
 *         actualHours:
 *           type: number
 *           description: Heures réelles passées sur la tâche
 *         history:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *               changedBy:
 *                 type: string
 *               changedAt:
 *                 type: string
 *                 format: date-time
 *               comment:
 *                 type: string
 */
/**
 * @swagger
 * /tasks/by-sprint:
 *   get:
 *     summary: Récupérer toutes les tâches, optionnellement filtrées par sprint
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: sprint
 *         schema:
 *           type: string
 *         required: false
 *         description: ID de la sprint pour filtrer
 *     responses:
 *       200:
 *         description: Liste de toutes les tâches
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Task'
 */
router.get("/by-sprint", isStudent, getAllTasksBySprint);

/**
 * @swagger
 * /tasks/userstory/{id_userstory}:
 *   post:
 *     summary: Créer une tâche pour une User Story
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id_userstory
 *         schema:
 *           type: string
 *         required: true
 *         description: ID de la User Story
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [ToDo, InProgress, Standby, Done]
 *               estimatedHours:
 *                 type: number
 *               actualHours:
 *                 type: number
 *     responses:
 *       201:
 *         description: Tâche créée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Task'
 */
router.post(
  "/userstory/:id_userstory",
  isStudent,
  validate(userStoryParamSchema, "params"),
  validate(createTaskSchema),
  createTask
);

/**
 * @swagger
 * /tasks/{id_task}:
 *   get:
 *     summary: Récupérer une tâche par son ID
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id_task
 *         schema:
 *           type: string
 *         required: true
 *         description: ID de la tâche
 *     responses:
 *       200:
 *         description: Détails de la tâche
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Task'
 */
router.get("/:id_task", validate(taskIdParamSchema, "params"), getTaskById);

/**
 * @swagger
 * /tasks/{id_task}:
 *   patch:
 *     summary: Mettre à jour une tâche
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id_task
 *         schema:
 *           type: string
 *         required: true
 *         description: ID de la tâche
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Task'
 *     responses:
 *       200:
 *         description: Tâche mise à jour
 */
router.patch(
  "/:id_task",
  isStudent,
  validate(taskIdParamSchema, "params"),
  validate(updateTaskSchema),
  updateTask
);

/**
 * @swagger
 * /tasks/{id_task}:
 *   delete:
 *     summary: Supprimer une tâche
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id_task
 *         schema:
 *           type: string
 *         required: true
 *         description: ID de la tâche
 *     responses:
 *       204:
 *         description: Tâche supprimée avec succès
 */
router.delete(
  "/:id_task",
  isStudent,
  validate(taskIdParamSchema, "params"),
  deleteTask
);

/**
 * @swagger
 * /tasks/{id_task}/history:
 *   get:
 *     summary: Obtenir l'historique d'une tâche
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id_task
 *         schema:
 *           type: string
 *         required: true
 *         description: ID de la tâche
 *     responses:
 *       200:
 *         description: Historique de la tâche
 */
router.get(
  "/:id_task/history",
  validate(taskIdParamSchema, "params"),
  getTaskHistory
);

/**
 * @swagger
 * /tasks/{id_task}/status:
 *   patch:
 *     summary: Changer le statut d'une tâche
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id_task
 *         schema:
 *           type: string
 *         required: true
 *         description: ID de la tâche
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [ToDo, InProgress, Standby, Done]
 *               comment:
 *                 type: string
 *     responses:
 *       200:
 *         description: Statut mis à jour
 */
router.patch(
  "/:id_task/status",
  isStudent,
  validate(taskIdParamSchema, "params"),
  validate(changeStatusSchema),
  changeTaskStatus
);

/**
 * @swagger
 * /tasks:
 *   get:
 *     summary: Récupérer toutes les tâches, optionnellement filtrées par User Story
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: userStory
 *         schema:
 *           type: string
 *         required: false
 *         description: ID de la User Story pour filtrer
 *     responses:
 *       200:
 *         description: Liste de toutes les tâches
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Task'
 */
router.get("/", isStudent, getAllTasks);

export default router;
