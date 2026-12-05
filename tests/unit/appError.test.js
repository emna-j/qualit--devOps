import { describe, test, expect } from '@jest/globals';
import AppError from '../../utils/appError.js';

describe('AppError', () => {
  test('should preserve the error message', () => {
    const error = new AppError('Project not found', 404);

    expect(error.message).toBe('Project not found');
  });

  test('should preserve the HTTP status code', () => {
    const error = new AppError('Unauthorized', 401);

    expect(error.statusCode).toBe(401);
  });

  test('should set isOperational to true', () => {
    const error = new AppError('Validation failed', 400);

    expect(error.isOperational).toBe(true);
  });

  test('should be an instance of Error', () => {
    const error = new AppError('Internal error', 500);

    expect(error).toBeInstanceOf(Error);
  });
});


