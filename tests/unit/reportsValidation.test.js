import { describe, test, expect } from '@jest/globals';
import {
  uploadReportSchema,
  generateSprintReportSchema,
  generateGlobalReportSchema
} from '../../validations/reports.validation.js';

describe('uploadReportSchema', () => {
  test('should accept valid upload data', () => {
    expect(uploadReportSchema.safeParse({
      body: {
        projectId: 'project123',
        version: '1.0',
        notes: 'Version initiale'
      }
    }).success).toBe(true);
  });

  test('should accept upload data without optional notes', () => {
    expect(uploadReportSchema.safeParse({
      body: {
        projectId: 'project123',
        version: '1.0'
      }
    }).success).toBe(true);
  });

  test('should reject an empty projectId', () => {
    expect(uploadReportSchema.safeParse({
      body: { projectId: '', version: '1.0' }
    }).success).toBe(false);
  });

  test('should reject an empty version', () => {
    expect(uploadReportSchema.safeParse({
      body: { projectId: 'project123', version: '' }
    }).success).toBe(false);
  });

  test('should reject missing body', () => {
    expect(uploadReportSchema.safeParse({}).success).toBe(false);
  });
});

describe('generateSprintReportSchema', () => {
  test('should accept valid sprint report data', () => {
    expect(generateSprintReportSchema.safeParse({
      params: { sprintId: 'sprint123' },
      body: { projectId: 'project123' }
    }).success).toBe(true);
  });

  test('should reject an empty sprintId', () => {
    expect(generateSprintReportSchema.safeParse({
      params: { sprintId: '' },
      body: { projectId: 'project123' }
    }).success).toBe(false);
  });

  test('should reject an empty projectId', () => {
    expect(generateSprintReportSchema.safeParse({
      params: { sprintId: 'sprint123' },
      body: { projectId: '' }
    }).success).toBe(false);
  });

  test('should reject missing params', () => {
    expect(generateSprintReportSchema.safeParse({
      body: { projectId: 'project123' }
    }).success).toBe(false);
  });

  test('should reject missing body', () => {
    expect(generateSprintReportSchema.safeParse({
      params: { sprintId: 'sprint123' }
    }).success).toBe(false);
  });
});

describe('generateGlobalReportSchema', () => {
  test('should accept a valid projectId', () => {
    expect(generateGlobalReportSchema.safeParse({
      params: { projectId: 'project123' }
    }).success).toBe(true);
  });

  test('should reject an empty projectId', () => {
    expect(generateGlobalReportSchema.safeParse({
      params: { projectId: '' }
    }).success).toBe(false);
  });

  test('should reject missing params', () => {
    expect(generateGlobalReportSchema.safeParse({}).success).toBe(false);
  });
});


