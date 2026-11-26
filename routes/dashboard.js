import express from "express";
import { loggedMiddleware } from "../middlewares/auth.js";
import { getStudentDashboard, getSupervisorDashboard } from "../controllers/dashboard.js";

const router = express.Router();

router.use(loggedMiddleware);

/**
 * @swagger
 * /api/dashboard:
 *   get:
 *     summary: Get dashboard data depending on role
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard data retrieved successfully
 *       401:
 *         description: Not authenticated
 *       403:
 *         description: Unauthorized
 */

router.get("/", async (req, res, next) => {
  try {
    const role = req.auth.role;

    if (role === "student") {
      return getStudentDashboard(req, res, next);
    } else if (role === "company_supervisor" || role === "university_supervisor") {
      return getSupervisorDashboard(req, res, next);
    } else {
      return res.status(403).json({ status: "fail", message: "Role not authorized for dashboard" });
    }
  } catch (err) {
    next(err);
  }
});

export default router;
