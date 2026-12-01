import { test } from "node:test";
import assert from "node:assert/strict";
import { mock } from "node:test";
import path from "path";
import fs from "fs";

import { ReportVersion } from "../models/reportVersion.model.js";
import { ReportHTML } from "../models/reportHTML.model.js";
import Project from "../models/Project.js";

import { downloadReport, getHTMLReportContent, isPathInside, UPLOADS_DIR, REPORTS_DIR } from "../controllers/reports.controller.js";

function ObjectId(value) {
  const obj = { toString: () => value };
  obj.equals = (other) => {
    if (other && typeof other.toString === "function") return other.toString() === value;
    return other === value;
  };
  return obj;
}

function makeRes() {
  const res = {
    _status: null,
    _json: null,
    _ended: false,
    _downloaded: null,
    _sentFile: null,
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
    download(p, name) {
      res._downloaded = { path: p, name };
      return res;
    },
    sendFile(p) {
      res._sentFile = p;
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

// Project mock with populate support (needed by checkProjectAccess)
function makeAuthorizedProject(ownerId) {
  const proj = {
    _id: new ObjectId("proj-1"),
    student: { _id: new ObjectId(ownerId) },
    companySupervisor: null,
    universitySupervisor: null,
    populate: function () {
      return proj; // mock populate returns same object
    },
  };
  return proj;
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

test.afterEach(() => mock.restoreAll());

/* ---------------------------------------------------------
   downloadReport security tests
   --------------------------------------------------------- */
test.describe("downloadReport", () => {
  test("authorized user can download a valid file", async () => {
    const reportId = "report-1";
    const projectId = "proj-1";
    const ownerId = "owner-user-id";
    const filePath = "storage/uploads/test.pdf";

    const report = {
      _id: new ObjectId(reportId),
      project: new ObjectId(projectId),
      fichier: filePath,
      version: "v1",
    };
    const project = makeAuthorizedProject(ownerId);

    mock.method(ReportVersion, "findById", async (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      return idStr === reportId ? report : null;
    });
    mock.method(Project, "findById", (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      const found = idStr === projectId ? project : null;
      return { populate: () => Promise.resolve(found) };
    });
    mock.method(fs, "existsSync", () => true);
    mock.method(fs, "realpathSync", () => path.resolve(filePath));

    const req = { params: { id: reportId }, auth: { userId: ownerId } };
    const res = makeRes();
    const next = makeNext();

    await downloadReport(req, res, next);
    await new Promise(process.nextTick);

    compareError(next._calledWith, null, null);
    assert.ok(res._downloaded, "res.download should have been called");
    assert.equal(
      res._downloaded.name,
      `rapport_${report.version}${path.extname(report.fichier)}`
    );
  });

  test("unauthorized user gets 403", async () => {
    const reportId = "report-1";
    const projectId = "proj-1";
    const ownerId = "owner-user-id";
    const intruderId = "intruder-user-id";

    const report = {
      _id: new ObjectId(reportId),
      project: new ObjectId(projectId),
      fichier: "storage/uploads/test.pdf",
      version: "v1",
    };
    const project = makeAuthorizedProject(ownerId);

    mock.method(ReportVersion, "findById", async (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      return idStr === reportId ? report : null;
    });
    mock.method(Project, "findById", (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      const found = idStr === projectId ? project : null;
      return { populate: () => Promise.resolve(found) };
    });

    const req = { params: { id: reportId }, auth: { userId: intruderId } };
    const res = makeRes();
    const next = makeNext();

    await downloadReport(req, res, next);
    await new Promise(process.nextTick);

    compareError(
      next._calledWith,
      "Vous n'êtes pas associé à ce projet",
      403
    );
    assert.equal(res._downloaded, null, "download should not be called");
  });

  test("path traversal with ../ is rejected", async () => {
    const reportId = "report-1";
    const projectId = "proj-1";
    const ownerId = "owner-user-id";

    const report = {
      _id: new ObjectId(reportId),
      project: new ObjectId(projectId),
      fichier: "storage/uploads/../../etc/passwd",
      version: "v1",
    };
    const project = makeAuthorizedProject(ownerId);

    mock.method(ReportVersion, "findById", async (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      return idStr === reportId ? report : null;
    });
    mock.method(Project, "findById", (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      const found = idStr === projectId ? project : null;
      return { populate: () => Promise.resolve(found) };
    });
    mock.method(fs, "existsSync", () => true);

    const req = { params: { id: reportId }, auth: { userId: ownerId } };
    const res = makeRes();
    const next = makeNext();

    await downloadReport(req, res, next);
    await new Promise(process.nextTick);

    compareError(
      next._calledWith,
      "Chemin de fichier invalide",
      400
    );
    assert.equal(res._downloaded, null, "download should not be called");
  });

  test("absolute path outside uploads is rejected", async () => {
    const reportId = "report-1";
    const projectId = "proj-1";
    const ownerId = "owner-user-id";

    const report = {
      _id: new ObjectId(reportId),
      project: new ObjectId(projectId),
      fichier: "C:/Windows/System32/config/SAM",
      version: "v1",
    };
    const project = makeAuthorizedProject(ownerId);

    mock.method(ReportVersion, "findById", async (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      return idStr === reportId ? report : null;
    });
    mock.method(Project, "findById", (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      const found = idStr === projectId ? project : null;
      return { populate: () => Promise.resolve(found) };
    });
    mock.method(fs, "existsSync", () => true);

    const req = { params: { id: reportId }, auth: { userId: ownerId } };
    const res = makeRes();
    const next = makeNext();

    await downloadReport(req, res, next);
    await new Promise(process.nextTick);

    compareError(
      next._calledWith,
      "Chemin de fichier invalide",
      400
    );
    assert.equal(res._downloaded, null, "download should not be called");
  });

  test("non-existent file returns 404", async () => {
    const reportId = "report-1";
    const projectId = "proj-1";
    const ownerId = "owner-user-id";

    const report = {
      _id: new ObjectId(reportId),
      project: new ObjectId(projectId),
      fichier: "storage/uploads/missing.pdf",
      version: "v1",
    };
    const project = makeAuthorizedProject(ownerId);

    mock.method(ReportVersion, "findById", async (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      return idStr === reportId ? report : null;
    });
    mock.method(Project, "findById", (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      const found = idStr === projectId ? project : null;
      return { populate: () => Promise.resolve(found) };
    });
    mock.method(fs, "existsSync", () => false);

    const req = { params: { id: reportId }, auth: { userId: ownerId } };
    const res = makeRes();
    const next = makeNext();

    await downloadReport(req, res, next);
    await new Promise(process.nextTick);

    compareError(
      next._calledWith,
      "Fichier introuvable sur le serveur",
      404
    );
    assert.equal(res._downloaded, null, "download should not be called");
  });

  test("non-existent report returns 404", async () => {
    mock.method(ReportVersion, "findById", async () => null);
    mock.method(Project, "findById", () => ({ populate: () => Promise.resolve(null) }));

    const req = { params: { id: "missing-report" }, auth: { userId: "owner-user-id" } };
    const res = makeRes();
    const next = makeNext();

    await downloadReport(req, res, next);
    await new Promise(process.nextTick);

    compareError(
      next._calledWith,
      "Rapport introuvable",
      404
    );
    assert.equal(res._downloaded, null, "download should not be called");
  });

  test("empty path is rejected", async () => {
    const reportId = "report-1";
    const projectId = "proj-1";
    const ownerId = "owner-user-id";

    const report = {
      _id: new ObjectId(reportId),
      project: new ObjectId(projectId),
      fichier: "",
      version: "v1",
    };
    const project = makeAuthorizedProject(ownerId);

    mock.method(ReportVersion, "findById", async (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      return idStr === reportId ? report : null;
    });
    mock.method(Project, "findById", (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      const found = idStr === projectId ? project : null;
      return { populate: () => Promise.resolve(found) };
    });

    const req = { params: { id: reportId }, auth: { userId: ownerId } };
    const res = makeRes();
    const next = makeNext();

    await downloadReport(req, res, next);
    await new Promise(process.nextTick);

    compareError(
      next._calledWith,
      "Chemin de fichier invalide",
      400
    );
    assert.equal(res._downloaded, null, "download should not be called");
  });
});

/* ---------------------------------------------------------
   getHTMLReportContent security tests
   --------------------------------------------------------- */
test.describe("getHTMLReportContent", () => {
  test("authorized user can read a valid HTML report", async () => {
    const reportId = "html-1";
    const projectId = "proj-1";
    const ownerId = "owner-user-id";
    const filePath = "storage/reports/test.html";

    const report = {
      _id: new ObjectId(reportId),
      project: new ObjectId(projectId),
      chemin: filePath,
    };
    const project = makeAuthorizedProject(ownerId);

    mock.method(ReportHTML, "findById", async (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      return idStr === reportId ? report : null;
    });
    mock.method(Project, "findById", (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      const found = idStr === projectId ? project : null;
      return { populate: () => Promise.resolve(found) };
    });
    mock.method(fs, "existsSync", () => true);
    mock.method(fs, "realpathSync", () => path.resolve(filePath));

    const req = { params: { id: reportId }, auth: { userId: ownerId } };
    const res = makeRes();
    const next = makeNext();

    await getHTMLReportContent(req, res, next);
    await new Promise(process.nextTick);

    compareError(next._calledWith, null, null);
    assert.ok(res._sentFile, "res.sendFile should have been called");
    assert.ok(
      res._sentFile.endsWith(".html"),
      `sent file should be HTML, got: ${res._sentFile}`
    );
  });

  test("unauthorized user gets 403", async () => {
    const reportId = "html-1";
    const projectId = "proj-1";
    const ownerId = "owner-user-id";
    const intruderId = "intruder-user-id";

    const report = {
      _id: new ObjectId(reportId),
      project: new ObjectId(projectId),
      chemin: "storage/reports/test.html",
    };
    const project = makeAuthorizedProject(ownerId);

    mock.method(ReportHTML, "findById", async (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      return idStr === reportId ? report : null;
    });
    mock.method(Project, "findById", (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      const found = idStr === projectId ? project : null;
      return { populate: () => Promise.resolve(found) };
    });

    const req = { params: { id: reportId }, auth: { userId: intruderId } };
    const res = makeRes();
    const next = makeNext();

    await getHTMLReportContent(req, res, next);
    await new Promise(process.nextTick);

    compareError(
      next._calledWith,
      "Vous n'êtes pas associé à ce projet",
      403
    );
    assert.equal(res._sentFile, null, "sendFile should not be called");
  });

  test("path traversal with ../ is rejected", async () => {
    const reportId = "html-1";
    const projectId = "proj-1";
    const ownerId = "owner-user-id";

    const report = {
      _id: new ObjectId(reportId),
      project: new ObjectId(projectId),
      chemin: "storage/reports/../../etc/passwd",
    };
    const project = makeAuthorizedProject(ownerId);

    mock.method(ReportHTML, "findById", async (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      return idStr === reportId ? report : null;
    });
    mock.method(Project, "findById", (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      const found = idStr === projectId ? project : null;
      return { populate: () => Promise.resolve(found) };
    });
    mock.method(fs, "existsSync", () => true);

    const req = { params: { id: reportId }, auth: { userId: ownerId } };
    const res = makeRes();
    const next = makeNext();

    await getHTMLReportContent(req, res, next);
    await new Promise(process.nextTick);

    compareError(
      next._calledWith,
      "Chemin de fichier invalide",
      400
    );
    assert.equal(res._sentFile, null, "sendFile should not be called");
  });

  test("absolute path outside reports is rejected", async () => {
    const reportId = "html-1";
    const projectId = "proj-1";
    const ownerId = "owner-user-id";

    const report = {
      _id: new ObjectId(reportId),
      project: new ObjectId(projectId),
      chemin: "C:/Windows/System32/config/SAM",
    };
    const project = makeAuthorizedProject(ownerId);

    mock.method(ReportHTML, "findById", async (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      return idStr === reportId ? report : null;
    });
    mock.method(Project, "findById", (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      const found = idStr === projectId ? project : null;
      return { populate: () => Promise.resolve(found) };
    });
    mock.method(fs, "existsSync", () => true);

    const req = { params: { id: reportId }, auth: { userId: ownerId } };
    const res = makeRes();
    const next = makeNext();

    await getHTMLReportContent(req, res, next);
    await new Promise(process.nextTick);

    compareError(
      next._calledWith,
      "Chemin de fichier invalide",
      400
    );
    assert.equal(res._sentFile, null, "sendFile should not be called");
  });

  test("non-existent file returns 404", async () => {
    const reportId = "html-1";
    const projectId = "proj-1";
    const ownerId = "owner-user-id";

    const report = {
      _id: new ObjectId(reportId),
      project: new ObjectId(projectId),
      chemin: "storage/reports/missing.html",
    };
    const project = makeAuthorizedProject(ownerId);

    mock.method(ReportHTML, "findById", async (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      return idStr === reportId ? report : null;
    });
    mock.method(Project, "findById", (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      const found = idStr === projectId ? project : null;
      return { populate: () => Promise.resolve(found) };
    });
    mock.method(fs, "existsSync", () => false);

    const req = { params: { id: reportId }, auth: { userId: ownerId } };
    const res = makeRes();
    const next = makeNext();

    await getHTMLReportContent(req, res, next);
    await new Promise(process.nextTick);

    compareError(
      next._calledWith,
      "Fichier HTML introuvable sur le serveur",
      404
    );
    assert.equal(res._sentFile, null, "sendFile should not be called");
  });

  test("non-existent report returns 404", async () => {
    mock.method(ReportHTML, "findById", async () => null);
    mock.method(Project, "findById", () => ({ populate: () => Promise.resolve(null) }));

    const req = { params: { id: "missing-html" }, auth: { userId: "owner-user-id" } };
    const res = makeRes();
    const next = makeNext();

    await getHTMLReportContent(req, res, next);
    await new Promise(process.nextTick);

    compareError(
      next._calledWith,
      "Rapport HTML introuvable",
      404
    );
    assert.equal(res._sentFile, null, "sendFile should not be called");
  });

  test("empty path is rejected", async () => {
    const reportId = "html-1";
    const projectId = "proj-1";
    const ownerId = "owner-user-id";

    const report = {
      _id: new ObjectId(reportId),
      project: new ObjectId(projectId),
      chemin: "",
    };
    const project = makeAuthorizedProject(ownerId);

    mock.method(ReportHTML, "findById", async (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      return idStr === reportId ? report : null;
    });
    mock.method(Project, "findById", (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      const found = idStr === projectId ? project : null;
      return { populate: () => Promise.resolve(found) };
    });

    const req = { params: { id: reportId }, auth: { userId: ownerId } };
    const res = makeRes();
    const next = makeNext();

    await getHTMLReportContent(req, res, next);
    await new Promise(process.nextTick);

    compareError(
      next._calledWith,
      "Chemin de fichier invalide",
      400
    );
    assert.equal(res._sentFile, null, "sendFile should not be called");
  });
});

/* ---------------------------------------------------------
   Targeted tests for improved isPathInside + symlinks
   --------------------------------------------------------- */
test.describe("isPathInside helper", () => {
  test("allows a subdirectory whose name starts with ..", () => {
    const target = path.join(UPLOADS_DIR, "..hidden", "file.pdf");
    assert.equal(isPathInside(UPLOADS_DIR, target), true);
  });

  test("rejects actual parent traversal (..)", () => {
    const target = path.join(UPLOADS_DIR, "..", "secret.pdf");
    assert.equal(isPathInside(UPLOADS_DIR, target), false);
  });

  test("rejects the base directory itself", () => {
    assert.equal(isPathInside(UPLOADS_DIR, UPLOADS_DIR), false);
  });

  test("rejects empty / non-string", () => {
    assert.equal(isPathInside(UPLOADS_DIR, ""), false);
    assert.equal(isPathInside(UPLOADS_DIR, null), false);
    assert.equal(isPathInside(UPLOADS_DIR, 42), false);
  });

  test("rejects absolute path outside base", () => {
    assert.equal(isPathInside(UPLOADS_DIR, "C:/Windows/System32/config/SAM"), false);
  });
});

test.describe("downloadReport - symlink protection", () => {
  test("symlink resolving outside uploads is rejected", async () => {
    const reportId = "report-sym";
    const projectId = "proj-1";
    const ownerId = "owner-user-id";

    const report = {
      _id: new ObjectId(reportId),
      project: new ObjectId(projectId),
      fichier: "storage/uploads/evil-link.pdf",
      version: "v1",
    };
    const project = makeAuthorizedProject(ownerId);

    mock.method(ReportVersion, "findById", async (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      return idStr === reportId ? report : null;
    });
    mock.method(Project, "findById", (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      const found = idStr === projectId ? project : null;
      return { populate: () => Promise.resolve(found) };
    });
    mock.method(fs, "existsSync", () => true);
    mock.method(fs, "realpathSync", () => "C:/Windows/System32/config/SAM");

    const req = { params: { id: reportId }, auth: { userId: ownerId } };
    const res = makeRes();
    const next = makeNext();

    await downloadReport(req, res, next);
    await new Promise(process.nextTick);

    compareError(next._calledWith, "Chemin de fichier invalide", 400);
    assert.equal(res._downloaded, null, "download should not be called");
  });

  test("valid file in ..-prefixed directory is allowed", async () => {
    const reportId = "report-dotdotdir";
    const projectId = "proj-1";
    const ownerId = "owner-user-id";
    const filePath = "storage/uploads/..hidden/test.pdf";

    const report = {
      _id: new ObjectId(reportId),
      project: new ObjectId(projectId),
      fichier: filePath,
      version: "v1",
    };
    const project = makeAuthorizedProject(ownerId);

    mock.method(ReportVersion, "findById", async (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      return idStr === reportId ? report : null;
    });
    mock.method(Project, "findById", (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      const found = idStr === projectId ? project : null;
      return { populate: () => Promise.resolve(found) };
    });
    mock.method(fs, "existsSync", () => true);
    mock.method(fs, "realpathSync", () => path.resolve(filePath));

    const req = { params: { id: reportId }, auth: { userId: ownerId } };
    const res = makeRes();
    const next = makeNext();

    await downloadReport(req, res, next);
    await new Promise(process.nextTick);

    compareError(next._calledWith, null, null);
    assert.ok(res._downloaded, "res.download should have been called");
  });
});

test.describe("getHTMLReportContent - symlink protection", () => {
  test("symlink resolving outside reports is rejected", async () => {
    const reportId = "html-sym";
    const projectId = "proj-1";
    const ownerId = "owner-user-id";

    const report = {
      _id: new ObjectId(reportId),
      project: new ObjectId(projectId),
      chemin: "storage/reports/evil-link.html",
    };
    const project = makeAuthorizedProject(ownerId);

    mock.method(ReportHTML, "findById", async (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      return idStr === reportId ? report : null;
    });
    mock.method(Project, "findById", (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      const found = idStr === projectId ? project : null;
      return { populate: () => Promise.resolve(found) };
    });
    mock.method(fs, "existsSync", () => true);
    mock.method(fs, "realpathSync", () => "C:/Windows/System32/config/SAM");

    const req = { params: { id: reportId }, auth: { userId: ownerId } };
    const res = makeRes();
    const next = makeNext();

    await getHTMLReportContent(req, res, next);
    await new Promise(process.nextTick);

    compareError(next._calledWith, "Chemin de fichier invalide", 400);
    assert.equal(res._sentFile, null, "sendFile should not be called");
  });

  test("valid file in ..-prefixed directory is allowed", async () => {
    const reportId = "html-dotdotdir";
    const projectId = "proj-1";
    const ownerId = "owner-user-id";
    const filePath = "storage/reports/..hidden/test.html";

    const report = {
      _id: new ObjectId(reportId),
      project: new ObjectId(projectId),
      chemin: filePath,
    };
    const project = makeAuthorizedProject(ownerId);

    mock.method(ReportHTML, "findById", async (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      return idStr === reportId ? report : null;
    });
    mock.method(Project, "findById", (id) => {
      const idStr = typeof id === "string" ? id : id?.toString?.() || "";
      const found = idStr === projectId ? project : null;
      return { populate: () => Promise.resolve(found) };
    });
    mock.method(fs, "existsSync", () => true);
    mock.method(fs, "realpathSync", () => path.resolve(filePath));

    const req = { params: { id: reportId }, auth: { userId: ownerId } };
    const res = makeRes();
    const next = makeNext();

    await getHTMLReportContent(req, res, next);
    await new Promise(process.nextTick);

    compareError(next._calledWith, null, null);
    assert.ok(res._sentFile, "res.sendFile should have been called");
  });
});
