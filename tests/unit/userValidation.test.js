import { describe, test, expect } from '@jest/globals';
import { signupSchema, signinSchema } from '../../validations/userValidation.js';

describe('signupSchema', () => {
  test('should accept valid signup data', () => {
    const result = signupSchema.safeParse({
      email: 'student@example.com',
      password: 'password123',
      role: 'student'
    });

    expect(result.success).toBe(true);
  });

  test('should reject an invalid email', () => {
    const result = signupSchema.safeParse({
      email: 'invalid-email',
      password: 'password123',
      role: 'student'
    });

    expect(result.success).toBe(false);
  });

  test('should reject a password shorter than 6 characters', () => {
    const result = signupSchema.safeParse({
      email: 'student@example.com',
      password: '123',
      role: 'student'
    });

    expect(result.success).toBe(false);
  });

  test('should reject an unsupported role', () => {
    const result = signupSchema.safeParse({
      email: 'student@example.com',
      password: 'password123',
      role: 'admin'
    });

    expect(result.success).toBe(false);
  });

  test('should reject a self-assigned company supervisor role (SEC-05)', () => {
    const result = signupSchema.safeParse({
      email: 'supervisor@example.com',
      password: 'password123',
      role: 'company_supervisor'
    });

    expect(result.success).toBe(false);
  });

  test('should reject a self-assigned university supervisor role (SEC-05)', () => {
    const result = signupSchema.safeParse({
      email: 'supervisor@example.com',
      password: 'password123',
      role: 'university_supervisor'
    });

    expect(result.success).toBe(false);
  });

  test('should still accept the student role', () => {
    const result = signupSchema.safeParse({
      email: 'student@example.com',
      password: 'password123',
      role: 'student'
    });

    expect(result.success).toBe(true);
  });
});

describe('signinSchema', () => {
  test('should accept valid signin data', () => {
    const result = signinSchema.safeParse({
      email: 'student@example.com',
      password: 'password123'
    });

    expect(result.success).toBe(true);
  });

  test('should reject an empty password', () => {
    const result = signinSchema.safeParse({
      email: 'student@example.com',
      password: ''
    });

    expect(result.success).toBe(false);
  });

  test('should reject an invalid email', () => {
    const result = signinSchema.safeParse({
      email: 'invalid-email',
      password: 'password123'
    });

    expect(result.success).toBe(false);
  });
});


