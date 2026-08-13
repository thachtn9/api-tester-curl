import { useState } from 'react';
import { 
  Code2, 
  FileText, 
  ListOrdered, 
  Copy, 
  Check, 
  Clock, 
  HardDrive, 
  Loader2, 
  Send, 
  WifiOff,
  Key
} from 'lucide-react';
import { highlightJson } from '../utils/jsonHighlighter';
import { extractJwtToken } from '../utils/tokenExtractor';

/**
 * ResponseViewer Component
 * Displays HTTP response metadata (Status, Duration, Size), Copy Body button,
 * formatted Pretty JSON, Raw Text, and Response Headers table.
 * Also handles loading, Network/CORS errors, and empty states.
 * 
 * @param {Object} props
 * @param {Object|null} props.response - Response object from apiService
 * @param {boolean} props.loading - Indicates active request execution
 */
export default function ResponseViewer({ response, loading }) {
  const [activeTab, setActiveTab] = useState('json'); // 'json' | 'raw' | 'headers'
  const [copied, setCopied] = useState(false);
  const [tokenCopied, setTokenCopied] = useState(false);

  const detectedToken = response ? extractJwtToken(response.data) : null;

  const handleCopyDetectedToken = () => {
    if (!detectedToken) return;
    navigator.clipboard.writeText(detectedToken);
    setTokenCopied(true);
    setTimeout(() => setTokenCopied(false), 2000);
  };

  // Helper to determine badge CSS class for HTTP status code
  const getStatusBadgeClass = (status) => {
    if (!status || status === 0) return 'badge-5xx';
    if (status >= 200 && status < 300) return 'badge-2xx';
    if (status >= 300 && status < 400) return 'badge-3xx';
    if (status >= 400 && status < 500) return 'badge-4xx';
    return 'badge-5xx';
  };

  // Helper to extract formatted JSON or raw string
  const getFormattedBody = () => {
    if (!response || response.data === undefined || response.data === null) return '';
    if (typeof response.data === 'object') {
      try {
        return JSON.stringify(response.data, null, 2);
      } catch {
        return String(response.data);
      }
    }
    if (typeof response.data === 'string') {
      try {
        const parsed = JSON.parse(response.data);
        return JSON.stringify(parsed, null, 2);
      } catch {
        return response.data;
      }
    }
    return String(response.data);
  };

  const getRawBody = () => {
    if (!response || response.data === undefined || response.data === null) return '';
    if (typeof response.data === 'object') {
      return JSON.stringify(response.data);
    }
    return String(response.data);
  };

  const handleCopyBody = () => {
    const content = activeTab === 'raw' ? getRawBody() : getFormattedBody();
    if (!content) return;
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // 1. Loading State
  if (loading) {
    return (
      <div 
        className="card-panel" 
        style={{ 
          flex: 1, 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center', 
          justifyContent: 'center',
          padding: '3rem 1.5rem',
          minHeight: '260px'
        }}
      >
        <Loader2 size={36} style={{ color: 'var(--accent-indigo)', animation: 'spin 1s linear infinite', marginBottom: '1rem' }} />
        <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
          Sending HTTP Request...
        </h3>
        <p className="text-secondary" style={{ fontSize: '0.825rem' }}>
          Waiting for response from server
        </p>
      </div>
    );
  }

  // 2. Initial / Empty State
  if (!response) {
    return (
      <div 
        className="card-panel" 
        style={{ 
          flex: 1, 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center', 
          justifyContent: 'center',
          padding: '3rem 1.5rem',
          minHeight: '260px',
          color: 'var(--text-muted)'
        }}
      >
        <Send size={40} style={{ opacity: 0.3, marginBottom: '0.75rem' }} />
        <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
          No Response Yet
        </h3>
        <p style={{ fontSize: '0.825rem', textAlign: 'center', maxWidth: '320px' }}>
          Enter a URL and click <strong style={{ color: 'var(--accent-indigo)' }}>Send</strong> to execute the API request and view the response here.
        </p>
      </div>
    );
  }

  // 3. Network or CORS Error State
  const isNetworkError = response.status === 0 || Boolean(response.error);
  const headerEntries = Object.entries(response.headers || {});

  return (
    <div className="card-panel" style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', borderTop: 'none', borderBottom: 'none', borderLeft: 'none', borderRight: 'none', borderRadius: 0 }}>
      
      {/* Response Header / Metadata Bar */}
      <div 
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between', 
          flexWrap: 'wrap', 
          gap: '0.75rem',
          padding: '0.75rem 1rem',
          borderBottom: '1px solid var(--border-color)',
          backgroundColor: 'rgba(0, 0, 0, 0.15)'
        }}
      >
        {/* Left: Status Badge & Metrics */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          {/* Status Badge */}
          <span className={`badge ${getStatusBadgeClass(response.status)}`} style={{ fontSize: '0.85rem', padding: '0.3rem 0.65rem' }}>
            {response.status ? `${response.status} ${response.statusText || ''}`.trim() : 'Error / Failed'}
          </span>

          {/* Time Metric */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            <Clock size={14} style={{ color: 'var(--accent-cyan)' }} />
            <span className="font-mono" style={{ fontWeight: 600 }}>{response.timeMs || 0} ms</span>
          </div>

          {/* Size Metric */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            <HardDrive size={14} style={{ color: 'var(--accent-indigo)' }} />
            <span className="font-mono" style={{ fontWeight: 600 }}>{response.sizeKb || 0} KB</span>
          </div>

          {/* Proxy Mode Badge */}
          {response.viaProxy && (
            <span 
              className="badge" 
              style={{ 
                fontSize: '0.725rem', 
                padding: '0.2rem 0.5rem', 
                backgroundColor: 'rgba(6, 182, 212, 0.15)', 
                color: 'var(--accent-cyan)', 
                border: '1px solid rgba(6, 182, 212, 0.3)' 
              }}
              title="Request executed via local CORS proxy"
            >
              ⚡ via Proxy
            </span>
          )}

          {detectedToken && (
            <button
              type="button"
              className="btn-icon"
              onClick={handleCopyDetectedToken}
              style={{
                padding: '0.15rem 0.35rem',
                backgroundColor: tokenCopied ? 'var(--status-2xx-bg)' : 'rgba(16, 185, 129, 0.15)',
                color: 'var(--status-2xx)',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              title={tokenCopied ? 'Token Copied to Clipboard!' : `JWT Token Auto-Saved! Click to copy:\n${detectedToken}`}
            >
              {tokenCopied ? <Check size={12} style={{ color: 'var(--status-2xx)' }} /> : <Key size={12} />}
            </button>
          )}
        </div>

        {/* Right: Copy Body Button */}
        <div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleCopyBody}
            style={{ fontSize: '0.78rem', padding: '0.35rem 0.65rem' }}
            title="Copy response body"
          >
            {copied ? <Check size={14} style={{ color: 'var(--status-2xx)' }} /> : <Copy size={14} />}
            <span>{copied ? 'Copied!' : 'Copy Body'}</span>
          </button>
        </div>
      </div>

      {/* Network Error Alert Banner */}
      {isNetworkError && (
        <div 
          style={{ 
            padding: '0.75rem 1rem', 
            backgroundColor: 'var(--status-4xx-bg)', 
            borderBottom: '1px solid rgba(239, 68, 68, 0.3)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.75rem',
            fontSize: '0.825rem'
          }}
        >
          <WifiOff size={18} style={{ color: 'var(--status-4xx)', flexShrink: 0, marginTop: '2px' }} />
          <div>
            <div style={{ fontWeight: 600, color: 'var(--status-4xx)', marginBottom: '0.15rem' }}>
              Network Error or CORS Restriction
            </div>
            <div style={{ color: 'var(--text-primary)' }}>
              {response.error || 'Failed to fetch resource. The server may be offline, URL invalid, or CORS policy blocked this request.'}
            </div>
          </div>
        </div>
      )}

      {/* Response Navigation Tabs */}
      <div 
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '0.5rem', 
          padding: '0.5rem 1rem', 
          borderBottom: '1px solid var(--border-color)',
          backgroundColor: 'var(--bg-primary)'
        }}
      >
        <button
          type="button"
          className="btn"
          style={{
            padding: '0.35rem 0.75rem',
            fontSize: '0.8rem',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: activeTab === 'json' ? 'var(--panel-surface)' : 'transparent',
            color: activeTab === 'json' ? 'var(--accent-indigo)' : 'var(--text-secondary)',
            fontWeight: activeTab === 'json' ? 600 : 400,
            border: 'none'
          }}
          onClick={() => setActiveTab('json')}
        >
          <Code2 size={13} />
          <span>Pretty JSON</span>
        </button>

        <button
          type="button"
          className="btn"
          style={{
            padding: '0.35rem 0.75rem',
            fontSize: '0.8rem',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: activeTab === 'raw' ? 'var(--panel-surface)' : 'transparent',
            color: activeTab === 'raw' ? 'var(--text-primary)' : 'var(--text-secondary)',
            fontWeight: activeTab === 'raw' ? 600 : 400,
            border: 'none'
          }}
          onClick={() => setActiveTab('raw')}
        >
          <FileText size={13} />
          <span>Raw Text</span>
        </button>

        <button
          type="button"
          className="btn"
          style={{
            padding: '0.35rem 0.75rem',
            fontSize: '0.8rem',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: activeTab === 'headers' ? 'var(--panel-surface)' : 'transparent',
            color: activeTab === 'headers' ? 'var(--accent-cyan)' : 'var(--text-secondary)',
            fontWeight: activeTab === 'headers' ? 600 : 400,
            border: 'none'
          }}
          onClick={() => setActiveTab('headers')}
        >
          <ListOrdered size={13} />
          <span>Headers ({headerEntries.length})</span>
        </button>
      </div>

      {/* Tab Content Body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '1rem' }}>
        {/* Tab 1: Pretty JSON */}
        {activeTab === 'json' && (
          <pre 
            style={{ 
              margin: 0, 
              fontFamily: "'Fira Code', monospace", 
              fontSize: '0.85rem', 
              lineHeight: '1.5', 
              color: 'var(--text-primary)',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word'
            }}
          >
            <code dangerouslySetInnerHTML={{ __html: highlightJson(response?.data) }} />
          </pre>
        )}

        {/* Tab 2: Raw Text */}
        {activeTab === 'raw' && (
          <pre 
            style={{ 
              margin: 0, 
              fontFamily: "'Fira Code', monospace", 
              fontSize: '0.85rem', 
              lineHeight: '1.5', 
              color: 'var(--text-secondary)',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word'
            }}
          >
            <code>{getRawBody()}</code>
          </pre>
        )}

        {/* Tab 3: Response Headers Table */}
        {activeTab === 'headers' && (
          <div>
            {headerEntries.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '1.5rem' }}>
                No response headers received.
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.825rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                    <th style={{ padding: '0.5rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 600, width: '35%' }}>Header</th>
                    <th style={{ padding: '0.5rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Value</th>
                  </tr>
                </thead>
                <tbody>
                  {headerEntries.map(([key, value]) => (
                    <tr key={key} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.04)' }}>
                      <td className="font-mono" style={{ padding: '0.5rem 0.75rem', color: 'var(--accent-cyan)', fontWeight: 500 }}>
                        {key}
                      </td>
                      <td className="font-mono" style={{ padding: '0.5rem 0.75rem', color: 'var(--text-primary)', wordBreak: 'break-all' }}>
                        {value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
