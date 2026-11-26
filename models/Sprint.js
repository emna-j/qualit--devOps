import mongoose from "mongoose";

const sprintSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, "Sprint title is required."],
            trim: true,
        },
        description: {
            type: String,
            required: [false, "Sprint goal is optional."],
        },
        startDate: {
            type: Date,
            required: [true, "Start date is required."],
        },
        endDate: {
            type: Date,
            required: [true, "End date is required."],
        },
        status: {
            type: String,
            enum: ["planned", "in progress", "completed", "cancelled"],
            default: "planned",
        },
        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Project",
            required: true,
        },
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

// to ensure sprint names are unique within the same project
sprintSchema.index({ project: 1, title: 1 }, { unique: true });

// checking if endDate is chosen correctly after startDate
sprintSchema.pre("save", function (next) {
    if (this.endDate <= this.startDate) {
        next(new Error("End date must be after start date!"));
        error.name = "ValidationError";
        return next(error);
    }
    next();
});

const Sprint = mongoose.models.Sprint || mongoose.model('Sprint', sprintSchema);

export default Sprint;