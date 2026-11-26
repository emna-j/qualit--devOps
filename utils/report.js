import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { ReportHTML } from "../models/reportHTML.model.js";
import { ReportVersion } from "../models/reportVersion.model.js";
import Project from "../models/Project.js";
import Sprint from "../models/sprint.js";

// -------------------------------------------------------------------------------------
// CONFIG
// -------------------------------------------------------------------------------------
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const REPORTS_DIR = path.join(__dirname, "../..", "storage", "reports");

if (!fs.existsSync(REPORTS_DIR)) {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
}

// -------------------------------------------------------------------------------------
// HELPER: Calculer les statistiques d'une User Story
// -------------------------------------------------------------------------------------
export const calculateUserStoryStats = (userStory) => {
  const tasks = userStory.tasks || [];
  const totalTasks = tasks.length;
  const doneTasks = tasks.filter((task) => task.status === "Done").length;
  const inProgressTasks = tasks.filter(
    (task) => task.status === "InProgress"
  ).length;
  const todoTasks = tasks.filter((task) => task.status === "ToDo").length;
  const standbyTasks = tasks.filter((task) => task.status === "Standby").length;

  const progressPercentage =
    totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  return {
    totalTasks,
    doneTasks,
    inProgressTasks,
    todoTasks,
    standbyTasks,
    progressPercentage,
    isCompleted: totalTasks > 0 && doneTasks === totalTasks,
  };
};

// -------------------------------------------------------------------------------------
// HELPER: Calculer les statistiques d'un Sprint
// -------------------------------------------------------------------------------------
export const calculateSprintStats = (sprint) => {
  const userStories = sprint.userStories || [];
  const totalUserStories = userStories.length;

  let totalTasks = 0;
  let doneTasks = 0;
  let inProgressTasks = 0;
  let todoTasks = 0;
  let standbyTasks = 0;
  let completedUserStories = 0;

  const userStoriesWithStats = userStories.map((us) => {
    const stats = calculateUserStoryStats(us);

    totalTasks += stats.totalTasks;
    doneTasks += stats.doneTasks;
    inProgressTasks += stats.inProgressTasks;
    todoTasks += stats.todoTasks;
    standbyTasks += stats.standbyTasks;

    if (stats.isCompleted) {
      completedUserStories++;
    }

    return {
      ...us,
      stats,
    };
  });

  const sprintProgressPercentage =
    totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
  const userStoryCompletionPercentage =
    totalUserStories > 0
      ? Math.round((completedUserStories / totalUserStories) * 100)
      : 0;

  return {
    totalUserStories,
    completedUserStories,
    userStoryCompletionPercentage,
    totalTasks,
    doneTasks,
    inProgressTasks,
    todoTasks,
    standbyTasks,
    sprintProgressPercentage,
    userStoriesWithStats,
  };
};

// -------------------------------------------------------------------------------------
// HELPER: Calculer les statistiques globales du projet
// -------------------------------------------------------------------------------------
export const calculateProjectStats = (project) => {
  const sprints = project.sprints || [];
  const totalSprints = sprints.length;

  let completedSprints = 0;
  let totalUserStories = 0;
  let completedUserStories = 0;
  let totalTasks = 0;
  let doneTasks = 0;
  let inProgressTasks = 0;
  let todoTasks = 0;
  let standbyTasks = 0;

  const sprintsWithStats = sprints.map((sprint) => {
    const stats = calculateSprintStats(sprint);

    totalUserStories += stats.totalUserStories;
    completedUserStories += stats.completedUserStories;
    totalTasks += stats.totalTasks;
    doneTasks += stats.doneTasks;
    inProgressTasks += stats.inProgressTasks;
    todoTasks += stats.todoTasks;
    standbyTasks += stats.standbyTasks;

    if (sprint.status === "completed") {
      completedSprints++;
    }

    return {
      ...sprint,
      stats,
    };
  });

  const projectProgressPercentage =
    totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
  const userStoryCompletionPercentage =
    totalUserStories > 0
      ? Math.round((completedUserStories / totalUserStories) * 100)
      : 0;
  const sprintCompletionPercentage =
    totalSprints > 0 ? Math.round((completedSprints / totalSprints) * 100) : 0;

  return {
    totalSprints,
    completedSprints,
    sprintCompletionPercentage,
    totalUserStories,
    completedUserStories,
    userStoryCompletionPercentage,
    totalTasks,
    doneTasks,
    inProgressTasks,
    todoTasks,
    standbyTasks,
    projectProgressPercentage,
    sprintsWithStats,
  };
};

