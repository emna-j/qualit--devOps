import { describe, test, expect, jest, beforeEach } from "@jest/globals";

const USER = "64b7f0c2a1b2c3d4e5f60001";
const OTHER = "64b7f0c2a1b2c3d4e5f60002";
const MEETING = "64b7f0c2a1b2c3d4e5f60003";
const PROJECT = "64b7f0c2a1b2c3d4e5f60004";
const OTHER_PROJECT = "64b7f0c2a1b2c3d4e5f60005";
const SPRINT = "64b7f0c2a1b2c3d4e5f60006";
const STORY = "64b7f0c2a1b2c3d4e5f60007";
const TASK = "64b7f0c2a1b2c3d4e5f60008";

const taskFindById = jest.fn();
const meetingFindById = jest.fn();
const validationCreate = jest.fn();
const validationFind = jest.fn();
const projectFindById = jest.fn();
const sprintFindById = jest.fn();
const userStoryFindById = jest.fn();

// Mimics a Mongoose query: both awaitable and chainable with populate()
const query = (value) => {
  const q = {
    populate: () => q,
    select: () => q,
    then: (resolve, reject) => Promise.resolve(value).then(resolve, reject),
  };
  return q;
};

jest.unstable_mockModule("../../models/Task.js", () => ({
  default: { findById: taskFindById },
}));

jest.unstable_mockModule("../../models/Meeting.js", () => ({
  default: { findById: meetingFindById },
}));

jest.unstable_mockModule("../../models/TaskValidation.js", () => ({
  default: { create: validationCreate, find: validationFind },
}));

jest.unstable_mockModule("../../models/Project.js", () => ({
  default: { findById: projectFindById },
}));

jest.unstable_mockModule("../../models/Sprint.js", () => ({
  default: { findById: sprintFindById },
}));

jest.unstable_mockModule("../../models/userStory.js", () => ({
  UserStory: { findById: userStoryFindById },
}));

const { createTaskValidation, getTaskValidations, validateMeeting } =
  await import("../../controllers/ValidationController.js");

const runController = (handler, { auth, params = {}, body = {} } = {}) =>
  new Promise((resolve) => {
    let statusCode = 200;
    const res = {
      status: jest.fn((code) => {
        statusCode = code;
        return res;
      }),
      json: jest.fn((payload) => resolve({ statusCode, body: payload })),
    };

    handler({ auth, params, body }, res, (error) =>
      resolve({ statusCode, error })
    );
  });

// task -> userStory -> sprint -> project, as populated by the controller
const populatedTask = (project) => ({
  _id: TASK,
  status: "Done",
  userStory: { sprint: { project } },
});

