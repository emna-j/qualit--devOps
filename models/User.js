import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, "Email is required"],
    unique: true,
    lowercase: true,
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      "Please enter a valid email",
    ],
  },
  password: {
    type: String,
    required: [true, "Password is required"],
    minlength: [6, "Password must be at least 6 characters"],
  },
  role: {
    type: String,
    required: true,
    enum: {
      values: ["student", "company_supervisor", "university_supervisor"],
      message:
        "Role must be student, company_supervisor, or university_supervisor",
    },
  },
});
const User = mongoose.model("User", userSchema);

export default User;
