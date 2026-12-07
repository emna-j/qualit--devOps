import { describe, test, expect, jest } from '@jest/globals';
import catchAsync from '../../utils/catchAsync.js';

describe('catchAsync', () => {
  test('should pass req, res and next to the wrapped function', () => {
    const req = {};
    const res = {};
    const next = jest.fn();
    const controller = jest.fn().mockResolvedValue(undefined);

    const handler = catchAsync(controller);
    handler(req, res, next);

    expect(controller).toHaveBeenCalledWith(req, res, next);
  });

  test('should forward asynchronous errors to next', async () => {
    const error = new Error('Database error');
    const next = jest.fn();
    const controller = jest.fn().mockRejectedValue(error);

    const handler = catchAsync(controller);
    handler({}, {}, next);

    await Promise.resolve();

    expect(next).toHaveBeenCalledWith(error);
  });

  test('should not call next when the wrapped function succeeds', async () => {
    const next = jest.fn();
    const controller = jest.fn().mockResolvedValue(undefined);

    const handler = catchAsync(controller);
    handler({}, {}, next);

    await Promise.resolve();

    expect(next).not.toHaveBeenCalled();
  });
});


