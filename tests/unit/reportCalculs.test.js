import { calculateUserStoryStats, calculateSprintStats, calculateProjectStats } from "../../utils/report.js";

describe("calculateUserStoryStats", () => {
  test("cas nominal : userStory avec tâches mélangées", () => {
    // Arrange
    const userStory = {
      nom: "US Test",
      tasks: [
        { status: "Done" },
        { status: "InProgress" },
        { status: "ToDo" },
        { status: "Standby" },
        { status: "Done" },
      ],
    };

    // Act
    const result = calculateUserStoryStats(userStory);

    // Assert
    expect(result.totalTasks).toBe(5);
    expect(result.doneTasks).toBe(2);
    expect(result.inProgressTasks).toBe(1);
    expect(result.todoTasks).toBe(1);
    expect(result.standbyTasks).toBe(1);
    expect(result.progressPercentage).toBe(40); // 2/5 * 100 = 40
    expect(result.isCompleted).toBe(false);
  });

  test("cas liste vide de tâches", () => {
    // Arrange
    const userStory = { tasks: [] };

    // Act
    const result = calculateUserStoryStats(userStory);

    // Assert
    expect(result.totalTasks).toBe(0);
    expect(result.doneTasks).toBe(0);
    expect(result.inProgressTasks).toBe(0);
    expect(result.todoTasks).toBe(0);
    expect(result.standbyTasks).toBe(0);
    expect(result.progressPercentage).toBe(0);
    expect(result.isCompleted).toBe(false);
  });

  test("toutes les tâches Done", () => {
    // Arrange
    const userStory = {
      tasks: [
        { status: "Done" },
        { status: "Done" },
        { status: "Done" },
      ],
    };

    // Act
    const result = calculateUserStoryStats(userStory);

    // Assert
    expect(result.totalTasks).toBe(3);
    expect(result.doneTasks).toBe(3);
    expect(result.inProgressTasks).toBe(0);
    expect(result.todoTasks).toBe(0);
    expect(result.standbyTasks).toBe(0);
    expect(result.progressPercentage).toBe(100);
    expect(result.isCompleted).toBe(true);
  });

  test("toutes les tâches ToDo", () => {
    // Arrange
    const userStory = {
      tasks: [
        { status: "ToDo" },
        { status: "ToDo" },
      ],
    };

    // Act
    const result = calculateUserStoryStats(userStory);

    // Assert
    expect(result.totalTasks).toBe(2);
    expect(result.doneTasks).toBe(0);
    expect(result.inProgressTasks).toBe(0);
    expect(result.todoTasks).toBe(2);
    expect(result.standbyTasks).toBe(0);
    expect(result.progressPercentage).toBe(0);
    expect(result.isCompleted).toBe(false);
  });

  test("toutes les tâches InProgress", () => {
    // Arrange
    const userStory = {
      tasks: [
        { status: "InProgress" },
        { status: "InProgress" },
      ],
    };

    // Act
    const result = calculateUserStoryStats(userStory);

    // Assert
    expect(result.totalTasks).toBe(2);
    expect(result.doneTasks).toBe(0);
    expect(result.inProgressTasks).toBe(2);
    expect(result.todoTasks).toBe(0);
    expect(result.standbyTasks).toBe(0);
    expect(result.progressPercentage).toBe(0);
    expect(result.isCompleted).toBe(false);
  });

  test("toutes les tâches Standby", () => {
    // Arrange
    const userStory = {
      tasks: [
        { status: "Standby" },
        { status: "Standby" },
      ],
    };

    // Act
    const result = calculateUserStoryStats(userStory);

    // Assert
    expect(result.totalTasks).toBe(2);
    expect(result.doneTasks).toBe(0);
    expect(result.inProgressTasks).toBe(0);
    expect(result.todoTasks).toBe(0);
    expect(result.standbyTasks).toBe(2);
    expect(result.progressPercentage).toBe(0);
    expect(result.isCompleted).toBe(false);
  });

  test("calcul manuel justifié : 3 tâches sur 4 Done → 75%", () => {
    // Arrange
    const userStory = {
      tasks: [
        { status: "Done" },
        { status: "Done" },
        { status: "Done" },
        { status: "ToDo" },
      ],
    };

    // Act
    const result = calculateUserStoryStats(userStory);

    // Assert
    // 3 Done sur 4 total = 75%, arrondi = 75
    expect(result.progressPercentage).toBe(75);
    expect(result.doneTasks).toBe(3);
    expect(result.totalTasks).toBe(4);
  });
});

