/**
 * Recursively scans object or string for JWT tokens.
 * A JWT token matches three base64url strings separated by dots starting with 'eyJ'.
 * 
 * @param {any} data 
 * @returns {string|null} Extracted JWT token string or null
 */
export function extractJwtToken(data) {
  if (data === undefined || data === null) return null;

  const jwtRegex = /\beyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\b/;

  // If string, search directly
  if (typeof data === 'string') {
    const match = data.match(jwtRegex);
    return match ? match[0] : null;
  }

  // If object, check common payload keys first
  if (typeof data === 'object') {
    const commonKeys = [
      'token', 'access_token', 'accessToken', 'jwt', 'id_token', 
      'authorization', 'bearer'
    ];

    // Direct check
    for (const key of commonKeys) {
      if (data[key] && typeof data[key] === 'string') {
        const match = data[key].match(jwtRegex);
        if (match) return match[0];
        if (data[key].length > 20 && !data[key].includes(' ')) return data[key];
      }
    }

    // Nested 'data' check
    if (data.data && typeof data.data === 'object') {
      for (const key of commonKeys) {
        if (data.data[key] && typeof data.data[key] === 'string') {
          const match = data.data[key].match(jwtRegex);
          if (match) return match[0];
          if (data.data[key].length > 20 && !data.data[key].includes(' ')) return data.data[key];
        }
      }
    }

    // Deep search in object string values
    try {
      const jsonString = JSON.stringify(data);
      const match = jsonString.match(jwtRegex);
      if (match) return match[0];
    } catch {
      // ignore
    }
  }

  return null;
}
