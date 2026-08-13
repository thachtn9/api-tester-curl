/**
 * Safely converts a JSON string or object into HTML string with syntax highlighting spans.
 * Escapes HTML characters to prevent XSS.
 * 
 * @param {string|object} input 
 * @returns {string} HTML string with syntax highlighted spans
 */
export function highlightJson(input, raw = false) {
  if (input === undefined || input === null) return '';
  
  let jsonString = '';
  if (raw && typeof input === 'string') {
    jsonString = input;
  } else if (typeof input === 'object') {
    try {
      jsonString = JSON.stringify(input, null, 2);
    } catch {
      jsonString = String(input);
    }
  } else if (typeof input === 'string') {
    try {
      // Format minified JSON string into pretty JSON string if valid
      const parsed = JSON.parse(input);
      jsonString = JSON.stringify(parsed, null, 2);
    } catch {
      jsonString = input;
    }
  } else {
    jsonString = String(input);
  }

  // 1. Escape HTML special characters
  const escaped = jsonString
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // 2. Syntax Highlight via Regex
  const jsonRegex = /("(?:\\[\s\S]|[^\\"])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?|[{}[\]:,]/g;

  return escaped.replace(jsonRegex, (match, str, colon) => {
    if (str) {
      if (colon) {
        // Property key
        return `<span class="json-key">${str}</span>${colon}`;
      } else {
        // String value
        return `<span class="json-string">${str}</span>`;
      }
    } else if (/true|false/.test(match)) {
      return `<span class="json-boolean">${match}</span>`;
    } else if (/null/.test(match)) {
      return `<span class="json-null">${match}</span>`;
    } else if (!isNaN(Number(match))) {
      return `<span class="json-number">${match}</span>`;
    }

    return `<span class="json-punctuation">${match}</span>`;
  });
}
