import { describe, expect, test, vi } from 'vitest';

import { errorHandler } from '../src/middlewares/error-handler.js';

describe('error handler', () => {
  test('preserves expected client-facing http errors', () => {
    const error = new Error('活动标题不能为空');
    error.statusCode = 400;
    const response = createMockResponse();

    errorHandler(error, {}, response, vi.fn());

    expect(response.statusCode).toBe(400);
    expect(response.body).toEqual({
      message: '活动标题不能为空'
    });
  });

  test('does not expose unexpected internal error messages', () => {
    const error = new Error('TypeError: Cannot read properties of undefined');
    const response = createMockResponse();

    errorHandler(error, {}, response, vi.fn());

    expect(response.statusCode).toBe(500);
    expect(response.body).toEqual({
      message: '服务暂时不可用，请稍后重试'
    });
  });
});

function createMockResponse() {
  return {
    statusCode: 200,
    body: null,
    headersSent: false,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  };
}
