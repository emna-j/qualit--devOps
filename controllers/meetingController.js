import mongoose from "mongoose";
import Meeting from "../models/Meeting.js";
import AppError from "../utils/appError.js";
import {
  buildMeetingScopeFilter,
  canAccessMeeting,
  canAccessProject,
  getTaskProjectId,
  getUserStoryProjectId,
  isMeetingOwner,
} from "../utils/accessControl.js";

// Fields a client is allowed to change on a meeting
const UPDATABLE_FIELDS = [
  "title",
  "agenda",
  "datePlanned",
  "dateCompleted",
  "userStory",
  "task",
  "reportVersion",
];

const findMeetingById = async (id) => {
  if (!mongoose.isValidObjectId(id)) return null;
  return Meeting.findById(id);
};

// Checks that the userStory/task a meeting is linked to belong to one single
// project the caller has access to. Returns an AppError when they do not.
const validateMeetingLinks = async ({ userStory, task }, auth) => {
  let userStoryProjectId = null;
  if (userStory) {
    userStoryProjectId = await getUserStoryProjectId(userStory);
    if (!userStoryProjectId) {
      return new AppError("Meeting userStory is not linked to a project", 400);
    }
  }

  let taskProjectId = null;
  if (task) {
    taskProjectId = await getTaskProjectId(task);
    if (!taskProjectId) {
      return new AppError("Meeting task is not linked to a project", 400);
    }
  }

  if (userStoryProjectId && taskProjectId && userStoryProjectId !== taskProjectId) {
    return new AppError(
      "Meeting userStory and task must belong to the same project",
      400
    );
  }

  const projectId = userStoryProjectId || taskProjectId;
  if (!projectId) return null;

  if (!(await canAccessProject(projectId, auth.userId, auth.role))) {
    return new AppError(
      "You are not allowed to link this meeting to this project",
      403
    );
  }

  return null;
};

const meetingController = {
  createMeeting: async (req, res, next) => {
    const { title, agenda, datePlanned, userStory, task, reportVersion } = req.body;

    // The meeting cannot be linked to a project the creator has no access to
    const linkError = await validateMeetingLinks({ userStory, task }, req.auth);
    if (linkError) return next(linkError);

    const meeting = new Meeting({
      title,
      agenda,
      datePlanned,
      userStory,
      task,
      reportVersion,
      createdBy: req.auth.userId
    });
    await meeting.save();
    res.status(201).json(meeting);
  },

  getMeetings: async (req, res) => {
    // Only the meetings the authenticated user is allowed to see
    const filter = await buildMeetingScopeFilter(req.auth.userId, req.auth.role);
    const meetings = await Meeting.find(filter);
    res.json(meetings);
  },

  getMeetingById: async (req, res, next) => {
    const meeting = await findMeetingById(req.params.id);
    if (!meeting) return next(new AppError("Meeting not found", 404));

    const allowed = await canAccessMeeting(meeting, req.auth.userId, req.auth.role);
    if (!allowed) {
      return next(new AppError("You are not allowed to access this meeting", 403));
    }

    res.json(meeting);
  },

  updateMeeting: async (req, res, next) => {
    const meeting = await findMeetingById(req.params.id);
    if (!meeting) return next(new AppError("Meeting not found", 404));

    // Only the meeting owner can modify it
    if (!isMeetingOwner(meeting, req.auth.userId)) {
      return next(new AppError("You are not allowed to update this meeting", 403));
    }

    const updates = Object.fromEntries(
      Object.entries(req.body || {}).filter(([field]) =>
        UPDATABLE_FIELDS.includes(field)
      )
    );

    // Moving a meeting to another project is only allowed towards a project the
    // owner has access to, and its links must stay consistent
    if (updates.userStory !== undefined || updates.task !== undefined) {
      const linkError = await validateMeetingLinks(
        {
          userStory:
            updates.userStory !== undefined ? updates.userStory : meeting.userStory,
          task: updates.task !== undefined ? updates.task : meeting.task,
        },
        req.auth
      );
      if (linkError) return next(linkError);
    }

    const updatedMeeting = await Meeting.findByIdAndUpdate(meeting._id, updates, {
      new: true,
      runValidators: true,
    });

    res.json(updatedMeeting);
  },

  deleteMeeting: async (req, res, next) => {
    const meeting = await findMeetingById(req.params.id);
    if (!meeting) return next(new AppError("Meeting not found", 404));

    // Only the meeting owner can delete it
    if (!isMeetingOwner(meeting, req.auth.userId)) {
      return next(new AppError("You are not allowed to delete this meeting", 403));
    }

    await Meeting.findByIdAndDelete(meeting._id);
    res.json({ message: "Meeting deleted successfully" });
  }
  
};

export default meetingController;
