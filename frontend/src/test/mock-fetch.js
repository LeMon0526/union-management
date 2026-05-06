import { createJsonResponse } from './test-utils.js';

export function mockJsonResponse(body, options) {
  return createJsonResponse(body, options);
}