describe("calculateSprintStats", () => {
  test("cas nominal : sprint avec user stories mélangées", () => {
    // Arrange
    const sprint = {
      title: "Sprint Test",
      userStories: [
        {
          nom: "US1",
          tasks: [
            { status: "Done" },
            { status: "Done" },
            { status: "ToDo" },
          ],
        },
        {
          nom: "US2",
          tasks: [
            { status: "Done" },
            { status: "InProgress" },
          ],
        },
      ],
    };

    // Act
    const result = calculateSprintStats(sprint);

    // Assert
    expect(result.totalUserStories).toBe(2);
    expect(result.completedUserStories).toBe(0); // Aucune US n'a toutes ses tasks Done
    expect(result.totalTasks).toBe(5); // 3 + 2
    expect(result.doneTasks).toBe(3); // 2 + 1
    expect(result.inProgressTasks).toBe(1);
    expect(result.todoTasks).toBe(1);
    expect(result.standbyTasks).toBe(0);
    expect(result.sprintProgressPercentage).toBe(60); // 3/5 * 100 = 60
    expect(result.userStoryCompletionPercentage).toBe(0); // Aucune US totalement complétée
  });

  test("sprint vide", () => {
    // Arrange
    const sprint = { userStories: [] };

    // Act
    const result = calculateSprintStats(sprint);

    // Assert
    expect(result.totalUserStories).toBe(0);
    expect(result.completedUserStories).toBe(0);
    expect(result.totalTasks).toBe(0);
    expect(result.doneTasks).toBe(0);
    expect(result.inProgressTasks).toBe(0);
    expect(result.todoTasks).toBe(0);
    expect(result.standbyTasks).toBe(0);
    expect(result.sprintProgressPercentage).toBe(0);
    expect(result.userStoryCompletionPercentage).toBe(0);
  });

  test("toutes les user stories complètes", () => {
    // Arrange
    const sprint = {
      userStories: [
        {
          nom: "US Complète",
          tasks: [
            { status: "Done" },
            { status: "Done" },
          ],
        },
        {
          nom: "US2 Complète",
          tasks: [
            { status: "Done" },
            { status: "Done" },
          ],
        },
      ],
    };

    // Act
    const result = calculateSprintStats(sprint);

    // Assert
    expect(result.totalUserStories).toBe(2);
    expect(result.completedUserStories).toBe(2); // Les 2 US sont complètes
    expect(result.totalTasks).toBe(4);
    expect(result.doneTasks).toBe(4);
    expect(result.sprintProgressPercentage).toBe(100);
    expect(result.userStoryCompletionPercentage).toBe(100); // 2/2 * 100 = 100
  });

  test("mélange de statuts ToDo/InProgress/Standby/Done dans une US", () => {
    // Arrange
    const sprint = {
      userStories: [
        {
          nom: "US Mélangée",
          tasks: [
            { status: "ToDo" },
            { status: "InProgress" },
            { status: "Standby" },
            { status: "Done" },
          ],
        },
      ],
    };

    // Act
    const result = calculateSprintStats(sprint);

    // Assert
    expect(result.totalUserStories).toBe(1);
    expect(result.totalTasks).toBe(4);
    expect(result.doneTasks).toBe(1);
    expect(result.inProgressTasks).toBe(1);
    expect(result.todoTasks).toBe(1);
    expect(result.standbyTasks).toBe(1);
    expect(result.sprintProgressPercentage).toBe(25); // 1/4 * 100 = 25
  });

  test("calcul manuel justifié : sprint 2 US, 4 tasks dont 2 Done → 50%", () => {
    // Arrange
    const sprint = {
      userStories: [
        {
          nom: "US1",
          tasks: [
            { status: "Done" },
            { status: "ToDo" },
          ],
        },
        {
          nom: "US2",
          tasks: [
            { status: "Done" },
            { status: "ToDo" },
          ],
        },
      ],
    };

    // Act
    const result = calculateSprintStats(sprint);

    // Assert
    // 2 Done sur 4 total = 50%
    expect(result.sprintProgressPercentage).toBe(50);
    expect(result.doneTasks).toBe(2);
    expect(result.totalTasks).toBe(4);
    expect(result.completedUserStories).toBe(0); // Aucune US n'a BOTH tasks Done
  });
});

