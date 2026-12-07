import { describe, test, expect, jest, beforeEach } from "@jest/globals";

const USER = "64b7f0c2a1b2c3d4e5f60001";
const OTHER = "64b7f0c2a1b2c3d4e5f60002";
const MEETING = "64b7f0c2a1b2c3d4e5f60003";
const PROJECT = "64b7f0c2a1b2c3d4e5f60004";
const SPRINT = "64b7f0c2a1b2c3d4e5f60005";
const STORY = "64b7f0c2a1b2c3d4e5f60006";
const TASK = "64b7f0c2a1b2c3d4e5f60007";
const OTHER_PROJECT = "64b7f0c2a1b2c3d4e5f60008";
const OTHER_SPRINT = "64b7f0c2a1b2c3d4e5f60009";
const OTHER_STORY = "64b7f0c2a1b2c3d4e5f6000a";
const OTHER_TASK = "64b7f0c2a1b2c3d4e5f6000b";

const meetingFind = jest.fn();
const meetingFindById = jest.fn();
const meetingFindByIdAndUpdate = jest.fn();
const meetingFindByIdAndDelete = jest.fn();
const projectFind = jest.fn();
const projectFindById = jest.fn();
const sprintFind = jest.fn();
const sprintFindById = jest.fn();
const userStoryFind = jest.fn();
const userStoryFindById = jest.fn();
const taskFind = jest.fn();
const taskFindById = jest.fn();

const meetingSave = jest.fn();
const meetingCtor = jest.fn();

jest.unstable_mockModule("../../models/Meeting.js", () => {
  function Meeting(data) {
    meetingCtor(data);
    return { ...data, save: meetingSave };
  }
  Meeting.find = meetingFind;
  Meeting.findById = meetingFindById;
  Meeting.findByIdAndUpdate = meetingFindByIdAndUpdate;
  Meeting.findByIdAndDelete = meetingFindByIdAndDelete;
  return { default: Meeting };
});

jest.unstable_mockModule("../../models/Project.js", () => ({
  default: { find: projectFind, findById: projectFindById },
}));

jest.unstable_mockModule("../../models/Sprint.js", () => ({
  default: { find: sprintFind, findById: sprintFindById },
}));

jest.unstable_mockModule("../../models/userStory.js", () => ({
  UserStory: { find: userStoryFind, findById: userStoryFindById },
}));

jest.unstable_mockModule("../../models/Task.js", () => ({
  default: { find: taskFind, findById: taskFindById },
}));

const { default: meetingController } = await import(
  "../../controllers/meetingController.js"
);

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

const projectScope = () => {
  projectFind.mockResolvedValue([{ _id: PROJECT }]);
  sprintFind.mockResolvedValue([{ _id: SPRINT }]);
  userStoryFind.mockResolvedValue([{ _id: STORY }]);
  taskFind.mockResolvedValue([{ _id: TASK }]);
};

beforeEach(() => {
  jest.resetAllMocks();
  projectScope();
  meetingSave.mockResolvedValue(undefined);
});

// userStory -> sprint -> project chain, as resolved by utils/accessControl
const linkChain = ({ project, sprint = SPRINT, story = STORY }) => {
  userStoryFindById.mockResolvedValue({ _id: story, sprint });
  sprintFindById.mockResolvedValue({ _id: sprint, project });
}

