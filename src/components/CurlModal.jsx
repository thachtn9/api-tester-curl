import { useState } from 'react';
import { Code2, Terminal, X, Check, Sparkles, AlertCircle } from 'lucide-react';
import { parseCurl } from '../utils/curlParser';

/**
 * CurlModal Component
 * Modal overlay for importing cURL commands with preset example commands.
 * 
 * @param {Object} props
 * @param {boolean} props.isOpen - Controls modal visibility
 * @param {Function} props.onClose - Callback to close modal
 * @param {Function} props.onImport - Callback with parsed cURL request object { method, url, headers, body }
 */
export default function CurlModal({ isOpen, onClose, onImport }) {
  const [curlText, setCurlText] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const PRESET_EXAMPLES = [
    {
      label: 'GET Todo',
      command: `curl -X GET "https://jsonplaceholder.typicode.com/todos/1" -H "Accept: application/json"`
    },
    {
      label: 'POST JSON',
      command: `curl -X POST "https://jsonplaceholder.typicode.com/posts" \\\n  -H "Content-Type: application/json" \\\n  -d '{"title": "foo", "body": "bar", "userId": 1}'`
    },
    {
      label: 'PUT Auth Request',
      command: `curl -X PUT "https://jsonplaceholder.typicode.com/posts/1" \\\n  -H "Content-Type: application/json" \\\n  -H "Authorization: Bearer my-secret-token" \\\n  -d '{"id": 1, "title": "updated title"}'`
    }
  ];

  const handleImport = (e) => {
    if (e) e.preventDefault();
    setError(null);
    if (!curlText.trim()) {
      setError('Please paste a cURL command string.');
      return;
    }

    try {
      const parsed = parseCurl(curlText.trim());
      if (!parsed.url) {
        setError('Could not extract a valid URL from cURL command.');
        return;
      }

      setSuccess(true);
      if (onImport) {
        onImport(parsed);
      }

      setTimeout(() => {
        setSuccess(false);
        setCurlText('');
        if (onClose) onClose();
      }, 500);
    } catch (err) {
      setError(err.message || 'Failed to parse cURL command.');
    }
  };

  const handlePresetSelect = (presetCmd) => {
    setCurlText(presetCmd);
    setError(null);
  };

  return (
    <div 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
        padding: '1rem'
      }}
      onClick={onClose}
    >
      <div 
        className="card-panel"
        style={{
          width: '100%',
          maxWidth: '600px',
          padding: '1.5rem',
          backgroundColor: 'var(--panel-surface)',
          boxShadow: 'var(--shadow-lg)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Code2 size={22} style={{ color: 'var(--accent-cyan)' }} />
            <h3 style={{ fontSize: '1.125rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
              Import cURL Command
            </h3>
          </div>
          <button 
            type="button"
            className="btn-icon"
            onClick={onClose}
            title="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Preset Example Command Buttons */}
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.5rem', fontWeight: 500 }}>
            Quick Presets:
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {PRESET_EXAMPLES.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                className="btn btn-secondary"
                style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem', borderStyle: 'dashed' }}
                onClick={() => handlePresetSelect(preset.command)}
              >
                <Sparkles size={12} style={{ color: 'var(--accent-cyan)' }} />
                <span>{preset.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Textarea Form Input */}
        <form onSubmit={handleImport}>
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', fontSize: '0.825rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
              Paste raw cURL command:
            </label>
            <textarea
              className="input input-mono"
              rows={6}
              value={curlText}
              onChange={(e) => {
                setCurlText(e.target.value);
                if (error) setError(null);
              }}
              placeholder={`curl -X POST "https://api.example.com/v1/resource" \\\n  -H "Content-Type: application/json" \\\n  -d '{"key": "value"}'`}
              style={{ resize: 'vertical', width: '100%', lineHeight: '1.45', fontSize: '0.85rem' }}
              autoFocus
            />
          </div>

          {/* Error Message Alert */}
          {error && (
            <div 
              style={{ 
                marginBottom: '1rem',
                fontSize: '0.8rem', 
                color: 'var(--status-4xx)', 
                backgroundColor: 'var(--status-4xx-bg)', 
                padding: '0.4rem 0.75rem', 
                borderRadius: 'var(--radius-sm)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              <AlertCircle size={14} />
              <span>{error}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button 
              type="button" 
              className="btn btn-secondary" 
              onClick={onClose}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={!curlText.trim()}
            >
              {success ? (
                <>
                  <Check size={16} /> Imported!
                </>
              ) : (
                <>
                  <Terminal size={16} /> Import Request
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
