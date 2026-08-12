import { useState } from 'react';
import { Send, Bookmark, Loader2, Terminal, Check } from 'lucide-react';
import { generateCurl } from '../utils/curlGenerator';

/**
 * Main Request Input Bar component.
 * 
 * @param {Object} props
 * @param {string} [props.method='GET'] - Current HTTP method
 * @param {Function} props.setMethod - State setter for HTTP method
 * @param {string} [props.url=''] - Current URL input string
 * @param {Function} props.setUrl - State setter for URL input string
 * @param {Array} [props.headers=[]] - Active request headers
 * @param {string} [props.body=''] - Active request body payload
 * @param {Function} props.onSend - Callback when clicking Send or pressing Enter
 * @param {Function} [props.onSave] - Callback when clicking Save to collection
 * @param {Function} [props.onCopyCurl] - Optional custom handler for copying cURL
 * @param {boolean} [props.loading=false] - Indicates active HTTP request in-flight
 */
export default function RequestBar({
  method = 'GET',
  setMethod,
  url = '',
  setUrl,
  headers = [],
  body = '',
  onSend,
  onSave,
  onCopyCurl,
  loading = false
}) {
  const [copiedCurl, setCopiedCurl] = useState(false);

  const HTTP_METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS', 'HEAD'];

  const getMethodColor = (m) => {
    switch (m.toUpperCase()) {
      case 'GET': return 'var(--method-get)';
      case 'POST': return 'var(--method-post)';
      case 'PUT': return 'var(--method-put)';
      case 'DELETE': return 'var(--method-delete)';
      case 'PATCH': return 'var(--method-patch)';
      default: return 'var(--text-primary)';
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !loading) {
      e.preventDefault();
      if (onSend) onSend();
    }
  };

  const handleCopyCurlClick = () => {
    if (onCopyCurl) {
      onCopyCurl();
    } else {
      const curlCmd = generateCurl({ method, url, headers, body });
      navigator.clipboard.writeText(curlCmd);
    }
    setCopiedCurl(true);
    setTimeout(() => setCopiedCurl(false), 2000);
  };

  return (
    <div className="card-panel" style={{ padding: '0.75rem 1rem', marginBottom: '1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'nowrap' }}>
        
        {/* Method Selector */}
        <div style={{ minWidth: '110px' }}>
          <select
            className="select font-mono"
            value={method}
            onChange={(e) => setMethod && setMethod(e.target.value)}
            style={{
              width: '100%',
              fontWeight: 700,
              color: getMethodColor(method),
              backgroundColor: 'var(--bg-primary)',
              cursor: 'pointer'
            }}
          >
            {HTTP_METHODS.map((m) => (
              <option key={m} value={m} style={{ color: getMethodColor(m), fontWeight: 600 }}>
                {m}
              </option>
            ))}
          </select>
        </div>

        {/* URL Input Field */}
        <div style={{ flex: 1, position: 'relative' }}>
          <input
            className="input input-mono"
            type="text"
            placeholder="https://api.example.com/v1/resource or http://localhost:3000/api"
            value={url}
            onChange={(e) => setUrl && setUrl(e.target.value)}
            onKeyDown={handleKeyDown}
            style={{
              width: '100%',
              fontSize: '0.9rem',
              padding: '0.55rem 0.85rem'
            }}
          />
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {/* Copy cURL Button */}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleCopyCurlClick}
            title="Copy request as cURL command"
            style={{ padding: '0.55rem 0.85rem' }}
          >
            {copiedCurl ? (
              <Check size={16} style={{ color: 'var(--status-2xx)' }} />
            ) : (
              <Terminal size={16} style={{ color: 'var(--accent-cyan)' }} />
            )}
            <span style={{ display: 'inline' }}>{copiedCurl ? 'Copied!' : 'cURL'}</span>
          </button>

          {/* Save Request Button */}
          {onSave && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onSave}
              title="Save request to collection"
              style={{ padding: '0.55rem 0.85rem' }}
            >
              <Bookmark size={16} style={{ color: 'var(--accent-indigo)' }} />
              <span style={{ display: 'inline' }}>Save</span>
            </button>
          )}

          {/* Send Request Button */}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onSend && onSend()}
            disabled={loading}
            style={{
              padding: '0.55rem 1.25rem',
              minWidth: '95px',
              opacity: loading ? 0.8 : 1
            }}
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" style={{ animation: 'spin 1s linear infinite' }} />
                <span>Sending</span>
              </>
            ) : (
              <>
                <Send size={16} />
                <span>Send</span>
              </>
            )}
          </button>
        </div>
      </div>
      
      {/* Inline animation keyframe helper if CSS doesn't have spin */}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
