import { test } from "node:test";
import assert from "node:assert/strict";
import { mock } from "node:test";
import Task from "../models/Task.js";
import { updateTask, getTaskById, getTaskHistory, getAllTasks, getAllTasksBySprint, createTask, deleteTask, changeTaskStatus } from "../controllers/task.js";
import Project from "../models/Project.js";
import Sprint from "../models/Sprint.js";
import { UserStory } from "../models/userStory.js";
import { validate } from "../middlewares/validate.js";
import { updateTaskSchema } from "../validations/taskValidation.js";
import { isStudent } from "../middlewares/auth.js";
import AppError from "../utils/appError.js";

// Helper functions for test responses
function makeRes() {
  const res = {
    _status: null,
    _json: null,
    status(code) {
      this._status = code;
      return this;
    },
    json(payload) {
      this._json = payload;
      return this;
    },
  };
  return res;
}

function makeNext() {
  const next = function (err) {
    next._calledWith = err;
  };
  next._calledWith = null;
  return next;
}

// Create a task mock object
function makeMockTask(overrides = {}) {
  return {
    _id: overrides._id || "task-1",
    title: overrides.title || "Original Title",
    description: overrides.description || "Original Description",
    status: overrides.status || "ToDo",
    userStory: overrides.userStory || "story-1",
    assignedTo: overrides.assignedTo || "student-1",
    estimatedHours: overrides.estimatedHours || 5,
    actualHours: overrides.actualHours || 2,
    history: overrides.history || [],
    // Minimal save that just returns (no async, no promise)
    save: function () {
      return { saved: true };
    },
    // Minimal populate that returns this (no-op for tests)
    populate: async function () {
      return this;
    },
  };
}

// Robust async completion waiter.
// catchAsync does NOT return the inner promise, so await updateTask(...) resolves
// immediately. We poll until res._status or next._calledWith is set, using
// multiple process.nextTick waits instead of relying on a single tick.
async function waitForCompletion(res, next, maxIterations = 20) {
  for (let i = 0; i < maxIterations; i++) {
    if (res._status !== null || next._calledWith !== null) {
      return;
    }
    await new Promise(process.nextTick);
  }
}


// Helper: creates a chainable, awaitable query object for mocking Mongoose queries.
// Mongoose queries support .populate() and .sort() chaining, and are thenable.
function makeChainableQuery(result) {
  const query = {};
  query.populate = function () { return query; };
  query.sort = function () { return query; };
  query.then = function (resolve, reject) {
    return Promise.resolve(result).then(resolve, reject);
  };
  return query;
}

test.beforeEach(() => {
  process.env.JWT_SECRET = "test-secret-12345";
});

test.afterEach(() => {
  mock.restoreAll();
  delete process.env.JWT_SECRET;
});

/* ---------------------------------------------------------
   Zod schema stripping tests (using real schema)
   --------------------------------------------------------- */

test.describe("updateTaskSchema stripping", () => {
  test("strips forbidden field assignedTo", () => {
    const result = updateTaskSchema.parse({
      title: "New Title",
      assignedTo: "other-id",
    });
    assert.equal(result.title, "New Title");
    assert.ok(!("assignedTo" in result), "assignedTo should be stripped");
  });

  test("strips forbidden field userStory", () => {
    const result = updateTaskSchema.parse({
      title: "New Title",
      userStory: "other-story",
    });
    assert.equal(result.title, "New Title");
    assert.ok(!("userStory" in result), "userStory should be stripped");
  });

  test("strips forbidden field _id", () => {
    const result = updateTaskSchema.parse({
      title: "New Title",
      _id: "fake-id",
    });
    assert.equal(result.title, "New Title");
    assert.ok(!("_id" in result), "_id should be stripped");
  });

  test("allows authorized fields: title, description, status, estimatedHours, actualHours, comment", () => {
    const result = updateTaskSchema.parse({
      title: "New Title",
      description: "New Description here",
      status: "Done",
      estimatedHours: 10,
      actualHours: 3,
      comment: "some comment",
    });
    assert.equal(result.title, "New Title");
    assert.equal(result.description, "New Description here");
    assert.equal(result.status, "Done");
    assert.equal(result.estimatedHours, 10);
    assert.equal(result.actualHours, 3);
    assert.equal(result.comment, "some comment");
  });
});

/* ---------------------------------------------------------
   Real validate middleware tests (using real middleware)
   --------------------------------------------------------- */

test.describe("validate middleware (real)", () => {
  test("validate(updateTaskSchema) replaces req.body and strips forbidden fields", async () => {
    const req = {
      body: {
        title: "Updated",
        assignedTo: "other-id",
        userStory: "other-story",
        _id: "fake-id",
      },
    };
    const res = makeRes();
    const next = makeNext();

    const middleware = validate(updateTaskSchema, "body");
    await middleware(req, res, next);

    // Verify req.body was replaced with parsed data
    assert.deepEqual(
      req.body,
      { title: "Updated" },
      "req.body should be replaced with parsed data containing only authorized fields"
    );
    // Verify forbidden fields are stripped
    assert.ok(!("assignedTo" in req.body), "assignedTo should be stripped by validate");
    assert.ok(!("userStory" in req.body), "userStory should be stripped by validate");
    assert.ok(!("_id" in req.body), "_id should be stripped by validate");
    // Verify next was called without error (undefined = no error passed)
    assert.equal(next._calledWith, undefined, "next should be called without error (undefined)");
  });

  test("validate(updateTaskSchema) passes through authorized fields", async () => {
    const req = {
      body: {
        title: "New Title",
        description: "New Description here",
        status: "Done",
        estimatedHours: 10,
        actualHours: 3,
        comment: "some comment",
      },
    };
    const res = makeRes();
    const next = makeNext();

    const middleware = validate(updateTaskSchema, "body");
    await middleware(req, res, next);

    assert.deepEqual(
      req.body,
      {
        title: "New Title",
        description: "New Description here",
        status: "Done",
        estimatedHours: 10,
        actualHours: 3,
        comment: "some comment",
      },
      "req.body should preserve all authorized fields after validation"
    );
    assert.equal(next._calledWith, undefined, "next should be called without error (undefined)");
  });
});

