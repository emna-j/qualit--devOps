import Project from "../models/Project.js";
import Task from "../models/Task.js";
import Meeting from "../models/Meeting.js";
import { ReportHTML } from "../models/reportHTML.model.js";
import catchAsync from "../utils/catchAsync.js";
import AppError from "../utils/appError.js";

// student Dashboard
export const getStudentDashboard = catchAsync(async (req, res, next) => {
  const studentId = req.auth.userId;

  const project = await Project.findOne({ student: studentId })
    .populate("sprints")
    .populate("userStories");

  if (!project) return next(new AppError("Project not found", 404));

  // tasks stats
  const tasks = await Task.find({ userStory: { $in: project.userStories } });
  const totalTasks = tasks.length;
  const doneTasks = tasks.filter((t) => t.status === "Done").length;
  const standbyTasks = tasks.filter((t) => t.status === "Standby").length;
  const percentDone = totalTasks > 0 ? (doneTasks / totalTasks) * 100 : 0;

  // record of meetings & reports
  const meetings = await Meeting.find({ project: project._id })
    .sort({ date: -1 })
    .limit(5);
  const reports = await ReportHTML.find({ project: project._id })
    .sort({ createdAt: -1 })
    .limit(5);

  res.json({
    status: "success",
    role: "student",
    data: {
      project,
      stats: {
        totalTasks,
        doneTasks,
        standbyTasks,
        percentDone,
      },
      record: {
        meetings,
        reports,
        taskHistory: tasks.map((t) => ({
          title: t.title,
          history: t.history,
        })),
      },
    },
  });
});

// supervisor Dashboard
export const getSupervisorDashboard = catchAsync(async (req, res, next) => {
  const supervisorId = req.auth.userId;

  const projects = await Project.find({
    $or: [
      { universitySupervisor: supervisorId },
      { companySupervisor: supervisorId },
    ],
  }).populate("student", "email");

  const meetings = await Meeting.find({ supervisor: supervisorId })
    .sort({ date: -1 })
    .limit(5);
  const reports = await ReportHTML.find({ supervisor: supervisorId })
    .sort({ createdAt: -1 })
    .limit(5);

  res.json({
    status: "success",
    role: "supervisor",
    data: {
      projectsCount: projects.length,
      projects,
      upcomingMeetings: meetings,
      recentReports: reports,
    },
  });
});