import { describe, test, expect, jest, beforeEach } from "@jest/globals";

const create = jest.fn();

jest.unstable_mockModule("../../models/User.js", () => ({
  default: { create },
}));

const { signup } = await import("../../controllers/auth.js");

// Resolves once the controller answers or forwards an error (bcrypt is async)
const runSignup = (body) =>
  new Promise((resolve) => {
    let statusCode = 200;
    const res = {
      status: jest.fn((code) => {
        statusCode = code;
        return res;
      }),
      json: jest.fn((payload) => resolve({ statusCode, body: payload })),
    };

    signup({ body }, res, (error) => resolve({ statusCode, error }));
  });

beforeEach(() => {
  create.mockReset();
  create.mockResolvedValue({ _id: "u1" });
});

describe("public signup (SEC-05)", () => {
  test("ignores a supervisor role sent in the body and creates a student", async () => {
    const { statusCode, error } = await runSignup({
      email: "student@example.com",
      password: "password123",
      role: "company_supervisor",
    });

    expect(error).toBeUndefined();
    expect(create).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledWith({
      email: "student@example.com",
      password: expect.any(String),
      role: "student",
    });
    expect(create.mock.calls[0][0].password).not.toBe("password123");
    expect(statusCode).toBe(201);
  });

  test("forces the student role even when no role is provided", async () => {
    await runSignup({ email: "student@example.com", password: "password123" });

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ role: "student" })
    );
  });

  test("rejects every privileged role by creating a student account", async () => {
    for (const role of ["company_supervisor", "university_supervisor", "admin"]) {
      create.mockClear();
      await runSignup({
        email: "user@example.com",
        password: "password123",
        role,
      });

      expect(create.mock.calls[0][0].role).toBe("student");
    }
  });
});
