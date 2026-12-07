import { describe, test, expect, jest } from "@jest/globals";
import globalErrorHandler from "../../middlewares/errorHandler.js";
import AppError from "../../utils/appError.js";
import { ZodError } from "zod";

function createMockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

function createMockReq() {
  return {};
}

function createMockNext() {
  const next = jest.fn();
  next.mockReset();
  return next;
}

describe("globalErrorHandler - couverture complète", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("ZodError -> 400 avec format Validation failed", () => {
    // Arrange
    const err = new ZodError([
      { path: ["email"], message: "Required" },
      { path: ["password"], message: "Too short" },
    ]);
    const req = createMockReq();
    const res = createMockRes();
    const next = createMockNext();

    // Act
    globalErrorHandler(err, req, res, next);

    // Assert
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "error",
        message: expect.stringContaining("Validation failed"),
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  test("ValidationError mongoose -> 400 avec format Validation failed", () => {
    // Arrange
    const err = new Error("ValidationError");
    err.name = "ValidationError";
    err.errors = {
      email: { message: "Email is required", path: "email", value: "" },
      password: { message: "Password is too short", path: "password", value: "123" },
    };
    const req = createMockReq();
    const res = createMockRes();
    const next = createMockNext();

    // Act
    globalErrorHandler(err, req, res, next);

    // Assert
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "error",
        message: expect.stringContaining("Validation failed"),
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  test("Doublon code 11000 champ email -> 409", () => {
    // Arrange
    const err = new Error("Duplicate key");
    err.name = "MongoServerError";
    err.code = 11000;
    err.keyPattern = { email: true };
    err.keyValue = { email: "test@example.com" };
    const req = createMockReq();
    const res = createMockRes();
    const next = createMockNext();

    // Act
    globalErrorHandler(err, req, res, next);

    // Assert
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "error",
        message: expect.stringContaining("Email already exists"),
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  test("Doublon code 11000 champ title -> 409", () => {
    // Arrange
    const err = new Error("Duplicate key");
    err.name = "MongoServerError";
    err.code = 11000;
    err.keyPattern = { title: true };
    err.keyValue = { title: "Mon Titre" };
    const req = createMockReq();
    const res = createMockRes();
    const next = createMockNext();

    // Act
    globalErrorHandler(err, req, res, next);

    // Assert
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "error",
        message: expect.stringContaining("Sprint with title"),
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  test("Doublon code 11000 champ student -> 409", () => {
    // Arrange
    const err = new Error("Duplicate key");
    err.name = "MongoServerError";
    err.code = 11000;
    err.keyPattern = { student: true };
    err.keyValue = { student: "userId123" };
    const req = createMockReq();
    const res = createMockRes();
    const next = createMockNext();

    // Act
    globalErrorHandler(err, req, res, next);

    // Assert
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "error",
        message: expect.stringContaining("This student already has a project"),
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  test("Doublon code 11000 autre champ -> 409 générique", () => {
    // Arrange
    const err = new Error("Duplicate key");
    err.name = "MongoServerError";
    err.code = 11000;
    err.keyPattern = { name: true };
    err.keyValue = { name: "John" };
    const req = createMockReq();
    const res = createMockRes();
    const next = createMockNext();

    // Act
    globalErrorHandler(err, req, res, next);

    // Assert
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "error",
        message: expect.stringContaining("Duplicate value for field"),
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  test("JsonWebTokenError -> 401 message générique", () => {
    // Arrange
    const err = new Error("jwt malformed");
    err.name = "JsonWebTokenError";
    const req = createMockReq();
    const res = createMockRes();
    const next = createMockNext();

    // Act
    globalErrorHandler(err, req, res, next);

    // Assert
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "error",
        message: expect.stringContaining("Invalid or expired token"),
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  test("TokenExpiredError -> 401 message générique", () => {
    // Arrange
    const err = new Error("jwt expired");
    err.name = "TokenExpiredError";
    const req = createMockReq();
    const res = createMockRes();
    const next = createMockNext();

    // Act
    globalErrorHandler(err, req, res, next);

    // Assert
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "error",
        message: expect.stringContaining("Invalid or expired token"),
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  test("NotBeforeError -> 401 message générique", () => {
    // Arrange
    const err = new Error("jwt not active");
    err.name = "NotBeforeError";
    const req = createMockReq();
    const res = createMockRes();
    const next = createMockNext();

    // Act
    globalErrorHandler(err, req, res, next);

    // Assert
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "error",
        message: expect.stringContaining("Invalid or expired token"),
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  test("Erreur inconnue -> 500 avec message par défaut 'Something went wrong!' when message undefined", () => {
    // Arrange: create error WITHOUT a message property (to test the || fallback)
    const err = new Error("");
    Object.defineProperty(err, "message", {
      writable: true,
      configurable: true,
      value: undefined,
    });
    err.name = "UnknownError";
    const req = createMockReq();
    const res = createMockRes();
    const next = createMockNext();

    // Act
    globalErrorHandler(err, req, res, next);

    // Assert
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "error",
        message: "Something went wrong!",
      })
    );
    // Vérifier que la réponse ne contient pas de pile d'appels (stack)
    const calledJson = res.json.mock.calls[0][0];
    expect(calledJson).not.toHaveProperty("stack");
    expect(next).not.toHaveBeenCalled();
  });

  test("Erreur AppError existante -> propagate avec son statut", () => {
    // Arrange
    const err = new AppError("Custom error", 403);
    const req = createMockReq();
    const res = createMockRes();
    const next = createMockNext();

    // Act
    globalErrorHandler(err, req, res, next);

    // Assert
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "error",
        message: "Custom error",
      })
    );
    expect(next).not.toHaveBeenCalled();
  });
});
