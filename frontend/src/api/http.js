function toHeaderObject(headers = {}) {
  if (headers instanceof Headers) {
    return Object.fromEntries(headers.entries());
  }

  if (Array.isArray(headers)) {
    return Object.fromEntries(headers);
  }

  return { ...headers };
}

function isPlainObject(value) {
  if (value === null || typeof value !== 'object') {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);

  return prototype === Object.prototype || prototype === null;
}

function shouldJsonSerializeBody(body) {
  if (body == null || typeof body === 'string') {
    return false;
  }

  if (
    body instanceof FormData ||
    body instanceof Blob ||
    body instanceof URLSearchParams ||
    body instanceof ArrayBuffer ||
    ArrayBuffer.isView(body)
  ) {
    return false;
  }

  return isPlainObject(body) || Array.isArray(body);
}

export function serializeQueryParams(params) {
  if (params == null || params === '') {
    return '';
  }

  if (typeof params === 'string') {
    return params.startsWith('?') ? params.slice(1) : params;
  }

  if (params instanceof URLSearchParams) {
    return params.toString();
  }

  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value == null) {
      continue;
    }

    if (Array.isArray(value)) {
      for (const item of value) {
        if (item != null) {
          searchParams.append(key, String(item));
        }
      }
      continue;
    }

    searchParams.append(key, String(value));
  }

  return searchParams.toString();
}

function appendQuery(path, query) {
  if (!query) {
    return path;
  }

  return path.includes('?') ? `${path}&${query}` : `${path}?${query}`;
}

async function readResponseBody(response) {
  if (response.status === 204 || response.status === 205) {
    return null;
  }

  const rawBody = await response.text();
  const contentType = response.headers?.get?.('content-type') ?? '';

  if (rawBody === '') {
    return null;
  }

  if (contentType.includes('json')) {
    try {
      return JSON.parse(rawBody);
    } catch {
      return rawBody;
    }
  }

  return rawBody;
}

async function readTypedResponseBody(response, responseType) {
  if (responseType === 'blobWithResponse') {
    return {
      body: {
        blob: await response.blob(),
        response
      },
      response
    };
  }

  if (responseType === 'blob') {
    return {
      body: await response.blob(),
      response
    };
  }

  if (responseType === 'arrayBuffer') {
    return {
      body: await response.arrayBuffer(),
      response
    };
  }

  return {
    body: await readResponseBody(response),
    response
  };
}

function extractErrorDetail(body) {
  if (body == null) {
    return null;
  }

  if (typeof body === 'string') {
    const trimmed = body.trim();

    return trimmed || null;
  }

  if (typeof body === 'object') {
    return body;
  }

  return String(body);
}

function extractErrorMessage(body) {
  if (typeof body === 'string') {
    return body.trim();
  }

  if (!body || typeof body !== 'object') {
    return '';
  }

  return body.message ?? body.error ?? body.detail ?? '';
}

function createHttpError(response, body) {
  const detail = extractErrorDetail(body);
  const detailMessage = extractErrorMessage(detail);
  const baseMessage = `Request failed with status ${response.status}`;
  const statusText = response.statusText ? ` ${response.statusText}` : '';
  const detailSuffix = detailMessage ? `: ${detailMessage}` : '';
  const error = new Error(`${baseMessage}${statusText}${detailSuffix}`);

  error.status = response.status;
  error.statusText = response.statusText;
  error.details = detail;
  error.body = body;

  return error;
}

export function createHttpClient({ baseUrl = '', fetchImpl = globalThis.fetch, getUserId } = {}) {
  return async function request(path, options = {}) {
    const headers = toHeaderObject(options.headers);
    const userId = typeof getUserId === 'function' ? getUserId() : getUserId;
    const requestOptions = { ...options };
    const query = serializeQueryParams(requestOptions.params);
    const responseType = requestOptions.responseType;

    if (userId !== undefined && userId !== null && userId !== '') {
      headers['x-user-id'] = userId;
    }

    delete requestOptions.params;
    delete requestOptions.responseType;

    if (shouldJsonSerializeBody(requestOptions.body)) {
      requestOptions.body = JSON.stringify(requestOptions.body);

      if (!('Content-Type' in headers) && !('content-type' in headers)) {
        headers['Content-Type'] = 'application/json';
      }
    }

    const response = await fetchImpl(appendQuery(`${baseUrl}${path}`, query), {
      ...requestOptions,
      headers
    });
    const { body } = await readTypedResponseBody(response, responseType);

    if (!response.ok) {
      throw createHttpError(response, body);
    }

    return body;
  };
}
