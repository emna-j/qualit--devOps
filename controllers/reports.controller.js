import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { ReportVersion } from "../models/reportVersion.model.js";
import { ReportHTML } from "../models/reportHTML.model.js";
import Project from "../models/Project.js"; // Ajout pour check access
import * as reportService from "../utils/report.js";
import catchAsync from "../utils/catchAsync.js";
import AppError from "../utils/appError.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Répertoires autorisés pour le stockage des fichiers (chemins absolus)
export const UPLOADS_DIR = path.resolve(__dirname, "..", "storage", "uploads");
export const REPORTS_DIR = path.resolve(__dirname, "..", "storage", "reports");

// Vérifie qu'un chemin cible se trouve bien à l'intérieur du répertoire autorisé
export const isPathInside = (baseDir, targetPath) => {
  if (typeof targetPath !== "string" || targetPath.trim() === "") {
    return false;
  }
  const resolved = path.resolve(targetPath);
  const relative = path.relative(baseDir, resolved);
  // Le répertoire lui-même (relative === "") n'est pas un fichier autorisé
  if (relative === "" || path.isAbsolute(relative)) {
    return false;
  }
  // Distingue un vrai dépassement (".." ou "../...") d'un sous-dossier
  // dont le nom commence par ".." (ex. "..secret", "..hidden")
  if (relative === ".." || relative.startsWith(".." + path.sep)) {
    return false;
  }
  return true;
};

// Utilitaire pour vérifier l'accès au projet
const checkProjectAccess = async (projectId, auth) => {
  const project = await Project.findById(projectId).populate(
    "student companySupervisor universitySupervisor"
  ); // Corrected to camelCase (matches schema)
  if (!project) {
    throw new AppError("Projet introuvable", 404);
  }
  const userId = auth.userId;
  if (
    !project.student?._id.equals(userId) &&
    !project.companySupervisor?._id.equals(userId) &&
    !project.universitySupervisor?._id.equals(userId)
  ) {
    throw new AppError("Vous n'êtes pas associé à ce projet", 403);
  }
  return project;
};

// ---------------------------
// 1) UPLOAD RAPPORT PDF/WORD
export const uploadReport = catchAsync(async (req, res, next) => {
  const { projectId, version, notes } = req.body;

  // Vérif accès projet
  const project = await checkProjectAccess(projectId, req.auth);

  // Restriction specs: Seul l’étudiant peut uploader
  if (!project.student?._id.equals(req.auth.userId)) {
    return next(
      new AppError("Seuls les étudiants peuvent uploader des rapports", 403)
    );
  }

  if (!req.file) {
    return next(new AppError("Aucun fichier n'a été uploadé.", 400));
  }

  const filePath = req.file.path;

  const report = await reportService.saveUploadedReport({
    projectId,
    version,
    notes,
    filePath,
    userId: req.auth.userId,
  });

  // Defensive initialization and association
  if (!project.reportVersions) {
    project.reportVersions = [];
  }
  project.reportVersions.push(report._id);
  await project.save();

  res.status(201).json({
    status: "success",
    message: "Rapport uploadé avec succès",
    data: report,
  });
});

// ---------------------------
// 2) LIST VERSIONS PAR PROJET
// ---------------------------
export const getProjectReportVersions = catchAsync(async (req, res, next) => {
  const { projectId } = req.params;

  // Vérif accès
  await checkProjectAccess(projectId, req.auth);

  const versions = await ReportVersion.find({ project: projectId })
    .sort({ dateDepot: -1 })
    .populate("uploadedBy", "email");

  res.status(200).json({
    status: "success",
    count: versions.length,
    data: versions,
  });
});

// ---------------------------
// 3) GET METADATA D'UNE VERSION (pas le fichier)
// ---------------------------
export const getReportVersion = catchAsync(async (req, res, next) => {
  const report = await ReportVersion.findById(req.params.id);

  if (!report) {
    return next(new AppError("Rapport introuvable", 404));
  }

  // Vérif accès via projet
  await checkProjectAccess(report.project, req.auth);

  res.status(200).json({
    status: "success",
    data: report,
  });
});

