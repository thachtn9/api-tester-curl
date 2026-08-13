import { useState, useMemo, useRef } from 'react';
import { Sparkles, CheckCircle2, AlertCircle, Code2, FileText, Ban } from 'lucide-react';
import { highlightJson } from '../utils/jsonHighlighter';

/**
 * BodyEditor component for editing HTTP request payloads with JSON formatting and validation.
 * 
 * @param {Object} props
 * @param {string} [props.body=''] - Raw body content string
 * @param {Function} props.onChange - Callback triggered on body text change
 * @param {string} [props.bodyType='json'] - Body mode: 'json' | 'raw' | 'none'
 * @param {Function} props.onBodyTypeChange - Callback triggered when body mode changes
 */
export default function BodyEditor({
  body = '',
  onChange,
  bodyType = 'json',
  onBodyTypeChange
}) {
  const [formatError, setFormatError] = useState(null);
  const textareaRef = useRef(null);
  const backdropRef = useRef(null);

  const handleScroll = () => {
    if (textareaRef.current && backdropRef.current) {
      backdropRef.current.scrollTop = textareaRef.current.scrollTop;
      backdropRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  };

  // Validate JSON string
  const jsonValidation = useMemo(() => {
    if (bodyType !== 'json' || !body.trim()) {
      return { isValid: true, error: null };
    }
    try {
      JSON.parse(body);
      return { isValid: true, error: null };
    } catch (err) {
      return { isValid: false, error: err.message };
    }
  }, [body, bodyType]);

  const handleAutoFormat = () => {
    setFormatError(null);
    if (!body.trim()) return;

    try {
      const parsed = JSON.parse(body);
      const formatted = JSON.stringify(parsed, null, 2);
      if (onChange) onChange(formatted);
    } catch (err) {
      setFormatError('Cannot format: Invalid JSON syntax');
      setTimeout(() => setFormatError(null), 3000);
    }
  };

  const handleBlur = () => {
    if (bodyType !== 'json' || !body || !body.trim()) return;
    try {
      const parsed = JSON.parse(body);
      const formatted = JSON.stringify(parsed, null, 2);
      if (formatted !== body && onChange) {
        onChange(formatted);
      }
    } catch {
      // Ignore syntax errors on blur
    }
  };



  // Compute raw highlighted HTML string for backdrop overlay without reformatting
  const highlightedHtml = useMemo(() => {
    if (bodyType !== 'json' || !body || !body.trim() || !jsonValidation.isValid) return '';
    const textToHighlight = body.endsWith('\n') ? body + ' ' : body;
    return highlightJson(textToHighlight, true);
  }, [body, bodyType, jsonValidation.isValid]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      
      {/* Mode Switcher & Format Toolbar */}
      <div 
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between', 
          flexWrap: 'wrap', 
          gap: '0.75rem',
          paddingBottom: '0.5rem',
          borderBottom: '1px solid var(--border-color)'
        }}
      >
        {/* Mode Switcher Tabs */}
        <div style={{ display: 'flex', gap: '0.25rem', backgroundColor: 'var(--bg-primary)', padding: '0.2rem', borderRadius: 'var(--radius-md)' }}>
          <button
            type="button"
            className="btn"
            style={{
              padding: '0.35rem 0.75rem',
              fontSize: '0.8rem',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: bodyType === 'none' ? 'var(--panel-surface)' : 'transparent',
              color: bodyType === 'none' ? 'var(--text-primary)' : 'var(--text-secondary)',
              border: 'none'
            }}
            onClick={() => onBodyTypeChange && onBodyTypeChange('none')}
          >
            <Ban size={13} />
            <span>None</span>
          </button>

          <button
            type="button"
            className="btn"
            style={{
              padding: '0.35rem 0.75rem',
              fontSize: '0.8rem',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: bodyType === 'json' ? 'var(--panel-surface)' : 'transparent',
              color: bodyType === 'json' ? 'var(--accent-indigo)' : 'var(--text-secondary)',
              fontWeight: bodyType === 'json' ? 600 : 400,
              border: 'none'
            }}
            onClick={() => {
              if (onBodyTypeChange) onBodyTypeChange('json');
              if (body && body.trim()) {
                try {
                  const parsed = JSON.parse(body);
                  const formatted = JSON.stringify(parsed, null, 2);
                  if (formatted !== body && onChange) onChange(formatted);
                } catch {
                  // ignore
                }
              }
            }}
          >
            <Code2 size={13} />
            <span>JSON</span>
          </button>

          <button
            type="button"
            className="btn"
            style={{
              padding: '0.35rem 0.75rem',
              fontSize: '0.8rem',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: bodyType === 'raw' ? 'var(--panel-surface)' : 'transparent',
              color: bodyType === 'raw' ? 'var(--text-primary)' : 'var(--text-secondary)',
              border: 'none'
            }}
            onClick={() => onBodyTypeChange && onBodyTypeChange('raw')}
          >
            <FileText size={13} />
            <span>Raw Text</span>
          </button>
        </div>

        {/* Toolbar Actions & Status */}
        {bodyType !== 'none' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            
            {/* JSON Validation Status */}
            {bodyType === 'json' && body.trim() && (
              <div>
                {jsonValidation.isValid ? (
                  <span className="badge badge-2xx" style={{ fontSize: '0.7rem' }}>
                    <CheckCircle2 size={12} /> Valid JSON
                  </span>
                ) : (
                  <span className="badge badge-4xx" style={{ fontSize: '0.7rem' }} title={jsonValidation.error}>
                    <AlertCircle size={12} /> Invalid JSON
                  </span>
                )}
              </div>
            )}

            {/* Auto-Format Button */}
            {bodyType === 'json' && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleAutoFormat}
                style={{ fontSize: '0.78rem', padding: '0.3rem 0.65rem' }}
                title="Auto-format JSON body"
              >
                <Sparkles size={13} style={{ color: 'var(--accent-cyan)' }} />
                <span>Auto-Format</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Format Error Warning */}
      {formatError && (
        <div 
          style={{ 
            fontSize: '0.78rem', 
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
          <span>{formatError}</span>
        </div>
      )}

      {/* Editor Body Area */}
      {bodyType === 'none' ? (
        <div 
          style={{ 
            padding: '2.5rem 1rem', 
            textAlign: 'center', 
            border: '1px dashed var(--border-color)', 
            borderRadius: 'var(--radius-md)',
            color: 'var(--text-muted)',
            fontSize: '0.85rem'
          }}
        >
          <Ban size={28} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
          <p>This request does not include a body payload.</p>
        </div>
      ) : (
        <div 
          style={{ 
            display: 'grid',
            gridTemplateColumns: '1fr',
            gridTemplateRows: '1fr',
            position: 'relative', 
            width: '100%', 
            minHeight: '220px',
            backgroundColor: 'var(--bg-primary)',
            borderRadius: 'var(--radius-md)',
            border: (bodyType === 'json' && body.trim() && !jsonValidation.isValid) ? '1px solid var(--status-4xx)' : '1px solid var(--border-color)',
            overflow: 'hidden'
          }}
        >
          {/* Highlighted Syntax Backdrop */}
          {bodyType === 'json' && body.trim() && jsonValidation.isValid && (
            <pre
              ref={backdropRef}
              aria-hidden="true"
              style={{
                gridArea: '1 / 1',
                margin: 0,
                padding: '0.75rem 1rem',
                fontFamily: "'Fira Code', monospace",
                fontSize: '0.85rem',
                lineHeight: '1.5',
                letterSpacing: '0px',
                tabSize: 2,
                whiteSpace: 'pre',
                overflow: 'hidden',
                pointerEvents: 'none',
                boxSizing: 'border-box',
                border: 'none',
                WebkitTextSizeAdjust: '100%',
                width: '100%',
                height: '100%'
              }}
            >
              <code 
                style={{ fontFamily: 'inherit', fontSize: 'inherit', lineHeight: 'inherit' }}
                dangerouslySetInnerHTML={{ __html: highlightedHtml }} 
              />
            </pre>
          )}

          {/* Interactive Textarea Foreground */}
          <textarea
            ref={textareaRef}
            className="json-editor-textarea"
            rows={10}
            value={body}
            onChange={(e) => onChange && onChange(e.target.value)}
            onBlur={handleBlur}
            onScroll={handleScroll}
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            placeholder={
              bodyType === 'json' 
                ? '{\n  "name": "Jane Doe",\n  "email": "jane@example.com"\n}'
                : 'Raw text content...'
            }
            style={{
              gridArea: '1 / 1',
              width: '100%',
              height: '100%',
              minHeight: '220px',
              margin: 0,
              padding: '0.75rem 1rem',
              fontFamily: "'Fira Code', monospace",
              fontSize: '0.85rem',
              lineHeight: '1.5',
              letterSpacing: '0px',
              tabSize: 2,
              whiteSpace: 'pre',
              resize: 'vertical',
              backgroundColor: 'transparent',
              color: (bodyType === 'json' && body.trim() && jsonValidation.isValid) ? 'transparent' : 'var(--text-primary)',
              caretColor: 'var(--text-primary)',
              border: 'none',
              outline: 'none',
              position: 'relative',
              zIndex: 1,
              boxSizing: 'border-box',
              display: 'block',
              WebkitTextSizeAdjust: '100%',
              overflow: 'auto'
            }}
          />
        </div>
      )}
    </div>
  );
}