/* ---------------------------------------------------------
   updateTask controller tests
   --------------------------------------------------------- */

test.describe("updateTask", () => {
  test("student can modify authorized fields (title, description, estimatedHours, actualHours) without status change", async () => {
    const task = makeMockTask({
      _id: "task-1",
      assignedTo: "student-1",
      title: "Original Title",
      description: "Original Description",
    });

    const req = {
      params: { id_task: "task-1" },
      auth: { userId: "student-1", role: "student" },
      body: {
        title: "New Title",
        description: "New Description here",
        estimatedHours: 10,
        actualHours: 3,
      },
    };
    const res = makeRes();
    const next = makeNext();

    mock.method(Task, "findById", async (id) => {
      assert.equal(id, "task-1");
      return task;
    });

    await updateTask(req, res, next);
    await waitForCompletion(res, next);

    assert.equal(res._status, 200, "should return 200");
    assert.ok(res._json, "should have json response");
    assert.equal(res._json.status, "success");

    // Verify title and description were updated (Object.assign modifies in place)
    assert.equal(task.title, "New Title", "title should be updated");
    assert.equal(task.description, "New Description here", "description should be updated");

    // Verify status remained ToDo (no status sent, so no change)
    assert.equal(task.status, "ToDo", "status should remain ToDo");

    // Verify estimatedHours and actualHours were updated
    assert.equal(task.estimatedHours, 10, "estimatedHours should be updated");
    assert.equal(task.actualHours, 3, "actualHours should be updated");

    // Verify history was NOT modified (no status change -> no history push)
    assert.equal(task.history.length, 0, "history should not be modified when status not changed");
  });

  test("student cannot modify a task assigned to another student (403)", async () => {
    const task = makeMockTask({
      _id: "task-1",
      assignedTo: "other-student-2",
    });
    const req = {
      params: { id_task: "task-1" },
      auth: { userId: "student-1", role: "student" },
      body: { title: "Hack" },
    };
    const res = makeRes();
    const next = makeNext();

    mock.method(Task, "findById", async (id) => {
      assert.equal(id, "task-1");
      return task;
    });

    await updateTask(req, res, next);
    await waitForCompletion(res, next);

    assert.ok(next._calledWith instanceof AppError, "next should be called with AppError");
    assert.equal(next._calledWith.statusCode, 403, "should return 403");
    assert.equal(next._calledWith.message, "You are not authorized to update this task");
  });

  test("supervisor cannot use the updateTask route (real isStudent middleware 403)", async () => {
    // NOTE: This tests the isStudent middleware in isolation.
    // It does NOT test the Express route wiring (i.e., that isStudent is actually
    // applied before updateTask on PATCH /tasks/:id_task). The route wiring
    // is verified by manual inspection of routes/task.js.
    const req = {
      params: { id_task: "task-1" },
      auth: { userId: "sup-1", role: "university_supervisor" },
      body: { title: "Should fail" },
    };
    const res = makeRes();
    const next = makeNext();

    await isStudent(req, res, next);

    assert.ok(next._calledWith instanceof AppError, "next should be called with AppError");
    assert.equal(next._calledWith.statusCode, 403, "should return 403 for non-student");
    assert.equal(
      next._calledWith.message,
      "Access forbidden: Students only!"
    );
  });

  test("forbidden fields (assignedTo, userStory, _id) are not modified in DB after validate stripping", async () => {
    // Setup: task assigned to student-1 with original title
    const task = makeMockTask({
      _id: "task-1",
      assignedTo: "student-1",
      title: "Original Title",
    });

    // Simulate what happens when validate middleware runs first:
    // Zod strips forbidden fields, leaving only authorized ones
    const parsedBody = updateTaskSchema.parse({
      title: "Updated",
      assignedTo: "other-id",
      userStory: "other-story",
      _id: "fake",
    });
    // parsedBody is { title: "Updated" } -- assignedTo, userStory, _id stripped

    const req = {
      params: { id_task: "task-1" },
      auth: { userId: "student-1", role: "student" },
      body: parsedBody, // stripped body
    };
    const res = makeRes();
    const next = makeNext();

    mock.method(Task, "findById", async (id) => {
      assert.equal(id, "task-1");
      return task;
    });

    await updateTask(req, res, next);
    await waitForCompletion(res, next);

    assert.equal(res._status, 200, "should return 200");
    // Title should be updated to "Updated" (only authorized field)
    assert.equal(task.title, "Updated", "title should be updated even though forbidden fields were in original body");
    // But assignedTo should STILL be "student-1" (not "other-id") because Zod stripped it before controller received body
    assert.equal(task.assignedTo, "student-1", "assignedTo should NOT have been modified -- Zod stripped it");
    // userStory should still be the original "story-1"
    assert.equal(
      task.userStory,
      "story-1",
      "userStory should remain as original since it was not in body"
    );
  });

  test("empty body should not crash and return success with unchanged task", async () => {
    const task = makeMockTask({
      _id: "task-1",
      assignedTo: "student-1",
      title: "Original Title",
      description: "Original Description",
    });
    const req = {
      params: { id_task: "task-1" },
      auth: { userId: "student-1", role: "student" },
      body: {},
    };
    const res = makeRes();
    const next = makeNext();

    mock.method(Task, "findById", async (id) => {
      assert.equal(id, "task-1");
      return task;
    });

    await updateTask(req, res, next);
    await waitForCompletion(res, next);

    assert.equal(res._status, 200, "empty body should return 200");
    assert.ok(res._json, "should have json response");
    // Task should remain unchanged since Object.assign with {} copies nothing
    assert.equal(task.title, "Original Title", "title should remain unchanged");
    assert.equal(task.description, "Original Description", "description should remain unchanged");
    assert.equal(task.status, "ToDo", "status should remain ToDo");
  });

  test("status change adds correct entry to history with changedBy, changedAt and comment", async () => {
    const task = makeMockTask({
      _id: "task-1",
      assignedTo: "student-1",
      status: "ToDo",
      history: [],
    });
    const req = {
      params: { id_task: "task-1" },
      auth: { userId: "student-1", role: "student" },
      body: {
        status: "Done",
        comment: "Task completed successfully",
      },
    };
    const res = makeRes();
    const next = makeNext();

    mock.method(Task, "findById", async (id) => {
      assert.equal(id, "task-1");
      return task;
    });

    await updateTask(req, res, next);
    await waitForCompletion(res, next);

    assert.equal(res._status, 200, "should return 200");
    // Status should be updated to "Done" via Object.assign
    assert.equal(task.status, "Done", "task status should be updated to Done");
    // History should have new entry
    assert.ok(
      task.history.length === 1,
      "history should have one entry. Actual length: " + task.history.length
    );
    const historyEntry = task.history[0];
    assert.equal(
      historyEntry.status,
      "Done",
      "history entry status should be Done"
    );
    assert.equal(
      historyEntry.changedBy,
      "student-1",
      "history entry changedBy should be student-1"
    );
    // changedAt should be a Date object (set by controller) or timestamp
    assert.ok(
      historyEntry.changedAt instanceof Date ||
        typeof historyEntry.changedAt === "number",
      "history entry changedAt should be a Date or timestamp: got " +
        typeof historyEntry.changedAt +
        " value: " +
        historyEntry.changedAt
    );
    assert.equal(
      historyEntry.comment,
      "Task completed successfully",
      "history entry comment should match provided comment"
    );
  });

  test("task without assignedTo returns controlled 403 (not unhandled TypeError)", async () => {
    // Create a task WITHOUT assignedTo property
    const task = {
      _id: "task-no-assigned",
      title: "Original",
      description: "Original Desc",
      status: "ToDo",
      userStory: "story-1",
      estimatedHours: 5,
      actualHours: 2,
      history: [],
      save: function () {
        return { saved: true };
      },
    };
    // assignedTo is intentionally absent

    const req = {
      params: { id_task: "task-no-assigned" },
      auth: { userId: "student-1", role: "student" },
      body: { title: "Update" },
    };
    const res = makeRes();
    const next = makeNext();

    mock.method(Task, "findById", async (id) => {
      assert.equal(id, "task-no-assigned");
      return task;
    });

    await updateTask(req, res, next);
    await waitForCompletion(res, next);

    // The controller now checks !task.assignedTo before calling .toString()
    // and returns a controlled 403 AppError instead of crashing with TypeError
    assert.ok(
      next._calledWith instanceof AppError,
      "next should be called with an AppError (controlled 403)"
    );
    assert.equal(
      next._calledWith.statusCode,
      403,
      "should return 403 for a task without assignedTo"
    );
    assert.equal(
      next._calledWith.message,
      "You are not authorized to update this task",
      "should return the authorization error message"
    );
    // No HTTP 200 response should have been sent
    assert.equal(
      res._status,
      null,
      "no success response should be sent"
    );
  });

  test("task with assignedTo=null also returns controlled 403", async () => {
    // Create a task with assignedTo explicitly set to null
    const task = {
      _id: "task-null-assigned",
      title: "Original",
      description: "Original Desc",
      status: "ToDo",
      userStory: "story-1",
      assignedTo: null,
      estimatedHours: 5,
      actualHours: 2,
      history: [],
      save: function () {
        return { saved: true };
      },
    };

    const req = {
      params: { id_task: "task-null-assigned" },
      auth: { userId: "student-1", role: "student" },
      body: { title: "Update" },
    };
    const res = makeRes();
    const next = makeNext();

    mock.method(Task, "findById", async (id) => {
      assert.equal(id, "task-null-assigned");
      return task;
    });

    await updateTask(req, res, next);
    await waitForCompletion(res, next);

    assert.ok(
      next._calledWith instanceof AppError,
      "next should be called with an AppError"
    );
    assert.equal(
      next._calledWith.statusCode,
      403,
      "should return 403 when assignedTo is null"
    );
    assert.equal(
      next._calledWith.message,
      "You are not authorized to update this task",
      "should return the authorization error message"
    );
  });
});

  /* ---------------------------------------------------------
   createTask controller tests
   --------------------------------------------------------- */

