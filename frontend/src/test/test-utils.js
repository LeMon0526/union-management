function normalizeHeaders(headers = {}) {
  if (headers instanceof Headers) {
    return headers;
  }

  if (Array.isArray(headers)) {
    return new Headers(headers);
  }

  return new Headers(headers);
}

function createBodyReader(body, { once = true } = {}) {
  let consumed = false;

  return async function readBody() {
    if (once && consumed) {
      throw new TypeError('Body has already been consumed.');
    }

    consumed = true;
    return body;
  };
}

export function createMockResponse(body, { status = 200, statusText = '', headers = {}, once = true } = {}) {
  const responseHeaders = normalizeHeaders(headers);
  const readBody = createBodyReader(body, { once });

  return {
    ok: status >= 200 && status < 300,
    status,
    statusText,
    headers: responseHeaders,
    async json() {
      const value = await readBody();

      if (typeof value === 'string') {
        return JSON.parse(value);
      }

      return value;
    },
    async text() {
      const value = await readBody();

      return typeof value === 'string' ? value : JSON.stringify(value);
    }
  };
}

export function createJsonResponse(body, options = {}) {
  return createMockResponse(body, {
    ...options,
    headers: {
      'content-type': 'application/json',
      ...(options.headers ?? {})
    }
  });
}
