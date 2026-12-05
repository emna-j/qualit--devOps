import { describe, test, expect } from '@jest/globals';
import {
  createTaskSchema,
  updateTaskSchema,
  changeStatusSchema,
  userStoryParamSchema,
  taskIdParamSchema
} from '../../validations/taskValidation.js';

const validTask = {
  title: 'Développer API',
  description: 'Développer les endpoints de gestion des tâches.',
  status: 'ToDo',
  estimatedHours: 10,
  actualHours: 0
};

describe('createTaskSchema', () => {
  test('should accept valid task data', () => {
    expect(createTaskSchema.safeParse(validTask).success).toBe(true);
  });

  test('should reject a title shorter than 3 characters', () => {
    expect(
      createTaskSchema.safeParse({ ...validTask, title: 'AB' }).success
    ).toBe(false);
  });

  test('should accept a description of 5 characters', () => {
    expect(
      createTaskSchema.safeParse({
        ...validTask,
        description: '12345'
      }).success
    ).toBe(true);
  });

  test('should reject an invalid task status', () => {
    expect(
      createTaskSchema.safeParse({ ...validTask, status: 'Invalid' }).success
    ).toBe(false);
  });

  test('should reject negative estimated hours', () => {
    expect(
      createTaskSchema.safeParse({
        ...validTask,
        estimatedHours: -1
      }).success
    ).toBe(false);
  });

  test('should reject negative actual hours', () => {
    expect(
      createTaskSchema.safeParse({
        ...validTask,
        actualHours: -1
      }).success
    ).toBe(false);
  });
});

describe('updateTaskSchema', () => {
  test('should accept a partial update', () => {
    expect(
      updateTaskSchema.safeParse({ title: 'Nouvelle tâche' }).success
    ).toBe(true);
  });

  test('should accept an optional comment', () => {
    expect(
      updateTaskSchema.safeParse({ comment: 'Avancement effectué' }).success
    ).toBe(true);
  });

  test('should reject a description shorter than 10 characters', () => {
    expect(
      updateTaskSchema.safeParse({ description: 'Court' }).success
    ).toBe(false);
  });

  test('should reject an invalid status', () => {
    expect(
      updateTaskSchema.safeParse({ status: 'Invalid' }).success
    ).toBe(false);
  });
});

describe('changeStatusSchema', () => {
  test('should accept a valid status change', () => {
    expect(
      changeStatusSchema.safeParse({ status: 'Done' }).success
    ).toBe(true);
  });

  test('should reject a missing status', () => {
    expect(changeStatusSchema.safeParse({}).success).toBe(false);
  });

  test('should reject an unsupported status', () => {
    expect(
      changeStatusSchema.safeParse({ status: 'Cancelled' }).success
    ).toBe(false);
  });
});

describe('userStoryParamSchema', () => {
  test('should accept a valid user story ID', () => {
    expect(
      userStoryParamSchema.safeParse({
        id_userstory: '507f1f77bcf86cd799439011'
      }).success
    ).toBe(true);
  });

  test('should reject an invalid user story ID', () => {
    expect(
      userStoryParamSchema.safeParse({ id_userstory: '12345' }).success
    ).toBe(false);
  });
});

describe('taskIdParamSchema', () => {
  test('should accept a valid task ID', () => {
    expect(
      taskIdParamSchema.safeParse({
        id_task: '507f1f77bcf86cd799439012'
      }).success
    ).toBe(true);
  });

  test('should reject an invalid task ID', () => {
    expect(
      taskIdParamSchema.safeParse({ id_task: 'invalid' }).success
    ).toBe(false);
  });
});



