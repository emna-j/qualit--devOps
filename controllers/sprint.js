import Sprint from "../models/Sprint.js";
import Project from "../models/Project.js";
import catchAsync from "../utils/catchAsync.js";
import AppError from "../utils/appError.js";

// CREATE SPRINT
export const createSprint = catchAsync(async (req, res, next) => {
  const { id: projectId } = req.params; // project id
  const studentId = req.auth.userId;

  // Check project exists
  const project = await Project.findById(projectId);
  if (!project) return next(new AppError("Project not found", 404));

  // Check project belongs to student
  if (project.student.toString() !== studentId)
    return next(
      new AppError(
        "You are not allowed to create sprints for this project.",
        403
      )
    );

  const sprint = await Sprint.create({
    ...req.body,
    project: projectId,
  });

  res.status(201).json({
    status: "success",
    sprint,
  });
});

// GET ALL SPRINTS FOR A CERTAIN PROJECT
export const getProjectSprints = catchAsync(async (req, res, next) => {
  const { id: projectId } = req.params;

  // Récupérer le projet avec Project.findById(req.params.id)
  const project = await Project.findById(projectId);
  if (!project) return next(new AppError("Project not found", 404));

  // Vérifier que project.student.toString() === req.auth.userId
  if (project.student.toString() !== req.auth.userId)
    return next(new AppError("You are not allowed to get sprints for this project.", 403));

  // Récupérer les sprints uniquement après ces vérifications
  const sprints = await Sprint.find({ project: projectId });

  res.status(200).json({
    status: "success",
    count: sprints.length,
    sprints,
  });
});

// GET SPRINT BY ID
export const getSprintById = catchAsync(async (req, res, next) => {
  const { id_sprint } = req.params;

  // Récupérer le sprint avec Sprint.findById(req.params.id_sprint)
  const sprint = await Sprint.findById(id_sprint);
  if (!sprint) return next(new AppError("Sprint not found", 404));

  // Vérifier que sprint.project.toString() === req.params.id
  if (sprint.project.toString() !== req.params.id)
    return next(new AppError("Ce sprint ne correspond pas au projet indiqué.", 403));

  // Récupérer le projet associé
  const project = await Project.findById(sprint.project);
  if (!project) return next(new AppError("Project not found", 404));

  // Vérifier que le projet appartient à req.auth.userId
  if (project.student.toString() !== req.auth.userId)
    return next(new AppError("You are not allowed to get this sprint.", 403));

  // Retourner le sprint seulement après tous les contrôles
  res.status(200).json({
    status: "success",
    sprint,
  });
});

// UPDATE SPRINT
export const updateSprint = catchAsync(async (req, res, next) => {
  const { id_sprint } = req.params;
  const studentId = req.auth.userId;

  // 1. Récupérer le sprint existant
  const sprint = await Sprint.findById(id_sprint);
  if (!sprint) return next(new AppError("Sprint not found", 404));

  // 2. Récupérer le projet associé
  const project = await Project.findById(sprint.project);
  if (!project) return next(new AppError("Project associated not found", 404));

  // 3. Vérifier que le sprint appartient au projet indiqué dans l'URL
  if (sprint.project.toString() !== req.params.id)
    return next(
      new AppError(
        "Ce sprint n'appartient pas au projet indiqué.",
        403
      )
    );

  // 4. Vérifier que le projet appartient à l'utilisateur connecté
  if (project.student.toString() !== studentId)
    return next(
      new AppError(
        "You are not allowed to update this sprint.",
        403
      )
    );

  // 5. Seulement après tous les contrôles, exécuter la mise à jour
  const updatedSprint = await Sprint.findByIdAndUpdate(id_sprint, req.body, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({
    status: "success",
    sprint: updatedSprint,
  });
});

// DELETE SPRINT
export const deleteSprint = catchAsync(async (req, res, next) => {
  const { id_sprint } = req.params;
  const studentId = req.auth.userId;

  // 1. Récupérer le sprint existant
  const sprint = await Sprint.findById(id_sprint);
  if (!sprint) return next(new AppError("Sprint not found", 404));

  // 2. Récupérer le projet associé
  const project = await Project.findById(sprint.project);
  if (!project) return next(new AppError("Project associated not found", 404));

  // 3. Vérifier que le sprint appartient au projet indiqué dans l'URL
  if (sprint.project.toString() !== req.params.id)
    return next(
      new AppError(
        "Ce sprint n'appartient pas au projet indiqué.",
        403
      )
    );

  // 4. Vérifier que le projet appartient à l'utilisateur connecté
  if (project.student.toString() !== studentId)
    return next(
      new AppError(
        "You are not allowed to delete this sprint.",
        403
      )
    );

  // 5. Seulement après tous les contrôles, exécuter la suppression
  await Sprint.findByIdAndDelete(id_sprint);

  res.status(204).end();
});
