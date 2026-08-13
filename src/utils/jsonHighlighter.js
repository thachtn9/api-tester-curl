/**
 * Safely converts a JSON string or object into HTML string with syntax highlighting spans.
 * Escapes HTML characters to prevent XSS.
 * 
 * @param {string|object} input 
 * @returns {string} HTML string with syntax highlighted spans
 */
export function highlightJson(input) {
  if (input === undefined || input === null) return '';
  
  let jsonString = '';
  if (typeof input === 'object') {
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
  const jsonRegex = /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?|[{}\[\]:,])/g;

  return escaped.replace(jsonRegex, (match) => {
    let cls = 'json-punctuation';

    if (/^"/.test(match)) {
      if (/:$/.test(match)) {
        // Property key
        cls = 'json-key';
        const keyText = match.slice(0, -1);
        return `<span class="${cls}">${keyText}</span>:`;
      } else {
        // String value
        cls = 'json-string';
      }
    } else if (/true|false/.test(match)) {
      cls = 'json-boolean';
    } else if (/null/.test(match)) {
      cls = 'json-null';
    } else if (!isNaN(Number(match))) {
      cls = 'json-number';
    }

    return `<span class="${cls}">${match}</span>`;
  });
}
