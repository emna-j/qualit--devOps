import express from "express";
import {
  createUserStory,
  getUserStoryById,
  updateUserStory,
  deleteUserStory,
  getUserStoriesBySprint,
} from "../controllers/userStory.js";
import { validate } from "../middlewares/validate.js";
import { loggedMiddleware, isStudent } from "../middlewares/auth.js";
import {
  createUserStorySchema,
  updateUserStorySchema,
  objectIdSchema,
} from "../validations/userStoryValidation.js";
import { z } from "zod";
const router = express.Router({ mergeParams: true });

// Appliquer authentification + isStudent à toutes les routes de ce router
router.use(loggedMiddleware);
router.use(isStudent);

/**
 * @swagger
 * tags:
 *   name: UserStories
 *   description: Gestion des User Stories
 */

/**
 * @swagger
 * components:
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 *
 *   schemas:
 *     UserStory:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *         nom:
 *           type: string
 *         description:
 *           type: string
 *         priorite:
 *           type: integer
 *         sprint:
 *           type: string
 *
 *     CreateUserStoryInput:
 *       type: object
 *       required:
 *         - nom
 *         - description
 *         - priorite
 *       properties:
 *         nom:
 *           type: string
 *           example: "Créer la page tableau"
 *         description:
 *           type: string
 *           example: "En tant qu'utilisateur, je peux accéder à mon tableau."
 *         priorite:
 *           type: integer
 *           example: 3
 *
 *     UpdateUserStoryInput:
 *       type: object
 *       properties:
 *         nom:
 *           type: string
 *           example: "Modifier la page tableau"
 *         description:
 *           type: string
 *           example: "Nouvelle description mise à jour"
 *         priorite:
 *           type: integer
 *           example: 4
 */

/**
 * @swagger
 * /api/project/{id}/sprint/{id_sprint}/userstory:
 *   post:
 *     security:
 *       - bearerAuth: []
 *     summary: Ajouter une nouvelle user story à un sprint
 *     tags: [UserStories]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID du projet
 *       - in: path
 *         name: id_sprint
 *         required: true
 *         schema:
 *           type: string
 *         description: ID du sprint
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateUserStoryInput'
 *     responses:
 *       201:
 *         description: User story créée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserStory'
 */
router.post(
  "/",
  validate(
    z.object({
      id: objectIdSchema,
      id_sprint: objectIdSchema,
    }),
    "params"
  ),
  validate(createUserStorySchema, "body"),
  createUserStory
);

/**
 * @swagger
 * /api/project/{id}/sprint/{id_sprint}/userstory/{id_userstory}:
 *   get:
 *     security:
 *       - bearerAuth: []
 *     summary: Récupérer une user story par son ID
 *     tags: [UserStories]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID du projet
 *       - in: path
 *         name: id_sprint
 *         required: true
 *         schema:
 *           type: string
 *         description: ID du sprint
 *       - in: path
 *         name: id_userstory
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: User story récupérée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserStory'
 */
router.get(
  "/:id_userstory",
  validate(
    z.object({
      id: objectIdSchema,
      id_sprint: objectIdSchema,
      id_userstory: objectIdSchema,
    }),
    "params"
  ),
  getUserStoryById
);

/**
 * @swagger
 * /api/project/{id}/sprint/{id_sprint}/userstory/{id_userstory}:
 *   patch:
 *     security:
 *       - bearerAuth: []
 *     summary: Mettre à jour une user story
 *     tags: [UserStories]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID du projet
 *       - in: path
 *         name: id_sprint
 *         required: true
 *         schema:
 *           type: string
 *         description: ID du sprint
 *       - in: path
 *         name: id_userstory
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateUserStoryInput'
 *     responses:
 *       200:
 *         description: User story mise à jour avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserStory'
 */
router.patch(
  "/:id_userstory",
  validate(
    z.object({
      id: objectIdSchema,
      id_sprint: objectIdSchema,
      id_userstory: objectIdSchema,
    }),
    "params"
  ),
  validate(updateUserStorySchema, "body"),
  updateUserStory
);

/**
 * @swagger
 * /api/project/{id}/sprint/{id_sprint}/userstory/{id_userstory}:
 *   delete:
 *     security:
 *       - bearerAuth: []
 *     summary: Supprimer une user story
 *     tags: [UserStories]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID du projet
 *       - in: path
 *         name: id_sprint
 *         required: true
 *         schema:
 *           type: string
 *         description: ID du sprint
 *       - in: path
 *         name: id_userstory
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: User story supprimée avec succès
 */
router.delete(
  "/:id_userstory",
  validate(
    z.object({
      id: objectIdSchema,
      id_sprint: objectIdSchema,
      id_userstory: objectIdSchema,
    }),
    "params"
  ),
  deleteUserStory
);

/**
 * @swagger
 * /api/project/{id}/sprint/{id_sprint}/userstory:
 *   get:
 *     security:
 *       - bearerAuth: []
 *     summary: Récupérer toutes les user stories d'un sprint
 *     tags: [UserStories]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID du projet
 *       - in: path
 *         name: id_sprint
 *         required: true
 *         schema:
 *           type: string
 *         description: ID du sprint
 *     responses:
 *       200:
 *         description: Liste des user stories récupérées avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/UserStory'
 */
router.get(
  "/",
  validate(
    z.object({
      id: objectIdSchema,
      id_sprint: objectIdSchema,
    }),
    "params"
  ),
  getUserStoriesBySprint
);

export default router;
