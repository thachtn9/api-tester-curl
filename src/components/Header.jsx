import { useState } from 'react';
import { Globe, Terminal, Plus, X, Check, Code2, Copy, Download, Upload } from 'lucide-react';

/**
 * Header component for REST API Studio
 * 
 * @param {Object} props
 * @param {Function} [props.onImportCurl] - Callback receiving parsed cURL object or raw cURL string
 * @param {Function} [props.onCopyCurl] - Callback to copy current request as cURL
 * @param {Function} [props.onClearHistory] - Callback to clear request history
 * @param {Function} [props.onResetRequest] - Callback to reset current request editor
 * @param {Function} [props.onOpenCurlModal] - Callback to open cURL import modal
 * @param {Function} [props.onExportBackup] - Callback to trigger backup export JSON
 * @param {Function} [props.onImportBackup] - Callback receiving parsed backup object
 */
export default function Header({ 
  onImportCurl, 
  onCopyCurl, 
  onResetRequest, 
  onOpenCurlModal,
  onExportBackup,
  onImportBackup
}) {
  const [showCurlModal, setShowCurlModal] = useState(false);
  const [curlText, setCurlText] = useState('');
  const [importSuccess, setImportSuccess] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);

  const handleFileImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (onImportBackup) onImportBackup(parsed);
      } catch {
        alert('Invalid backup JSON file.');
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  const handleImportSubmit = (e) => {
    e.preventDefault();
    if (!curlText.trim()) return;

    if (onImportCurl) {
      onImportCurl(curlText.trim());
    }

    setImportSuccess(true);
    setTimeout(() => {
      setImportSuccess(false);
      setShowCurlModal(false);
      setCurlText('');
    }, 600);
  };

  const handleCopyCurlClick = () => {
    if (onCopyCurl) {
      onCopyCurl();
    }
    setCopiedCurl(true);
    setTimeout(() => setCopiedCurl(false), 2000);
  };

  return (
    <header className="card-panel" style={{ padding: '0.75rem 1.25rem', borderBottom: '1px solid var(--border-color)', borderLeft: 'none', borderRight: 'none', borderTop: 'none', borderRadius: 0, marginBottom: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        
        {/* Logo & Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div 
            style={{
              width: '36px',
              height: '36px',
              borderRadius: 'var(--radius-md)',
              background: 'linear-gradient(135deg, var(--accent-indigo), var(--accent-cyan))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(99, 102, 241, 0.3)',
              color: '#ffffff'
            }}
          >
            <Globe size={22} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <h1 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.01em', margin: 0 }}>
                REST API Studio
              </h1>
              <span className="badge badge-2xx" style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem' }}>
                v1.0
              </span>
            </div>
            <p className="text-secondary" style={{ fontSize: '0.75rem', margin: 0 }}>
              API Request Builder & Tester
            </p>
          </div>
        </div>

        {/* Header Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {onExportBackup && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onExportBackup}
              style={{ fontSize: '0.78rem', padding: '0.35rem 0.65rem' }}
              title="Export all collections, responses, and tokens to local JSON file"
            >
              <Download size={14} />
              <span>Export Backup</span>
            </button>
          )}

          {onImportBackup && (
            <label
              className="btn btn-secondary"
              style={{ fontSize: '0.78rem', padding: '0.35rem 0.65rem', cursor: 'pointer' }}
              title="Import backup JSON file"
            >
              <Upload size={14} />
              <span>Import Backup</span>
              <input
                type="file"
                accept=".json"
                style={{ display: 'none' }}
                onChange={handleFileImport}
              />
            </label>
          )}

          {/* Import cURL Button */}
          <button 
            type="button"
            className="btn btn-secondary" 
            onClick={() => onOpenCurlModal ? onOpenCurlModal() : setShowCurlModal(true)}
            title="Import request from cURL command"
          >
            <Terminal size={16} style={{ color: 'var(--accent-cyan)' }} />
            <span>Import cURL</span>
          </button>

          {/* Copy cURL Button */}
          <button 
            type="button"
            className="btn btn-secondary"
            onClick={handleCopyCurlClick}
            title="Copy current request as cURL command"
          >
            {copiedCurl ? (
              <Check size={16} style={{ color: 'var(--status-2xx)' }} />
            ) : (
              <Copy size={16} style={{ color: 'var(--accent-cyan)' }} />
            )}
            <span>{copiedCurl ? 'Copied!' : 'Copy cURL'}</span>
          </button>

          {/* New / Reset Request Button */}
          <button 
            type="button"
            className="btn btn-secondary"
            onClick={() => onResetRequest && onResetRequest()}
            title="Reset request editor to create a new blank request"
          >
            <Plus size={16} style={{ color: 'var(--accent-indigo)' }} />
            <span>NEW</span>
          </button>
        </div>
      </div>

      {/* Import cURL Modal */}
      {showCurlModal && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '1rem'
          }}
          onClick={() => setShowCurlModal(false)}
        >
          <div 
            className="card-panel"
            style={{
              width: '100%',
              maxWidth: '560px',
              padding: '1.5rem',
              backgroundColor: 'var(--panel-surface)',
              boxShadow: 'var(--shadow-lg)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Code2 size={20} style={{ color: 'var(--accent-cyan)' }} />
                <h3 style={{ fontSize: '1.125rem', fontWeight: 600, margin: 0 }}>Import cURL Command</h3>
              </div>
              <button 
                className="btn-icon"
                onClick={() => setShowCurlModal(false)}
                title="Close"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleImportSubmit}>
              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                  Paste raw cURL command below:
                </label>
                <textarea
                  className="input input-mono"
                  rows={6}
                  value={curlText}
                  onChange={(e) => setCurlText(e.target.value)}
                  placeholder={`curl -X POST https://api.example.com/v1/data \\\n  -H "Content-Type: application/json" \\\n  -d '{"name": "test"}'`}
                  style={{ resize: 'vertical', width: '100%', lineHeight: '1.4' }}
                  autoFocus
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowCurlModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={!curlText.trim()}
                >
                  {importSuccess ? (
                    <>
                      <Check size={16} /> Imported!
                    </>
                  ) : (
                    <>
                      <Terminal size={16} /> Parse & Import
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </header>
  );
}
