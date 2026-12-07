import { describe, test, expect } from '@jest/globals';
import {
  calculateUserStoryStats,
  calculateSprintStats,
  calculateProjectStats
} from '../../utils/report.js';

describe('calculateUserStoryStats', () => {
  test('should calculate task statistics correctly', () => {
    const result = calculateUserStoryStats({
      tasks: [
        { status: 'Done' },
        { status: 'Done' },
        { status: 'InProgress' },
        { status: 'ToDo' },
        { status: 'Standby' }
      ]
    });

    expect(result).toEqual({
      totalTasks: 5,
      doneTasks: 2,
      inProgressTasks: 1,
      todoTasks: 1,
      standbyTasks: 1,
      progressPercentage: 40,
      isCompleted: false
    });
  });

  test('should return zero progress for an empty task list', () => {
    const result = calculateUserStoryStats({ tasks: [] });

    expect(result.totalTasks).toBe(0);
    expect(result.progressPercentage).toBe(0);
    expect(result.isCompleted).toBe(false);
  });

  test('should consider a user story completed when all tasks are Done', () => {
    const result = calculateUserStoryStats({
      tasks: [{ status: 'Done' }, { status: 'Done' }]
    });

    expect(result.progressPercentage).toBe(100);
    expect(result.isCompleted).toBe(true);
  });

  test('should handle a missing tasks property', () => {
    const result = calculateUserStoryStats({});

    expect(result.totalTasks).toBe(0);
    expect(result.progressPercentage).toBe(0);
    expect(result.isCompleted).toBe(false);
  });
});

describe('calculateSprintStats', () => {
  test('should calculate sprint statistics correctly', () => {
    const result = calculateSprintStats({
      userStories: [
        { tasks: [{ status: 'Done' }, { status: 'ToDo' }] },
        { tasks: [{ status: 'Done' }] },
        { tasks: [{ status: 'InProgress' }] }
      ]
    });

    expect(result.totalUserStories).toBe(3);
    expect(result.completedUserStories).toBe(1);
    expect(result.userStoryCompletionPercentage).toBe(33);
    expect(result.totalTasks).toBe(4);
    expect(result.doneTasks).toBe(2);
    expect(result.sprintProgressPercentage).toBe(50);
    expect(result.userStoriesWithStats).toHaveLength(3);
  });

  test('should return zero statistics for an empty sprint', () => {
    const result = calculateSprintStats({ userStories: [] });

    expect(result.totalUserStories).toBe(0);
    expect(result.totalTasks).toBe(0);
    expect(result.sprintProgressPercentage).toBe(0);
    expect(result.userStoryCompletionPercentage).toBe(0);
  });

  test('should handle a missing userStories property', () => {
    const result = calculateSprintStats({});

    expect(result.totalUserStories).toBe(0);
    expect(result.totalTasks).toBe(0);
    expect(result.userStoriesWithStats).toEqual([]);
  });
});

describe('calculateProjectStats', () => {
  test('should calculate project statistics correctly', () => {
    const result = calculateProjectStats({
      sprints: [
        {
          status: 'completed',
          userStories: [
            { tasks: [{ status: 'Done' }, { status: 'Done' }] }
          ]
        },
        {
          status: 'in progress',
          userStories: [
            { tasks: [{ status: 'Done' }, { status: 'ToDo' }] }
          ]
        }
      ]
    });

    expect(result.totalSprints).toBe(2);
    expect(result.completedSprints).toBe(1);
    expect(result.sprintCompletionPercentage).toBe(50);
    expect(result.totalUserStories).toBe(2);
    expect(result.completedUserStories).toBe(1);
    expect(result.userStoryCompletionPercentage).toBe(50);
    expect(result.totalTasks).toBe(4);
    expect(result.doneTasks).toBe(3);
    expect(result.projectProgressPercentage).toBe(75);
    expect(result.sprintsWithStats).toHaveLength(2);
  });

  test('should return zero statistics for an empty project', () => {
    const result = calculateProjectStats({ sprints: [] });

    expect(result.totalSprints).toBe(0);
    expect(result.completedSprints).toBe(0);
    expect(result.sprintCompletionPercentage).toBe(0);
    expect(result.projectProgressPercentage).toBe(0);
  });

  test('should handle a missing sprints property', () => {
    const result = calculateProjectStats({});

    expect(result.totalSprints).toBe(0);
    expect(result.totalTasks).toBe(0);
    expect(result.sprintsWithStats).toEqual([]);
  });
});