// -------------------------------------------------------------------------------------
// GÉNÉRATION HTML POUR SPRINT
// -------------------------------------------------------------------------------------
const generateSprintHtml = (sprint, stats) => {
  return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Rapport Sprint - ${sprint.title}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 20px;
      min-height: 100vh;
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
      background: white;
      border-radius: 12px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.1);
      overflow: hidden;
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
    }
    .header h1 { font-size: 2rem; margin-bottom: 10px; }
    .header p { opacity: 0.9; font-size: 1.1rem; }
    .content { padding: 30px; }
    
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 20px;
      margin-bottom: 30px;
    }
    .stat-card {
      background: #f8f9fa;
      border-radius: 8px;
      padding: 20px;
      border-left: 4px solid #667eea;
    }
    .stat-card h3 {
      color: #667eea;
      font-size: 0.9rem;
      text-transform: uppercase;
      margin-bottom: 10px;
      font-weight: 600;
    }
    .stat-card .value {
      font-size: 2rem;
      font-weight: bold;
      color: #2d3748;
    }
    .stat-card .subtext {
      color: #718096;
      font-size: 0.9rem;
      margin-top: 5px;
    }
    
    .progress-bar {
      background: #e2e8f0;
      border-radius: 10px;
      height: 20px;
      overflow: hidden;
      margin: 10px 0;
    }
    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
      transition: width 0.3s ease;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 0.8rem;
      font-weight: bold;
    }
    
    .section {
      margin-bottom: 40px;
    }
    .section h2 {
      color: #2d3748;
      font-size: 1.5rem;
      margin-bottom: 20px;
      padding-bottom: 10px;
      border-bottom: 2px solid #667eea;
    }
    
    .user-story-card {
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 20px;
      margin-bottom: 20px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.05);
    }
    .user-story-card h3 {
      color: #2d3748;
      margin-bottom: 10px;
    }
    .user-story-card p {
      color: #718096;
      margin-bottom: 15px;
    }
    
    .task-status {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 0.85rem;
      font-weight: 600;
      margin-right: 10px;
    }
    .status-done { background: #c6f6d5; color: #22543d; }
    .status-inprogress { background: #bee3f8; color: #2c5282; }
    .status-todo { background: #fed7d7; color: #742a2a; }
    .status-standby { background: #feebc8; color: #7c2d12; }
    
    .date-info {
      display: flex;
      gap: 20px;
      margin: 20px 0;
      padding: 15px;
      background: #f7fafc;
      border-radius: 8px;
    }
    .date-info div {
      flex: 1;
    }
    .date-info strong {
      display: block;
      color: #667eea;
      margin-bottom: 5px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📊 Rapport Sprint</h1>
      <p>${sprint.title}</p>
    </div>
    
    <div class="content">
      <!-- Informations générales -->
      <div class="section">
        <h2>Informations Générales</h2>
        <div class="date-info">
          <div>
            <strong>Date de début</strong>
            ${new Date(sprint.startDate).toLocaleDateString("fr-FR")}
          </div>
          <div>
            <strong>Date de fin</strong>
            ${new Date(sprint.endDate).toLocaleDateString("fr-FR")}
          </div>
          <div>
            <strong>Statut</strong>
            ${sprint.status}
          </div>
        </div>
        ${
          sprint.description
            ? `<p><strong>Description:</strong> ${sprint.description}</p>`
            : ""
        }
      </div>
      
      <!-- Statistiques globales du sprint -->
      <div class="section">
        <h2>Statistiques du Sprint</h2>
        <div class="stats-grid">
          <div class="stat-card">
            <h3>Avancement Global</h3>
            <div class="value">${stats.sprintProgressPercentage}%</div>
            <div class="progress-bar">
              <div class="progress-fill" style="width: ${
                stats.sprintProgressPercentage
              }%">
                ${stats.sprintProgressPercentage}%
              </div>
            </div>
            <div class="subtext">${stats.doneTasks} / ${
    stats.totalTasks
  } tâches terminées</div>
          </div>
          
          <div class="stat-card">
            <h3>User Stories</h3>
            <div class="value">${stats.completedUserStories} / ${
    stats.totalUserStories
  }</div>
            <div class="progress-bar">
              <div class="progress-fill" style="width: ${
                stats.userStoryCompletionPercentage
              }%">
                ${stats.userStoryCompletionPercentage}%
              </div>
            </div>
            <div class="subtext">${
              stats.userStoryCompletionPercentage
            }% complétées</div>
          </div>
          
          <div class="stat-card">
            <h3>Tâches Totales</h3>
            <div class="value">${stats.totalTasks}</div>
            <div class="subtext">
              <span class="task-status status-done">✓ ${
                stats.doneTasks
              } Done</span>
              <span class="task-status status-inprogress">⟳ ${
                stats.inProgressTasks
              } In Progress</span>
              <span class="task-status status-todo">◯ ${
                stats.todoTasks
              } To Do</span>
              <span class="task-status status-standby">⏸ ${
                stats.standbyTasks
              } Standby</span>
            </div>
          </div>
        </div>
      </div>
      
      <!-- Détails des User Stories -->
      <div class="section">
        <h2>Détails des User Stories</h2>
        ${stats.userStoriesWithStats
          .map(
            (us) => `
          <div class="user-story-card">
            <h3>${us.nom || us.title || "Sans titre"}</h3>
            <p>${us.description || "Pas de description"}</p>
            
            <div style="margin-bottom: 15px;">
              <strong>Priorité:</strong> ${us.priorite || "N/A"} | 
              <strong>Statut:</strong> ${us.status || "N/A"}
            </div>
            
            <div>
              <strong>Avancement des tâches:</strong>
              <div class="progress-bar">
                <div class="progress-fill" style="width: ${
                  us.stats.progressPercentage
                }%">
                  ${us.stats.progressPercentage}%
                </div>
              </div>
              <div style="margin-top: 10px;">
                <span class="task-status status-done">✓ ${
                  us.stats.doneTasks
                }</span>
                <span class="task-status status-inprogress">⟳ ${
                  us.stats.inProgressTasks
                }</span>
                <span class="task-status status-todo">◯ ${
                  us.stats.todoTasks
                }</span>
                <span class="task-status status-standby">⏸ ${
                  us.stats.standbyTasks
                }</span>
                <span style="color: #718096; margin-left: 10px;">Total: ${
                  us.stats.totalTasks
                } tâches</span>
              </div>
            </div>
          </div>
        `
          )
          .join("")}
      </div>
      
      <div style="text-align: center; color: #718096; margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0;">
        Rapport généré le ${new Date().toLocaleString("fr-FR")}
      </div>
    </div>
  </div>
</body>
</html>
  `;
};

// -------------------------------------------------------------------------------------
// GÉNÉRATION HTML POUR PROJET GLOBAL
// -------------------------------------------------------------------------------------
const generateProjectHtml = (project, stats) => {
  return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Rapport Global - ${project.title}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
      padding: 20px;
      min-height: 100vh;
    }
    .container {
      max-width: 1400px;
      margin: 0 auto;
      background: white;
      border-radius: 12px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.1);
      overflow: hidden;
    }
    .header {
      background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
      color: white;
      padding: 40px;
    }
    .header h1 { font-size: 2.5rem; margin-bottom: 10px; }
    .header p { opacity: 0.9; font-size: 1.2rem; }
    .content { padding: 40px; }
    
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 20px;
      margin-bottom: 40px;
    }
    .stat-card {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border-radius: 12px;
      padding: 25px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    }
    .stat-card h3 {
      font-size: 0.9rem;
      text-transform: uppercase;
      margin-bottom: 15px;
      opacity: 0.9;
      font-weight: 600;
    }
    .stat-card .value {
      font-size: 2.5rem;
      font-weight: bold;
      margin-bottom: 10px;
    }
    .stat-card .subtext {
      opacity: 0.9;
      font-size: 0.95rem;
    }
    
    .progress-section {
      background: #f8f9fa;
      border-radius: 12px;
      padding: 30px;
      margin-bottom: 30px;
    }
    .progress-section h3 {
      color: #2d3748;
      margin-bottom: 20px;
      font-size: 1.3rem;
    }
    
    .progress-bar {
      background: #e2e8f0;
      border-radius: 10px;
      height: 30px;
      overflow: hidden;
      margin: 15px 0;
    }
    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #f093fb 0%, #f5576c 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 0.9rem;
      font-weight: bold;
    }
    
    .section {
      margin-bottom: 50px;
    }
    .section h2 {
      color: #2d3748;
      font-size: 1.8rem;
      margin-bottom: 25px;
      padding-bottom: 15px;
      border-bottom: 3px solid #f093fb;
    }
    
    .sprint-card {
      background: white;
      border: 2px solid #e2e8f0;
      border-radius: 12px;
      padding: 25px;
      margin-bottom: 25px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.05);
    }
    .sprint-card h3 {
      color: #2d3748;
      margin-bottom: 15px;
      font-size: 1.4rem;
    }
    
    .sprint-stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 15px;
      margin-top: 20px;
    }
    .sprint-stat-item {
      background: #f7fafc;
      padding: 15px;
      border-radius: 8px;
      text-align: center;
    }
    .sprint-stat-item .label {
      color: #718096;
      font-size: 0.85rem;
      margin-bottom: 5px;
    }
    .sprint-stat-item .value {
      color: #2d3748;
      font-size: 1.5rem;
      font-weight: bold;
    }
    
    .date-range {
      display: inline-block;
      background: #edf2f7;
      padding: 8px 16px;
      border-radius: 20px;
      color: #4a5568;
      font-size: 0.9rem;
      margin: 10px 0;
    }
    
    .status-badge {
      display: inline-block;
      padding: 6px 14px;
      border-radius: 20px;
      font-size: 0.85rem;
      font-weight: 600;
      margin-left: 10px;
    }
    .status-completed { background: #c6f6d5; color: #22543d; }
    .status-inprogress { background: #bee3f8; color: #2c5282; }
    .status-planned { background: #feebc8; color: #7c2d12; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📈 Rapport Global du Projet</h1>
      <p>${project.title}</p>
    </div>
    
    <div class="content">
      <!-- Vue d'ensemble -->
      <div class="section">
        <h2>Vue d'Ensemble</h2>
        <p style="color: #718096; margin-bottom: 20px; font-size: 1.1rem;">${
          project.description || "Pas de description"
        }</p>
        <div class="date-range">
          📅 ${new Date(project.startDate).toLocaleDateString(
            "fr-FR"
          )} → ${new Date(project.endDate).toLocaleDateString("fr-FR")}
        </div>
      </div>
      
      <!-- Statistiques principales -->
      <div class="section">
        <h2>Statistiques Globales</h2>
        <div class="stats-grid">
          <div class="stat-card">
            <h3>Avancement Global</h3>
            <div class="value">${stats.projectProgressPercentage}%</div>
            <div class="subtext">${stats.doneTasks} / ${
    stats.totalTasks
  } tâches</div>
          </div>
          
          <div class="stat-card">
            <h3>Sprints</h3>
            <div class="value">${stats.completedSprints} / ${
    stats.totalSprints
  }</div>
            <div class="subtext">${
              stats.sprintCompletionPercentage
            }% complétés</div>
          </div>
          
          <div class="stat-card">
            <h3>User Stories</h3>
            <div class="value">${stats.completedUserStories} / ${
    stats.totalUserStories
  }</div>
            <div class="subtext">${
              stats.userStoryCompletionPercentage
            }% complétées</div>
          </div>
          
          <div class="stat-card">
            <h3>Tâches Actives</h3>
            <div class="value">${stats.inProgressTasks}</div>
            <div class="subtext">En cours de réalisation</div>
          </div>
          
          <div class="stat-card">
            <h3>Tâches Restantes</h3>
            <div class="value">${stats.todoTasks}</div>
            <div class="subtext">À faire</div>
          </div>
        </div>
      </div>
      
      <!-- Avancement détaillé -->
      <div class="progress-section">
        <h3>Progression du Projet</h3>
        <div>
          <strong style="color: #718096;">Tâches globales</strong>
          <div class="progress-bar">
            <div class="progress-fill" style="width: ${
              stats.projectProgressPercentage
            }%">
              ${stats.projectProgressPercentage}% - ${stats.doneTasks}/${
    stats.totalTasks
  }
            </div>
          </div>
        </div>
        
        <div style="margin-top: 20px;">
          <strong style="color: #718096;">User Stories complétées</strong>
          <div class="progress-bar">
            <div class="progress-fill" style="width: ${
              stats.userStoryCompletionPercentage
            }%">
              ${stats.userStoryCompletionPercentage}% - ${
    stats.completedUserStories
  }/${stats.totalUserStories}
            </div>
          </div>
        </div>
        
        <div style="margin-top: 20px;">
          <strong style="color: #718096;">Sprints terminés</strong>
          <div class="progress-bar">
            <div class="progress-fill" style="width: ${
              stats.sprintCompletionPercentage
            }%">
              ${stats.sprintCompletionPercentage}% - ${
    stats.completedSprints
  }/${stats.totalSprints}
            </div>
          </div>
        </div>
      </div>
      
      <!-- Détails des Sprints -->
      <div class="section">
        <h2>Détails par Sprint</h2>
        ${stats.sprintsWithStats
          .map(
            (sprint) => `
          <div class="sprint-card">
            <h3>
              ${sprint.title}
              <span class="status-badge status-${
                sprint.status === "completed"
                  ? "completed"
                  : sprint.status === "in progress"
                  ? "inprogress"
                  : "planned"
              }">
                ${sprint.status}
              </span>
            </h3>
            
            <div class="date-range">
              ${new Date(sprint.startDate).toLocaleDateString(
                "fr-FR"
              )} → ${new Date(sprint.endDate).toLocaleDateString("fr-FR")}
            </div>
            
            <div style="margin: 20px 0;">
              <strong>Avancement du sprint:</strong>
              <div class="progress-bar">
                <div class="progress-fill" style="width: ${
                  sprint.stats.sprintProgressPercentage
                }%">
                  ${sprint.stats.sprintProgressPercentage}%
                </div>
              </div>
            </div>
            
            <div class="sprint-stats">
              <div class="sprint-stat-item">
                <div class="label">User Stories</div>
                <div class="value">${sprint.stats.completedUserStories}/${
              sprint.stats.totalUserStories
            }</div>
              </div>
              <div class="sprint-stat-item">
                <div class="label">Tâches Done</div>
                <div class="value">${sprint.stats.doneTasks}</div>
              </div>
              <div class="sprint-stat-item">
                <div class="label">En Cours</div>
                <div class="value">${sprint.stats.inProgressTasks}</div>
              </div>
              <div class="sprint-stat-item">
                <div class="label">À Faire</div>
                <div class="value">${sprint.stats.todoTasks}</div>
              </div>
              <div class="sprint-stat-item">
                <div class="label">Total Tâches</div>
                <div class="value">${sprint.stats.totalTasks}</div>
              </div>
            </div>
          </div>
        `
          )
          .join("")}
      </div>
      
      <div style="text-align: center; color: #718096; margin-top: 60px; padding-top: 30px; border-top: 2px solid #e2e8f0;">
        <p style="font-size: 1.1rem;">Rapport généré le ${new Date().toLocaleString(
          "fr-FR"
        )}</p>
      </div>
    </div>
  </div>
</body>
</html>
  `;
};

