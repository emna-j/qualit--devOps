import mongoose from "mongoose";

const reportVersionSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    fichier: {
      type: String, // chemin ou URL du fichier
      required: true,
    },
    version: {
      type: String,
      required: true,
    },
    notes: {
      type: String,
      default: "",
    },
    dateDepot: {
      type: Date,
      default: Date.now,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

export const ReportVersion = mongoose.model(
  "ReportVersion",
  reportVersionSchema
);
