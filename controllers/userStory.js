import { UserStory } from "../models/userStory.js";
import Sprint from "../models/Sprint.js";
import Project from "../models/Project.js";
import catchAsync from "../utils/catchAsync.js";
import AppError from "../utils/appError.js";

// CREATE UN USERSTORY
export const createUserStory = catchAsync(async (req, res, next) => {
  const { id, id_sprint } = req.params;
  const studentId = req.auth.userId;
  const { nom, description, priorite } = req.body;

  // 1. Vérifier que le sprint indiqué existe
  const sprint = await Sprint.findById(id_sprint);
  if (!sprint) return next(new AppError("Sprint introuvable", 404));

  // 2. Vérifier que le sprint appartient au projet de l'URL
  if (sprint.project.toString() !== id)
    return next(
      new AppError(
        "Ce sprint n'appartient pas au projet indiqué.",
        403
      )
    );

  // 3. Vérifier que le projet existe et appartient à l'utilisateur connecté
  const project = await Project.findById(sprint.project);
  if (!project) return next(new AppError("Projet introuvable", 404));
  if (project.student.toString() !== studentId)
    return next(
      new AppError(
        "Vous n'êtes pas autorisé à créer une user story sur ce projet.",
        403
      )
    );

  // 4. Créer l'user story seulement après les contrôles
  const newUserStory = await UserStory.create({
    nom,
    description,
    priorite,
    sprint: id_sprint,
  });

  res.status(201).json({
    status: "success",
    data: {
      id: newUserStory._id,
      userStory: newUserStory,
    },
  });
});

// CHERCHER UN USERSTORY PAR ID
export const getUserStoryById = catchAsync(async (req, res, next) => {
  const { id, id_sprint } = req.params;
  const studentId = req.auth.userId;
  const story = await UserStory.findById(req.params.id_userstory);

  // 1. Vérifier que la user story existe
  if (!story) return next(new AppError("UserStory non trouvée", 404));

  // 2. Retrouver son sprint et son projet
  const sprint = await Sprint.findById(story.sprint);
  if (!sprint) return next(new AppError("Sprint associé introuvable", 404));

  const project = await Project.findById(sprint.project);
  if (!project) return next(new AppError("Projet associé introuvable", 404));

  // 3. Vérifier la cohérence des paramètres URL (sprint + projet)
  if (sprint._id.toString() !== id_sprint)
    return next(
      new AppError(
        "L'user story ne appartient pas au sprint indiqué.",
        403
      )
    );
  if (sprint.project.toString() !== id)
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
        "Vous n'êtes pas autorisé à consulter cette user story.",
        403
      )
    );

  res.json({
    message: "Success",
    model: story,
  });
});

// 3. UPDATE
export const updateUserStory = catchAsync(async (req, res, next) => {
  const { id_userstory, id_sprint } = req.params;
  const studentId = req.auth.userId;

  // 1. Récupérer l'user story existante
  const story = await UserStory.findById(id_userstory);
  if (!story) return next(new AppError("UserStory introuvable", 404));

  // 2. Récupérer le sprint et le projet associés
  const sprint = await Sprint.findById(story.sprint);
  if (!sprint) return next(new AppError("Sprint associé introuvable", 404));

  const project = await Project.findById(sprint.project);
  if (!project) return next(new AppError("Projet associé introuvable", 404));

  // 4. Vérifier que le sprint appartient au projet indiqué dans l'URL
  if (sprint.project.toString() !== req.params.id)
    return next(
      new AppError(
        "Ce sprint n'appartient pas au projet indiqué.",
        403
      )
    );

  // 5. Vérifier que le projet appartient à l'utilisateur connecté
  if (project.student.toString() !== studentId)
    return next(
      new AppError(
        "Vous n'êtes pas autorisé à modifier cette user story.",
        403
      )
    );

  // 6. Vérifier que le sprint réel correspond à celui de l'URL
  if (sprint._id.toString() !== id_sprint)
    return next(
      new AppError(
        "L'user story ne appartient pas au sprint indiqué.",
        403
      )
    );

  // 6. Seulement après tous les contrôles, exécuter la mise à jour
  const updatedStory = await UserStory.findByIdAndUpdate(
    id_userstory,
    req.body,
    { new: true, runValidators: true }
  );

  res.json({
    message: "Mise à jour réussie",
    model: updatedStory,
  });
});

// 4. DELETE
export const deleteUserStory = catchAsync(async (req, res, next) => {
  const { id_userstory, id_sprint } = req.params;
  const studentId = req.auth.userId;

  // 1. Récupérer l'user story existante (pas findByIdAndDelete)
  const story = await UserStory.findById(id_userstory);
  if (!story) return next(new AppError("UserStory introuvable", 404));

  // 2. Récupérer le sprint et le projet associés
  const sprint = await Sprint.findById(story.sprint);
  if (!sprint) return next(new AppError("Sprint associé introuvable", 404));

  const project = await Project.findById(sprint.project);
  if (!project) return next(new AppError("Projet associé introuvable", 404));

  // 3. Vérifier que le sprint appartient au projet indiqué dans l'URL
  if (sprint.project.toString() !== req.params.id)
    return next(
      new AppError(
        "Ce sprint n'appartient pas au projet indiqué.",
        403
      )
    );

  // 4. Vérifier sprint, projet, propriétaire et id_sprint
  if (project.student.toString() !== studentId)
    return next(
      new AppError(
        "Vous n'êtes pas autorisé à supprimer cette user story.",
        403
      )
    );

  if (sprint._id.toString() !== id_sprint)
    return next(
      new AppError(
        "L'user story ne appartient pas au sprint indiqué.",
        403
      )
    );

  // 4. Seulement après tous les contrôles, exécuter la suppression
  await UserStory.findByIdAndDelete(id_userstory);

  res.json({
    message: "UserStory supprimée",
  });
});

// GET ALL USER STORIES FOR A SPECIFIC SPRINT
export const getUserStoriesBySprint = catchAsync(async (req, res, next) => {
  const { id, id_sprint } = req.params;
  const studentId = req.auth.userId;

  // 1. Vérifier que le sprint existe
  const sprint = await Sprint.findById(id_sprint);
  if (!sprint) return next(new AppError("Sprint introuvable", 404));

  // 2. Vérifier que le sprint appartient au projet de l'URL
  if (sprint.project.toString() !== id)
    return next(
      new AppError(
        "Ce sprint n'appartient pas au projet indiqué.",
        403
      )
    );

  // 3. Vérifier que le projet appartient à l'utilisateur connecté
  const project = await Project.findById(sprint.project);
  if (!project) return next(new AppError("Projet introuvable", 404));
  if (project.student.toString() !== studentId)
    return next(
      new AppError(
        "Vous n'êtes pas autorisé à consulter les user stories de ce projet.",
        403
      )
    );

  // 4. Retourner les user stories seulement après les contrôles
  const stories = await UserStory.find({ sprint: id_sprint });

  if (!stories || stories.length === 0) {
    return next(new AppError("Aucune user story trouvée pour ce sprint", 404));
  }

  res.json({
    message: "Success",
    results: stories.length,
    model: stories,
  });
});
