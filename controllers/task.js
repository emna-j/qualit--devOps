/* eslint-disable no-unused-vars */
import Task from "../models/Task.js";
import Sprint from "../models/Sprint.js";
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

  const filter = {};
  if (userStory) {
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

  // get all user stories under this sprint
  const userStories = await UserStory.find({ sprint });

  console.log("User Stories found:", userStories);

  const userStoryIds = userStories.map((us) => us._id);

  // If no user stories → no tasks
  if (userStoryIds.length === 0) {
    return res.status(200).json({
      status: "success",
      results: 0,
      data: { tasks: [] },
    });
  }

  //  get all tasks under those user stories
  const tasks = await Task.find({
    userStory: { $in: userStoryIds },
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
  const task = await Task.findById(req.params.id_task)
    .populate("assignedTo", "email")
    .populate("userStory", "nom description");

  if (!task) {
    return next(new AppError("Task not found", 404));
  }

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

  if (task.assignedTo.toString() !== req.auth.userId) {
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

  if (task.assignedTo.toString() !== req.auth.userId) {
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
  const task = await Task.findById(req.params.id_task).populate(
    "history.changedBy",
    "email"
  );

  if (!task) {
    return next(new AppError("Task not found", 404));
  }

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

  if (task.assignedTo.toString() !== studentId) {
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
