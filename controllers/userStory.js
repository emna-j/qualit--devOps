import { UserStory } from "../models/userStory.js";
import catchAsync from "../utils/catchAsync.js";
import AppError from "../utils/appError.js";

// CREATE UN USERSTORY
export const createUserStory = catchAsync(async (req, res, next) => {
  const { id_sprint } = req.params; // 👉 Sprint ID récupéré depuis l’URL

  const { nom, description, priorite } = req.body;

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
  const story = await UserStory.findById(req.params.id_userstory);

  if (!story) return next(new AppError("UserStory non trouvée", 404));

  res.json({
    message: "Success",
    model: story,
  });
});

// 3. UPDATE
export const updateUserStory = catchAsync(async (req, res, next) => {
  const story = await UserStory.findByIdAndUpdate(
    req.params.id_userstory,
    req.body,
    { new: true, runValidators: true }
  );

  if (!story) return next(new AppError("UserStory introuvable", 404));

  res.json({
    message: "Mise à jour réussie",
    model: story,
  });
});

// 4. DELETE
export const deleteUserStory = catchAsync(async (req, res, next) => {
  const deleted = await UserStory.findByIdAndDelete(req.params.id_userstory);

  if (!deleted) return next(new AppError("UserStory introuvable", 404));

  res.json({
    message: "UserStory supprimée",
  });
});

// GET ALL USER STORIES FOR A SPECIFIC SPRINT
export const getUserStoriesBySprint = catchAsync(async (req, res, next) => {
  const sprintId = req.params.id_sprint;

  // Chercher toutes les user stories liées à ce sprint
  const stories = await UserStory.find({ sprint: sprintId });

  if (!stories || stories.length === 0) {
    return next(new AppError("Aucune user story trouvée pour ce sprint", 404));
  }

  res.json({
    message: "Success",
    results: stories.length,
    model: stories,
  });
});
