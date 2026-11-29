import { test } from "node:test";
import assert from "node:assert/strict";
import { mock } from "node:test";

import Sprint from "../models/Sprint.js";
import Project from "../models/Project.js";
import {
  getProjectSprints,
  getSprintById,
  updateSprint,
  deleteSprint,
} from "../controllers/sprint.js";

function ObjectId(value) {
  return { toString: () => value };
}

function makeRes() {
  const res = {
    _status: null,
    _json: null,
    _ended: false,
    status(code) {
      res._status = code;
      return res;
    },
    json(payload) {
      res._json = payload;
      return res;
    },
    end() {
      res._ended = true;
      return res;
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

function compareError(actual, expectedMessage, expectedStatus) {
  if (expectedMessage === null) {
    assert.equal(actual, null);
    return;
  }
  assert.ok(actual instanceof Error, "error should be an Error");
  assert.equal(actual.message, expectedMessage);
  assert.equal(actual.statusCode, expectedStatus);
}

test.describe("Sprint security", () => {
  test.afterEach(() => {
    mock.restoreAll();
  });

  test.describe("getProjectSprints", () => {
    test("owner can retrieve sprints from their project", async () => {
      const ownerId = "owner-user-id";
      const projectId = "project-1";
      const sprints = [
        { _id: ObjectId("sprint-1"), title: "Sprint 1", project: projectId, createdBy: ObjectId(ownerId) },
        { _id: ObjectId("sprint-2"), title: "Sprint 2", project: projectId, createdBy: ObjectId(ownerId) },
      ];

      const findMock = mock.method(Sprint, "find", async (_filter) => sprints.filter(s => s.project === projectId));
      const projectFindMock = mock.method(Project, "findById", async (id) => {
        if (id === projectId) {
          return {
            _id: ObjectId(projectId),
            student: ownerId,
            toString: () => ownerId,
          };
        }
        return null;
      });

      const req = {
        params: { id: projectId },
        auth: { userId: ownerId },
      };
      const res = makeRes();

      await getProjectSprints(req, res, makeNext());
      await new Promise(process.nextTick);

      assert.equal(res._status, 200);
      assert.ok(res._json);
      assert.equal(res._json.status, "success");
      assert.equal(res._json.count, 2);
      assert.ok(Array.isArray(res._json.sprints));
      assert.equal(res._json.sprints.length, 2);
    });

    test("non-owner receives AppError via next", async () => {
      const ownerId = "owner-user-id";
      const intruderId = "intruder-user-id";
      const projectId = "project-1";

      const projectFindMock = mock.method(Project, "findById", async (id) => {
        if (id === projectId) {
          return {
            _id: ObjectId(projectId),
            student: ownerId,
            toString: () => ownerId,
          };
        }
        return null;
      });

      const req = {
        params: { id: projectId },
        auth: { userId: intruderId },
      };
      const res = makeRes();
      const next = makeNext();

      await getProjectSprints(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error, "next should be called with an Error");
      assert.equal(next._calledWith.message, "You are not allowed to get sprints for this project.");
      assert.equal(next._calledWith.statusCode, 403);
      // res should not have a response sent
      assert.equal(res._status, null, "res._status should not be set");
      assert.equal(res._json, null, "res._json should not be set");
    });

    test("invalid project receives 404 via next", async () => {
      const ownerId = "owner-user-id";
      const projectId = "nonexistent-project";

      const projectFindMock = mock.method(Project, "findById", async (id) => {
        if (id === projectId) return null;
        return { _id: ObjectId(id), student: ownerId, toString: () => ownerId };
      });

      const req = {
        params: { id: projectId },
        auth: { userId: ownerId },
      };
      const res = makeRes();
      const next = makeNext();

      await getProjectSprints(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error, "next should be called with an Error");
      assert.equal(next._calledWith.message, "Project not found");
      assert.equal(next._calledWith.statusCode, 404);
      // res should not have a response sent
      assert.equal(res._status, null, "res._status should not be set");
      assert.equal(res._json, null, "res._json should not be set");
    });

    test("Sprint.find is not called when access is refused", async () => {
      const ownerId = "owner-user-id";
      const intruderId = "intruder-user-id";
      const projectId = "project-1";

      const sprintFindMock = mock.method(Sprint, "find", async () => []);
      const projectFindMock = mock.method(Project, "findById", async (id) => {
        if (id === projectId) {
          return {
            _id: ObjectId(projectId),
            student: ownerId,
            toString: () => ownerId,
          };
        }
        return null;
      });

      const req = {
        params: { id: projectId },
        auth: { userId: intruderId },
      };
      const res = makeRes();
      const next = makeNext();

      await getProjectSprints(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error, "next should be called with an Error");
      assert.equal(next._calledWith.message, "You are not allowed to get sprints for this project.");
      assert.equal(next._calledWith.statusCode, 403);
      assert.equal(Sprint.find.mock.callCount(), 0, "Sprint.find should not be called when access is refused");
    });
  });

  test.describe("getSprintById", () => {
    test("owner can retrieve their own sprint", async () => {
      const ownerId = "owner-user-id";
      const sprintId = "sprint-1";
      const projectId = "project-1";
      const sprint = {
        _id: ObjectId(sprintId),
        title: "Sprint 1",
        project: projectId,
        createdBy: ObjectId(ownerId),
      };

      const sprintFindMock = mock.method(Sprint, "findById", async (id) => {
        if (id.toString() === sprintId) return sprint;
        return null;
      });
      const projectFindMock = mock.method(Project, "findById", async (id) => {
        if (id === projectId) {
          return {
            _id: ObjectId(projectId),
            student: ownerId,
            toString: () => ownerId,
          };
        }
        return null;
      });

      const req = {
        params: { id: projectId, id_sprint: sprintId },
        auth: { userId: ownerId },
      };
      const res = makeRes();

      await getSprintById(req, res, makeNext());
      await new Promise(process.nextTick);

      assert.equal(res._status, 200);
      assert.ok(res._json);
      assert.equal(res._json.status, "success");
      assert.ok(res._json.sprint);
      assert.deepStrictEqual(res._json.sprint, sprint);
    });

    test("non-owner receives AppError via next", async () => {
      const ownerId = "owner-user-id";
      const intruderId = "intruder-user-id";
      const sprintId = "sprint-1";
      const projectId = "project-1";

      const sprintFindMock = mock.method(Sprint, "findById", async (id) => {
        if (id.toString() === sprintId) {
          return {
            _id: ObjectId(sprintId),
            title: "Sprint 1",
            project: projectId,
            createdBy: ObjectId(ownerId),
          };
        }
        return null;
      });
      const projectFindMock = mock.method(Project, "findById", async (id) => {
        if (id === projectId) {
          return {
            _id: ObjectId(projectId),
            student: ownerId,
            toString: () => ownerId,
          };
        }
        return null;
      });

      const req = {
        params: { id: projectId, id_sprint: sprintId },
        auth: { userId: intruderId },
      };
      const res = makeRes();
      const next = makeNext();

      await getSprintById(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error, "next should be called with an Error");
      assert.equal(next._calledWith.message, "You are not allowed to get this sprint.");
      assert.equal(next._calledWith.statusCode, 403);
      // res should not have a response sent
      assert.equal(res._status, null, "res._status should not be set");
      assert.equal(res._json, null, "res._json should not be set");
    });

    test("sprint belonging to different project receives 403 via next", async () => {
      const ownerId = "owner-user-id";
      const intruderId = "intruder-user-id";
      const sprintId = "sprint-1";
      const projectId = "project-1";
      const otherProjectId = "other-project-1";

      const sprintFindMock = mock.method(Sprint, "findById", async (id) => {
        if (id.toString() === sprintId) {
          return {
            _id: ObjectId(sprintId),
            title: "Sprint 1",
            project: otherProjectId,
            createdBy: ObjectId(ownerId),
          };
        }
        return null;
      });
      const projectFindMock = mock.method(Project, "findById", async (id) => {
        if (id === otherProjectId) {
          return {
            _id: ObjectId(otherProjectId),
            student: ownerId,
            toString: () => ownerId,
          };
        }
        if (id === projectId) {
          return {
            _id: ObjectId(projectId),
            student: intruderId,
            toString: () => intruderId,
          };
        }
        return null;
      });

      const req = {
        params: { id: projectId, id_sprint: sprintId },
        auth: { userId: intruderId },
      };
      const res = makeRes();
      const next = makeNext();

      await getSprintById(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error, "next should be called with an Error");
      assert.equal(next._calledWith.message, "Ce sprint ne correspond pas au projet indiqué.");
      assert.equal(next._calledWith.statusCode, 403);
      // res should not have a response sent
      assert.equal(res._status, null, "res._status should not be set");
      assert.equal(res._json, null, "res._json should not be set");
    });

    test("non-existing sprint returns 404 via next", async () => {
      const ownerId = "owner-user-id";
      const sprintId = "nonexistent-sprint";

      const sprintFindMock = mock.method(Sprint, "findById", async (id) => null);

      const req = {
        params: { id: "project-1", id_sprint: sprintId },
        auth: { userId: ownerId },
      };
      const res = makeRes();
      const next = makeNext();

      await getSprintById(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error, "next should be called with an Error");
      assert.equal(next._calledWith.message, "Sprint not found");
      assert.equal(next._calledWith.statusCode, 404);
      // res should not have a response sent
      assert.equal(res._status, null, "res._status should not be set");
      assert.equal(res._json, null, "res._json should not be set");
    });

    test("associated project does not exist returns 404", async () => {
      const ownerId = "owner-user-id";
      const sprintId = "sprint-1";
      const projectId = "project-1";

      const sprintFindMock = mock.method(Sprint, "findById", async (id) => {
        if (id.toString() === sprintId) {
          return {
            _id: ObjectId(sprintId),
            title: "Sprint 1",
            project: projectId,
            createdBy: ObjectId(ownerId),
          };
        }
        return null;
      });
      const projectFindMock = mock.method(Project, "findById", async () => null);

      const req = {
        params: { id: projectId, id_sprint: sprintId },
        auth: { userId: ownerId },
      };
      const res = makeRes();
      const next = makeNext();

      await getSprintById(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error, "next should be called with an Error");
      assert.equal(next._calledWith.message, "Project not found");
      assert.equal(next._calledWith.statusCode, 404);
      // res should not have a response sent
      assert.equal(res._status, null, "res._status should not be set");
      assert.equal(res._json, null, "res._json should not be set");
    });

    test("controls prevent any unauthorized positive response", async () => {
      const ownerId = "owner-user-id";
      const intruderId = "intruder-user-id";
      const sprintId = "sprint-1";
      const projectId = "project-1";

      const sprintFindMock = mock.method(Sprint, "findById", async (id) => {
        if (id.toString() === sprintId) {
          return {
            _id: ObjectId(sprintId),
            title: "Sprint 1",
            project: projectId,
            createdBy: ObjectId(ownerId),
          };
        }
        return null;
      });
      const projectFindMock = mock.method(Project, "findById", async (id) => {
        if (id === projectId) {
          return {
            _id: ObjectId(projectId),
            student: ownerId,
            toString: () => ownerId,
          };
        }
        return null;
      });

      const req = {
        params: { id: projectId, id_sprint: sprintId },
        auth: { userId: intruderId },
      };
      const res = makeRes();
      const next = makeNext();

      await getSprintById(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error, "next should be called with an Error");
      assert.equal(next._calledWith.message, "You are not allowed to get this sprint.");
      assert.equal(next._calledWith.statusCode, 403);
      // res should not have a positive response
      assert.equal(res._status, null, "res._status should not be set");
      assert.equal(res._json, null, "res._json should not be set");
      // The controller loads the project before checking its owner
      assert.equal(Project.findById.mock.callCount(), 1, "Project.findById should be called once");
    });
  });

  test.describe("updateSprint", () => {
    test("owner can update own sprint", async () => {
      const ownerId = "owner-user-id";
      const sprintId = "sprint-1";
      const projectId = "project-1";
      const sprint = {
        _id: ObjectId(sprintId),
        title: "Old title",
        project: projectId,
        createdBy: ObjectId(ownerId),
      };
      const updatedSprint = { ...sprint, title: "New title" };

      mock.method(Sprint, "findById", async (id) => (id.toString() === sprintId ? sprint : null));
      mock.method(Project, "findById", async (id) =>
        id === projectId
          ? { _id: ObjectId(projectId), student: ownerId, toString: () => ownerId }
          : null
      );
      mock.method(Sprint, "findByIdAndUpdate", async (_id, _body, _opts) => updatedSprint);

      const req = {
        params: { id: projectId, id_sprint: sprintId },
        auth: { userId: ownerId },
        body: { title: "New title" },
      };
      const res = makeRes();
      const next = makeNext();

      await updateSprint(req, res, next);
      await new Promise(process.nextTick);

      assert.equal(next._calledWith, null);
      assert.equal(res._status, 200);
      assert.equal(res._json.status, "success");
      assert.deepStrictEqual(res._json.sprint, updatedSprint);
      assert.equal(Sprint.findByIdAndUpdate.mock.callCount(), 1);
    });

    test("non-existing sprint returns 404 via next", async () => {
      const ownerId = "owner-user-id";
      const projectId = "project-1";

      mock.method(Sprint, "findById", async () => null);
      mock.method(Sprint, "findByIdAndUpdate", async () => {
        throw new Error("Sprint.findByIdAndUpdate should not be called");
      });

      const req = {
        params: { id: projectId, id_sprint: "missing-sprint" },
        auth: { userId: ownerId },
        body: { title: "Should not matter" },
      };
      const res = makeRes();
      const next = makeNext();

      await updateSprint(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error, "next should be called with an Error");
      assert.equal(next._calledWith.message, "Sprint not found");
      assert.equal(next._calledWith.statusCode, 404);
      assert.equal(res._status, null, "res._status should not be set");
      assert.equal(res._json, null, "res._json should not be set");
      assert.equal(Sprint.findByIdAndUpdate.mock.callCount(), 0);
    });

    test("sprint belonging to different project returns 403 via next", async () => {
      const ownerId = "owner-user-id";
      const sprintId = "sprint-1";
      const projectId = "project-1";
      const otherProjectId = "other-project-1";

      mock.method(Sprint, "findById", async (id) =>
        id.toString() === sprintId
          ? {
              _id: ObjectId(sprintId),
              title: "Sprint 1",
              project: otherProjectId,
              createdBy: ObjectId(ownerId),
            }
          : null
      );
      mock.method(Project, "findById", async (id) =>
        id === otherProjectId
          ? { _id: ObjectId(otherProjectId), student: ownerId, toString: () => ownerId }
          : null
      );
      mock.method(Sprint, "findByIdAndUpdate", async () => {
        throw new Error("Sprint.findByIdAndUpdate should not be called");
      });

      const req = {
        params: { id: projectId, id_sprint: sprintId },
        auth: { userId: ownerId },
        body: { title: "Hacked" },
      };
      const res = makeRes();
      const next = makeNext();

      await updateSprint(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error, "next should be called with an Error");
      assert.equal(next._calledWith.message, "Ce sprint n'appartient pas au projet indiqué.");
      assert.equal(next._calledWith.statusCode, 403);
      assert.equal(res._status, null, "res._status should not be set");
      assert.equal(res._json, null, "res._json should not be set");
      assert.equal(Sprint.findByIdAndUpdate.mock.callCount(), 0);
    });

    test("non-owner gets 403 via next", async () => {
      const ownerId = "owner-user-id";
      const intruderId = "intruder-user-id";
      const sprintId = "sprint-1";
      const projectId = "project-1";

      mock.method(Sprint, "findById", async () => ({
        _id: ObjectId(sprintId),
        title: "Secret sprint",
        project: projectId,
        createdBy: ObjectId(ownerId),
      }));
      mock.method(Project, "findById", async () => ({
        _id: ObjectId(projectId),
        student: ownerId,
        toString: () => ownerId,
      }));
      mock.method(Sprint, "findByIdAndUpdate", async () => {
        throw new Error("Sprint.findByIdAndUpdate should not be called");
      });

      const req = {
        params: { id: projectId, id_sprint: sprintId },
        auth: { userId: intruderId },
        body: { title: "Hacked" },
      };
      const res = makeRes();
      const next = makeNext();

      await updateSprint(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error, "next should be called with an Error");
      assert.equal(next._calledWith.message, "You are not allowed to update this sprint.");
      assert.equal(next._calledWith.statusCode, 403);
      assert.equal(res._status, null, "res._status should not be set");
      assert.equal(res._json, null, "res._json should not be set");
      assert.equal(Sprint.findByIdAndUpdate.mock.callCount(), 0);
    });
  });

  test.describe("deleteSprint", () => {
    test("owner can delete own sprint", async () => {
      const ownerId = "owner-user-id";
      const sprintId = "sprint-1";
      const projectId = "project-1";

      mock.method(Sprint, "findById", async (id) =>
        id.toString() === sprintId
          ? {
              _id: ObjectId(sprintId),
              title: "Sprint 1",
              project: projectId,
              createdBy: ObjectId(ownerId),
            }
          : null
      );
      mock.method(Project, "findById", async () => ({
        _id: ObjectId(projectId),
        student: ownerId,
        toString: () => ownerId,
      }));
      mock.method(Sprint, "findByIdAndDelete", async (_id) => undefined);

      const req = {
        params: { id: projectId, id_sprint: sprintId },
        auth: { userId: ownerId },
      };
      const res = makeRes();
      const next = makeNext();

      await deleteSprint(req, res, next);
      await new Promise(process.nextTick);

      assert.equal(next._calledWith, null);
      assert.equal(res._status, 204);
      assert.equal(res._ended, true);
      assert.equal(Sprint.findByIdAndDelete.mock.callCount(), 1);
    });

    test("non-existing sprint returns 404 via next", async () => {
      const ownerId = "owner-user-id";

      mock.method(Sprint, "findById", async () => null);
      mock.method(Sprint, "findByIdAndDelete", async () => {
        throw new Error("Sprint.findByIdAndDelete should not be called");
      });

      const req = {
        params: { id: "project-1", id_sprint: "missing-sprint" },
        auth: { userId: ownerId },
      };
      const res = makeRes();
      const next = makeNext();

      await deleteSprint(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error, "next should be called with an Error");
      assert.equal(next._calledWith.message, "Sprint not found");
      assert.equal(next._calledWith.statusCode, 404);
      assert.equal(res._status, null, "res._status should not be set");
      assert.equal(res._json, null, "res._json should not be set");
      assert.equal(Sprint.findByIdAndDelete.mock.callCount(), 0);
    });

    test("sprint belonging to different project returns 403 via next", async () => {
      const ownerId = "owner-user-id";
      const sprintId = "sprint-1";
      const projectId = "project-1";
      const otherProjectId = "other-project-1";

      mock.method(Sprint, "findById", async () => ({
        _id: ObjectId(sprintId),
        title: "Sprint 1",
        project: otherProjectId,
        createdBy: ObjectId(ownerId),
      }));
      mock.method(Project, "findById", async () => ({
        _id: ObjectId(otherProjectId),
        student: ownerId,
        toString: () => ownerId,
      }));
      mock.method(Sprint, "findByIdAndDelete", async () => {
        throw new Error("Sprint.findByIdAndDelete should not be called");
      });

      const req = {
        params: { id: projectId, id_sprint: sprintId },
        auth: { userId: ownerId },
      };
      const res = makeRes();
      const next = makeNext();

      await deleteSprint(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error, "next should be called with an Error");
      assert.equal(next._calledWith.message, "Ce sprint n'appartient pas au projet indiqué.");
      assert.equal(next._calledWith.statusCode, 403);
      assert.equal(res._status, null, "res._status should not be set");
      assert.equal(res._json, null, "res._json should not be set");
      assert.equal(Sprint.findByIdAndDelete.mock.callCount(), 0);
    });

    test("non-owner gets 403 via next", async () => {
      const ownerId = "owner-user-id";
      const intruderId = "intruder-user-id";
      const sprintId = "sprint-1";
      const projectId = "project-1";

      mock.method(Sprint, "findById", async () => ({
        _id: ObjectId(sprintId),
        title: "Secret sprint",
        project: projectId,
        createdBy: ObjectId(ownerId),
      }));
      mock.method(Project, "findById", async () => ({
        _id: ObjectId(projectId),
        student: ownerId,
        toString: () => ownerId,
      }));
      mock.method(Sprint, "findByIdAndDelete", async () => {
        throw new Error("Sprint.findByIdAndDelete should not be called");
      });

      const req = {
        params: { id: projectId, id_sprint: sprintId },
        auth: { userId: intruderId },
      };
      const res = makeRes();
      const next = makeNext();

      await deleteSprint(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error, "next should be called with an Error");
      assert.equal(next._calledWith.message, "You are not allowed to delete this sprint.");
      assert.equal(next._calledWith.statusCode, 403);
      assert.equal(res._status, null, "res._status should not be set");
      assert.equal(res._json, null, "res._json should not be set");
      assert.equal(Sprint.findByIdAndDelete.mock.callCount(), 0);
    });
  });
});