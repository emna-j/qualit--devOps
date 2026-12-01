/* eslint-disable no-unused-vars */
import Task from "../models/Task.js";
import Sprint from "../models/Sprint.js";
import Project from "../models/Project.js";
import { UserStory } from "../models/userStory.js";
import AppError from "../utils/appError.js";
import catchAsync from "../utils/catchAsync.js";

// CREATE TASK
export const createTask = catchAsync(async (req, res, next) => {
  const { id_userstory } = req.params;
  const studentId = req.auth.userId;

  // Vérifier que la user story existe
  const userStory = await UserStory.findById(id_userstory);
  if (!userStory) {
    return next(new AppError("User story not found", 404));
  }

  // Vérifier que la user story appartient à un projet autorisé pour l'étudiant connecté
  // via UserStory -> Sprint -> Project -> student
  const sprint = await Sprint.findById(userStory.sprint);
  if (!sprint) {
    return next(new AppError("Sprint not found", 404));
  }

  const project = await Project.findById(sprint.project);
  if (
    !project ||
    !project.student ||
    project.student.toString() !== studentId
  ) {
    return next(
      new AppError("You are not authorized to access this user story", 403)
    );
  }

  // Ne pas prendre l'historique du body
  const {
    title,
    description,
    status = "ToDo",
    estimatedHours,
    actualHours,
  } = req.body;

  const task = await Task.create({
    title,
    description,
    status,
    estimatedHours,
    actualHours,
    userStory: id_userstory,
    assignedTo: studentId,
    history: [
      {
        status: status,
        changedBy: studentId,
        changedAt: new Date(),
        comment: "Task created",
      },
    ],
  });

  res.status(201).json({
    status: "success",
    data: { task },
  });
});
// GET ALL TASKS (optionnel : filtrer par userStory)
export const getAllTasks = catchAsync(async (req, res, next) => {
  const { userStory } = req.query; // facultatif : ?userStory=<id>

  // Security: students may only see their own tasks.
  const filter = { assignedTo: req.auth.userId };

  if (userStory) {
    // Verify the userStory belongs to the connected student
    // via UserStory -> Sprint -> Project -> student
    const story = await UserStory.findById(userStory);
    if (!story) return next(new AppError("User story not found", 404));

    const sprint = await Sprint.findById(story.sprint);
    if (!sprint) return next(new AppError("Sprint not found", 404));

    const project = await Project.findById(sprint.project);
    if (
      !project ||
      !project.student ||
      project.student.toString() !== req.auth.userId
    ) {
      return next(
        new AppError("You are not authorized to access this user story", 403)
      );
    }

    filter.userStory = userStory;
  }

  const tasks = await Task.find(filter)
    .populate("assignedTo", "email")
    .populate("userStory", "nom description")
    .sort({ createdAt: -1 });

  res.status(200).json({
    status: "success",
    results: tasks.length,
    data: { tasks },
  });
});

export const getAllTasksBySprint = catchAsync(async (req, res, next) => {
  const { sprint } = req.query;

  if (!sprint) {
    return res.status(400).json({
      status: "fail",
      message: "Sprint ID is required.",
    });
  }

  // Security: verify the sprint belongs to a project owned by the connected student.
  // If the sprint does not exist, preserve existing behavior (return empty result).
  const sprintDoc = await Sprint.findById(sprint);
  if (sprintDoc) {
    const project = await Project.findById(sprintDoc.project);
    if (
      !project ||
      !project.student ||
      project.student.toString() !== req.auth.userId
    ) {
      return next(
        new AppError("You are not authorized to access this sprint", 403)
      );
    }
  }

  // get all user stories under this sprint
  const userStories = await UserStory.find({ sprint });

  const userStoryIds = userStories.map((us) => us._id);

  // If no user stories → no tasks
  if (userStoryIds.length === 0) {
    return res.status(200).json({
      status: "success",
      results: 0,
      data: { tasks: [] },
    });
  }

  // get all tasks under those user stories, restricted to the connected student
  const tasks = await Task.find({
    userStory: { $in: userStoryIds },
    assignedTo: req.auth.userId,
  })
    .populate("assignedTo", "email")
    .populate("userStory", "nom description")
    .sort({ createdAt: -1 });

  res.status(200).json({
    status: "success",
    results: tasks.length,
    data: { tasks },
  });
});

// GET TASK BY ID
export const getTaskById = catchAsync(async (req, res, next) => {
  const task = await Task.findById(req.params.id_task);

  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  // Access control: students may only view their own tasks.
  // Supervisors retain their existing access (no restriction added).
  if (req.auth.role === "student") {
    if (!task.assignedTo || task.assignedTo.toString() !== req.auth.userId) {
      return next(
        new AppError("You are not authorized to view this task", 403)
      );
    }
  }

  await task.populate("assignedTo", "email");
  await task.populate("userStory", "nom description");

  res.status(200).json({
    status: "success",
    data: { task },
  });
});

// UPDATE TASK
export const updateTask = catchAsync(async (req, res, next) => {
  const task = await Task.findById(req.params.id_task);

  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  if (!task.assignedTo || task.assignedTo.toString() !== req.auth.userId) {
    return next(
      new AppError("You are not authorized to update this task", 403)
    );
  }

  if (req.body.status && req.body.status !== task.status) {
    task.history.push({
      status: req.body.status,
      changedBy: req.auth.userId,
      changedAt: new Date(),
      comment: req.body.comment || "Status updated",
    });
  }

  Object.assign(task, req.body);
  await task.save();

  res.status(200).json({
    status: "success",
    data: { task },
  });
});

// DELETE TASK
// DELETE TASK
export const deleteTask = catchAsync(async (req, res, next) => {
  const task = await Task.findById(req.params.id_task);

  if (!task) {
    return res.status(200).json({
      status: "success",
      message: "Task already deleted or not found",
    });
  }

  if (!task.assignedTo || task.assignedTo.toString() !== req.auth.userId) {
    return next(
      new AppError("You are not authorized to delete this task", 403)
    );
  }

  await Task.findByIdAndDelete(req.params.id_task);

  res.status(200).json({
    status: "success",
    message: "Task deleted successfully",
  });
});

// GET TASK HISTORY
export const getTaskHistory = catchAsync(async (req, res, next) => {
  const task = await Task.findById(req.params.id_task);

  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  // Access control: students may only view history of their own tasks.
  // Supervisors retain their existing access (no restriction added).
  if (req.auth.role === "student") {
    if (!task.assignedTo || task.assignedTo.toString() !== req.auth.userId) {
      return next(
        new AppError("You are not authorized to view this task history", 403)
      );
    }
  }

  await task.populate("history.changedBy", "email");

  res.status(200).json({
    status: "success",
    data: { history: task.history },
  });
});

// CHANGE TASK STATUS
export const changeTaskStatus = catchAsync(async (req, res, next) => {
  const { id_task } = req.params;
  const { status, comment } = req.body;
  const studentId = req.auth.userId;

  const task = await Task.findById(id_task);

  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  if (!task.assignedTo || task.assignedTo.toString() !== studentId) {
    return next(
      new AppError("You are not authorized to change this task status", 403)
    );
  }
  if (req.body.status && req.body.status !== task.status) {
    task.history.push({
      status: req.body.status,
      changedBy: req.auth.userId,
      changedAt: new Date(),
      comment: req.body.comment || "Status updated",
    });
    task.status = req.body.status; // mettre à jour le statut
  }

  await task.save();

  res.status(200).json({
    status: "success",
    data: { task },
  });
});
