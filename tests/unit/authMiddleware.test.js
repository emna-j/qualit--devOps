import { describe, test, expect, jest } from "@jest/globals";
import jwt from "jsonwebtoken";
import AppError from "../../utils/appError.js";
import { loggedMiddleware, isStudent, isSupervisor, isUniversitySupervisor } from "../../middlewares/auth.js";

function createMockReq(overrides = {}) {
  return {
    headers: { ...overrides.headers },
    auth: { ...overrides.auth },
  };
}

function createMockNext() {
  const next = jest.fn();
  next.mockReset();
  return next;
}

const res = {};

describe("loggedMiddleware", () => {
  test("en-tête Authorization absent → AppError 401", () => {
    // Arrange
    const req = createMockReq({ headers: {} });
    const next = createMockNext();

    // Act
    loggedMiddleware(req, res, next);

    // Assert
    expect(next).toHaveBeenCalledWith(
      expect.any(AppError)
    );
    expect(next.mock.calls[0][0].statusCode).toBe(401);
    expect(next.mock.calls[0][0].message).toBe("You are not logged in. Please log in to get access.");
  });

  test("en-tête sans 'Bearer' → AppError 401", () => {
    // Arrange
    const req = createMockReq({ headers: { authorization: "Basic some-token" } });
    const next = createMockNext();

    // Act
    loggedMiddleware(req, res, next);

    // Assert
    expect(next).toHaveBeenCalledWith(
      expect.any(AppError)
    );
    expect(next.mock.calls[0][0].statusCode).toBe(401);
    expect(next.mock.calls[0][0].message).toBe("You are not logged in. Please log in to get access.");
  });
});

describe("isStudent", () => {
  test("rôle étudiant → next() appelé sans argument", () => {
    // Arrange
    const req = createMockReq({ auth: { role: "student" } });
    const next = createMockNext();

    // Act
    isStudent(req, res, next);

    // Assert
    expect(next.mock.calls[0].length).toBe(0);
  });

  test("rôle university_supervisor → next() appelé sans argument", () => {
    // Arrange
    const req = createMockReq({ auth: { role: "university_supervisor" } });
    const next = createMockNext();

    // Act
    isSupervisor(req, res, next);

    // Assert
    expect(next.mock.calls[0].length).toBe(0);
  });
});

describe("isSupervisor", () => {
  test("rôle university_supervisor → next() appelé sans argument", () => {
    // Arrange
    const req = createMockReq({ auth: { role: "university_supervisor" } });
    const next = createMockNext();

    // Act
    isSupervisor(req, res, next);

    // Assert
    expect(next.mock.calls[0].length).toBe(0);
  });

  test("rôle company_supervisor → next() appelé sans argument", () => {
    // Arrange
    const req = createMockReq({ auth: { role: "company_supervisor" } });
    const next = createMockNext();

    // Act
    isSupervisor(req, res, next);

    // Assert
    expect(next.mock.calls[0].length).toBe(0);
  });

  test("mauvais rôle → next appelé avec AppError 403", () => {
    // Arrange
    const req = createMockReq({ auth: { role: "student" } });
    const next = createMockNext();

    // Act
    isSupervisor(req, res, next);

    // Assert
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 403,
        message: "Access forbidden: Supervisors only!",
      })
    );
  });
});

describe("isUniversitySupervisor", () => {
  test("rôle university_supervisor → next() appelé sans argument", () => {
    // Arrange
    const req = createMockReq({ auth: { role: "university_supervisor" } });
    const next = createMockNext();

    // Act
    isUniversitySupervisor(req, res, next);

    // Assert
    expect(next.mock.calls[0].length).toBe(0);
  });

  test("req.auth absent → next appelé avec AppError 403", () => {
    // Arrange
    const req = createMockReq({ auth: {} });
    const next = createMockNext();

    // Act
    isUniversitySupervisor(req, res, next);

    // Assert
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 403,
        message: "Access forbidden: University supervisors only!",
      })
    );
  });

  test("pas de rôle → next appelé avec AppError 403", () => {
    // Arrange
    const req = createMockReq({ auth: { role: "student" } });
    const next = createMockNext();

    // Act
    isUniversitySupervisor(req, res, next);

    // Assert
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 403,
        message: "Access forbidden: University supervisors only!",
      })
    );
  });
});