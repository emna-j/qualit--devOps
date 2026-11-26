import Task from "../models/Task.js";
import TaskValidation from "../models/TaskValidation.js";
import Meeting from "../models/Meeting.js";
import catchAsync from "../utils/catchAsync.js";
import AppError from "../utils/appError.js";

export const createTaskValidation = catchAsync(async (req, res, next) => {
  const { taskId, meetingId, decision, comment, outOfMeeting } = req.body;

  if (!taskId || !decision) {
    return next(new AppError("taskId and decision are required", 400));
  }

  if (!["VALIDATED", "INVALIDATED"].includes(decision)) {
    return next(new AppError("decision must be VALIDATED or INVALIDATED", 400));
  }

  let finalOutOfMeeting = Boolean(outOfMeeting);
  if (!meetingId) {
    finalOutOfMeeting = true;
  }
  if (meetingId && finalOutOfMeeting) {
    return next(
      new AppError("outOfMeeting must be false when meetingId is provided", 400)
    );
  }

  const task = await Task.findById(taskId).populate({
    path: "userStory",
    populate: {
      path: "sprint",
      populate: { path: "project" },
    },
  });

  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  if (task.status !== "Done") {
    return next(new AppError("Task must be Done before validation", 400));
  }

  const project = task.userStory.sprint.project;

  if (!project) {
    return next(new AppError("Task is not linked to a project", 500));
  }

  if (req.auth.role === "company_supervisor") {
    if (
      !project.companySupervisor ||
      project.companySupervisor.toString() !== req.auth.userId
    ) {
      return next(
        new AppError("You are not the company supervisor for this project", 403)
      );
    }
  } else if (req.auth.role === "university_supervisor") {
    if (
      !project.universitySupervisor ||
      project.universitySupervisor.toString() !== req.auth.userId
    ) {
      return next(
        new AppError(
          "You are not the university supervisor for this project",
          403
        )
      );
    }
  } else {
    return next(
      new AppError(
        "Only company or university supervisors can validate tasks",
        403
      )
    );
  }

  let meeting = null;
  if (meetingId) {
    meeting = await Meeting.findById(meetingId);
    // if (!meeting) {
    //     return next(new AppError("Meeting not found", 404));
    // }
    // if (meeting.project.toString() !== project._id.toString()) {
    //     return next(
    //         new AppError(
    //             "Meeting and task must belong to the same project",
    //             400
    //         )
    //     );
    // }
  }

  const validation = await TaskValidation.create({
    task: task._id,
    validator: req.auth.userId,
    meeting: meeting ? meeting._id : null,
    decision,
    comment: comment || "",
    validationDate: new Date(),
    outOfMeeting: finalOutOfMeeting,
  });

  res.status(201).json({
    status: "success",
    data: validation,
  });
});

export const getTaskValidations = catchAsync(async (req, res, next) => {
  const { taskId } = req.params;

  const task = await Task.findById(taskId);
  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  const validations = await TaskValidation.find({ task: taskId })
    .populate("validator", "email role")
    .populate("meeting", "scheduledAt agenda status");

  res.status(200).json({
    status: "success",
    results: validations.length,
    data: validations,
  });
});

export const validateMeeting = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const { validationComment } = req.body;

  const meeting = await Meeting.findById(id).populate({
    path: "project",
    select: "universitySupervisor",
  });

  if (!meeting) {
    return next(new AppError("Meeting not found", 404));
  }

  if (!meeting.project.universitySupervisor) {
    return next(
      new AppError("This project has no university supervisor assigned", 400)
    );
  }

  if (meeting.project.universitySupervisor.toString() !== req.auth.userId) {
    return next(
      new AppError("You are not allowed to validate this meeting", 403)
    );
  }

  meeting.validatedBy = req.auth.userId;
  if (validationComment !== undefined) {
    meeting.validationComment = validationComment;
  }

  await meeting.save();

  res.status(200).json({
    status: "success",
    data: meeting,
  });
});