// ---------------------------
// 4) DOWNLOAD FICHIER PDF/WORD
// ---------------------------
export const downloadReport = catchAsync(async (req, res, next) => {
  const report = await ReportVersion.findById(req.params.id);

  if (!report) {
    return next(new AppError("Rapport introuvable", 404));
  }

  // Vérif accès
  await checkProjectAccess(report.project, req.auth);

  // Sécurisation : interdit l'accès hors du répertoire storage/uploads
  const filePath = report.fichier;
  if (!isPathInside(UPLOADS_DIR, filePath)) {
    return next(new AppError("Chemin de fichier invalide", 400));
  }

  const absolutePath = path.resolve(filePath);
  if (!fs.existsSync(absolutePath)) {
    return next(new AppError("Fichier introuvable sur le serveur", 404));
  }

  // Protection contre les liens symboliques pointant hors du répertoire autorisé
  let realPath;
  try {
    realPath = fs.realpathSync(absolutePath);
  } catch {
    // Ne jamais revenir au chemin lexical : refus sécurisé
    return next(new AppError("Chemin de fichier invalide", 400));
  }
  if (!isPathInside(UPLOADS_DIR, realPath)) {
    return next(new AppError("Chemin de fichier invalide", 400));
  }

  res.download(
    realPath,
    `rapport_${report.version}${path.extname(report.fichier)}`
  );
});

// ---------------------------
// 5) GENERER RAPPORT HTML SPRINT
// ---------------------------
export const generateSprintHTML = catchAsync(async (req, res, next) => {
  const { sprintId } = req.params;
  const { projectId } = req.body;

  // Vérif accès
  await checkProjectAccess(projectId, req.auth);

  const sprintData = await reportService.fetchSprintData(projectId, sprintId); // Pour stats
  const htmlReport = await reportService.generateSprintReport(
    projectId,
    sprintId
  );
  const stats = reportService.calculateSprintStats(sprintData); // Assume implémenté dans service

  res.status(201).json({
    status: "success",
    message: "Rapport HTML du sprint généré avec succès",
    data: { report: htmlReport, stats },
  });
});

// ---------------------------
// 6) GENERER RAPPORT HTML GLOBAL
// ---------------------------
export const generateGlobalHTML = catchAsync(async (req, res, next) => {
  const { projectId } = req.params;

  // Vérif accès
  await checkProjectAccess(projectId, req.auth);

  const projectData = await reportService.fetchProjectData(projectId); // Pour stats
  const htmlReport = await reportService.generateGlobalReport(projectId);
  const stats = reportService.calculateProjectStats(projectData); // Corrected to match utils/report.js (calculateProjectStats, not calculateGlobalStats)

  res.status(201).json({
    status: "success",
    message: "Rapport global généré avec succès",
    data: { report: htmlReport, stats },
  });
});

// ---------------------------
// 7) GET METADATA D'UN RAPPORT HTML
// ---------------------------
export const getHTMLReport = catchAsync(async (req, res, next) => {
  const report = await ReportHTML.findById(req.params.id);

  if (!report) {
    return next(new AppError("Rapport HTML introuvable", 404));
  }

  // Vérif accès
  await checkProjectAccess(report.project, req.auth);

  res.status(200).json({
    status: "success",
    data: report,
  });
});

// ---------------------------
// 8) GET CONTENU HTML (send direct)
// ---------------------------
export const getHTMLReportContent = catchAsync(async (req, res, next) => {
  const report = await ReportHTML.findById(req.params.id);

  if (!report) {
    return next(new AppError("Rapport HTML introuvable", 404));
  }

  // Vérif accès
  await checkProjectAccess(report.project, req.auth);

  // Sécurisation : interdit l'accès hors du répertoire storage/reports
  const filePath = report.chemin;
  if (!isPathInside(REPORTS_DIR, filePath)) {
    return next(new AppError("Chemin de fichier invalide", 400));
  }

  const absolutePath = path.resolve(filePath);
  if (!fs.existsSync(absolutePath)) {
    return next(new AppError("Fichier HTML introuvable sur le serveur", 404));
  }

  // Protection contre les liens symboliques pointant hors du répertoire autorisé
  let realPath;
  try {
    realPath = fs.realpathSync(absolutePath);
  } catch {
    // Ne jamais revenir au chemin lexical : refus sécurisé
    return next(new AppError("Chemin de fichier invalide", 400));
  }
  if (!isPathInside(REPORTS_DIR, realPath)) {
    return next(new AppError("Chemin de fichier invalide", 400));
  }

  res.sendFile(realPath);
});
