import { jest, describe, test, expect } from "@jest/globals";

// Mocks ESM des dépendances — doivent être enregistrés AVANT tout import de report.js
jest.unstable_mockModule("../../models/reportHTML.model.js", () => ({
  ReportHTML: {
    create: jest.fn().mockResolvedValue({ _id: "report-id", typeHTML: "Sprint" }),
  },
}));

jest.unstable_mockModule("../../models/reportVersion.model.js", () => ({
  ReportVersion: {
    create: jest.fn().mockResolvedValue({ _id: "version-id" }),
  },
}));

// Mock AppError pour les tests d'erreur
jest.unstable_mockModule("../../utils/appError.js", () => ({
  default: class AppError extends Error {
    constructor(statusCode, message) {
      super(message);
      this.name = "AppError";
      this.statusCode = statusCode;
    }
  },
}));

// Mock fs module BEFORE importing report.js
const fsMock = {
  default: {
    existsSync: jest.fn().mockReturnValue(true),
    mkdirSync: jest.fn(),
    writeFileSync: jest.fn(),
  },
  existsSync: jest.fn().mockReturnValue(true),
  mkdirSync: jest.fn(),
  writeFileSync: jest.fn(),
};

jest.unstable_mockModule("fs", () => fsMock);

// Mock models Project et Sprint AVANT l'import de report.js
jest.unstable_mockModule("../../models/Project.js", () => {
  const projectData = {
    _id: "project-id",
    title: "Projet PFE",
    description: "Description du projet",
    startDate: new Date("2025-01-01"),
    endDate: new Date("2025-06-30"),
    sprints: [
      {
        _id: "sprint-1",
        title: "Sprint 1",
        description: "Premier sprint",
        startDate: new Date("2025-01-01"),
        endDate: new Date("2025-01-31"),
        status: "completed",
        userStories: [
          {
            _id: "us-1",
            nom: "User Story 1",
            title: "US1",
            description: "Description US1",
            priorite: 1,
            status: "Done",
            tasks: [
              { status: "Done" },
              { status: "Done" },
              { status: "InProgress" },
              { status: "ToDo" },
            ],
          },
        ],
      },
    ],
  };
  return {
    default: {
      findById: jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue(projectData),
        }),
      }),
    },
  };
});

jest.unstable_mockModule("../../models/Sprint.js", () => {
  const sprintData = {
    _id: "sprint-1",
    title: "Sprint 1",
    description: "Premier sprint",
    startDate: new Date("2025-01-01"),
    endDate: new Date("2025-01-31"),
    status: "in progress",
    project: "project-id",
    userStories: [
      {
        _id: "us-1",
        nom: "User Story 1",
        title: "US1",
        description: "Description US1",
        priorite: 1,
        status: "Done",
        tasks: [
          { status: "Done" },
          { status: "Done" },
          { status: "InProgress" },
          { status: "ToDo" },
          { status: "Standby" },
        ],
      },
    ],
  };
  return {
    default: {
      findOne: jest.fn().mockReturnValue({
        populate: jest.fn().mockResolvedValue(sprintData),
      }),
      findById: jest.fn(),
    },
  };
});

// Import dynamique APRÈS les mocks
const reportModule = await import("../../utils/report.js");
const {
  generateSprintReport,
  generateGlobalReport,
} = reportModule;

describe("reportGeneration - génération réelle de rapports HTML", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    fsMock.writeFileSync.mockClear();
  });

  describe("generateSprintReport", () => {
    test("génère du HTML avec le titre du sprint, le pourcentage et le nombre de Done", async () => {
      const report = await generateSprintReport("project-id", "sprint-1");

      expect(report).toBeDefined();
      expect(report._id).toBe("report-id");

      // Capturer le HTML écrit via fs.writeFileSync
      const fsImport = (await import("fs")).default;
      expect(fsImport.writeFileSync).toHaveBeenCalled();
      const writtenContent = fsImport.writeFileSync.mock.calls[0][1];
      expect(typeof writtenContent).toBe("string");

      // Vérifier le titre du sprint
      expect(writtenContent).toContain("Sprint 1");

      // Vérifier le pourcentage calculé manuellement (2 Done sur 5 tasks = 40%)
      expect(writtenContent).toContain("40%");

      // Vérifier le nombre de tâches Done (2 Done sur 5 total)
      expect(writtenContent).toContain("2 Done");
    });

    test("sprint introuvable → AppError 404 propagé", async () => {
      // Mock Sprint.findOne pour retourner null (sprint introuvable)
      const SprintModule = await import("../../models/Sprint.js");
      SprintModule.default.findOne.mockReturnValueOnce({
        populate: jest.fn().mockResolvedValue(null),
      });

      await expect(generateSprintReport("project-id", "non-existent-sprint")).rejects.toThrow();
    });

    test("projet sans sprint (liste vide) → pas de NaN dans le HTML", async () => {
      // Mock Sprint.findOne pour retourner un sprint avec userStories vides
      const SprintModule = await import("../../models/Sprint.js");
      SprintModule.default.findOne.mockReturnValueOnce({
        populate: jest.fn().mockResolvedValue({
          _id: "sprint-empty",
          title: "Sprint Vide",
          description: "Sprint sans tasks",
          startDate: new Date("2025-01-01"),
          endDate: new Date("2025-01-31"),
          status: "in progress",
          project: "project-id",
          userStories: [],
        }),
      });

      const report = await generateSprintReport("project-id", "sprint-empty");

      expect(report).toBeDefined();
      expect(report._id).toBe("report-id");

      const fsImport = (await import("fs")).default;
      const writtenContent = fsImport.writeFileSync.mock.calls[0][1];
      expect(typeof writtenContent).toBe("string");

      // Vérifier qu'il n'y a pas de NaN dans le HTML
      expect(writtenContent).not.toContain("NaN");
    });
  });

  describe("generateGlobalReport", () => {
    test("génère du HTML avec le titre du projet, le pourcentage et le nombre de Done", async () => {
      const report = await generateGlobalReport("project-id");

      expect(report).toBeDefined();
      expect(report._id).toBe("report-id");

      // Capturer le HTML écrit via fs.writeFileSync
      const fsImport = (await import("fs")).default;
      expect(fsImport.writeFileSync).toHaveBeenCalled();
      const writtenContent = fsImport.writeFileSync.mock.calls[0][1];
      expect(typeof writtenContent).toBe("string");

      // Vérifier le titre du projet
      expect(writtenContent).toContain("Projet PFE");

      // Vérifier le pourcentage (50%: 2 Done sur 4 tasks totaux)
      expect(writtenContent).toContain("50%");

      // Vérifier le nombre de tâches Done (2 Done sur 4 total)
      expect(writtenContent).toContain("2 / 4 tâches");
    });

    test("projet sans sprint (liste vide) → pas de NaN dans le HTML", async () => {
      const ProjectModule = await import("../../models/Project.js");
      ProjectModule.default.findById.mockReturnValueOnce({
        populate: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue({
            _id: "project-empty",
            title: "Projet Vide",
            description: "Sans sprints",
            startDate: new Date("2025-01-01"),
            endDate: new Date("2025-06-30"),
            sprints: [],
          }),
        }),
      });

      const report = await generateGlobalReport("project-empty");

      expect(report).toBeDefined();
      expect(report._id).toBe("report-id");

      const fsImport = (await import("fs")).default;
      const writtenContent = fsImport.writeFileSync.mock.calls[0][1];
      expect(typeof writtenContent).toBe("string");

      // Vérifier qu'il n'y a pas de NaN dans le HTML
      expect(writtenContent).not.toContain("NaN");
    });
  });
});