// -------------------------------------------------------------------------------------
// 1) SAUVEGARDER UPLOAD RAPPORT
// -------------------------------------------------------------------------------------
export const saveUploadedReport = async ({
  projectId,
  version,
  notes,
  filePath,
  userId,
}) => {
  const report = await ReportVersion.create({
    project: projectId,
    fichier: filePath,
    version,
    notes,
    uploadedBy: userId,
  });
  return report;
};

// -------------------------------------------------------------------------------------
// 2) RÉCUPÉRER LES DONNÉES D'UN SPRINT
// -------------------------------------------------------------------------------------
export const fetchSprintData = async (projectId, sprintId) => {
  const sprint = await Sprint.findOne({
    _id: sprintId,
    project: projectId,
  }).populate({
    path: "userStories",
    populate: [
      {
        path: "Tasks",
        populate: ["history"],
      },
    ],
  });

  if (!sprint) {
    throw new Error("Sprint introuvable ou non associé à ce projet");
  }

  return sprint;
};

// -------------------------------------------------------------------------------------
// 3) RÉCUPÉRER TOUTES LES DONNÉES DU PROJET (GLOBAL)
// -------------------------------------------------------------------------------------
export const fetchProjectData = async (projectId) => {
  const project = await Project.findById(projectId)
    .populate({
      path: "sprints",
      populate: [
        {
          path: "userStories",
          populate: [
            {
              path: "Tasks",
              populate: ["history"],
            },
          ],
        },
      ],
    })
    .lean();

  if (!project) {
    throw new Error("Projet introuvable");
  }

  return project;
};

