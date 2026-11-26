import Project from "../models/Project.js";
import AppError from "../utils/appError.js";
import catchAsync from "../utils/catchAsync.js";

export const createProject = catchAsync(async (req, res, next) => {
  const studentId = req.auth.userId;

  const existingProject = await Project.findOne({ student: studentId });
  if (existingProject) {
    return next(new AppError("You already have an active project.", 409)); // 409 conflict
  }

  const project = await Project.create({
    ...req.body,
    student: studentId,
  });

  res.status(201).json({
    status: "success",
    data: {
      project,
    },
  });
});

export const getStudentProject = catchAsync(async (req, res, next) => {
  const project = await Project.findOne({ student: req.auth.userId })
    .populate("universitySupervisor", "email")
    .populate("companySupervisor", "email");

  if (!project) {
    return next(new AppError("No project found for your account.", 404));
  }

  res.status(200).json({
    status: "success",
    data: {
      project,
    },
  });
});

export const getProjectById = catchAsync(async (req, res, next) => {
  const project = await Project.findById(req.params.id)
    .populate("student", "email")
    .populate("universitySupervisor", "email")
    .populate("companySupervisor", "email");

  if (!project) {
    return next(new AppError("No project found with that ID.", 404));
  }

  const supervisorId = req.auth.userId;
  if (
    project.universitySupervisor._id.toString() !== supervisorId &&
    project.companySupervisor._id.toString() !== supervisorId
  ) {
    return next(
      new AppError("You are not authorized to view this project.", 403)
    );
  }

  res.status(200).json({
    status: "success",
    data: {
      project,
    },
  });
});

export const getSupervisorProjects = catchAsync(async (req, res, next) => {
  const supervisorId = req.auth.userId;

  const projects = await Project.find({
    $or: [
      { universitySupervisor: supervisorId },
      { companySupervisor: supervisorId },
    ],
  }).populate("student", "email");

  res.status(200).json({
    status: "success",
    results: projects.length,
    data: {
      projects,
    },
  });
});

export const updateProject = catchAsync(async (req, res, next) => {
  const project = await Project.findById(req.params.id);

  if (!project) {
    return next(new AppError("No project found with that ID.", 404));
  }

  if (project.student.toString() !== req.auth.userId) {
    return next(
      new AppError("You are not authorized to update this project.", 403)
    );
  }

  const updatedProject = await Project.findByIdAndUpdate(
    req.params.id,
    req.body,
    {
      new: true,
      runValidators: true, // just to ensure that mongoose re run its schema validation
    }
  );

  res.status(200).json({
    status: "success",
    data: {
      project: updatedProject,
    },
  });
});

export const deleteProject = catchAsync(async (req, res, next) => {
  const project = await Project.findById(req.params.id);

  if (!project) {
    return next(new AppError("No project found with that ID.", 404));
  }

  if (project.student.toString() !== req.auth.userId) {
    return next(
      new AppError("You are not authorized to delete this project.", 403)
    );
  }

  await Project.findByIdAndDelete(req.params.id);

  res.status(204).json({
    status: "success",
    data: null,
  });
});
