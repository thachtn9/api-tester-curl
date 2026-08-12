/**
 * Utility to parse cURL command strings into structured request parameters.
 */

/**
 * Parses a cURL command string into structured request object.
 * @param {string} curlString - Raw cURL command string
 * @returns {{ method: string, url: string, headers: Array<{ key: string, value: string, enabled: boolean }>, body: string }}
 */
export function parseCurl(curlString) {
  const result = {
    method: 'GET',
    url: '',
    headers: [],
    body: ''
  };

  if (!curlString || typeof curlString !== 'string') {
    return result;
  }

  // Clean up multiline commands with backslashes
  const cleanCmd = curlString.replace(/\\\r?\n/g, ' ').trim();

  // Tokenize the command string respecting single and double quotes
  const tokens = tokenize(cleanCmd);

  let hasExplicitMethod = false;
  const bodyParts = [];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];

    if (token === 'curl') continue;

    // Method flags: -X or --request
    if (token === '-X' || token === '--request') {
      const nextToken = tokens[++i];
      if (nextToken) {
        result.method = nextToken.toUpperCase();
        hasExplicitMethod = true;
      }
    } else if (token.startsWith('-X')) {
      result.method = token.substring(2).toUpperCase();
      hasExplicitMethod = true;
    }
    // Header flags: -H or --header
    else if (token === '-H' || token === '--header') {
      const nextToken = tokens[++i];
      if (nextToken) {
        const parsedHeader = parseHeaderString(nextToken);
        if (parsedHeader) {
          result.headers.push(parsedHeader);
        }
      }
    } else if (token.startsWith('-H')) {
      const headerStr = token.substring(2);
      const parsedHeader = parseHeaderString(headerStr);
      if (parsedHeader) {
        result.headers.push(parsedHeader);
      }
    }
    // Data flags: -d, --data, --data-raw, --data-binary, --data-urlencode
    else if (
      token === '-d' ||
      token === '--data' ||
      token === '--data-raw' ||
      token === '--data-binary' ||
      token === '--data-urlencode'
    ) {
      const nextToken = tokens[++i];
      if (nextToken !== undefined) {
        bodyParts.push(nextToken);
      }
    } else if (token.startsWith('-d') || token.startsWith('--data=')) {
      const dataVal = token.startsWith('-d') ? token.substring(2) : token.split('=')[1];
      if (dataVal !== undefined) {
        bodyParts.push(dataVal);
      }
    }
    // URL flag: --url
    else if (token === '--url') {
      const nextToken = tokens[++i];
      if (nextToken) {
        result.url = cleanUrl(nextToken);
      }
    }
    // Positional URL argument
    else if (!token.startsWith('-') && !result.url) {
      result.url = cleanUrl(token);
    }
  }

  if (bodyParts.length > 0) {
    result.body = bodyParts.join('&');
    if (!hasExplicitMethod) {
      result.method = 'POST';
    }
  }

  return result;
}

function parseHeaderString(headerStr) {
  const colonIdx = headerStr.indexOf(':');
  if (colonIdx === -1) return null;
  const key = headerStr.substring(0, colonIdx).trim();
  const value = headerStr.substring(colonIdx + 1).trim();
  if (!key) return null;
  return { key, value, enabled: true };
}

function cleanUrl(urlStr) {
  let url = urlStr.trim();
  if ((url.startsWith("'") && url.endsWith("'")) || (url.startsWith('"') && url.endsWith('"'))) {
    url = url.slice(1, -1);
  }
  return url;
}

function tokenize(str) {
  const tokens = [];
  let currentToken = '';
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let isEscaped = false;

  for (let i = 0; i < str.length; i++) {
    const char = str[i];

    if (isEscaped) {
      currentToken += char;
      isEscaped = false;
      continue;
    }

    if (char === '\\' && !inSingleQuote) {
      isEscaped = true;
      continue;
    }

    if (char === "'" && !inDoubleQuote) {
      inSingleQuote = !inSingleQuote;
      continue;
    }

    if (char === '"' && !inSingleQuote) {
      inDoubleQuote = !inDoubleQuote;
      continue;
    }

    if (/\s/.test(char) && !inSingleQuote && !inDoubleQuote) {
      if (currentToken.length > 0) {
        tokens.push(currentToken);
        currentToken = '';
      }
      continue;
    }

    currentToken += char;
  }

  if (currentToken.length > 0) {
    tokens.push(currentToken);
  }

  return tokens;
}
