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

function getFallbackErrorMessage(status) {
  if (status === 400) {
    return '提交内容有误，请检查后重试';
  }

  if (status === 401) {
    return '登录状态已失效，请重新登录';
  }

  if (status === 403) {
    return '当前账号没有权限执行此操作';
  }

  if (status === 404) {
    return '未找到相关数据';
  }

  if (status === 409) {
    return '当前状态不支持此操作，请刷新后重试';
  }

  if (status === 422) {
    return '提交内容不符合要求，请检查后重试';
  }

  if (status >= 500) {
    return '服务暂时不可用，请稍后重试';
  }

  return '请求失败，请稍后重试';
}

function createHttpError(response, body) {
  const detail = extractErrorDetail(body);
  const detailMessage = detail && typeof detail === 'object' ? extractErrorMessage(detail) : '';
  const baseMessage = `Request failed with status ${response.status}`;
  const statusText = response.statusText ? ` ${response.statusText}` : '';
  const debugDetail = typeof detail === 'string' ? detail : detailMessage;
  const detailSuffix = debugDetail ? `: ${debugDetail}` : '';
  const debugMessage = `${baseMessage}${statusText}${detailSuffix}`;
  const error = new Error(detailMessage || getFallbackErrorMessage(response.status));

  error.debugMessage = debugMessage;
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

    if (userId !== undefined && userId !== null && userId !== '') {
      headers['x-user-id'] = userId;
    }

    delete requestOptions.params;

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
    const body = await readResponseBody(response);

    if (!response.ok) {
      throw createHttpError(response, body);
    }

    return body;
  };
}
