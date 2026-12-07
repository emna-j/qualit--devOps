import jwt from "jsonwebtoken";
import User from "../models/User.js";
import AppError from "../utils/appError.js";
import catchAsync from "../utils/catchAsync.js";


export const loggedMiddleware = catchAsync(async (req, res, next) => {
  // get token
  let token;
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    return next(
      new AppError("You are not logged in. Please log in to get access.", 401)
    );
  }

  // verify token
  let decodedToken;
  try {
    decodedToken = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    // A token problem is an authentication failure, never an internal error
    if (err.name === "TokenExpiredError") {
      return next(
        new AppError("Your session has expired. Please log in again.", 401)
      );
    }
    if (err.name === "JsonWebTokenError" || err.name === "NotBeforeError") {
      return next(
        new AppError("Invalid or malformed token. Please log in again.", 401)
      );
    }
    return next(err);
  }

  const userId = decodedToken.userId;
  if (!userId) {
    return next(
      new AppError("Invalid or malformed token. Please log in again.", 401)
    );
  }

  // check if user still exists
  const user = await User.findById(userId);
  if (!user) {
    return next(
      new AppError("The user belonging to this token no longer exists.", 404)
    );
  }

  // grant access
  req.auth = {
    userId: userId,
    role: user.role,
  };
  next();
});

export const isStudent = (req, res, next) => {
  if (req.auth.role === "student") {
    next();
  } else {
    next(new AppError("Access forbidden: Students only!", 403));
  }
};

export const isSupervisor = (req, res, next) => {
  if (
    req.auth.role === "university_supervisor" ||
    req.auth.role === "company_supervisor"
  ) {
    next();
  } else {
    next(new AppError("Access forbidden: Supervisors only!", 403));
  }
};



export const isStudentOrSupervisor = (req, res, next) => {
  const role = req.auth && req.auth.role;
  if (
    role === "student" ||
    role === "university_supervisor" ||
    role === "company_supervisor"
  ) {
    return next();
  }
  return next(
    new AppError("Access forbidden: Students and supervisors only!", 403)
  );
};

export const isUniversitySupervisor = (req, res, next) => {
    if (req.auth && req.auth.role === "university_supervisor") {
        return next();
    }
    return next(
        new AppError("Access forbidden: University supervisors only!", 403)
    );
};
