import { Schema, model } from "mongoose";

const taskValidationSchema = new Schema(
    {
        task: { type: Schema.Types.ObjectId, ref: "Task", required: true },
        validator: { type: Schema.Types.ObjectId, ref: "User", required: true },
        meeting: { type: Schema.Types.ObjectId, ref: "Meeting" },
        decision: {
            type: String,
            enum: ["VALIDATED", "INVALIDATED"],
            required: true
        },
        comment: { type: String },
        validationDate: { type: Date, default: Date.now },
        outOfMeeting: { type: Boolean, default: false }
    },
    { timestamps: true }
);

const TaskValidation = model("TaskValidation", taskValidationSchema);

export default TaskValidation;
