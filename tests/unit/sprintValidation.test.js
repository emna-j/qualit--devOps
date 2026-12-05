import { describe, test, expect } from '@jest/globals';
import {
  createSprintSchema,
  updateSprintSchema,
  paramIdSchema,
  projectIdParamSchema,
  sprintParamsSchema
} from '../../validations/sprintValidation.js';

const validSprint = {
  title: 'Sprint initial',
  description: 'Développement des fonctionnalités initiales.',
  startDate: '2026-02-01',
  endDate: '2026-02-15',
  status: 'planned',
  userStories: ['507f1f77bcf86cd799439011']
};

describe('createSprintSchema', () => {
  test('should accept valid sprint data', () => {
    expect(createSprintSchema.safeParse(validSprint).success).toBe(true);
  });

  test('should trim whitespace from the title', () => {
    const result = createSprintSchema.safeParse({
      ...validSprint,
      title: '  Sprint initial  '
    });
    expect(result.success).toBe(true);
    expect(result.data.title).toBe('Sprint initial');
  });

  test('should reject a title shorter than 3 characters', () => {
    expect(
      createSprintSchema.safeParse({ ...validSprint, title: 'AB' }).success
    ).toBe(false);
  });

  test('should reject an end date before the start date', () => {
    expect(
      createSprintSchema.safeParse({
        ...validSprint,
        startDate: '2026-02-15',
        endDate: '2026-02-01'
      }).success
    ).toBe(false);
  });

  test('should apply default status and user stories', () => {
    const result = createSprintSchema.safeParse({
      title: 'Sprint initial',
      startDate: '2026-02-01',
      endDate: '2026-02-15'
    });
    expect(result.success).toBe(true);
    expect(result.data.status).toBe('planned');
    expect(result.data.userStories).toEqual([]);
    expect(result.data.description).toBe('');
  });

  test('should reject an invalid user story ID', () => {
    expect(
      createSprintSchema.safeParse({
        ...validSprint,
        userStories: ['invalid-id']
      }).success
    ).toBe(false);
  });

  test('should reject an unsupported status', () => {
    expect(
      createSprintSchema.safeParse({
        ...validSprint,
        status: 'unknown'
      }).success
    ).toBe(false);
  });
});

describe('updateSprintSchema', () => {
  test('should accept a partial update', () => {
    expect(
      updateSprintSchema.safeParse({ title: 'Sprint modifié' }).success
    ).toBe(true);
  });

  test('should accept an empty update', () => {
    expect(updateSprintSchema.safeParse({}).success).toBe(true);
  });

  test('should reject a title shorter than 3 characters', () => {
    expect(
      updateSprintSchema.safeParse({ title: 'AB' }).success
    ).toBe(false);
  });

  test('should reject an invalid status', () => {
    expect(
      updateSprintSchema.safeParse({ status: 'unknown' }).success
    ).toBe(false);
  });

  test('should reject an end date before the start date', () => {
    expect(
      updateSprintSchema.safeParse({
        startDate: '2026-02-15',
        endDate: '2026-02-01'
      }).success
    ).toBe(false);
  });

  test('should accept a single date without the other date', () => {
    expect(
      updateSprintSchema.safeParse({
        startDate: '2026-02-01'
      }).success
    ).toBe(true);
  });
});

describe('paramIdSchema', () => {
  test('should accept a valid MongoDB ID', () => {
    expect(
      paramIdSchema.safeParse({
        id: '507f1f77bcf86cd799439011'
      }).success
    ).toBe(true);
  });

  test('should reject an invalid MongoDB ID', () => {
    expect(paramIdSchema.safeParse({ id: 'invalid' }).success).toBe(false);
  });
});

describe('projectIdParamSchema', () => {
  test('should accept a valid project ID', () => {
    expect(
      projectIdParamSchema.safeParse({
        projectId: '507f1f77bcf86cd799439012'
      }).success
    ).toBe(true);
  });

  test('should reject an invalid project ID', () => {
    expect(
      projectIdParamSchema.safeParse({ projectId: '123' }).success
    ).toBe(false);
  });
});

describe('sprintParamsSchema', () => {
  test('should accept a valid sprint ID', () => {
    expect(
      sprintParamsSchema.safeParse({
        id_sprint: '507f1f77bcf86cd799439013'
      }).success
    ).toBe(true);
  });

  test('should reject an invalid sprint ID', () => {
    expect(
      sprintParamsSchema.safeParse({ id_sprint: 'invalid' }).success
    ).toBe(false);
  });
});