test.describe("createTask", () => {
  test("student cannot create a task on another student's User Story (403)", async () => {
    const ownerId = "student-1";
    const otherUserId = "student-2";
    const otherStoryId = "story-other";
    const otherSprintId = "sprint-other";
    const otherProjectId = "project-other";

    // Other student's story is under a project owned by otherUserId
    const otherStory = { _id: otherStoryId, sprint: otherSprintId };
    const otherSprint = { _id: otherSprintId, project: otherProjectId };
    const otherProject = { _id: otherProjectId, student: otherUserId, toString: () => otherUserId };

    mock.method(UserStory, "findById", async (id) => (id === otherStoryId ? otherStory : null));
    mock.method(Sprint, "findById", async (id) => (id === otherSprintId ? otherSprint : null));
    mock.method(Project, "findById", async (id) => (id === otherProjectId ? otherProject : null));
    mock.method(Task, "create", async () => {
      throw new Error("Task.create should not be called");
    });

    const req = {
      params: { id_userstory: otherStoryId },
      auth: { userId: ownerId, role: "student" },
      body: { title: "Task from other student", description: "desc" },
    };
    const res = makeRes();
    const next = makeNext();

    await createTask(req, res, next);
    await waitForCompletion(res, next);

    assert.ok(next._calledWith instanceof AppError, "next should be called with AppError");
    assert.equal(next._calledWith.statusCode, 403, "should return 403");
    assert.equal(next._calledWith.message, "You are not authorized to access this user story");
    assert.equal(res._status, null, "no success response should be sent");
  });
});

  /* ---------------------------------------------------------
   deleteTask controller tests
   --------------------------------------------------------- */

