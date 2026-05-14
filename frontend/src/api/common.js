import { createHttpClient } from './http.js';

function resolveRequest(source) {
  if (typeof source === 'function') {
    return source;
  }

  const { baseUrl = '', fetchImpl, getUserId, userId } = source ?? {};

  return createHttpClient({
    baseUrl,
    fetchImpl,
    getUserId: typeof getUserId === 'function' ? getUserId : () => userId
  });
}

export function createCommonApi(source = {}) {
  const request = resolveRequest(source);

  return {
    uploadFile: (body) =>
      request('/api/common/uploads', {
        body,
        method: 'POST'
      })
  };
}
