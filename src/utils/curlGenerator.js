/**
 * Utility to generate a clean cURL command string from request parameters.
 */

/**
 * Converts request parameters into a clean cURL command string.
 * @param {{ method: string, url: string, headers: Array<{ key: string, value: string, enabled?: boolean }>, body: string }} request
 * @returns {string} Clean cURL command string
 */
export function generateCurl({ method = 'GET', url = '', headers = [], body = '' } = {}) {
  const parts = ['curl'];

  const formattedMethod = (method || 'GET').toUpperCase();
  if (formattedMethod !== 'GET') {
    parts.push(`-X ${formattedMethod}`);
  }

  const cleanUrl = (url || '').trim();
  parts.push(`"${cleanUrl}"`);

  if (Array.isArray(headers)) {
    headers.forEach(h => {
      if (h && h.enabled !== false && h.key && h.key.trim() !== '') {
        const key = h.key.trim();
        const value = h.value !== undefined ? h.value : '';
        const headerStr = `${key}: ${value}`.replace(/"/g, '\\"');
        parts.push(`-H "${headerStr}"`);
      }
    });
  }

  if (
    body &&
    typeof body === 'string' &&
    body.trim() !== '' &&
    formattedMethod !== 'GET' &&
    formattedMethod !== 'HEAD'
  ) {
    const escapedBody = body.replace(/'/g, "'\\''");
    parts.push(`-d '${escapedBody}'`);
  }

  return parts.join(' \\\n  ');
}
