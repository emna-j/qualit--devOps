import mongoose from "mongoose";
import Project from "../models/Project.js";
import Sprint from "../models/Sprint.js";
import { UserStory } from "../models/userStory.js";
import Task from "../models/Task.js";

// Extracts an id whether the value is a raw ObjectId/string or a populated document
const idOf = (value) => {
  if (!value) return null;
  if (typeof value === "object" && value._id) return value._id.toString();
  return value.toString();
};

const PROJECT_MEMBER_FIELD = {
  student: "student",
  company_supervisor: "companySupervisor",
  university_supervisor: "universitySupervisor",
};

// Checks that the user is the student or one of the supervisors of the project
export const isProjectMember = (project, userId, role) => {
  const field = PROJECT_MEMBER_FIELD[role];
  if (!project || !field || !userId) return false;
  return idOf(project[field]) === userId.toString();
};

// Returns the id of the project of a user story (userStory -> sprint -> project),
// or null when the chain is broken or the id is not a valid ObjectId.
export const getUserStoryProjectId = async (userStoryId) => {
  const id = idOf(userStoryId);
  if (!id || !mongoose.isValidObjectId(id)) return null;

  const userStory = await UserStory.findById(id);
  const sprintId = idOf(userStory?.sprint);
  if (!sprintId) return null;

  const sprint = await Sprint.findById(sprintId);
  return idOf(sprint?.project);
};

// Returns the id of the project of a task (task -> userStory -> sprint -> project)
export const getTaskProjectId = async (taskId) => {
  const id = idOf(taskId);
  if (!id || !mongoose.isValidObjectId(id)) return null;

  const task = await Task.findById(id);
  return getUserStoryProjectId(task?.userStory);
};

// Checks that the user is a member of the project identified by `projectId`
export const canAccessProject = async (projectId, userId, role) => {
  const project = await Project.findById(projectId);
  return isProjectMember(project, userId, role);
};

// Returns the project of a task (task -> userStory -> sprint -> project)
export const getTaskProject = (task) => {
  const story = task?.userStory;
  if (!story || typeof story !== "object") return null;

  const sprint = story.sprint;
  if (!sprint || typeof sprint !== "object") return null;

  const project = sprint.project;
  if (!project) return null;

  return typeof project === "object" && project._id ? project : { _id: project };
};

// Returns the project linked to a meeting. The Meeting schema has no `project`
// field: the project is derived from its userStory (or from its task's userStory).
export const getMeetingProject = async (meeting) => {
  if (!meeting) return null;

  let userStoryId = idOf(meeting.userStory);
  if (!userStoryId && meeting.task) {
    const task = await Task.findById(idOf(meeting.task));
    userStoryId = idOf(task?.userStory);
  }
  if (!userStoryId) return null;

  const userStory = await UserStory.findById(userStoryId);
  const sprintId = idOf(userStory?.sprint);
  if (!sprintId) return null;

  const sprint = await Sprint.findById(sprintId);
  const projectId = idOf(sprint?.project);
  if (!projectId) return null;

  return Project.findById(projectId);
};

export const getAccessibleProjectIds = async (userId, role) => {
  const field = PROJECT_MEMBER_FIELD[role];
  if (!field || !userId) return [];

  const projects = await Project.find({ [field]: userId });
  return projects.map((project) => project._id);
};

// Restricts the meeting list to the meetings the user is allowed to see:
// meetings they created, plus meetings of their project.
export const buildMeetingScopeFilter = async (userId, role) => {
  const scope = [{ createdBy: userId }];
  const projectIds = await getAccessibleProjectIds(userId, role);

  if (projectIds.length) {
    const sprints = await Sprint.find({ project: { $in: projectIds } });
    const sprintIds = sprints.map((sprint) => sprint._id);

    if (sprintIds.length) {
      const userStories = await UserStory.find({ sprint: { $in: sprintIds } });
      const userStoryIds = userStories.map((userStory) => userStory._id);

      if (userStoryIds.length) {
        scope.push({ userStory: { $in: userStoryIds } });

        const tasks = await Task.find({ userStory: { $in: userStoryIds } });
        const taskIds = tasks.map((task) => task._id);
        if (taskIds.length) scope.push({ task: { $in: taskIds } });
      }
    }
  }

  return { $or: scope };
};

export const canAccessMeeting = async (meeting, userId, role) => {
  if (!meeting) return false;
  if (idOf(meeting.createdBy) === userId.toString()) return true;

  const project = await getMeetingProject(meeting);
  return isProjectMember(project, userId, role);
};

export const isMeetingOwner = (meeting, userId) =>
  Boolean(meeting && userId) && idOf(meeting.createdBy) === userId.toString();
