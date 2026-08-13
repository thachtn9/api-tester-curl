import { Send, Loader2 } from 'lucide-react';

/**
 * Main Request Input Bar component.
 * 
 * @param {Object} props
 * @param {string} [props.method='GET'] - Current HTTP method
 * @param {Function} props.setMethod - State setter for HTTP method
 * @param {string} [props.url=''] - Current URL input string
 * @param {Function} props.setUrl - State setter for URL input string
 * @param {Function} props.onSend - Callback when clicking Send or pressing Enter
 * @param {boolean} [props.loading=false] - Indicates active HTTP request in-flight
 */
export default function RequestBar({
  method = 'GET',
  setMethod,
  url = '',
  setUrl,
  onSend,
  loading = false
}) {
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

  return (
    <div className="card-panel" style={{ padding: '0.75rem 1rem', marginBottom: '1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'nowrap' }}>
        
        {/* Method Selector */}
        <div style={{ minWidth: '125px' }}>
          <select
            className="select font-mono"
            value={method}
            onChange={(e) => setMethod && setMethod(e.target.value)}
            style={{
              width: '100%',
              fontWeight: 700,
              color: getMethodColor(method),
              backgroundColor: 'var(--bg-primary)',
              cursor: 'pointer',
              paddingRight: '1.75rem'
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
          {/* Send Request Button - Icon Only */}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onSend && onSend()}
            disabled={loading}
            title="Send HTTP Request"
            style={{
              padding: '0.55rem 0.85rem',
              opacity: loading ? 0.8 : 1
            }}
          >
            {loading ? (
              <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
            ) : (
              <Send size={16} />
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
