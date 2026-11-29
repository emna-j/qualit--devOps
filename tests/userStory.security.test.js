import { test } from "node:test";
import assert from "node:assert/strict";
import { mock } from "node:test";

import { UserStory } from "../models/userStory.js";
import Sprint from "../models/Sprint.js";
import Project from "../models/Project.js";
import {
  createUserStory,
  getUserStoryById,
  updateUserStory,
  deleteUserStory,
  getUserStoriesBySprint,
} from "../controllers/userStory.js";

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

function verifyNoResponseWasSent(res) {
  assert.equal(res._status, null, "response status should not be set");
  assert.equal(res._json, null, "response body should not be set");
  assert.equal(res._ended, false, "response end should not be called");
}

function verifyCreateNotCalled() {
  assert.equal(UserStory.create.mock.callCount(), 0, "UserStory.create should not be called");
}

function verifyFindByIdAndUpdateNotCalled() {
  assert.equal(UserStory.findByIdAndUpdate.mock.callCount(), 0, "UserStory.findByIdAndUpdate should not be called");
}

function verifyFindByIdAndDeleteNotCalled() {
  assert.equal(UserStory.findByIdAndDelete.mock.callCount(), 0, "UserStory.findByIdAndDelete should not be called");
}

test.describe("UserStory security", () => {
  test.afterEach(() => {
    mock.restoreAll();
  });

  test.describe("createUserStory", () => {
    test("owner can create a user story", async () => {
      const projectId = "project-1";
      const sprintId = "sprint-1";
      const ownerId = "owner-user-id";

      const project = { _id: ObjectId(projectId), student: ObjectId(ownerId) };
      const sprint = { _id: ObjectId(sprintId), project: ObjectId(projectId) };
      const createdUserStory = { _id: ObjectId("story-1"), nom: "Story name", description: "Desc", priorite: "Haute", sprint: ObjectId(sprintId) };

      mock.method(Sprint, "findById", async (id) => (id.toString() === sprintId ? sprint : null));
      mock.method(Project, "findById", async (id) => (id.toString() === projectId ? project : null));
      mock.method(UserStory, "create", async (_body) => createdUserStory);

      const req = {
        params: { id: projectId, id_sprint: sprintId },
        auth: { userId: ownerId },
        body: { nom: "Story name", description: "Desc", priorite: "Haute" },
      };
      const res = makeRes();
      const next = makeNext();

      await createUserStory(req, res, next);
      await new Promise(process.nextTick);

      compareError(next._calledWith, null, null);
      assert.equal(res._status, 201);
      assert.ok(res._json);
      assert.ok(res._json.data);
      assert.deepEqual(res._json.data.userStory, createdUserStory);
      assert.equal(UserStory.create.mock.callCount(), 1);
    });

    test("non-existing sprint returns 404", async () => {
      mock.method(Sprint, "findById", async () => null);
      mock.method(Project, "findById", async () => {
        throw new Error("Project.findById should not be called");
      });
      mock.method(UserStory, "create", async () => {
        throw new Error("UserStory.create should not be called");
      });

      const req = {
        params: { id: "project-1", id_sprint: "missing-sprint" },
        auth: { userId: "owner-user-id" },
        body: { nom: "Should not matter" },
      };
      const res = makeRes();
      let next = makeNext();

      await createUserStory(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "Sprint introuvable");
      assert.equal(next._calledWith.statusCode, 404);
      verifyNoResponseWasSent(res);
      verifyCreateNotCalled();
    });

    test("sprint belonging to wrong project returns 403", async () => {
      const urlProjectId = "project-1";
      const sprintProjectId = "project-2";
      const sprintId = "sprint-1";
      const ownerId = "owner-user-id";

      const project = { _id: ObjectId(sprintProjectId), student: ObjectId(ownerId) };
      const sprint = { _id: ObjectId(sprintId), project: ObjectId(sprintProjectId) };

      mock.method(Sprint, "findById", async (_id) => sprint);
      mock.method(Project, "findById", async (_id) => project);
      mock.method(UserStory, "create", async () => {
        throw new Error("UserStory.create should not be called");
      });

      const req = {
        params: { id: urlProjectId, id_sprint: sprintId },
        auth: { userId: ownerId },
        body: { nom: "Hacked" },
      };
      const res = makeRes();
      let next = makeNext();

      await createUserStory(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "Ce sprint n'appartient pas au projet indiqué.");
      assert.equal(next._calledWith.statusCode, 403);
      verifyNoResponseWasSent(res);
      verifyCreateNotCalled();
    });

    test("non-existing project returns 404", async () => {
      const projectId = "project-1";
      const sprintId = "sprint-1";

      const sprint = { _id: ObjectId(sprintId), project: ObjectId(projectId) };

      mock.method(Sprint, "findById", async (_id) => sprint);
      mock.method(Project, "findById", async (_id) => null);
      mock.method(UserStory, "create", async () => {
        throw new Error("UserStory.create should not be called");
      });

      const req = {
        params: { id: projectId, id_sprint: sprintId },
        auth: { userId: "owner-user-id" },
        body: { nom: "Should not matter" },
      };
      const res = makeRes();
      let next = makeNext();

      await createUserStory(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "Projet introuvable");
      assert.equal(next._calledWith.statusCode, 404);
      verifyNoResponseWasSent(res);
      verifyCreateNotCalled();
    });

    test("non-owner gets 403", async () => {
      const projectId = "project-1";
      const sprintId = "sprint-1";
      const ownerId = "owner-user-id";
      const intruderId = "intruder-user-id";

      const project = { _id: ObjectId(projectId), student: ObjectId(ownerId) };
      const sprint = { _id: ObjectId(sprintId), project: ObjectId(projectId) };

      mock.method(Sprint, "findById", async (_id) => sprint);
      mock.method(Project, "findById", async (_id) => project);
      mock.method(UserStory, "create", async () => {
        throw new Error("UserStory.create should not be called");
      });

      const req = {
        params: { id: projectId, id_sprint: sprintId },
        auth: { userId: intruderId },
        body: { nom: "Hacked" },
      };
      const res = makeRes();
      let next = makeNext();

      await createUserStory(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "Vous n'êtes pas autorisé à créer une user story sur ce projet.");
      assert.equal(next._calledWith.statusCode, 403);
      verifyNoResponseWasSent(res);
      verifyCreateNotCalled();
    });
  });

  test.describe("getUserStoryById", () => {
    test("owner can get own user story", async () => {
      const projectId = "project-1";
      const sprintId = "sprint-1";
      const storyId = "story-1";
      const ownerId = "owner-user-id";

      const story = { _id: ObjectId(storyId), sprint: ObjectId(sprintId) };
      const sprint = { _id: ObjectId(sprintId), project: ObjectId(projectId) };
      const project = { _id: ObjectId(projectId), student: ObjectId(ownerId) };

      mock.method(UserStory, "findById", async (id) => (id.toString() === storyId ? story : null));
      mock.method(Sprint, "findById", async (_id) => sprint);
      mock.method(Project, "findById", async (_id) => project);

      const req = {
        params: { id: projectId, id_sprint: sprintId, id_userstory: storyId },
        auth: { userId: ownerId },
      };
      const res = makeRes();
      const next = makeNext();

      await getUserStoryById(req, res, next);
      await new Promise(process.nextTick);

      compareError(next._calledWith, null, null);
      assert.equal(res._status, null);
      assert.ok(res._json);
      assert.deepEqual(res._json.model, story);
    });

    test("non-existing user story returns 404", async () => {
      mock.method(UserStory, "findById", async () => null);
      mock.method(Sprint, "findById", async () => {
        throw new Error("Sprint.findById should not be called");
      });
      mock.method(Project, "findById", async () => {
        throw new Error("Project.findById should not be called");
      });

      const req = {
        params: { id: "project-1", id_sprint: "sprint-1", id_userstory: "missing-story" },
        auth: { userId: "owner-user-id" },
      };
      const res = makeRes();
      let next = makeNext();

      await getUserStoryById(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "UserStory non trouvée");
      assert.equal(next._calledWith.statusCode, 404);
      verifyNoResponseWasSent(res);
    });

    test("non-existing associated sprint returns 404", async () => {
      const storyId = "story-1";
      const sprintId = "sprint-1";

      const story = { _id: ObjectId(storyId), sprint: ObjectId(sprintId) };

      mock.method(UserStory, "findById", async (_id) => story);
      mock.method(Sprint, "findById", async (_id) => null);
      mock.method(Project, "findById", async () => {
        throw new Error("Project.findById should not be called");
      });

      const req = {
        params: { id: "project-1", id_sprint: sprintId, id_userstory: storyId },
        auth: { userId: "owner-user-id" },
      };
      const res = makeRes();
      let next = makeNext();

      await getUserStoryById(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "Sprint associé introuvable");
      assert.equal(next._calledWith.statusCode, 404);
      verifyNoResponseWasSent(res);
    });

    test("non-existing associated project returns 404", async () => {
      const projectId = "project-1";
      const sprintId = "sprint-1";
      const storyId = "story-1";

      const story = { _id: ObjectId(storyId), sprint: ObjectId(sprintId) };
      const sprint = { _id: ObjectId(sprintId), project: ObjectId(projectId) };

      mock.method(UserStory, "findById", async (_id) => story);
      mock.method(Sprint, "findById", async (_id) => sprint);
      mock.method(Project, "findById", async (_id) => null);

      const req = {
        params: { id: projectId, id_sprint: sprintId, id_userstory: storyId },
        auth: { userId: "owner-user-id" },
      };
      const res = makeRes();
      let next = makeNext();

      await getUserStoryById(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "Projet associé introuvable");
      assert.equal(next._calledWith.statusCode, 404);
      verifyNoResponseWasSent(res);
    });

    test("sprint different from URL returns 403", async () => {
      const urlProjectId = "project-1";
      const urlSprintId = "sprint-1";
      const storySprintId = "sprint-2";
      const storyId = "story-1";
      const ownerId = "owner-user-id";

      const story = { _id: ObjectId(storyId), sprint: ObjectId(storySprintId) };
      const sprint = { _id: ObjectId(storySprintId), project: ObjectId(urlProjectId) };
      const project = { _id: ObjectId(urlProjectId), student: ObjectId(ownerId) };

      mock.method(UserStory, "findById", async (_id) => story);
      mock.method(Sprint, "findById", async (_id) => sprint);
      mock.method(Project, "findById", async (_id) => project);

      const req = {
        params: { id: urlProjectId, id_sprint: urlSprintId, id_userstory: storyId },
        auth: { userId: ownerId },
      };
      const res = makeRes();
      let next = makeNext();

      await getUserStoryById(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "L'user story ne appartient pas au sprint indiqué.");
      assert.equal(next._calledWith.statusCode, 403);
      verifyNoResponseWasSent(res);
    });

    test("sprint belonging to wrong project returns 403", async () => {
      const urlProjectId = "project-1";
      const sprintProjectId = "project-2";
      const sprintId = "sprint-1";
      const storyId = "story-1";
      const ownerId = "owner-user-id";

      const story = { _id: ObjectId(storyId), sprint: ObjectId(sprintId) };
      const sprint = { _id: ObjectId(sprintId), project: ObjectId(sprintProjectId) };
      const project = { _id: ObjectId(sprintProjectId), student: ObjectId(ownerId) };

      mock.method(UserStory, "findById", async (_id) => story);
      mock.method(Sprint, "findById", async (_id) => sprint);
      mock.method(Project, "findById", async (_id) => project);

      const req = {
        params: { id: urlProjectId, id_sprint: sprintId, id_userstory: storyId },
        auth: { userId: ownerId },
      };
      const res = makeRes();
      let next = makeNext();

      await getUserStoryById(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "Ce sprint n'appartient pas au projet indiqué.");
      assert.equal(next._calledWith.statusCode, 403);
      verifyNoResponseWasSent(res);
    });

    test("non-owner gets 403", async () => {
      const projectId = "project-1";
      const sprintId = "sprint-1";
      const storyId = "story-1";
      const ownerId = "owner-user-id";
      const intruderId = "intruder-user-id";

      const story = { _id: ObjectId(storyId), sprint: ObjectId(sprintId) };
      const sprint = { _id: ObjectId(sprintId), project: ObjectId(projectId) };
      const project = { _id: ObjectId(projectId), student: ObjectId(ownerId) };

      mock.method(UserStory, "findById", async (_id) => story);
      mock.method(Sprint, "findById", async (_id) => sprint);
      mock.method(Project, "findById", async (_id) => project);

      const req = {
        params: { id: projectId, id_sprint: sprintId, id_userstory: storyId },
        auth: { userId: intruderId },
      };
      const res = makeRes();
      let next = makeNext();

      await getUserStoryById(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "Vous n'êtes pas autorisé à consulter cette user story.");
      assert.equal(next._calledWith.statusCode, 403);
      verifyNoResponseWasSent(res);
    });
  });

  test.describe("updateUserStory", () => {
    test("owner can update own user story", async () => {
      const projectId = "project-1";
      const sprintId = "sprint-1";
      const storyId = "story-1";
      const ownerId = "owner-user-id";

      const story = { _id: ObjectId(storyId), sprint: ObjectId(sprintId) };
      const sprint = { _id: ObjectId(sprintId), project: ObjectId(projectId) };
      const project = { _id: ObjectId(projectId), student: ObjectId(ownerId) };
      const updatedStory = { _id: ObjectId(storyId), sprint: ObjectId(sprintId), nom: "Updated" };

      mock.method(UserStory, "findById", async (id) => (id.toString() === storyId ? story : null));
      mock.method(Sprint, "findById", async (_id) => sprint);
      mock.method(Project, "findById", async (_id) => project);
      mock.method(UserStory, "findByIdAndUpdate", async (_id, _body, _opts) => updatedStory);

      const req = {
        params: { id: projectId, id_sprint: sprintId, id_userstory: storyId },
        auth: { userId: ownerId },
        body: { nom: "Updated" },
      };
      const res = makeRes();
      const next = makeNext();

      await updateUserStory(req, res, next);
      await new Promise(process.nextTick);

      compareError(next._calledWith, null, null);
      assert.equal(res._status, null);
      assert.ok(res._json);
      assert.deepEqual(res._json.model, updatedStory);
      assert.equal(UserStory.findByIdAndUpdate.mock.callCount(), 1);
    });

    test("non-existing user story returns 404", async () => {
      const sprintId = "sprint-1";

      mock.method(UserStory, "findById", async () => null);
      mock.method(Sprint, "findById", async () => {
        throw new Error("Sprint.findById should not be called");
      });
      mock.method(Project, "findById", async () => {
        throw new Error("Project.findById should not be called");
      });
      mock.method(UserStory, "findByIdAndUpdate", async () => {
        throw new Error("UserStory.findByIdAndUpdate should not be called");
      });

      const req = {
        params: { id: "project-1", id_sprint: sprintId, id_userstory: "missing-story" },
        auth: { userId: "owner-user-id" },
        body: { nom: "Should not matter" },
      };
      const res = makeRes();
      let next = makeNext();

      await updateUserStory(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "UserStory introuvable");
      assert.equal(next._calledWith.statusCode, 404);
      verifyNoResponseWasSent(res);
      verifyFindByIdAndUpdateNotCalled();
    });

    test("non-existing associated sprint returns 404", async () => {
      const sprintId = "sprint-1";
      const storyId = "story-1";

      const story = { _id: ObjectId(storyId), sprint: ObjectId(sprintId) };

      mock.method(UserStory, "findById", async (_id) => story);
      mock.method(Sprint, "findById", async (_id) => null);
      mock.method(Project, "findById", async () => {
        throw new Error("Project.findById should not be called");
      });
      mock.method(UserStory, "findByIdAndUpdate", async () => {
        throw new Error("UserStory.findByIdAndUpdate should not be called");
      });

      const req = {
        params: { id: "project-1", id_sprint: sprintId, id_userstory: storyId },
        auth: { userId: "owner-user-id" },
        body: { nom: "Should not matter" },
      };
      const res = makeRes();
      let next = makeNext();

      await updateUserStory(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "Sprint associé introuvable");
      assert.equal(next._calledWith.statusCode, 404);
      verifyNoResponseWasSent(res);
      verifyFindByIdAndUpdateNotCalled();
    });

    test("non-existing associated project returns 404", async () => {
      const projectId = "project-1";
      const sprintId = "sprint-1";
      const storyId = "story-1";

      const story = { _id: ObjectId(storyId), sprint: ObjectId(sprintId) };
      const sprint = { _id: ObjectId(sprintId), project: ObjectId(projectId) };

      mock.method(UserStory, "findById", async (_id) => story);
      mock.method(Sprint, "findById", async (_id) => sprint);
      mock.method(Project, "findById", async (_id) => null);
      mock.method(UserStory, "findByIdAndUpdate", async () => {
        throw new Error("UserStory.findByIdAndUpdate should not be called");
      });

      const req = {
        params: { id: projectId, id_sprint: sprintId, id_userstory: storyId },
        auth: { userId: "owner-user-id" },
        body: { nom: "Should not matter" },
      };
      const res = makeRes();
      let next = makeNext();

      await updateUserStory(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "Projet associé introuvable");
      assert.equal(next._calledWith.statusCode, 404);
      verifyNoResponseWasSent(res);
      verifyFindByIdAndUpdateNotCalled();
    });

    test("sprint belonging to wrong project returns 403", async () => {
      const urlProjectId = "project-1";
      const sprintProjectId = "project-2";
      const sprintId = "sprint-1";
      const storyId = "story-1";
      const ownerId = "owner-user-id";

      const story = { _id: ObjectId(storyId), sprint: ObjectId(sprintId) };
      const sprint = { _id: ObjectId(sprintId), project: ObjectId(sprintProjectId) };
      const project = { _id: ObjectId(sprintProjectId), student: ObjectId(ownerId) };

      mock.method(UserStory, "findById", async (_id) => story);
      mock.method(Sprint, "findById", async (_id) => sprint);
      mock.method(Project, "findById", async (_id) => project);
      mock.method(UserStory, "findByIdAndUpdate", async () => {
        throw new Error("UserStory.findByIdAndUpdate should not be called");
      });

      const req = {
        params: { id: urlProjectId, id_sprint: sprintId, id_userstory: storyId },
        auth: { userId: ownerId },
        body: { nom: "Hacked" },
      };
      const res = makeRes();
      let next = makeNext();

      await updateUserStory(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "Ce sprint n'appartient pas au projet indiqué.");
      assert.equal(next._calledWith.statusCode, 403);
      verifyNoResponseWasSent(res);
      verifyFindByIdAndUpdateNotCalled();
    });

    test("non-owner gets 403", async () => {
      const projectId = "project-1";
      const sprintId = "sprint-1";
      const storyId = "story-1";
      const ownerId = "owner-user-id";
      const intruderId = "intruder-user-id";

      const story = { _id: ObjectId(storyId), sprint: ObjectId(sprintId) };
      const sprint = { _id: ObjectId(sprintId), project: ObjectId(projectId) };
      const project = { _id: ObjectId(projectId), student: ObjectId(ownerId) };

      mock.method(UserStory, "findById", async (_id) => story);
      mock.method(Sprint, "findById", async (_id) => sprint);
      mock.method(Project, "findById", async (_id) => project);
      mock.method(UserStory, "findByIdAndUpdate", async () => {
        throw new Error("UserStory.findByIdAndUpdate should not be called");
      });

      const req = {
        params: { id: projectId, id_sprint: sprintId, id_userstory: storyId },
        auth: { userId: intruderId },
        body: { nom: "Hacked" },
      };
      const res = makeRes();
      let next = makeNext();

      await updateUserStory(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "Vous n'êtes pas autorisé à modifier cette user story.");
      assert.equal(next._calledWith.statusCode, 403);
      verifyNoResponseWasSent(res);
      verifyFindByIdAndUpdateNotCalled();
    });

    test("sprint different from URL returns 403", async () => {
      const urlProjectId = "project-1";
      const urlSprintId = "sprint-1";
      const storySprintId = "sprint-2";
      const storyId = "story-1";
      const ownerId = "owner-user-id";

      const story = { _id: ObjectId(storyId), sprint: ObjectId(storySprintId) };
      const sprint = { _id: ObjectId(storySprintId), project: ObjectId(urlProjectId) };
      const project = { _id: ObjectId(urlProjectId), student: ObjectId(ownerId) };

      mock.method(UserStory, "findById", async (_id) => story);
      mock.method(Sprint, "findById", async (_id) => sprint);
      mock.method(Project, "findById", async (_id) => project);
      mock.method(UserStory, "findByIdAndUpdate", async () => {
        throw new Error("UserStory.findByIdAndUpdate should not be called");
      });

      const req = {
        params: { id: urlProjectId, id_sprint: urlSprintId, id_userstory: storyId },
        auth: { userId: ownerId },
        body: { nom: "Hacked" },
      };
      const res = makeRes();
      let next = makeNext();

      await updateUserStory(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "L'user story ne appartient pas au sprint indiqué.");
      assert.equal(next._calledWith.statusCode, 403);
      verifyNoResponseWasSent(res);
      verifyFindByIdAndUpdateNotCalled();
    });
  });

  test.describe("deleteUserStory", () => {
    test("owner can delete own user story", async () => {
      const projectId = "project-1";
      const sprintId = "sprint-1";
      const storyId = "story-1";
      const ownerId = "owner-user-id";

      const story = { _id: ObjectId(storyId), sprint: ObjectId(sprintId) };
      const sprint = { _id: ObjectId(sprintId), project: ObjectId(projectId) };
      const project = { _id: ObjectId(projectId), student: ObjectId(ownerId) };

      mock.method(UserStory, "findById", async (_id) => story);
      mock.method(Sprint, "findById", async (_id) => sprint);
      mock.method(Project, "findById", async (_id) => project);
      mock.method(UserStory, "findByIdAndDelete", async (_id) => undefined);

      const req = {
        params: { id: projectId, id_sprint: sprintId, id_userstory: storyId },
        auth: { userId: ownerId },
      };
      const res = makeRes();
      const next = makeNext();

      await deleteUserStory(req, res, next);
      await new Promise(process.nextTick);

      compareError(next._calledWith, null, null);
      assert.equal(res._status, null);
      assert.ok(res._json);
      assert.equal(UserStory.findByIdAndDelete.mock.callCount(), 1);
    });

    test("non-existing user story returns 404", async () => {
      const sprintId = "sprint-1";

      mock.method(UserStory, "findById", async () => null);
      mock.method(Sprint, "findById", async () => {
        throw new Error("Sprint.findById should not be called");
      });
      mock.method(Project, "findById", async () => {
        throw new Error("Project.findById should not be called");
      });
      mock.method(UserStory, "findByIdAndDelete", async () => {
        throw new Error("UserStory.findByIdAndDelete should not be called");
      });

      const req = {
        params: { id: "project-1", id_sprint: sprintId, id_userstory: "missing-story" },
        auth: { userId: "owner-user-id" },
      };
      const res = makeRes();
      let next = makeNext();

      await deleteUserStory(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "UserStory introuvable");
      assert.equal(next._calledWith.statusCode, 404);
      verifyNoResponseWasSent(res);
      verifyFindByIdAndDeleteNotCalled();
    });

    test("non-existing associated sprint returns 404", async () => {
      const sprintId = "sprint-1";
      const storyId = "story-1";

      const story = { _id: ObjectId(storyId), sprint: ObjectId(sprintId) };

      mock.method(UserStory, "findById", async (_id) => story);
      mock.method(Sprint, "findById", async (_id) => null);
      mock.method(Project, "findById", async () => {
        throw new Error("Project.findById should not be called");
      });
      mock.method(UserStory, "findByIdAndDelete", async () => {
        throw new Error("UserStory.findByIdAndDelete should not be called");
      });

      const req = {
        params: { id: "project-1", id_sprint: sprintId, id_userstory: storyId },
        auth: { userId: "owner-user-id" },
      };
      const res = makeRes();
      let next = makeNext();

      await deleteUserStory(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "Sprint associé introuvable");
      assert.equal(next._calledWith.statusCode, 404);
      verifyNoResponseWasSent(res);
      verifyFindByIdAndDeleteNotCalled();
    });

    test("non-existing associated project returns 404", async () => {
      const projectId = "project-1";
      const sprintId = "sprint-1";
      const storyId = "story-1";

      const story = { _id: ObjectId(storyId), sprint: ObjectId(sprintId) };
      const sprint = { _id: ObjectId(sprintId), project: ObjectId(projectId) };

      mock.method(UserStory, "findById", async (_id) => story);
      mock.method(Sprint, "findById", async (_id) => sprint);
      mock.method(Project, "findById", async (_id) => null);
      mock.method(UserStory, "findByIdAndDelete", async () => {
        throw new Error("UserStory.findByIdAndDelete should not be called");
      });

      const req = {
        params: { id: projectId, id_sprint: sprintId, id_userstory: storyId },
        auth: { userId: "owner-user-id" },
      };
      const res = makeRes();
      let next = makeNext();

      await deleteUserStory(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "Projet associé introuvable");
      assert.equal(next._calledWith.statusCode, 404);
      verifyNoResponseWasSent(res);
      verifyFindByIdAndDeleteNotCalled();
    });

    test("sprint belonging to wrong project returns 403", async () => {
      const urlProjectId = "project-1";
      const sprintProjectId = "project-2";
      const sprintId = "sprint-1";
      const storyId = "story-1";
      const ownerId = "owner-user-id";

      const story = { _id: ObjectId(storyId), sprint: ObjectId(sprintId) };
      const sprint = { _id: ObjectId(sprintId), project: ObjectId(sprintProjectId) };
      const project = { _id: ObjectId(sprintProjectId), student: ObjectId(ownerId) };

      mock.method(UserStory, "findById", async (_id) => story);
      mock.method(Sprint, "findById", async (_id) => sprint);
      mock.method(Project, "findById", async (_id) => project);
      mock.method(UserStory, "findByIdAndDelete", async () => {
        throw new Error("UserStory.findByIdAndDelete should not be called");
      });

      const req = {
        params: { id: urlProjectId, id_sprint: sprintId, id_userstory: storyId },
        auth: { userId: ownerId },
      };
      const res = makeRes();
      let next = makeNext();

      await deleteUserStory(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "Ce sprint n'appartient pas au projet indiqué.");
      assert.equal(next._calledWith.statusCode, 403);
      verifyNoResponseWasSent(res);
      verifyFindByIdAndDeleteNotCalled();
    });

    test("non-owner gets 403", async () => {
      const projectId = "project-1";
      const sprintId = "sprint-1";
      const storyId = "story-1";
      const ownerId = "owner-user-id";
      const intruderId = "intruder-user-id";

      const story = { _id: ObjectId(storyId), sprint: ObjectId(sprintId) };
      const sprint = { _id: ObjectId(sprintId), project: ObjectId(projectId) };
      const project = { _id: ObjectId(projectId), student: ObjectId(ownerId) };

      mock.method(UserStory, "findById", async (_id) => story);
      mock.method(Sprint, "findById", async (_id) => sprint);
      mock.method(Project, "findById", async (_id) => project);
      mock.method(UserStory, "findByIdAndDelete", async () => {
        throw new Error("UserStory.findByIdAndDelete should not be called");
      });

      const req = {
        params: { id: projectId, id_sprint: sprintId, id_userstory: storyId },
        auth: { userId: intruderId },
      };
      const res = makeRes();
      let next = makeNext();

      await deleteUserStory(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "Vous n'êtes pas autorisé à supprimer cette user story.");
      assert.equal(next._calledWith.statusCode, 403);
      verifyNoResponseWasSent(res);
      verifyFindByIdAndDeleteNotCalled();
    });

    test("sprint different from URL returns 403", async () => {
      const urlProjectId = "project-1";
      const urlSprintId = "sprint-1";
      const storySprintId = "sprint-2";
      const storyId = "story-1";
      const ownerId = "owner-user-id";

      const story = { _id: ObjectId(storyId), sprint: ObjectId(storySprintId) };
      const sprint = { _id: ObjectId(storySprintId), project: ObjectId(urlProjectId) };
      const project = { _id: ObjectId(urlProjectId), student: ObjectId(ownerId) };

      mock.method(UserStory, "findById", async (_id) => story);
      mock.method(Sprint, "findById", async (_id) => sprint);
      mock.method(Project, "findById", async (_id) => project);
      mock.method(UserStory, "findByIdAndDelete", async () => {
        throw new Error("UserStory.findByIdAndDelete should not be called");
      });

      const req = {
        params: { id: urlProjectId, id_sprint: urlSprintId, id_userstory: storyId },
        auth: { userId: ownerId },
      };
      const res = makeRes();
      let next = makeNext();

      await deleteUserStory(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "L'user story ne appartient pas au sprint indiqué.");
      assert.equal(next._calledWith.statusCode, 403);
      verifyNoResponseWasSent(res);
      verifyFindByIdAndDeleteNotCalled();
    });
  });

  test.describe("getUserStoriesBySprint", () => {
    test("owner can get user stories of own sprint", async () => {
      const projectId = "project-1";
      const sprintId = "sprint-1";
      const ownerId = "owner-user-id";

      const project = { _id: ObjectId(projectId), student: ObjectId(ownerId) };
      const sprint = { _id: ObjectId(sprintId), project: ObjectId(projectId) };
      const stories = [
        { _id: ObjectId("story-1"), sprint: ObjectId(sprintId), nom: "Story 1" },
        { _id: ObjectId("story-2"), sprint: ObjectId(sprintId), nom: "Story 2" },
      ];

      mock.method(Sprint, "findById", async (id) => (id.toString() === sprintId ? sprint : null));
      mock.method(Project, "findById", async (id) => (id.toString() === projectId ? project : null));
      mock.method(UserStory, "find", async (_filter) => stories);

      const req = {
        params: { id: projectId, id_sprint: sprintId },
        auth: { userId: ownerId },
      };
      const res = makeRes();
      const next = makeNext();

      await getUserStoriesBySprint(req, res, next);
      await new Promise(process.nextTick);

      compareError(next._calledWith, null, null);
      assert.equal(res._status, null);
      assert.ok(res._json);
      assert.equal(res._json.results, 2);
      assert.deepEqual(res._json.model, stories);
    });

    test("non-existing sprint returns 404", async () => {
      mock.method(Sprint, "findById", async () => null);
      mock.method(Project, "findById", async () => {
        throw new Error("Project.findById should not be called");
      });
      mock.method(UserStory, "find", async () => {
        throw new Error("UserStory.find should not be called");
      });

      const req = {
        params: { id: "project-1", id_sprint: "missing-sprint" },
        auth: { userId: "owner-user-id" },
      };
      const res = makeRes();
      let next = makeNext();

      await getUserStoriesBySprint(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "Sprint introuvable");
      assert.equal(next._calledWith.statusCode, 404);
      verifyNoResponseWasSent(res);
    });

    test("sprint belonging to wrong project returns 403", async () => {
      const urlProjectId = "project-1";
      const sprintProjectId = "project-2";
      const sprintId = "sprint-1";
      const ownerId = "owner-user-id";

      const project = { _id: ObjectId(sprintProjectId), student: ObjectId(ownerId) };
      const sprint = { _id: ObjectId(sprintId), project: ObjectId(sprintProjectId) };

      mock.method(Sprint, "findById", async (_id) => sprint);
      mock.method(Project, "findById", async (_id) => project);
      mock.method(UserStory, "find", async () => {
        throw new Error("UserStory.find should not be called");
      });

      const req = {
        params: { id: urlProjectId, id_sprint: sprintId },
        auth: { userId: ownerId },
      };
      const res = makeRes();
      let next = makeNext();

      await getUserStoriesBySprint(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "Ce sprint n'appartient pas au projet indiqué.");
      assert.equal(next._calledWith.statusCode, 403);
      verifyNoResponseWasSent(res);
    });

    test("non-existing project returns 404", async () => {
      const projectId = "project-1";
      const sprintId = "sprint-1";

      const sprint = { _id: ObjectId(sprintId), project: ObjectId(projectId) };

      mock.method(Sprint, "findById", async (_id) => sprint);
      mock.method(Project, "findById", async (_id) => null);
      mock.method(UserStory, "find", async () => {
        throw new Error("UserStory.find should not be called");
      });

      const req = {
        params: { id: projectId, id_sprint: sprintId },
        auth: { userId: "owner-user-id" },
      };
      const res = makeRes();
      let next = makeNext();

      await getUserStoriesBySprint(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "Projet introuvable");
      assert.equal(next._calledWith.statusCode, 404);
      verifyNoResponseWasSent(res);
    });

    test("non-owner gets 403", async () => {
      const projectId = "project-1";
      const sprintId = "sprint-1";
      const ownerId = "owner-user-id";
      const intruderId = "intruder-user-id";

      const project = { _id: ObjectId(projectId), student: ObjectId(ownerId) };
      const sprint = { _id: ObjectId(sprintId), project: ObjectId(projectId) };

      mock.method(Sprint, "findById", async (_id) => sprint);
      mock.method(Project, "findById", async (_id) => project);
      mock.method(UserStory, "find", async () => {
        throw new Error("UserStory.find should not be called");
      });

      const req = {
        params: { id: projectId, id_sprint: sprintId },
        auth: { userId: intruderId },
      };
      const res = makeRes();
      let next = makeNext();

      await getUserStoriesBySprint(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "Vous n'êtes pas autorisé à consulter les user stories de ce projet.");
      assert.equal(next._calledWith.statusCode, 403);
      verifyNoResponseWasSent(res);
    });

    test("no user story found returns 404", async () => {
      const projectId = "project-1";
      const sprintId = "sprint-1";
      const ownerId = "owner-user-id";

      const project = { _id: ObjectId(projectId), student: ObjectId(ownerId) };
      const sprint = { _id: ObjectId(sprintId), project: ObjectId(projectId) };

      mock.method(Sprint, "findById", async (_id) => sprint);
      mock.method(Project, "findById", async (_id) => project);
      mock.method(UserStory, "find", async () => []);

      const req = {
        params: { id: projectId, id_sprint: sprintId },
        auth: { userId: ownerId },
      };
      const res = makeRes();
      let next = makeNext();

      await getUserStoriesBySprint(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(next._calledWith instanceof Error);
      assert.equal(next._calledWith.message, "Aucune user story trouvée pour ce sprint");
      assert.equal(next._calledWith.statusCode, 404);
      verifyNoResponseWasSent(res);
    });
  });
});
