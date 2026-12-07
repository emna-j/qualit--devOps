import { describe, test, expect, jest, beforeEach } from "@jest/globals";
import mongoose from "mongoose";

const USER = "64b7f0c2a1b2c3d4e5f60001";
const OTHER = "64b7f0c2a1b2c3d4e5f60002";
const PROJECT = "64b7f0c2a1b2c3d4e5f60003";
const VERSION = "64b7f0c2a1b2c3d4e5f60004";

const projectFindById = jest.fn();
const reportVersionFind = jest.fn();

jest.unstable_mockModule("../../models/Project.js", () => ({
  default: { findById: projectFindById },
}));

jest.unstable_mockModule("../../models/reportVersion.model.js", () => ({
  ReportVersion: { find: reportVersionFind },
}));

jest.unstable_mockModule("../../models/reportHTML.model.js", () => ({
  ReportHTML: {},
}));

jest.unstable_mockModule("../../utils/report.js", () => ({}));

const { getProjectReportVersions } = await import(
  "../../controllers/reports.controller.js"
);
const { isStudentOrSupervisor } = await import("../../middlewares/auth.js");

// Mimics a Mongoose query: awaitable and chainable with sort()/populate()
const query = (value) => {
  const q = {
    sort: () => q,
    populate: () => q,
    then: (resolve, reject) => Promise.resolve(value).then(resolve, reject),
  };
  return q;
};

const runController = (handler, { auth, params = {} } = {}) =>
  new Promise((resolve) => {
    let statusCode = 200;
    const res = {
      status: jest.fn((code) => {
        statusCode = code;
        return res;
      }),
      json: jest.fn((payload) => resolve({ statusCode, body: payload })),
    };

    handler({ auth, params }, res, (error) => resolve({ statusCode, error }));
  });

const runMiddleware = (req) =>
  new Promise((resolve) => {
    const next = jest.fn((value) => resolve(value));
    isStudentOrSupervisor(req, {}, next);
  });

beforeEach(() => {
  jest.resetAllMocks();
});

describe("isStudentOrSupervisor (SEC-06)", () => {
  test.each(["student", "university_supervisor", "company_supervisor"])(
    "lets a %s through",
    async (role) => {
      const error = await runMiddleware({ auth: { userId: USER, role } });

      expect(error).toBeUndefined();
    }
  );

  test("forbids any other role", async () => {
    const error = await runMiddleware({ auth: { userId: USER, role: "admin" } });

    expect(error.statusCode).toBe(403);
  });

  test("forbids an unauthenticated request", async () => {
    const error = await runMiddleware({});

    expect(error.statusCode).toBe(403);
  });
});

describe("getProjectReportVersions (SEC-06)", () => {
  const oid = (id) => new mongoose.Types.ObjectId(id);
  const project = {
    _id: oid(PROJECT),
    student: { _id: oid(USER) },
    companySupervisor: { _id: oid(OTHER) },
    universitySupervisor: { _id: oid(OTHER) },
  };

  test("returns the versions to the student of the project", async () => {
    projectFindById.mockReturnValue(query(project));
    reportVersionFind.mockReturnValue(query([{ _id: VERSION }]));

    const { statusCode, body, error } = await runController(
      getProjectReportVersions,
      { auth: { userId: USER, role: "student" }, params: { projectId: PROJECT } }
    );

    expect(error).toBeUndefined();
    expect(statusCode).toBe(200);
    expect(body.count).toBe(1);
    expect(reportVersionFind).toHaveBeenCalledWith({ project: PROJECT });
  });

  test.each(["university_supervisor", "company_supervisor"])(
    "returns the versions to the %s of the project",
    async (role) => {
      projectFindById.mockReturnValue(query(project));
      reportVersionFind.mockReturnValue(query([]));

      const { statusCode, error } = await runController(
        getProjectReportVersions,
        {
          auth: { userId: OTHER, role },
          params: { projectId: PROJECT },
        }
      );

      expect(error).toBeUndefined();
      expect(statusCode).toBe(200);
    }
  );

  test("still forbids a user who is not a member of the project", async () => {
    projectFindById.mockReturnValue(query(project));

    const { error } = await runController(getProjectReportVersions, {
      auth: { userId: "64b7f0c2a1b2c3d4e5f60099", role: "student" },
      params: { projectId: PROJECT },
    });

    expect(error.statusCode).toBe(403);
    expect(reportVersionFind).not.toHaveBeenCalled();
  });

  test("returns 404 for an unknown project", async () => {
    projectFindById.mockReturnValue(query(null));

    const { error } = await runController(getProjectReportVersions, {
      auth: { userId: USER, role: "student" },
      params: { projectId: PROJECT },
    });

    expect(error.statusCode).toBe(404);
    expect(reportVersionFind).not.toHaveBeenCalled();
  });
});
