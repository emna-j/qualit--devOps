import mongoose from "mongoose";

const reportHTMLSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    sprint: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Sprint",
      default: null, // null si c'est un rapport global
    },
    typeHTML: {
      type: String,
      enum: ["Sprint", "Global"],
      required: true,
    },
    chemin: {
      type: String, // chemin ou URL du fichier HTML généré
      required: true,
    },
    dateGeneration: {
      type: Date,
      default: Date.now,
    },
    generatedDataSnapshot: {
      type: Object, // sauvegarde optionnelle des données utilisées pour générer le HTML
      default: {},
    },
  },
  { timestamps: true }
);

export const ReportHTML = mongoose.model("ReportHTML", reportHTMLSchema);
