import User from "../models/User.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import catchAsync from "../utils/catchAsync.js";
import AppError from "../utils/appError.js";

export const signup = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;

  const hashedPassword = await bcrypt.hash(password, 10);

  // The role is never taken from the request body: a public signup can only
  // create a student account, whatever the client sends (SEC-05).
  const newUser = await User.create({
    email,
    password: hashedPassword,
    role: "student",
  });

  res.status(201).json({
    status: "success",
    message: "User created successfully. Please sign in.",
  });
});

export const signin = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email });
  if (!user) {
    return next(new AppError("Invalid credentials", 401));
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return next(new AppError("Invalid credentials", 401));
  }

  const token = jwt.sign(
    { userId: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );

  res.status(200).json({
    status: "success",
    userId: user._id,
    token: token,
  });
});