// -------------------------------------------------------------------------------------
// 4) SAUVEGARDER LE FICHIER HTML
// -------------------------------------------------------------------------------------
export const saveHtmlFile = (fileName, htmlContent) => {
  const filePath = path.join(REPORTS_DIR, fileName);
  fs.writeFileSync(filePath, htmlContent);
  return filePath;
};

// -------------------------------------------------------------------------------------
// 5) GENERATE SPRINT REPORT
// -------------------------------------------------------------------------------------
export const generateSprintReport = async (projectId, sprintId) => {
  const sprintData = await fetchSprintData(projectId, sprintId);
  const stats = calculateSprintStats(sprintData);
  const htmlContent = generateSprintHtml(sprintData, stats);

  const fileName = `sprint_${sprintId}_${Date.now()}.html`;
  const filePath = saveHtmlFile(fileName, htmlContent);

  const report = await ReportHTML.create({
    project: projectId,
    sprint: sprintId,
    typeHTML: "Sprint",
    chemin: filePath,
    generatedDataSnapshot: { sprint: sprintData, stats },
  });

  return report;
};

// -------------------------------------------------------------------------------------
// 6) GENERATE GLOBAL REPORT
// -------------------------------------------------------------------------------------
export const generateGlobalReport = async (projectId) => {
  const projectData = await fetchProjectData(projectId);
  const stats = calculateProjectStats(projectData);
  const htmlContent = generateProjectHtml(projectData, stats);

  const fileName = `project_${projectId}_${Date.now()}.html`;
  const filePath = saveHtmlFile(fileName, htmlContent);

  const report = await ReportHTML.create({
    project: projectId,
    sprint: null,
    typeHTML: "Global",
    chemin: filePath,
    generatedDataSnapshot: { project: projectData, stats },
  });

  return report;
};
