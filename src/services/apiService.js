/**
 * Service to execute HTTP requests via fetch, tracking execution time and response payload size.
 */

/**
 * Executes an HTTP request and returns performance metrics & response data.
 * @param {{ method: string, url: string, headers: Array<{ key: string, value: string, enabled?: boolean }>|Object, body: string }} request
 * @returns {Promise<{ ok: boolean, status: number, statusText: string, headers: Record<string, string>, data: any, timeMs: number, sizeKb: number, error: string|null }>}
 */
export async function sendHttpRequest({ method = 'GET', url = '', headers = [], body = '' } = {}) {
  const startTime = performance.now();

  let targetUrl = (url || '').trim();
  if (targetUrl && !/^https?:\/\//i.test(targetUrl)) {
    targetUrl = 'http://' + targetUrl;
  }

  const reqMethod = (method || 'GET').toUpperCase();

  // Prepare headers object
  const reqHeaders = {};
  if (Array.isArray(headers)) {
    headers.forEach(h => {
      if (h && h.enabled !== false && h.key && h.key.trim() !== '') {
        reqHeaders[h.key.trim()] = h.value || '';
      }
    });
  } else if (headers && typeof headers === 'object') {
    Object.assign(reqHeaders, headers);
  }

  const fetchOptions = {
    method: reqMethod,
    headers: reqHeaders
  };

  if (body && typeof body === 'string' && body.trim() !== '' && reqMethod !== 'GET' && reqMethod !== 'HEAD') {
    fetchOptions.body = body;
  }

  try {
    const response = await fetch(targetUrl, fetchOptions);
    const endTime = performance.now();
    const timeMs = Math.round(endTime - startTime);

    // Extract headers
    const responseHeadersObj = {};
    response.headers.forEach((value, key) => {
      responseHeadersObj[key] = value;
    });

    const rawText = await response.text();

    // Calculate size in KB
    const bytes = new TextEncoder().encode(rawText).length;
    const sizeKb = parseFloat((bytes / 1024).toFixed(2));

    let responseTextOrJson = rawText;
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json') || (rawText.trim().startsWith('{') || rawText.trim().startsWith('['))) {
      try {
        responseTextOrJson = JSON.parse(rawText);
      } catch {
        responseTextOrJson = rawText;
      }
    }

    return {
      ok: response.ok,
      status: response.status,
      statusText: response.statusText,
      headers: responseHeadersObj,
      data: responseTextOrJson,
      timeMs,
      sizeKb,
      error: null
    };
  } catch (err) {
    const endTime = performance.now();
    const timeMs = Math.round(endTime - startTime);

    return {
      ok: false,
      status: 0,
      statusText: 'Network Error',
      headers: {},
      data: null,
      timeMs,
      sizeKb: 0,
      error: err.message || 'Failed to fetch'
    };
  }
}
