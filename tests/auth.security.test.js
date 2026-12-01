import { test } from "node:test";
import assert from "node:assert/strict";
import { mock } from "node:test";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import AppError from "../utils/appError.js";
import { loggedMiddleware } from "../middlewares/auth.js";
import { signin } from "../controllers/auth.js";
import { signinLimiter } from "../routes/auth.js";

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
    send() {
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

const ORIGINAL_JWT_SECRET = process.env.JWT_SECRET;

test.beforeEach(() => {
  mock.restoreAll();
  process.env.JWT_SECRET = "test-secret-12345";
});

test.afterEach(() => {
  if (ORIGINAL_JWT_SECRET) {
    process.env.JWT_SECRET = ORIGINAL_JWT_SECRET;
  } else {
    delete process.env.JWT_SECRET;
  }
  mock.restoreAll();
});

/* ---------------------------------------------------------
   loggedMiddleware tests
   --------------------------------------------------------- */

test.describe("loggedMiddleware", () => {
  test("allows a valid token", async () => {
    const validToken = jwt.sign({ userId: "user-123", role: "student" }, process.env.JWT_SECRET, { expiresIn: "1h" });

    mock.method(jwt, "verify", (token, secret) => {
      if (token === validToken) return { userId: "user-123", role: "student" };
      throw new Error("Invalid token");
    });
    mock.method(User, "findById", async (id) => {
      if (id === "user-123") return { _id: "user-123", email: "test@test.com", role: "student" };
      return null;
    });

    const req = { headers: { authorization: `Bearer ${validToken}` } };
    const res = makeRes();
    const next = makeNext();

    await loggedMiddleware(req, res, next);
    await new Promise(process.nextTick);

    assert.equal(next._calledWith, undefined, "next should have been called without error");
    assert.ok(req.auth, "req.auth should be set");
    assert.equal(req.auth.userId, "user-123");
    assert.equal(req.auth.role, "student");
  });

  test("returns 401 when no token provided", async () => {
    const req = { headers: {} };
    const res = makeRes();
    const next = makeNext();

    await loggedMiddleware(req, res, next);
    await new Promise(process.nextTick);

    assert.ok(next._calledWith instanceof AppError, "next should have been called with an AppError");
    assert.equal(next._calledWith.statusCode, 401, "should return 401");
    assert.equal(next._calledWith.message, "You are not logged in. Please log in to get access.");
  });

  test("returns 401 when token is invalid", async () => {
    mock.method(jwt, "verify", () => {
      throw new Error("jwt malformed");
    });

    const req = { headers: { authorization: "Bearer invalid-token" } };
    const res = makeRes();
    const next = makeNext();

    await loggedMiddleware(req, res, next);
    await new Promise(process.nextTick);

    assert.ok(next._calledWith instanceof AppError, "next should have been called with an AppError");
    assert.equal(next._calledWith.statusCode, 401, "should return 401 for invalid token");
    assert.equal(next._calledWith.message, "Invalid token. Please log in again.");
  });

  test("returns 401 when token is expired", async () => {
    const expiredToken = jwt.sign({ userId: "user-123", role: "student" }, process.env.JWT_SECRET, { expiresIn: "-1s" });

    mock.method(jwt, "verify", (token, secret) => {
      if (token === expiredToken) throw new Error("jwt expired");
      throw new Error("Invalid token");
    });
    mock.method(User, "findById", async (id) => {
      if (id === "user-123") return { _id: "user-123", email: "test@test.com", role: "student" };
      return null;
    });

    const req = { headers: { authorization: `Bearer ${expiredToken}` } };
    const res = makeRes();
    const next = makeNext();

    await loggedMiddleware(req, res, next);
    await new Promise(process.nextTick);

    assert.ok(next._calledWith instanceof AppError, "next should have been called with an AppError");
    assert.equal(next._calledWith.statusCode, 401, "should return 401 for expired token");
    assert.equal(next._calledWith.message, "Invalid token. Please log in again.");
  });

  test("does not expose internal JWT error messages", async () => {
    mock.method(jwt, "verify", () => {
      throw new Error("jwt malformed - internal details here");
    });

    const req = { headers: { authorization: "Bearer bad-token" } };
    const res = makeRes();
    const next = makeNext();

    await loggedMiddleware(req, res, next);
    await new Promise(process.nextTick);

    assert.ok(next._calledWith instanceof AppError, "next should have been called with an AppError");
    assert.equal(next._calledWith.statusCode, 401, "should return 401");
    assert.equal(next._calledWith.message, "Invalid token. Please log in again.");
    // Verify internal error message is not exposed
    assert.ok(!next._calledWith.message.includes("internal details"), "internal error details should not be exposed");
  });

  test("returns 404 when user no longer exists", async () => {
    const validToken = jwt.sign({ userId: "nonexistent-user", role: "student" }, process.env.JWT_SECRET, { expiresIn: "1h" });

    mock.method(jwt, "verify", (token, secret) => {
      if (token === validToken) return { userId: "nonexistent-user", role: "student" };
      throw new Error("Invalid token");
    });
    mock.method(User, "findById", async (id) => null);

    const req = { headers: { authorization: `Bearer ${validToken}` } };
    const res = makeRes();
    const next = makeNext();

    await loggedMiddleware(req, res, next);
    await new Promise(process.nextTick);

    assert.ok(next._calledWith instanceof AppError, "next should have been called with an AppError");
    assert.equal(next._calledWith.statusCode, 404, "should return 404 when user not found");
    assert.equal(next._calledWith.message, "The user belonging to this token no longer exists.");
  });
});

/* ---------------------------------------------------------
   signin controller tests
   --------------------------------------------------------- */

test.describe("signin", () => {
  test("returns 401 when user not found", async () => {
    mock.method(User, "findOne", async () => null);

    const req = { body: { email: "nonexistent@test.com", password: "password" } };
    const res = makeRes();
    const next = makeNext();

    await signin(req, res, next);
    await new Promise(process.nextTick);

    assert.ok(next._calledWith instanceof AppError, "next should have been called with an AppError");
    assert.equal(next._calledWith.statusCode, 401, "should return 401 when user not found");
    assert.equal(next._calledWith.message, "Invalid credentials");
  });

  test("returns 401 when password does not match", async () => {
    mock.method(User, "findOne", async () => ({
      _id: "user-123",
      email: "test@test.com",
      password: "$2b$10$hashedpassword",
      role: "student",
    }));

    // Mock bcrypt compare to return false
    const bcrypt = await import("bcrypt");
    mock.method(bcrypt.default, "compare", async (password, hash) => false);

    const req = { body: { email: "test@test.com", password: "wrong-password" } };
    const res = makeRes();
    const next = makeNext();

    await signin(req, res, next);
    await new Promise(process.nextTick);

    assert.ok(next._calledWith instanceof AppError, "next should have been called with an AppError");
    assert.equal(next._calledWith.statusCode, 401, "should return 401 when password does not match");
    assert.equal(next._calledWith.message, "Invalid credentials");
  });
});

/* ---------------------------------------------------------
   rate limiting tests
   --------------------------------------------------------- */

test.describe("rate limiting signin", () => {
  test("allows 10 requests then rejects the 11th with 429", async () => {
    // Use the real signinLimiter exported from routes/auth.js
    const isolatedIp = `10.99.99.${Math.floor(Math.random() * 254) + 1}`;

    const mockApp = {
      get: (key) => {
        if (key === "trust proxy") return false;
        return undefined;
      },
    };

    // Send 10 requests - all should pass
    for (let i = 0; i < 10; i++) {
      const req = {
        ip: isolatedIp,
        app: mockApp,
        socket: { remoteAddress: isolatedIp },
        headers: {},
      };
      const res = {
        statusCode: null,
        headers: {},
        locals: {},
        setHeader: function (name, value) {
          this.headers[name] = value;
        },
        status(code) {
          this.statusCode = code;
          return this;
        },
        json: function (payload) {
          this.payload = payload;
        },
        send: function (payload) {
          this.payload = payload;
        },
        on: function () {},
      };
      const next = function () {};

      await signinLimiter(req, res, next);
      assert.notEqual(res.statusCode, 429, `request ${i + 1} should not be rejected`);
    }

    // 11th request should be rejected with 429
    const req11 = {
      ip: isolatedIp,
      app: mockApp,
      socket: { remoteAddress: isolatedIp },
      headers: {},
    };
    const res11 = {
      statusCode: null,
      headers: {},
      locals: {},
      setHeader: function (name, value) {
        this.headers[name] = value;
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      json: function (payload) {
        this.payload = payload;
      },
      send: function (payload) {
        this.payload = payload;
      },
      on: function () {},
    };
    const next11 = function () {};

    await signinLimiter(req11, res11, next11);
    assert.equal(res11.statusCode, 429, "11th request should be rejected with 429");
    assert.ok(res11.payload, "response should have a body");
    assert.equal(res11.payload.status, "error", "status should be 'error'");
    assert.equal(res11.payload.message, "Too many login attempts. Please try again later.", "message should match");
  });
});