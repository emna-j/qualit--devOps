import { describe, test, expect, jest, beforeEach } from "@jest/globals";
import jwt from "jsonwebtoken";

process.env.JWT_SECRET = "test-secret";

const findById = jest.fn();

jest.unstable_mockModule("../../models/User.js", () => ({
  default: { findById },
}));

const { loggedMiddleware } = await import("../../middlewares/auth.js");

const userId = "64b7f0c2a1b2c3d4e5f60001";

const tokenFor = (payload, options = {}) =>
  jwt.sign(payload, process.env.JWT_SECRET, options);

const callMiddleware = (authorization) =>
  new Promise((resolve) => {
    const req = { headers: authorization ? { authorization } : {} };
    loggedMiddleware(req, {}, (error) => resolve({ error, req }));
  });

beforeEach(() => {
  findById.mockReset();
});

describe("loggedMiddleware (P01/P02)", () => {
  test("rejects a request without a token with 401", async () => {
    const { error } = await callMiddleware(undefined);

    expect(error.statusCode).toBe(401);
    expect(error.message).toMatch(/not logged in/i);
    expect(findById).not.toHaveBeenCalled();
  });

  test("rejects an expired token with 401 instead of a 500", async () => {
    const expired = tokenFor({ userId }, { expiresIn: -10 });
    const { error } = await callMiddleware(`Bearer ${expired}`);

    expect(error.statusCode).toBe(401);
    expect(error.message).toMatch(/session has expired/i);
    expect(findById).not.toHaveBeenCalled();
  });

  test("rejects a malformed token with 401", async () => {
    const { error } = await callMiddleware("Bearer not-a-jwt");

    expect(error.statusCode).toBe(401);
    expect(error.message).toMatch(/invalid or malformed token/i);
  });

  test("rejects a token signed with another secret with 401", async () => {
    const forged = jwt.sign({ userId }, "another-secret");
    const { error } = await callMiddleware(`Bearer ${forged}`);

    expect(error.statusCode).toBe(401);
    expect(error.message).toMatch(/invalid or malformed token/i);
  });

  test("rejects a token without a userId with 401", async () => {
    const token = tokenFor({ role: "student" });
    const { error } = await callMiddleware(`Bearer ${token}`);

    expect(error.statusCode).toBe(401);
    expect(error.message).toMatch(/invalid or malformed token/i);
  });

  test("rejects a token whose user no longer exists with 404", async () => {
    findById.mockResolvedValue(null);
    const token = tokenFor({ userId });
    const { error } = await callMiddleware(`Bearer ${token}`);

    expect(findById).toHaveBeenCalledWith(userId);
    expect(error.statusCode).toBe(404);
  });

  test("authenticates a valid token and exposes userId and role", async () => {
    findById.mockResolvedValue({ _id: userId, role: "student" });
    const token = tokenFor({ userId });
    const { error, req } = await callMiddleware(`Bearer ${token}`);

    expect(error).toBeUndefined();
    expect(req.auth).toEqual({ userId, role: "student" });
  });
});
