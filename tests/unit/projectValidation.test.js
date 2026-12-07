import { describe, test, expect } from '@jest/globals';
import {
  createProjectSchema,
  updateProjectSchema,
  paramIdSchema
} from '../../validations/projectValidation.js';

const validProject = {
  title: 'Projet PFE Tracker',
  description: 'Application de gestion et suivi des projets PFE.',
  startDate: '2026-02-01',
  endDate: '2026-06-30',
  universitySupervisor: '507f1f77bcf86cd799439011',
  companySupervisor: '507f1f77bcf86cd799439012'
};

describe('createProjectSchema', () => {
  test('should accept valid project data', () => {
    expect(createProjectSchema.safeParse(validProject).success).toBe(true);
  });

  test('should reject a title shorter than 3 characters', () => {
    const result = createProjectSchema.safeParse({
      ...validProject,
      title: 'AB'
    });
    expect(result.success).toBe(false);
  });

  test('should reject a description shorter than 10 characters', () => {
    const result = createProjectSchema.safeParse({
      ...validProject,
      description: 'Too short'
    });
    expect(result.success).toBe(false);
  });

  test('should reject an invalid MongoDB supervisor ID', () => {
    const result = createProjectSchema.safeParse({
      ...validProject,
      universitySupervisor: 'invalid-id'
    });
    expect(result.success).toBe(false);
  });

  test('should reject an end date before the start date', () => {
    const result = createProjectSchema.safeParse({
      ...validProject,
      startDate: '2026-06-30',
      endDate: '2026-02-01'
    });
    expect(result.success).toBe(false);
  });

  test('should convert date strings into Date objects', () => {
    const result = createProjectSchema.safeParse(validProject);
    expect(result.success).toBe(true);
    expect(result.data.startDate).toBeInstanceOf(Date);
    expect(result.data.endDate).toBeInstanceOf(Date);
  });
});

describe('updateProjectSchema', () => {
  test('should accept a partial update', () => {
    const result = updateProjectSchema.safeParse({
      title: 'Nouveau titre'
    });
    expect(result.success).toBe(true);
  });

  test('should accept an empty update object', () => {
    expect(updateProjectSchema.safeParse({}).success).toBe(true);
  });

  test('should reject an invalid title', () => {
    expect(
      updateProjectSchema.safeParse({ title: 'AB' }).success
    ).toBe(false);
  });

  test('should reject an invalid supervisor ID', () => {
    expect(
      updateProjectSchema.safeParse({
        companySupervisor: 'invalid-id'
      }).success
    ).toBe(false);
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
    expect(
      paramIdSchema.safeParse({ id: '12345' }).success
    ).toBe(false);
  });
});