describe("calculateProjectStats", () => {
  test("cas nominal : projet avec sprints mélangés", () => {
    // Arrange
    const project = {
      title: "Projet Test",
      sprints: [
        {
          title: "Sprint 1",
          status: "in progress",
          userStories: [
            {
              nom: "US1",
              tasks: [
                { status: "Done" },
                { status: "Done" },
              ],
            },
          ],
        },
        {
          title: "Sprint 2",
          status: "completed",
          userStories: [
            {
              nom: "US2",
              tasks: [
                { status: "Done" },
                { status: "Done" },
                { status: "Done" },
              ],
            },
          ],
        },
      ],
    };

    // Act
    const result = calculateProjectStats(project);

    // Assert
    expect(result.totalSprints).toBe(2);
    expect(result.completedSprints).toBe(1); // Sprint 2 a status "completed"
    expect(result.totalUserStories).toBe(2);
    expect(result.completedUserStories).toBe(2); // Les 2 US ont toutes leurs tasks Done
    expect(result.totalTasks).toBe(5); // 2 + 3
    expect(result.doneTasks).toBe(5); // 2 + 3
    expect(result.sprintCompletionPercentage).toBe(50); // 1/2 * 100 = 50
    expect(result.userStoryCompletionPercentage).toBe(100); // 2/2 * 100 = 100
    expect(result.projectProgressPercentage).toBe(100); // 5/5 * 100 = 100
  });

  test("projet vide", () => {
    // Arrange
    const project = { sprints: [] };

    // Act
    const result = calculateProjectStats(project);

    // Assert
    expect(result.totalSprints).toBe(0);
    expect(result.completedSprints).toBe(0);
    expect(result.totalUserStories).toBe(0);
    expect(result.completedUserStories).toBe(0);
    expect(result.totalTasks).toBe(0);
    expect(result.doneTasks).toBe(0);
    expect(result.sprintCompletionPercentage).toBe(0);
    expect(result.userStoryCompletionPercentage).toBe(0);
    expect(result.projectProgressPercentage).toBe(0);
  });

  test("tous les sprints complets", () => {
    // Arrange
    const project = {
      sprints: [
        {
          title: "Sprint A",
          status: "completed",
          userStories: [
            {
              nom: "US1",
              tasks: [
                { status: "Done" },
                { status: "Done" },
              ],
            },
          ],
        },
        {
          title: "Sprint B",
          status: "completed",
          userStories: [
            {
              nom: "US2",
              tasks: [
                { status: "Done" },
                { status: "Done" },
                { status: "Done" },
                { status: "Done" },
              ],
            },
          ],
        },
      ],
    };

    // Act
    const result = calculateProjectStats(project);

    // Assert
    expect(result.totalSprints).toBe(2);
    expect(result.completedSprints).toBe(2);
    expect(result.sprintCompletionPercentage).toBe(100); // 2/2 * 100 = 100
    expect(result.totalUserStories).toBe(2);
    expect(result.completedUserStories).toBe(2);
    expect(result.userStoryCompletionPercentage).toBe(100); // 2/2 * 100 = 100
    expect(result.projectProgressPercentage).toBe(100); // Toutes les tasks sont Done
  });

  test("mélange de statuts de sprint", () => {
    // Arrange
    const project = {
      sprints: [
        {
          title: "Sprint Planifié",
          status: "planned",
          userStories: [],
        },
        {
          title: "Sprint En Cours",
          status: "in progress",
          userStories: [
            {
              nom: "US1",
              tasks: [
                { status: "ToDo" },
              ],
            },
          ],
        },
      ],
    };

    // Act
    const result = calculateProjectStats(project);

    // Assert
    expect(result.totalSprints).toBe(2);
    expect(result.completedSprints).toBe(0);
    expect(result.sprintCompletionPercentage).toBe(0); // 0/2 * 100 = 0
    expect(result.totalUserStories).toBe(1);
    expect(result.userStoryCompletionPercentage).toBe(0); // 0/1 * 100 = 0
    expect(result.projectProgressPercentage).toBe(0); // 0 tasks Done sur 1 total
  });

  test("calcul manuel justifié : 2 sprints, 1 complet, 3 user stories dont 2 complètes → proportions variables", () => {
    // Arrange
    const project = {
      sprints: [
        {
          title: "Sprint 1",
          status: "completed",
          userStories: [
            {
              nom: "US1",
              tasks: [
                { status: "Done" },
                { status: "Done" },
              ],
            },
          ],
        },
        {
          title: "Sprint 2",
          status: "in progress",
          userStories: [
            {
              nom: "US2",
              tasks: [
                { status: "Done" },
                { status: "Done" },
                { status: "ToDo" },
              ],
            },
          ],
        },
      ],
    };

    // Act
    const result = calculateProjectStats(project);

    // Assert
    // Sprint completion: 1/2 sprints = 50%
    expect(result.sprintCompletionPercentage).toBe(50); // 1/2
    // User story completion: 1/2 US complètes (US1 a toutes ses tasks Done, US2 non) = 50%
    expect(result.userStoryCompletionPercentage).toBe(50); // Math.round((1/2)*100) = 50
    // Project progress: 4 Done sur 5 tasks totales = 80%
    // Total tasks: 2 (Sprint1) + 3 (Sprint2) = 5
    // Total Done: 2 (Sprint1) + 2 (Sprint2) = 4
    expect(result.projectProgressPercentage).toBe(80); // Math.round((4/5)*100) = 80
  });
});