describe("meetingController.createMeeting (project integrity)", () => {
  const memberProject = { _id: PROJECT, student: USER };
  const foreignProject = { _id: OTHER_PROJECT, student: OTHER };

  test("creates a meeting linked to the student's own project", async () => {
    linkChain({ project: PROJECT });
    projectFindById.mockResolvedValue(memberProject);

    const { statusCode, error } = await runController(
      meetingController.createMeeting,
      {
        auth: { userId: USER, role: "student" },
        body: { title: "t", agenda: "a", userStory: STORY },
      }
    );

    expect(error).toBeUndefined();
    expect(statusCode).toBe(201);
    expect(projectFindById).toHaveBeenCalledWith(PROJECT);
    expect(meetingCtor).toHaveBeenCalledWith(
      expect.objectContaining({ userStory: STORY, createdBy: USER })
    );
    expect(meetingSave).toHaveBeenCalled();
  });

  test("rejects a userStory belonging to another project", async () => {
    linkChain({ project: OTHER_PROJECT });
    projectFindById.mockResolvedValue(foreignProject);

    const { error } = await runController(meetingController.createMeeting, {
      auth: { userId: USER, role: "student" },
      body: { title: "t", agenda: "a", userStory: OTHER_STORY },
    });

    expect(error.statusCode).toBe(403);
    expect(meetingSave).not.toHaveBeenCalled();
  });

  test("rejects a task belonging to another project", async () => {
    taskFindById.mockResolvedValue({ _id: OTHER_TASK, userStory: OTHER_STORY });
    linkChain({ project: OTHER_PROJECT, story: OTHER_STORY });
    projectFindById.mockResolvedValue(foreignProject);

    const { error } = await runController(meetingController.createMeeting, {
      auth: { userId: USER, role: "student" },
      body: { title: "t", agenda: "a", task: OTHER_TASK },
    });

    expect(error.statusCode).toBe(403);
    expect(meetingSave).not.toHaveBeenCalled();
  });

  test("rejects a userStory and a task from two different projects", async () => {
    taskFindById.mockResolvedValue({ _id: OTHER_TASK, userStory: OTHER_STORY });
    userStoryFindById.mockImplementation((id) =>
      Promise.resolve(
        id === OTHER_STORY
          ? { _id: OTHER_STORY, sprint: OTHER_SPRINT }
          : { _id: STORY, sprint: SPRINT }
      )
    );
    sprintFindById.mockImplementation((id) =>
      Promise.resolve(
        id === OTHER_SPRINT
          ? { _id: OTHER_SPRINT, project: OTHER_PROJECT }
          : { _id: SPRINT, project: PROJECT }
      )
    );
    projectFindById.mockResolvedValue(memberProject);

    const { error } = await runController(meetingController.createMeeting, {
      auth: { userId: USER, role: "student" },
      body: { title: "t", agenda: "a", userStory: STORY, task: OTHER_TASK },
    });

    expect(error.statusCode).toBe(400);
    expect(error.message).toMatch(/same project/i);
    expect(meetingSave).not.toHaveBeenCalled();
  });

  test("rejects a userStory that is not linked to any project", async () => {
    userStoryFindById.mockResolvedValue(null);

    const { error } = await runController(meetingController.createMeeting, {
      auth: { userId: USER, role: "student" },
      body: { title: "t", agenda: "a", userStory: STORY },
    });

    expect(error.statusCode).toBe(400);
    expect(error.message).toMatch(/not linked to a project/i);
    expect(meetingSave).not.toHaveBeenCalled();
  });

  test("still creates a meeting without any project link", async () => {
    const { statusCode } = await runController(meetingController.createMeeting, {
      auth: { userId: USER, role: "student" },
      body: { title: "t", agenda: "a" },
    });

    expect(statusCode).toBe(201);
    expect(userStoryFindById).not.toHaveBeenCalled();
    expect(taskFindById).not.toHaveBeenCalled();
  });
});

describe("meetingController.getMeetings (SEC-01)", () => {
  test("scopes the list to the student's own meetings and project", async () => {
    meetingFind.mockResolvedValue([{ _id: MEETING }]);

    const { body } = await runController(meetingController.getMeetings, {
      auth: { userId: USER, role: "student" },
    });

    expect(projectFind).toHaveBeenCalledWith({ student: USER });
    expect(meetingFind).toHaveBeenCalledWith({
      $or: [
        { createdBy: USER },
        { userStory: { $in: [STORY] } },
        { task: { $in: [TASK] } },
      ],
    });
    expect(body).toEqual([{ _id: MEETING }]);
  });

  test("scopes the list to the supervisor's projects", async () => {
    await runController(meetingController.getMeetings, {
      auth: { userId: USER, role: "university_supervisor" },
    });

    expect(projectFind).toHaveBeenCalledWith({ universitySupervisor: USER });
    expect(meetingFind).toHaveBeenCalledTimes(1);
  });

  test("still returns the meetings the user created outside a project", async () => {
    projectFind.mockResolvedValue([]);

    await runController(meetingController.getMeetings, {
      auth: { userId: USER, role: "student" },
    });

    expect(meetingFind).toHaveBeenCalledWith({ $or: [{ createdBy: USER }] });
  });
});

