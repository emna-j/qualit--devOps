import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Project title is required."],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Project description is required."],
    },
    startDate: {
      type: Date,
      required: [true, "Start date is required."],
    },
    endDate: {
      type: Date,
      required: [true, "End date is required."],
    },

    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    universitySupervisor: {
      // ID University Supervisor
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    companySupervisor: {
      // ID Company Supervisor
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    sprints: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Sprint",
      },
    ],
    userStories: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "UserStory",
      },
    ],
  },
  {
    timestamps: true,
  }
);

const Project = mongoose.model("Project", projectSchema);

export default Project;
