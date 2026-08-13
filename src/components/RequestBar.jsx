import { useState, useRef, useEffect } from 'react';
import { Send, Loader2, ChevronDown, Check } from 'lucide-react';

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
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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
        
        {/* Custom Method Selector */}
        <div ref={dropdownRef} style={{ position: 'relative', minWidth: '115px' }}>
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
              padding: '0.55rem 0.75rem',
              backgroundColor: 'var(--bg-primary)',
              border: isOpen ? '1px solid var(--accent-indigo)' : '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              color: getMethodColor(method),
              fontWeight: 700,
              cursor: 'pointer',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.85rem',
              outline: 'none',
              transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
              boxShadow: isOpen ? '0 0 0 2px var(--accent-indigo-alpha)' : 'none'
            }}
          >
            <span>{method}</span>
            <ChevronDown 
              size={14} 
              style={{ 
                color: 'var(--text-secondary)', 
                transition: 'transform 0.2s ease', 
                transform: isOpen ? 'rotate(180deg)' : 'none' 
              }} 
            />
          </button>

          {isOpen && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 4px)',
                left: 0,
                width: '130px',
                backgroundColor: 'var(--panel-surface)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-lg)',
                zIndex: 50,
                overflow: 'hidden',
                padding: '0.35rem 0'
              }}
            >
              {HTTP_METHODS.map((m) => {
                const isSelected = m === method;
                return (
                  <div
                    key={m}
                    onClick={() => {
                      if (setMethod) setMethod(m);
                      setIsOpen(false);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.45rem 0.75rem',
                      cursor: 'pointer',
                      fontSize: '0.825rem',
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 700,
                      color: getMethodColor(m),
                      backgroundColor: isSelected ? 'rgba(255, 255, 255, 0.06)' : 'transparent',
                      transition: 'background-color 0.15s ease'
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = 'var(--panel-surface-hover)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = isSelected ? 'rgba(255, 255, 255, 0.06)' : 'transparent';
                    }}
                  >
                    <span>{m}</span>
                    {isSelected && <Check size={13} style={{ color: getMethodColor(m) }} />}
                  </div>
                );
              })}
            </div>
          )}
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
