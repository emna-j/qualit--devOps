import { test } from "node:test";
import assert from "node:assert/strict";
import { mock } from "node:test";

import Meeting from "../models/Meeting.js";
import meetingController from "../controllers/meetingController.js";

const {
  createMeeting,
  getMeetings,
  getMeetingById,
  updateMeeting,
  deleteMeeting,
} = meetingController;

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

function verifyFindByIdAndUpdateNotCalled() {
  assert.equal(Meeting.findByIdAndUpdate.mock.callCount(), 0, "Meeting.findByIdAndUpdate should not be called");
}

function verifyFindByIdAndDeleteNotCalled() {
  assert.equal(Meeting.findByIdAndDelete.mock.callCount(), 0, "Meeting.findByIdAndDelete should not be called");
}

test.describe("Meeting security", () => {
  test.afterEach(() => {
    mock.restoreAll();
  });

  test.describe("createMeeting", () => {
        test("owner can create their own meeting", async () => {
          const ownerId = "owner-user-id";
          const ownerIdHex = "000000000000000000000001";

          const req = {
            auth: { userId: ownerIdHex },
            body: {
              title: "Standup",
              agenda: "Daily sync",
              datePlanned: new Date().toISOString(),
              createdBy: "hacker-id",
            },
          };
          const res = makeRes();
          let capturedMeeting;
          const originalSave = Meeting.prototype.save;
          Meeting.prototype.save = async function () {
            capturedMeeting = this;
            return this;
          };
          await createMeeting(req, res, makeNext());
          Meeting.prototype.save = originalSave;
          await new Promise(process.nextTick);

          assert.equal(res._status, 201);
          assert.ok(res._json);
          assert.ok(res._json.createdBy);
          assert.equal(res._json.createdBy.toString(), ownerIdHex, 'createdBy should equal ownerIdHex');
          assert.notStrictEqual(res._json.createdBy.toString(), "hacker-id");
        });

        test("createdBy is always forced to req.auth.userId", async () => {
          const ownerId = "owner-user-id";
          const ownerIdHex = "000000000000000000000001";

          const req = {
            auth: { userId: ownerIdHex },
            body: {
              title: "Retro",
              agenda: "Retro notes",
              datePlanned: new Date().toISOString(),
              createdBy: "other-user",
            },
          };
          const res = makeRes();
          let capturedMeeting;
          const originalSave = Meeting.prototype.save;
          Meeting.prototype.save = async function () {
            capturedMeeting = this;
            return this;
          };
          await createMeeting(req, res, makeNext());
          Meeting.prototype.save = originalSave;
          await new Promise(process.nextTick);

          assert.ok(res._json);
          assert.ok(res._json.createdBy);
          assert.equal(res._json.createdBy.toString(), ownerIdHex);
          assert.notStrictEqual(res._json.createdBy.toString(), "other-user");
    });

    test("body createdBy is ignored by the controller", async () => {
      const ownerId = "owner-user-id";
      const attemptedId = "hacker-id";
      const ownerIdHex = "000000000000000000000001";

      const req = {
        auth: { userId: ownerIdHex },
        body: {
          title: "Standup",
          agenda: "Daily sync",
          datePlanned: new Date().toISOString(),
          createdBy: attemptedId,
        },
      };
      const res = makeRes();

      let capturedMeeting;
      const originalSave = Meeting.prototype.save;
      Meeting.prototype.save = async function () {
        capturedMeeting = this;
        return this;
      };
      await createMeeting(req, res, makeNext());
      Meeting.prototype.save = originalSave;
      await new Promise(process.nextTick);

      assert.ok(res._json);
      assert.equal(res._json.createdBy.toString(), ownerIdHex);
    });
  });

  test.describe("getMeetings", () => {
    test("returns only the connected user meetings", async () => {
      const ownerId = "owner-user-id";
      const meetings = [
        { _id: ObjectId("meeting-1"), title: "Meeting 1", createdBy: ObjectId(ownerId) },
        { _id: ObjectId("meeting-2"), title: "Meeting 2", createdBy: ObjectId(ownerId) },
      ];

      const findMock = mock.method(Meeting, "find", async (_filter) => meetings);

      const req = {
        auth: { userId: ownerId },
      };
      const res = makeRes();

      await getMeetings(req, res, makeNext());
      await new Promise(process.nextTick);

      assert.deepStrictEqual(findMock.mock.calls[0].arguments[0], { createdBy: ownerId });
      assert.equal(res._status, null);
      assert.ok(res._json);
      assert.equal(res._json.length, 2);
      assert.deepStrictEqual(res._json[0], meetings[0]);
      assert.deepStrictEqual(res._json[1], meetings[1]);
      assert.equal(Meeting.find.mock.callCount(), 1);
    });

    test("ignores meetings created by another user", async () => {
      const ownerId = "owner-user-id";
      const meetings = [
        { _id: ObjectId("meeting-1"), title: "Mine", createdBy: ObjectId(ownerId) },
      ];

      const findMock = mock.method(Meeting, "find", async (_filter) => meetings);

      const req = {
        auth: { userId: ownerId },
      };
      const res = makeRes();

      await getMeetings(req, res, makeNext());
      await new Promise(process.nextTick);

      assert.deepStrictEqual(findMock.mock.calls[0].arguments[0], { createdBy: ownerId });
      assert.ok(res._json);
      assert.equal(res._json.length, 1);
      assert.deepStrictEqual(res._json[0], meetings[0]);
    });
  });

  test.describe("getMeetingById", () => {
    test("owner can get own meeting", async () => {
      const ownerId = "owner-user-id";
      const meetingId = "meeting-1";

      const meeting = {
        _id: ObjectId(meetingId),
        title: "Standup",
        createdBy: ObjectId(ownerId),
      };

      mock.method(Meeting, "findById", async (id) => (id.toString() === meetingId ? meeting : null));

      const req = {
        params: { id: meetingId },
        auth: { userId: ownerId },
      };
      const res = makeRes();
      const next = makeNext();

      await getMeetingById(req, res, next);
      await new Promise(process.nextTick);

      assert.equal(next._calledWith, null);
      assert.equal(res._status, null);
      assert.ok(res._json);
      assert.deepStrictEqual(res._json, meeting);
    });

    test("non-existing meeting returns 404", async () => {
      const ownerId = "owner-user-id";

      mock.method(Meeting, "findById", async () => null);

      const req = {
        params: { id: "missing-meeting" },
        auth: { userId: ownerId },
      };
      const res = makeRes();
      const next = makeNext();

      await getMeetingById(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(res._status);
      assert.ok(res._json);
      assert.equal(res._status, 404);
      assert.deepStrictEqual(res._json, { message: "Meeting not found" });
    });

    test("non-owner gets 403", async () => {
      const ownerId = "owner-user-id";
      const intruderId = "intruder-user-id";
      const meetingId = "meeting-1";

      const meeting = {
        _id: ObjectId(meetingId),
        title: "Secret meeting",
        createdBy: ObjectId(ownerId),
      };

      mock.method(Meeting, "findById", async (_id) => meeting);

      const req = {
        params: { id: meetingId },
        auth: { userId: intruderId },
      };
      const res = makeRes();
      const next = makeNext();

      await getMeetingById(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(res._status);
      assert.ok(res._json);
      assert.equal(res._status, 403);
      assert.deepStrictEqual(res._json, {
        message: "You are not authorized to view this meeting.",
      });
    });
  });

  test.describe("updateMeeting", () => {
    test("owner can update own meeting", async () => {
      const ownerId = "owner-user-id";
      const meetingId = "meeting-1";

      const meeting = {
        _id: ObjectId(meetingId),
        title: "Old title",
        agenda: "Old agenda",
        datePlanned: new Date().toISOString(),
        createdBy: ObjectId(ownerId),
      };
      const updatedMeeting = {
        _id: ObjectId(meetingId),
        title: "New title",
        agenda: "New agenda",
        datePlanned: new Date().toISOString(),
        createdBy: ObjectId(ownerId),
      };

      mock.method(Meeting, "findById", async (id) => (id.toString() === meetingId ? meeting : null));
      mock.method(Meeting, "findByIdAndUpdate", async (_id, _update, _opts) => updatedMeeting);

      const req = {
        params: { id: meetingId },
        auth: { userId: ownerId },
        body: {
          title: "New title",
          agenda: "New agenda",
          datePlanned: new Date().toISOString(),
          dateCompleted: new Date().toISOString(),
          userStory: "story-1",
          task: "task-1",
          reportVersion: "report-1",
          createdBy: "hacker-id",
          isValidated: true,
          validatedBy: "admin-id",
        },
      };
      const res = makeRes();
      const next = makeNext();

      await updateMeeting(req, res, next);
      await new Promise(process.nextTick);

      assert.equal(next._calledWith, null);
      assert.equal(res._status, null);
      assert.ok(res._json);
      assert.deepStrictEqual(res._json, updatedMeeting);

      const calledUpdate = Meeting.findByIdAndUpdate.mock.calls[0].arguments[1];
      assert.equal(calledUpdate.title, "New title");
      assert.equal(calledUpdate.agenda, "New agenda");
      assert.equal(calledUpdate.userStory, "story-1");
      assert.equal(calledUpdate.task, "task-1");
      assert.equal(calledUpdate.reportVersion, "report-1");
      assert.equal(calledUpdate.createdBy, undefined);
      assert.equal(calledUpdate.isValidated, undefined);
      assert.equal(calledUpdate.validatedBy, undefined);
    });

    test("non-existing meeting returns 404", async () => {
      const ownerId = "owner-user-id";

      mock.method(Meeting, "findById", async () => null);
      mock.method(Meeting, "findByIdAndUpdate", async () => {
        throw new Error("Meeting.findByIdAndUpdate should not be called");
      });

      const req = {
        params: { id: "missing-meeting" },
        auth: { userId: ownerId },
        body: { title: "Should not matter" },
      };
      const res = makeRes();
      const next = makeNext();

      await updateMeeting(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(res._status);
      assert.ok(res._json);
      assert.equal(res._status, 404);
      assert.deepStrictEqual(res._json, { message: "Meeting not found" });
      verifyFindByIdAndUpdateNotCalled();
    });

    test("non-owner gets 403", async () => {
      const ownerId = "owner-user-id";
      const intruderId = "intruder-user-id";
      const meetingId = "meeting-1";

      const meeting = {
        _id: ObjectId(meetingId),
        title: "Secret meeting",
        createdBy: ObjectId(ownerId),
      };

      mock.method(Meeting, "findById", async (_id) => meeting);
      mock.method(Meeting, "findByIdAndUpdate", async () => {
        throw new Error("Meeting.findByIdAndUpdate should not be called");
      });

      const req = {
        params: { id: meetingId },
        auth: { userId: intruderId },
        body: { title: "Hacked" },
      };
      const res = makeRes();
      const next = makeNext();

      await updateMeeting(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(res._status);
      assert.ok(res._json);
      assert.equal(res._status, 403);
      assert.deepStrictEqual(res._json, {
        message: "You are not authorized to update this meeting.",
      });
      verifyFindByIdAndUpdateNotCalled();
    });

    test("createdBy cannot be overwritten", async () => {
      const ownerId = "owner-user-id";
      const meetingId = "meeting-1";

      const dateValue = new Date().toISOString();

      const meeting = {
        _id: ObjectId(meetingId),
        title: "Standup",
        agenda: "Daily sync",
        datePlanned: dateValue,
        createdBy: ObjectId(ownerId),
      };
      const updatedMeeting = {
        _id: ObjectId(meetingId),
        title: "Standup",
        agenda: "Daily sync",
        datePlanned: dateValue,
        createdBy: ObjectId(ownerId),
      };

      mock.method(Meeting, "findById", async (id) => (id === meetingId ? meeting : null));
      mock.method(Meeting, "findByIdAndUpdate", async (_id, _update, _opts) => updatedMeeting);

      const req = {
        params: { id: meetingId },
        auth: { userId: ownerId },
        body: { title: "Standup", createdBy: "hacker-id", isValidated: true, validatedBy: "admin-id" },
      };
      const res = makeRes();
      const next = makeNext();

      await updateMeeting(req, res, next);
      await new Promise(process.nextTick);

      assert.equal(next._calledWith, null);
      assert.ok(res._json);
      assert.deepStrictEqual(res._json, updatedMeeting);

      const calledUpdate = Meeting.findByIdAndUpdate.mock.calls[0].arguments[1];
      assert.equal(calledUpdate.createdBy, undefined);
      assert.equal(calledUpdate.isValidated, undefined);
      assert.equal(calledUpdate.validatedBy, undefined);
    });
  });

  test.describe("deleteMeeting", () => {
    test("owner can delete own meeting", async () => {
      const ownerId = "owner-user-id";
      const meetingId = "meeting-1";

      const meeting = {
        _id: ObjectId(meetingId),
        title: "Standup",
        createdBy: ObjectId(ownerId),
      };

      mock.method(Meeting, "findById", async (id) => (id.toString() === meetingId ? meeting : null));
      mock.method(Meeting, "findByIdAndDelete", async (_id) => undefined);

      const req = {
        params: { id: meetingId },
        auth: { userId: ownerId },
      };
      const res = makeRes();
      const next = makeNext();

      await deleteMeeting(req, res, next);
      await new Promise(process.nextTick);

      compareError(next._calledWith, null, null);
      assert.equal(res._status, null);
      assert.ok(res._json);
      assert.deepStrictEqual(res._json, { message: "Meeting deleted successfully" });
      assert.equal(Meeting.findByIdAndDelete.mock.callCount(), 1);
    });

    test("non-existing meeting returns 404", async () => {
      const ownerId = "owner-user-id";

      mock.method(Meeting, "findById", async () => null);
      mock.method(Meeting, "findByIdAndDelete", async () => {
        throw new Error("Meeting.findByIdAndDelete should not be called");
      });

      const req = {
        params: { id: "missing-meeting" },
        auth: { userId: ownerId },
      };
      const res = makeRes();
      const next = makeNext();

      await deleteMeeting(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(res._status);
      assert.ok(res._json);
      assert.equal(res._status, 404);
      assert.deepStrictEqual(res._json, { message: "Meeting not found" });
      verifyFindByIdAndDeleteNotCalled();
    });

    test("non-owner gets 403", async () => {
      const ownerId = "owner-user-id";
      const intruderId = "intruder-user-id";
      const meetingId = "meeting-1";

      const meeting = {
        _id: ObjectId(meetingId),
        title: "Secret meeting",
        createdBy: ObjectId(ownerId),
      };

      mock.method(Meeting, "findById", async (_id) => meeting);
      mock.method(Meeting, "findByIdAndDelete", async () => {
        throw new Error("Meeting.findByIdAndDelete should not be called");
      });

      const req = {
        params: { id: meetingId },
        auth: { userId: intruderId },
      };
      const res = makeRes();
      const next = makeNext();

      await deleteMeeting(req, res, next);
      await new Promise(process.nextTick);

      assert.ok(res._status);
      assert.ok(res._json);
      assert.equal(res._status, 403);
      assert.deepStrictEqual(res._json, {
        message: "You are not authorized to delete this meeting.",
      });
      verifyFindByIdAndDeleteNotCalled();
    });
  });
});