const meetingProjectChain = (project) => {
  userStoryFindById.mockResolvedValue({ sprint: SPRINT });
  sprintFindById.mockResolvedValue({ project: PROJECT });
  projectFindById.mockResolvedValue(project);
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe("createTaskValidation (SEC-03)", () => {
  const supervisorAuth = { userId: USER, role: "university_supervisor" };
  const ownProject = {
    _id: PROJECT,
    universitySupervisor: USER,
    companySupervisor: OTHER,
  };

  test("rejects a meeting that belongs to another project", async () => {
    taskFindById.mockReturnValue(query(populatedTask(ownProject)));
    meetingFindById.mockResolvedValue({ _id: MEETING, userStory: STORY });
    meetingProjectChain({ _id: OTHER_PROJECT });

    const { error } = await runController(createTaskValidation, {
      auth: supervisorAuth,
      body: { taskId: TASK, meetingId: MEETING, decision: "VALIDATED" },
    });

    expect(error.statusCode).toBe(400);
    expect(error.message).toMatch(/same project/i);
    expect(validationCreate).not.toHaveBeenCalled();
  });

  test("rejects an unknown meeting with 404", async () => {
    taskFindById.mockReturnValue(query(populatedTask(ownProject)));
    meetingFindById.mockResolvedValue(null);

    const { error } = await runController(createTaskValidation, {
      auth: supervisorAuth,
      body: { taskId: TASK, meetingId: MEETING, decision: "VALIDATED" },
    });

    expect(error.statusCode).toBe(404);
    expect(validationCreate).not.toHaveBeenCalled();
  });

  test("rejects a malformed meeting id with 404 without hitting the database", async () => {
    taskFindById.mockReturnValue(query(populatedTask(ownProject)));

    const { error } = await runController(createTaskValidation, {
      auth: supervisorAuth,
      body: { taskId: TASK, meetingId: "not-an-id", decision: "VALIDATED" },
    });

    expect(error.statusCode).toBe(404);
    expect(meetingFindById).not.toHaveBeenCalled();
  });

  test("rejects a meeting that is not linked to any project", async () => {
    taskFindById.mockReturnValue(query(populatedTask(ownProject)));
    meetingFindById.mockResolvedValue({ _id: MEETING });

    const { error } = await runController(createTaskValidation, {
      auth: supervisorAuth,
      body: { taskId: TASK, meetingId: MEETING, decision: "VALIDATED" },
    });

    expect(error.statusCode).toBe(400);
    expect(error.message).toMatch(/not linked to a project/i);
  });

  test("accepts a meeting of the same project", async () => {
    taskFindById.mockReturnValue(query(populatedTask(ownProject)));
    meetingFindById.mockResolvedValue({ _id: MEETING, userStory: STORY });
    meetingProjectChain({ _id: PROJECT });
    validationCreate.mockResolvedValue({ _id: "validation1" });

    const { statusCode, error } = await runController(createTaskValidation, {
      auth: supervisorAuth,
      body: { taskId: TASK, meetingId: MEETING, decision: "VALIDATED" },
    });

    expect(error).toBeUndefined();
    expect(statusCode).toBe(201);
    expect(validationCreate).toHaveBeenCalledWith(
      expect.objectContaining({ meeting: MEETING, decision: "VALIDATED" })
    );
  });
});

describe("getTaskValidations (SEC-04)", () => {
  const taskWithProject = (project) => populatedTask(project);

  test("forbids a supervisor who is not a member of the task's project", async () => {
    taskFindById.mockReturnValue(
      query(
        taskWithProject({
          _id: PROJECT,
          universitySupervisor: OTHER,
          companySupervisor: OTHER,
        })
      )
    );

    const { error } = await runController(getTaskValidations, {
      auth: { userId: USER, role: "university_supervisor" },
      params: { taskId: TASK },
    });

    expect(error.statusCode).toBe(403);
    expect(validationFind).not.toHaveBeenCalled();
  });

  test("forbids a non-member from reading the validations", async () => {
    taskFindById.mockReturnValue(
      query(taskWithProject({ _id: PROJECT, student: OTHER }))
    );

    const { error } = await runController(getTaskValidations, {
      auth: { userId: USER, role: "student" },
      params: { taskId: TASK },
    });

    expect(error.statusCode).toBe(403);
    expect(validationFind).not.toHaveBeenCalled();
  });

  test("returns the validations to a supervisor of the project", async () => {
    taskFindById.mockReturnValue(
      query(taskWithProject({ _id: PROJECT, universitySupervisor: USER }))
    );
    validationFind.mockReturnValue(query([{ _id: "validation1" }]));

    const { statusCode, body, error } = await runController(getTaskValidations, {
      auth: { userId: USER, role: "university_supervisor" },
      params: { taskId: TASK },
    });

    expect(error).toBeUndefined();
    expect(statusCode).toBe(200);
    expect(body.results).toBe(1);
  });

  test("returns 404 for an unknown task", async () => {
    taskFindById.mockReturnValue(query(null));

    const { error } = await runController(getTaskValidations, {
      auth: { userId: USER, role: "university_supervisor" },
      params: { taskId: TASK },
    });

    expect(error.statusCode).toBe(404);
  });
});

describe("validateMeeting (SEC-07)", () => {
  test("derives the project from the meeting's task instead of meeting.project", async () => {
    const meeting = {
      _id: MEETING,
      task: TASK,
      save: jest.fn().mockResolvedValue(undefined),
    };
    meetingFindById.mockResolvedValue(meeting);
    taskFindById.mockReturnValue(query({ _id: TASK, userStory: STORY }));
    userStoryFindById.mockResolvedValue({ sprint: SPRINT });
    sprintFindById.mockResolvedValue({ project: PROJECT });
    projectFindById.mockResolvedValue({
      _id: PROJECT,
      universitySupervisor: USER,
    });

    const { statusCode, body, error } = await runController(validateMeeting, {
      auth: { userId: USER, role: "university_supervisor" },
      params: { id: MEETING },
      body: { validationComment: "ok" },
    });

    expect(error).toBeUndefined();
    expect(statusCode).toBe(200);
    expect(meeting.validatedBy).toBe(USER);
    expect(meeting.save).toHaveBeenCalled();
    expect(body.data._id).toBe(MEETING);
  });

  test("derives the project from the meeting's userStory", async () => {
    const meeting = {
      _id: MEETING,
      userStory: STORY,
      save: jest.fn().mockResolvedValue(undefined),
    };
    meetingFindById.mockResolvedValue(meeting);
    userStoryFindById.mockResolvedValue({ sprint: SPRINT });
    sprintFindById.mockResolvedValue({ project: PROJECT });
    projectFindById.mockResolvedValue({
      _id: PROJECT,
      universitySupervisor: USER,
    });

    const { error } = await runController(validateMeeting, {
      auth: { userId: USER, role: "university_supervisor" },
      params: { id: MEETING },
    });

    expect(error).toBeUndefined();
    expect(projectFindById).toHaveBeenCalledWith(PROJECT);
    expect(taskFindById).not.toHaveBeenCalled();
  });

  test("marks the meeting as validated and stores the comment", async () => {
    const meeting = {
      _id: MEETING,
      userStory: STORY,
      save: jest.fn().mockResolvedValue(undefined),
    };
    meetingFindById.mockResolvedValue(meeting);
    userStoryFindById.mockResolvedValue({ sprint: SPRINT });
    sprintFindById.mockResolvedValue({ project: PROJECT });
    projectFindById.mockResolvedValue({
      _id: PROJECT,
      universitySupervisor: USER,
    });

    const { statusCode, error } = await runController(validateMeeting, {
      auth: { userId: USER, role: "university_supervisor" },
      params: { id: MEETING },
      body: { validationComment: "Réunion productive" },
    });

    expect(error).toBeUndefined();
    expect(statusCode).toBe(200);
    expect(meeting.isValidated).toBe(true);
    expect(meeting.validationComment).toBe("Réunion productive");
    expect(meeting.save).toHaveBeenCalled();
  });

  test("validates a meeting without a comment and keeps isValidated true", async () => {
    const meeting = {
      _id: MEETING,
      userStory: STORY,
      validationComment: "ancien commentaire",
      save: jest.fn().mockResolvedValue(undefined),
    };
    meetingFindById.mockResolvedValue(meeting);
    userStoryFindById.mockResolvedValue({ sprint: SPRINT });
    sprintFindById.mockResolvedValue({ project: PROJECT });
    projectFindById.mockResolvedValue({
      _id: PROJECT,
      universitySupervisor: USER,
    });

    const { error } = await runController(validateMeeting, {
      auth: { userId: USER, role: "university_supervisor" },
      params: { id: MEETING },
    });

    expect(error).toBeUndefined();
    expect(meeting.isValidated).toBe(true);
    expect(meeting.validationComment).toBe("ancien commentaire");
  });

  test("forbids a university supervisor of another project", async () => {
    meetingFindById.mockResolvedValue({
      _id: MEETING,
      userStory: STORY,
      save: jest.fn(),
    });
    userStoryFindById.mockResolvedValue({ sprint: SPRINT });
    sprintFindById.mockResolvedValue({ project: PROJECT });
    projectFindById.mockResolvedValue({
      _id: PROJECT,
      universitySupervisor: OTHER,
    });

    const { error } = await runController(validateMeeting, {
      auth: { userId: USER, role: "university_supervisor" },
      params: { id: MEETING },
    });

    expect(error.statusCode).toBe(403);
  });

  test("returns 400 when the meeting is not linked to a project", async () => {
    const meeting = { _id: MEETING, save: jest.fn() };
    meetingFindById.mockResolvedValue(meeting);

    const { error } = await runController(validateMeeting, {
      auth: { userId: USER, role: "university_supervisor" },
      params: { id: MEETING },
    });

    expect(error.statusCode).toBe(400);
    expect(error.message).toMatch(/not linked to a project/i);
    expect(meeting.save).not.toHaveBeenCalled();
  });
});