describe("meetingController.getMeetingById (SEC-02)", () => {
  test("returns the meeting to its owner", async () => {
    meetingFindById.mockResolvedValue({ _id: MEETING, createdBy: USER });

    const { body, error } = await runController(meetingController.getMeetingById, {
      auth: { userId: USER, role: "student" },
      params: { id: MEETING },
    });

    expect(error).toBeUndefined();
    expect(body).toEqual({ _id: MEETING, createdBy: USER });
    expect(projectFindById).not.toHaveBeenCalled();
  });

  test("forbids reading a meeting of another user", async () => {
    meetingFindById.mockResolvedValue({
      _id: MEETING,
      createdBy: OTHER,
      userStory: STORY,
    });
    userStoryFindById.mockResolvedValue({ sprint: SPRINT });
    sprintFindById.mockResolvedValue({ project: PROJECT });
    projectFindById.mockResolvedValue({
      _id: PROJECT,
      student: OTHER,
      companySupervisor: OTHER,
      universitySupervisor: OTHER,
    });

    const { error } = await runController(meetingController.getMeetingById, {
      auth: { userId: USER, role: "student" },
      params: { id: MEETING },
    });

    expect(error.statusCode).toBe(403);
  });

  test("allows the supervisor of the meeting's project to read it", async () => {
    meetingFindById.mockResolvedValue({
      _id: MEETING,
      createdBy: OTHER,
      task: TASK,
    });
    taskFindById.mockResolvedValue({ userStory: STORY });
    userStoryFindById.mockResolvedValue({ sprint: SPRINT });
    sprintFindById.mockResolvedValue({ project: PROJECT });
    projectFindById.mockResolvedValue({
      _id: PROJECT,
      student: OTHER,
      companySupervisor: USER,
    });

    const { body, error } = await runController(meetingController.getMeetingById, {
      auth: { userId: USER, role: "company_supervisor" },
      params: { id: MEETING },
    });

    expect(error).toBeUndefined();
    expect(body._id).toBe(MEETING);
  });

  test("returns 404 for an unknown or malformed id", async () => {
    meetingFindById.mockResolvedValue(null);

    const unknown = await runController(meetingController.getMeetingById, {
      auth: { userId: USER, role: "student" },
      params: { id: MEETING },
    });
    expect(unknown.error.statusCode).toBe(404);

    const malformed = await runController(meetingController.getMeetingById, {
      auth: { userId: USER, role: "student" },
      params: { id: "not-an-object-id" },
    });
    expect(malformed.error.statusCode).toBe(404);
  });
});

