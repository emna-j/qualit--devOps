import { describe, test, expect } from '@jest/globals';
import {
  objectIdSchema,
  createUserStorySchema,
  updateUserStorySchema,
  userStoryParamsSchema
} from '../../validations/userStoryValidation.js';

const validStory = {
  nom: 'Authentification',
  description: 'En tant que membre, je peux me connecter.',
  priorite: 3,
  status: 'todo'
};

describe('objectIdSchema', () => {
  test('should accept a valid MongoDB ObjectId', () => {
    expect(objectIdSchema.safeParse('507f1f77bcf86cd799439011').success).toBe(true);
  });

  test('should reject an ID with an invalid length', () => {
    expect(objectIdSchema.safeParse('12345').success).toBe(false);
  });

  test('should reject an ID containing non-hexadecimal characters', () => {
    expect(objectIdSchema.safeParse('ZZ7f1f77bcf86cd799439011').success).toBe(false);
  });
});

describe('createUserStorySchema', () => {
  test('should accept valid user story data', () => {
    expect(createUserStorySchema.safeParse(validStory).success).toBe(true);
  });

  test('should reject a missing name', () => {
    const { nom, ...data } = validStory;
    expect(createUserStorySchema.safeParse(data).success).toBe(false);
  });

  test('should reject a missing description', () => {
    const { description, ...data } = validStory;
    expect(createUserStorySchema.safeParse(data).success).toBe(false);
  });

  test('should reject a priority below 1', () => {
    expect(createUserStorySchema.safeParse({ ...validStory, priorite: 0 }).success).toBe(false);
  });

  test('should reject a priority above 5', () => {
    expect(createUserStorySchema.safeParse({ ...validStory, priorite: 6 }).success).toBe(false);
  });

  test('should reject a non-integer priority', () => {
    expect(createUserStorySchema.safeParse({ ...validStory, priorite: 2.5 }).success).toBe(false);
  });

  test('should reject an unsupported status', () => {
    expect(createUserStorySchema.safeParse({ ...validStory, status: 'cancelled' }).success).toBe(false);
  });

  test('should accept an omitted optional status', () => {
    const { status, ...data } = validStory;
    expect(createUserStorySchema.safeParse(data).success).toBe(true);
  });
});

describe('updateUserStorySchema', () => {
  test('should accept a partial update', () => {
    expect(updateUserStorySchema.safeParse({ nom: 'Nouveau nom' }).success).toBe(true);
  });

  test('should accept an empty update', () => {
    expect(updateUserStorySchema.safeParse({}).success).toBe(true);
  });

  test('should reject a priority below 1', () => {
    expect(updateUserStorySchema.safeParse({ priorite: 0 }).success).toBe(false);
  });

  test('should reject a priority above 5', () => {
    expect(updateUserStorySchema.safeParse({ priorite: 6 }).success).toBe(false);
  });

  test('should reject a non-integer priority', () => {
    expect(updateUserStorySchema.safeParse({ priorite: 1.5 }).success).toBe(false);
  });

  test('should reject an unsupported status', () => {
    expect(updateUserStorySchema.safeParse({ status: 'cancelled' }).success).toBe(false);
  });
});

describe('userStoryParamsSchema', () => {
  test('should accept three valid MongoDB IDs', () => {
    expect(userStoryParamsSchema.safeParse({
      id: '507f1f77bcf86cd799439011',
      id_sprint: '507f1f77bcf86cd799439012',
      id_userstory: '507f1f77bcf86cd799439013'
    }).success).toBe(true);
  });

  test('should reject an invalid project ID', () => {
    expect(userStoryParamsSchema.safeParse({
      id: 'invalid',
      id_sprint: '507f1f77bcf86cd799439012',
      id_userstory: '507f1f77bcf86cd799439013'
    }).success).toBe(false);
  });

  test('should reject an invalid sprint ID', () => {
    expect(userStoryParamsSchema.safeParse({
      id: '507f1f77bcf86cd799439011',
      id_sprint: 'invalid',
      id_userstory: '507f1f77bcf86cd799439013'
    }).success).toBe(false);
  });

  test('should reject an invalid user story ID', () => {
    expect(userStoryParamsSchema.safeParse({
      id: '507f1f77bcf86cd799439011',
      id_sprint: '507f1f77bcf86cd799439012',
      id_userstory: 'invalid'
    }).success).toBe(false);
  });
});