test.describe("deleteTask", () => {
  test("student cannot delete a task without assignedTo (403, no TypeError)", async () => {
    const task = {
      _id: "task-no-assigned",
      title: "Original",
      description: "Original Desc",
      status: "ToDo",
      userStory: "story-1",
      estimatedHours: 5,
      actualHours: 2,
      history: [],
      save: function () { return { saved: true }; },
    };
    // assignedTo is intentionally absent

    const req = {
      params: { id_task: "task-no-assigned" },
      auth: { userId: "student-1", role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    mock.method(Task, "findById", async (id) => task);

    await deleteTask(req, res, next);
    await waitForCompletion(res, next);

    assert.ok(next._calledWith instanceof AppError, "next should be called with AppError");
    assert.equal(next._calledWith.statusCode, 403, "should return 403 for task without assignedTo");
    assert.equal(next._calledWith.message, "You are not authorized to delete this task");
    assert.equal(res._status, null, "no success response should be sent");
  });

  test("student cannot delete a task with assignedTo=null (403, no TypeError)", async () => {
    const task = {
      _id: "task-null-assigned",
      title: "Original",
      description: "Original Desc",
      status: "ToDo",
      userStory: "story-1",
      assignedTo: null,
      estimatedHours: 5,
      actualHours: 2,
      history: [],
      save: function () { return { saved: true }; },
    };

    const req = {
      params: { id_task: "task-null-assigned" },
      auth: { userId: "student-1", role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    mock.method(Task, "findById", async (id) => task);

    await deleteTask(req, res, next);
    await waitForCompletion(res, next);

    assert.ok(next._calledWith instanceof AppError, "next should be called with AppError");
    assert.equal(next._calledWith.statusCode, 403, "should return 403 when assignedTo is null");
    assert.equal(next._calledWith.message, "You are not authorized to delete this task");
    assert.equal(res._status, null, "no success response should be sent");
  });
});

  /* ---------------------------------------------------------
   changeTaskStatus controller tests
   --------------------------------------------------------- */

test.describe("changeTaskStatus", () => {
  test("student cannot change status of a task with assignedTo=null (403)", async () => {
    const task = {
      _id: "task-null-assigned",
      title: "Original",
      description: "Original Desc",
      status: "ToDo",
      userStory: "story-1",
      assignedTo: null,
      estimatedHours: 5,
      actualHours: 2,
      history: [],
      save: function () { return { saved: true }; },
      populate: async function () { return this; },
    };

    const req = {
      params: { id_task: "task-null-assigned" },
      auth: { userId: "student-1", role: "student" },
      body: { status: "Done", comment: "Trying to change" },
    };
    const res = makeRes();
    const next = makeNext();

    mock.method(Task, "findById", async (id) => task);

    await changeTaskStatus(req, res, next);
    await waitForCompletion(res, next);

    assert.ok(next._calledWith instanceof AppError, "next should be called with AppError");
    assert.equal(next._calledWith.statusCode, 403, "should return 403 when assignedTo is null");
    assert.equal(next._calledWith.message, "You are not authorized to change this task status");
    assert.equal(res._status, null, "no success response should be sent");
  });
});

/* ---------------------------------------------------------
   getTaskById controller tests
   --------------------------------------------------------- */

test.describe("getTaskById", () => {
  test("owner (student) can read own task", async () => {
    const task = makeMockTask({
      _id: "task-1",
      assignedTo: "student-1",
      title: "My Task",
    });
    const req = {
      params: { id_task: "task-1" },
      auth: { userId: "student-1", role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    mock.method(Task, "findById", async (id) => {
      assert.equal(id, "task-1");
      return task;
    });

    await getTaskById(req, res, next);
    await waitForCompletion(res, next);

    assert.equal(next._calledWith, null, "next should not be called with error");
    assert.equal(res._status, 200, "should return 200");
    assert.ok(res._json, "should have json response");
    assert.equal(res._json.status, "success");
    assert.equal(res._json.data.task.title, "My Task");
  });

  test("student cannot read another student's task (403)", async () => {
    const task = makeMockTask({
      _id: "task-1",
      assignedTo: "other-student-2",
      title: "Secret Task",
    });
    const req = {
      params: { id_task: "task-1" },
      auth: { userId: "student-1", role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    mock.method(Task, "findById", async (id) => {
      assert.equal(id, "task-1");
      return task;
    });

    await getTaskById(req, res, next);
    await waitForCompletion(res, next);

    assert.ok(next._calledWith instanceof AppError, "next should be called with AppError");
    assert.equal(next._calledWith.statusCode, 403, "should return 403");
    assert.equal(next._calledWith.message, "You are not authorized to view this task");
    assert.equal(res._status, null, "no success response should be sent");
  });

  test("task not found returns 404", async () => {
    const req = {
      params: { id_task: "nonexistent" },
      auth: { userId: "student-1", role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    mock.method(Task, "findById", async (id) => null);

    await getTaskById(req, res, next);
    await waitForCompletion(res, next);

    assert.ok(next._calledWith instanceof AppError, "next should be called with AppError");
    assert.equal(next._calledWith.statusCode, 404, "should return 404");
    assert.equal(next._calledWith.message, "Task not found");
  });

  test("task with assignedTo=null returns controlled 403 for student", async () => {
    const task = {
      _id: "task-null-assigned",
      title: "Original",
      description: "Original Desc",
      status: "ToDo",
      userStory: "story-1",
      assignedTo: null,
      estimatedHours: 5,
      actualHours: 2,
      history: [],
      save: function () { return { saved: true }; },
      populate: async function () { return this; },
    };
    const req = {
      params: { id_task: "task-null-assigned" },
      auth: { userId: "student-1", role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    mock.method(Task, "findById", async (id) => task);

    await getTaskById(req, res, next);
    await waitForCompletion(res, next);

    assert.ok(next._calledWith instanceof AppError, "next should be called with AppError");
    assert.equal(next._calledWith.statusCode, 403, "should return 403 for null assignedTo");
    assert.equal(next._calledWith.message, "You are not authorized to view this task");
  });

  test("task without assignedTo returns controlled 403 for student", async () => {
    const task = {
      _id: "task-no-assigned",
      title: "Original",
      description: "Original Desc",
      status: "ToDo",
      userStory: "story-1",
      estimatedHours: 5,
      actualHours: 2,
      history: [],
      save: function () { return { saved: true }; },
      populate: async function () { return this; },
    };
    // assignedTo is intentionally absent
    const req = {
      params: { id_task: "task-no-assigned" },
      auth: { userId: "student-1", role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    mock.method(Task, "findById", async (id) => task);

    await getTaskById(req, res, next);
    await waitForCompletion(res, next);

    assert.ok(next._calledWith instanceof AppError, "next should be called with AppError");
    assert.equal(next._calledWith.statusCode, 403, "should return 403 for missing assignedTo");
    assert.equal(next._calledWith.message, "You are not authorized to view this task");
  });

  test("supervisor can still read any task (access preserved)", async () => {
    const task = makeMockTask({
      _id: "task-1",
      assignedTo: "student-1",
      title: "Student Task",
    });
    const req = {
      params: { id_task: "task-1" },
      auth: { userId: "sup-1", role: "university_supervisor" },
    };
    const res = makeRes();
    const next = makeNext();

    mock.method(Task, "findById", async (id) => task);

    await getTaskById(req, res, next);
    await waitForCompletion(res, next);

    assert.equal(next._calledWith, null, "next should not be called with error");
    assert.equal(res._status, 200, "supervisor should get 200");
    assert.ok(res._json, "should have json response");
  });
});

/* ---------------------------------------------------------
   getTaskHistory controller tests
   --------------------------------------------------------- */

test.describe("getTaskHistory", () => {
  test("owner (student) can read own task history", async () => {
    const task = makeMockTask({
      _id: "task-1",
      assignedTo: "student-1",
      history: [{ status: "Done", changedBy: "student-1", changedAt: new Date(), comment: "done" }],
    });
    const req = {
      params: { id_task: "task-1" },
      auth: { userId: "student-1", role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    mock.method(Task, "findById", async (id) => task);

    await getTaskHistory(req, res, next);
    await waitForCompletion(res, next);

    assert.equal(next._calledWith, null, "next should not be called with error");
    assert.equal(res._status, 200, "should return 200");
    assert.ok(res._json, "should have json response");
    assert.equal(res._json.status, "success");
    assert.equal(res._json.data.history.length, 1);
  });

  test("student cannot read another student's task history (403)", async () => {
    const task = makeMockTask({
      _id: "task-1",
      assignedTo: "other-student-2",
      history: [{ status: "Done", changedBy: "other-student-2", changedAt: new Date(), comment: "done" }],
    });
    const req = {
      params: { id_task: "task-1" },
      auth: { userId: "student-1", role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    mock.method(Task, "findById", async (id) => task);

    await getTaskHistory(req, res, next);
    await waitForCompletion(res, next);

    assert.ok(next._calledWith instanceof AppError, "next should be called with AppError");
    assert.equal(next._calledWith.statusCode, 403, "should return 403");
    assert.equal(next._calledWith.message, "You are not authorized to view this task history");
    assert.equal(res._status, null, "no success response should be sent");
  });

  test("task not found returns 404", async () => {
    const req = {
      params: { id_task: "nonexistent" },
      auth: { userId: "student-1", role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    mock.method(Task, "findById", async (id) => null);

    await getTaskHistory(req, res, next);
    await waitForCompletion(res, next);

    assert.ok(next._calledWith instanceof AppError, "next should be called with AppError");
    assert.equal(next._calledWith.statusCode, 404, "should return 404");
    assert.equal(next._calledWith.message, "Task not found");
  });

  test("task with assignedTo=null returns controlled 403 for student", async () => {
    const task = {
      _id: "task-null-assigned",
      title: "Original",
      description: "Original Desc",
      status: "ToDo",
      userStory: "story-1",
      assignedTo: null,
      estimatedHours: 5,
      actualHours: 2,
      history: [],
      save: function () { return { saved: true }; },
      populate: async function () { return this; },
    };
    const req = {
      params: { id_task: "task-null-assigned" },
      auth: { userId: "student-1", role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    mock.method(Task, "findById", async (id) => task);

    await getTaskHistory(req, res, next);
    await waitForCompletion(res, next);

    assert.ok(next._calledWith instanceof AppError, "next should be called with AppError");
    assert.equal(next._calledWith.statusCode, 403, "should return 403 for null assignedTo");
    assert.equal(next._calledWith.message, "You are not authorized to view this task history");
  });

  test("task without assignedTo returns controlled 403 for student", async () => {
    const task = {
      _id: "task-no-assigned",
      title: "Original",
      description: "Original Desc",
      status: "ToDo",
      userStory: "story-1",
      estimatedHours: 5,
      actualHours: 2,
      history: [],
      save: function () { return { saved: true }; },
      populate: async function () { return this; },
    };
    // assignedTo is intentionally absent
    const req = {
      params: { id_task: "task-no-assigned" },
      auth: { userId: "student-1", role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    mock.method(Task, "findById", async (id) => task);

    await getTaskHistory(req, res, next);
    await waitForCompletion(res, next);

    assert.ok(next._calledWith instanceof AppError, "next should be called with AppError");
    assert.equal(next._calledWith.statusCode, 403, "should return 403 for missing assignedTo");
    assert.equal(next._calledWith.message, "You are not authorized to view this task history");
  });


  test("supervisor can still read any task history (access preserved)", async () => {
    const task = makeMockTask({
      _id: "task-1",
      assignedTo: "student-1",
      history: [{ status: "Done", changedBy: "student-1", changedAt: new Date(), comment: "done" }],
    });
    const req = {
      params: { id_task: "task-1" },
      auth: { userId: "sup-1", role: "university_supervisor" },
    };
    const res = makeRes();
    const next = makeNext();

    mock.method(Task, "findById", async (id) => task);

    await getTaskHistory(req, res, next);
    await waitForCompletion(res, next);

    assert.equal(next._calledWith, null, "next should not be called with error");
    assert.equal(res._status, 200, "supervisor should get 200");
    assert.ok(res._json, "should have json response");
  });
});

/* ---------------------------------------------------------
   getAllTasks controller tests
   --------------------------------------------------------- */

test.describe("getAllTasks", () => {
  test("student retrieves only their own tasks (no filter)", async () => {
    const ownerId = "student-1";
    const tasks = [
      { _id: "task-1", title: "Task 1", assignedTo: ownerId },
      { _id: "task-2", title: "Task 2", assignedTo: ownerId },
    ];

    mock.method(Task, "find", (filter) => {
      assert.equal(filter.assignedTo, ownerId, "filter should include assignedTo");
      return makeChainableQuery(tasks);
    });

    const req = {
      query: {},
      auth: { userId: ownerId, role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    await getAllTasks(req, res, next);
    await waitForCompletion(res, next);

    assert.equal(next._calledWith, null, "next should not be called with error");
    assert.equal(res._status, 200, "should return 200");
    assert.ok(res._json, "should have json response");
    assert.equal(res._json.results, 2);
  });

  test("student with userStory filter gets only their tasks", async () => {
    const ownerId = "student-1";
    const userStoryId = "story-1";
    const projectId = "project-1";
    const sprintId = "sprint-1";

    const story = { _id: userStoryId, sprint: sprintId };
    const sprint = { _id: sprintId, project: projectId };
    const project = { _id: projectId, student: ownerId, toString: () => ownerId };
    const tasks = [
      { _id: "task-1", title: "Task 1", assignedTo: ownerId, userStory: userStoryId },
    ];

    mock.method(UserStory, "findById", async (id) => (id === userStoryId ? story : null));
    mock.method(Sprint, "findById", async (id) => (id === sprintId ? sprint : null));
    mock.method(Project, "findById", async (id) => (id === projectId ? project : null));
    mock.method(Task, "find", (filter) => {
      assert.equal(filter.assignedTo, ownerId, "filter should include assignedTo");
      assert.equal(filter.userStory, userStoryId, "filter should include userStory");
      return makeChainableQuery(tasks);
    });

    const req = {
      query: { userStory: userStoryId },
      auth: { userId: ownerId, role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    await getAllTasks(req, res, next);
    await waitForCompletion(res, next);

    assert.equal(next._calledWith, null, "next should not be called with error");
    assert.equal(res._status, 200, "should return 200");
    assert.ok(res._json, "should have json response");
    assert.equal(res._json.results, 1);
  });

  test("userStory filter does not bypass access control (another user's story -> 403)", async () => {
    const ownerId = "student-1";
    const otherUserId = "student-2";
    const userStoryId = "story-other";
    const sprintId = "sprint-1";
    const projectId = "project-1";

    const story = { _id: userStoryId, sprint: sprintId };
    const sprint = { _id: sprintId, project: projectId };
    const project = { _id: projectId, student: otherUserId, toString: () => otherUserId };

    mock.method(UserStory, "findById", async (id) => (id === userStoryId ? story : null));
    mock.method(Sprint, "findById", async (id) => (id === sprintId ? sprint : null));
    mock.method(Project, "findById", async (id) => (id === projectId ? project : null));
    mock.method(Task, "find", () => {
      throw new Error("Task.find should not be called");
    });

    const req = {
      query: { userStory: userStoryId },
      auth: { userId: ownerId, role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    await getAllTasks(req, res, next);
    await waitForCompletion(res, next);

    assert.ok(next._calledWith instanceof AppError, "next should be called with AppError");
    assert.equal(next._calledWith.statusCode, 403, "should return 403");
    assert.equal(next._calledWith.message, "You are not authorized to access this user story");
    assert.equal(res._status, null, "no success response should be sent");
  });

  test("userStory not found returns 404", async () => {
    const ownerId = "student-1";
    const userStoryId = "nonexistent-story";

    mock.method(UserStory, "findById", async () => null);
    mock.method(Sprint, "findById", async () => {
      throw new Error("Sprint.findById should not be called");
    });
    mock.method(Project, "findById", async () => {
      throw new Error("Project.findById should not be called");
    });
    mock.method(Task, "find", () => {
      throw new Error("Task.find should not be called");
    });

    const req = {
      query: { userStory: userStoryId },
      auth: { userId: ownerId, role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    await getAllTasks(req, res, next);
    await waitForCompletion(res, next);

    assert.ok(next._calledWith instanceof AppError, "next should be called with AppError");
    assert.equal(next._calledWith.statusCode, 404, "should return 404");
    assert.equal(next._calledWith.message, "User story not found");
  });

  test("empty result returns 200 with empty array", async () => {
    const ownerId = "student-1";

    mock.method(Task, "find", (filter) => {
      assert.equal(filter.assignedTo, ownerId);
      return makeChainableQuery([]);
    });

    const req = {
      query: {},
      auth: { userId: ownerId, role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    await getAllTasks(req, res, next);
    await waitForCompletion(res, next);

    assert.equal(next._calledWith, null, "next should not be called with error");
    assert.equal(res._status, 200, "should return 200");
    assert.ok(res._json, "should have json response");
    assert.equal(res._json.results, 0);
  });
});

/* ---------------------------------------------------------
   getAllTasksBySprint controller tests
   --------------------------------------------------------- */

test.describe("getAllTasksBySprint", () => {
  test("student retrieves tasks from their own sprint", async () => {
    const ownerId = "student-1";
    const sprintId = "sprint-1";
    const projectId = "project-1";
    const storyId = "story-1";

    const sprint = { _id: sprintId, project: projectId };
    const project = { _id: projectId, student: ownerId, toString: () => ownerId };
    const userStories = [{ _id: storyId }];
    const tasks = [
      { _id: "task-1", title: "Task 1", assignedTo: ownerId, userStory: storyId },
    ];

    mock.method(Sprint, "findById", async (id) => (id === sprintId ? sprint : null));
    mock.method(Project, "findById", async (id) => (id === projectId ? project : null));
    mock.method(UserStory, "find", async (filter) => {
      assert.equal(filter.sprint, sprintId);
      return userStories;
    });
    mock.method(Task, "find", (filter) => {
      assert.ok(filter.userStory.$in, "filter should include userStory $in");
      assert.equal(filter.assignedTo, ownerId, "filter should include assignedTo");
      return makeChainableQuery(tasks);
    });

    const req = {
      query: { sprint: sprintId },
      auth: { userId: ownerId, role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    await getAllTasksBySprint(req, res, next);
    await waitForCompletion(res, next);

    assert.equal(next._calledWith, null, "next should not be called with error");
    assert.equal(res._status, 200, "should return 200");
    assert.ok(res._json, "should have json response");
    assert.equal(res._json.results, 1);
  });

  test("student cannot access another student's sprint (403)", async () => {
    const ownerId = "student-1";
    const otherUserId = "student-2";
    const sprintId = "sprint-other";
    const projectId = "project-1";

    const sprint = { _id: sprintId, project: projectId };
    const project = { _id: projectId, student: otherUserId, toString: () => otherUserId };

    mock.method(Sprint, "findById", async (id) => (id === sprintId ? sprint : null));
    mock.method(Project, "findById", async (id) => (id === projectId ? project : null));
    mock.method(UserStory, "find", async () => {
      throw new Error("UserStory.find should not be called");
    });
    mock.method(Task, "find", () => {
      throw new Error("Task.find should not be called");
    });

    const req = {
      query: { sprint: sprintId },
      auth: { userId: ownerId, role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    await getAllTasksBySprint(req, res, next);
    await waitForCompletion(res, next);

    assert.ok(next._calledWith instanceof AppError, "next should be called with AppError");
    assert.equal(next._calledWith.statusCode, 403, "should return 403");
    assert.equal(next._calledWith.message, "You are not authorized to access this sprint");
    assert.equal(res._status, null, "no success response should be sent");
  });

  test("sprint not found returns empty result (preserved behavior)", async () => {
    const ownerId = "student-1";
    const sprintId = "nonexistent-sprint";

    mock.method(Sprint, "findById", async () => null);
    mock.method(Project, "findById", async () => {
      throw new Error("Project.findById should not be called");
    });
    mock.method(UserStory, "find", async () => []);
    mock.method(Task, "find", () => {
      throw new Error("Task.find should not be called");
    });

    const req = {
      query: { sprint: sprintId },
      auth: { userId: ownerId, role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    await getAllTasksBySprint(req, res, next);
    await waitForCompletion(res, next);

    assert.equal(next._calledWith, null, "next should not be called with error");
    assert.equal(res._status, 200, "should return 200");
    assert.ok(res._json, "should have json response");
    assert.equal(res._json.results, 0);
  });

  test("sprint with no user stories returns empty result", async () => {
    const ownerId = "student-1";
    const sprintId = "sprint-1";
    const projectId = "project-1";

    const sprint = { _id: sprintId, project: projectId };
    const project = { _id: projectId, student: ownerId, toString: () => ownerId };

    mock.method(Sprint, "findById", async (id) => (id === sprintId ? sprint : null));
    mock.method(Project, "findById", async (id) => (id === projectId ? project : null));
    mock.method(UserStory, "find", async () => []);
    mock.method(Task, "find", () => {
      throw new Error("Task.find should not be called");
    });

    const req = {
      query: { sprint: sprintId },
      auth: { userId: ownerId, role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    await getAllTasksBySprint(req, res, next);
    await waitForCompletion(res, next);

    assert.equal(next._calledWith, null, "next should not be called with error");
    assert.equal(res._status, 200, "should return 200");
    assert.ok(res._json, "should have json response");
    assert.equal(res._json.results, 0);
  });

  test("missing sprint param returns 400", async () => {
    const ownerId = "student-1";

    const req = {
      query: {},
      auth: { userId: ownerId, role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    await getAllTasksBySprint(req, res, next);
    await waitForCompletion(res, next);

    assert.equal(res._status, 400, "should return 400");
    assert.ok(res._json, "should have json response");
    assert.equal(res._json.status, "fail");
    assert.equal(res._json.message, "Sprint ID is required.");
  });
});


/* ---------------------------------------------------------
   getAllTasks - project.student null/undefined edge case
   --------------------------------------------------------- */

test.describe("getAllTasks project.student null", () => {
  test("returns 403 without TypeError when project.student is null", async () => {
    const ownerId = "student-1";
    const userStoryId = "story-1";
    const projectId = "project-1";
    const sprintId = "sprint-1";

    const story = { _id: userStoryId, sprint: sprintId };
    const sprint = { _id: sprintId, project: projectId };
    const project = { _id: projectId, student: null };

    mock.method(UserStory, "findById", async (id) => (id === userStoryId ? story : null));
    mock.method(Sprint, "findById", async (id) => (id === sprintId ? sprint : null));
    mock.method(Project, "findById", async (id) => (id === projectId ? project : null));
    mock.method(Task, "find", () => {
      throw new Error("Task.find should not be called");
    });

    const req = {
      query: { userStory: userStoryId },
      auth: { userId: ownerId, role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    await getAllTasks(req, res, next);
    await waitForCompletion(res, next);

    assert.ok(next._calledWith instanceof AppError, "next should be called with AppError");
    assert.equal(next._calledWith.statusCode, 403, "should return 403");
    assert.equal(next._calledWith.message, "You are not authorized to access this user story");
    assert.equal(res._status, null, "no success response should be sent");
  });

  test("returns 403 without TypeError when project.student is undefined", async () => {
    const ownerId = "student-1";
    const userStoryId = "story-2";
    const projectId = "project-2";
    const sprintId = "sprint-2";

    const story = { _id: userStoryId, sprint: sprintId };
    const sprint = { _id: sprintId, project: projectId };
    const project = { _id: projectId };

    mock.method(UserStory, "findById", async (id) => (id === userStoryId ? story : null));
    mock.method(Sprint, "findById", async (id) => (id === sprintId ? sprint : null));
    mock.method(Project, "findById", async (id) => (id === projectId ? project : null));
    mock.method(Task, "find", () => {
      throw new Error("Task.find should not be called");
    });

    const req = {
      query: { userStory: userStoryId },
      auth: { userId: ownerId, role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    await getAllTasks(req, res, next);
    await waitForCompletion(res, next);

    assert.ok(next._calledWith instanceof AppError, "next should be called with AppError");
    assert.equal(next._calledWith.statusCode, 403, "should return 403");
    assert.equal(next._calledWith.message, "You are not authorized to access this user story");
    assert.equal(res._status, null, "no success response should be sent");
  });
});

/* ---------------------------------------------------------
   getAllTasksBySprint - project.student null/undefined edge case
   --------------------------------------------------------- */

test.describe("getAllTasksBySprint project.student null", () => {
  test("returns 403 without TypeError when project.student is null", async () => {
    const ownerId = "student-1";
    const sprintId = "sprint-null";
    const projectId = "project-null";

    const sprint = { _id: sprintId, project: projectId };
    const project = { _id: projectId, student: null };

    mock.method(Sprint, "findById", async (id) => (id === sprintId ? sprint : null));
    mock.method(Project, "findById", async (id) => (id === projectId ? project : null));
    mock.method(UserStory, "find", async () => {
      throw new Error("UserStory.find should not be called");
    });
    mock.method(Task, "find", () => {
      throw new Error("Task.find should not be called");
    });

    const req = {
      query: { sprint: sprintId },
      auth: { userId: ownerId, role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    await getAllTasksBySprint(req, res, next);
    await waitForCompletion(res, next);

    assert.ok(next._calledWith instanceof AppError, "next should be called with AppError");
    assert.equal(next._calledWith.statusCode, 403, "should return 403");
    assert.equal(next._calledWith.message, "You are not authorized to access this sprint");
    assert.equal(res._status, null, "no success response should be sent");
  });

  test("returns 403 without TypeError when project.student is undefined", async () => {
    const ownerId = "student-1";
    const sprintId = "sprint-undef";
    const projectId = "project-undef";

    const sprint = { _id: sprintId, project: projectId };
    const project = { _id: projectId };

    mock.method(Sprint, "findById", async (id) => (id === sprintId ? sprint : null));
    mock.method(Project, "findById", async (id) => (id === projectId ? project : null));
    mock.method(UserStory, "find", async () => {
      throw new Error("UserStory.find should not be called");
    });
    mock.method(Task, "find", () => {
      throw new Error("Task.find should not be called");
    });

    const req = {
      query: { sprint: sprintId },
      auth: { userId: ownerId, role: "student" },
    };
    const res = makeRes();
    const next = makeNext();

    await getAllTasksBySprint(req, res, next);
    await waitForCompletion(res, next);

    assert.ok(next._calledWith instanceof AppError, "next should be called with AppError");
    assert.equal(next._calledWith.statusCode, 403, "should return 403");
    assert.equal(next._calledWith.message, "You are not authorized to access this sprint");
    assert.equal(res._status, null, "no success response should be sent");
  });
});