describe("meetingController.updateMeeting (SEC-02)", () => {
  test("forbids updating another user's meeting", async () => {
    meetingFindById.mockResolvedValue({ _id: MEETING, createdBy: OTHER });

    const { error } = await runController(meetingController.updateMeeting, {
      auth: { userId: USER, role: "student" },
      params: { id: MEETING },
      body: { title: "hijacked" },
    });

    expect(error.statusCode).toBe(403);
    expect(meetingFindByIdAndUpdate).not.toHaveBeenCalled();
  });

  test("forbids moving an owned meeting to another project", async () => {
    meetingFindById.mockResolvedValue({ _id: MEETING, createdBy: USER });
    linkChain({ project: OTHER_PROJECT, story: OTHER_STORY });
    projectFindById.mockResolvedValue({ _id: OTHER_PROJECT, student: OTHER });

    const { error } = await runController(meetingController.updateMeeting, {
      auth: { userId: USER, role: "student" },
      params: { id: MEETING },
      body: { userStory: OTHER_STORY },
    });

    expect(error.statusCode).toBe(403);
    expect(meetingFindByIdAndUpdate).not.toHaveBeenCalled();
  });

  test("forbids moving an owned meeting to another project through its task", async () => {
    meetingFindById.mockResolvedValue({ _id: MEETING, createdBy: USER });
    taskFindById.mockResolvedValue({ _id: OTHER_TASK, userStory: OTHER_STORY });
    linkChain({ project: OTHER_PROJECT, story: OTHER_STORY });
    projectFindById.mockResolvedValue({ _id: OTHER_PROJECT, student: OTHER });

    const { error } = await runController(meetingController.updateMeeting, {
      auth: { userId: USER, role: "student" },
      params: { id: MEETING },
      body: { task: OTHER_TASK },
    });

    expect(error.statusCode).toBe(403);
    expect(meetingFindByIdAndUpdate).not.toHaveBeenCalled();
  });

  test("rejects a new userStory inconsistent with the existing task", async () => {
    meetingFindById.mockResolvedValue({
      _id: MEETING,
      createdBy: USER,
      task: OTHER_TASK,
    });
    taskFindById.mockResolvedValue({ _id: OTHER_TASK, userStory: OTHER_STORY });
    userStoryFindById.mockImplementation((id) =>
      Promise.resolve(
        id === OTHER_STORY
          ? { _id: OTHER_STORY, sprint: OTHER_SPRINT }
          : { _id: STORY, sprint: SPRINT }
      )
    );
    sprintFindById.mockImplementation((id) =>
      Promise.resolve(
        id === OTHER_SPRINT
          ? { _id: OTHER_SPRINT, project: OTHER_PROJECT }
          : { _id: SPRINT, project: PROJECT }
      )
    );
    projectFindById.mockResolvedValue({ _id: PROJECT, student: USER });

    const { error } = await runController(meetingController.updateMeeting, {
      auth: { userId: USER, role: "student" },
      params: { id: MEETING },
      body: { userStory: STORY },
    });

    expect(error.statusCode).toBe(400);
    expect(error.message).toMatch(/same project/i);
    expect(meetingFindByIdAndUpdate).not.toHaveBeenCalled();
  });

  test("allows moving an owned meeting to another userStory of the same project", async () => {
    meetingFindById.mockResolvedValue({ _id: MEETING, createdBy: USER });
    linkChain({ project: PROJECT });
    projectFindById.mockResolvedValue({ _id: PROJECT, student: USER });
    meetingFindByIdAndUpdate.mockResolvedValue({ _id: MEETING, userStory: STORY });

    const { error, body } = await runController(meetingController.updateMeeting, {
      auth: { userId: USER, role: "student" },
      params: { id: MEETING },
      body: { userStory: STORY },
    });

    expect(error).toBeUndefined();
    expect(meetingFindByIdAndUpdate).toHaveBeenCalledWith(
      MEETING,
      { userStory: STORY },
      { new: true, runValidators: true }
    );
    expect(body.userStory).toBe(STORY);
  });

  test("updates an owned meeting and drops protected fields", async () => {
    meetingFindById.mockResolvedValue({ _id: MEETING, createdBy: USER });
    meetingFindByIdAndUpdate.mockResolvedValue({ _id: MEETING, title: "new" });

    const { body, error } = await runController(meetingController.updateMeeting, {
      auth: { userId: USER, role: "student" },
      params: { id: MEETING },
      body: {
        title: "new",
        agenda: "agenda",
        createdBy: OTHER,
        validatedBy: OTHER,
        isValidated: true,
      },
    });

    expect(error).toBeUndefined();
    expect(meetingFindByIdAndUpdate).toHaveBeenCalledWith(
      MEETING,
      { title: "new", agenda: "agenda" },
      { new: true, runValidators: true }
    );
    expect(body).toEqual({ _id: MEETING, title: "new" });
  });
});

describe("meetingController.deleteMeeting (SEC-02)", () => {
  test("forbids deleting another user's meeting", async () => {
    meetingFindById.mockResolvedValue({ _id: MEETING, createdBy: OTHER });

    const { error } = await runController(meetingController.deleteMeeting, {
      auth: { userId: USER, role: "student" },
      params: { id: MEETING },
    });

    expect(error.statusCode).toBe(403);
    expect(meetingFindByIdAndDelete).not.toHaveBeenCalled();
  });

  test("deletes an owned meeting", async () => {
    meetingFindById.mockResolvedValue({ _id: MEETING, createdBy: USER });
    meetingFindByIdAndDelete.mockResolvedValue({ _id: MEETING });

    const { body, error } = await runController(meetingController.deleteMeeting, {
      auth: { userId: USER, role: "student" },
      params: { id: MEETING },
    });

    expect(error).toBeUndefined();
    expect(meetingFindByIdAndDelete).toHaveBeenCalledWith(MEETING);
    expect(body).toEqual({ message: "Meeting deleted successfully" });
  });
});
