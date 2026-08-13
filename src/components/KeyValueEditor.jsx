import { useState, useRef, useEffect, useMemo } from 'react';
import { Plus, Trash2, Key } from 'lucide-react';

const COMMON_HEADER_KEYS = [
  'Authorization',
  'Content-Type',
  'Accept',
  'User-Agent',
  'Cache-Control',
  'Origin',
  'Referer',
  'Cookie',
  'X-Requested-With',
  'X-Api-Key',
  'Accept-Encoding',
  'Accept-Language',
  'Access-Control-Allow-Origin',
  'Access-Control-Allow-Headers',
  'If-None-Match'
];

const COMMON_HEADER_VALUES = {
  'content-type': ['application/json', 'application/x-www-form-urlencoded', 'multipart/form-data', 'text/plain', 'text/html'],
  'accept': ['application/json', '*/*', 'text/html', 'text/plain', 'application/xml'],
  'cache-control': ['no-cache', 'no-store', 'max-age=0', 'must-revalidate'],
  'authorization': ['Bearer <token>']
};

function SuggestInput({
  value = '',
  onChange,
  suggestions = [],
  placeholder = '',
  style = {},
  className = 'input input-mono',
  endAdornment = null
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const containerRef = useRef(null);

  const filtered = useMemo(() => {
    if (!value || !value.trim()) return suggestions;
    const lower = value.toLowerCase();
    return suggestions.filter(s => s.toLowerCase().includes(lower));
  }, [value, suggestions]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleKeyDown = (e) => {
    // Ctrl + Space or Cmd + Space
    if ((e.ctrlKey || e.metaKey) && (e.code === 'Space' || e.key === ' ')) {
      e.preventDefault();
      setIsOpen(prev => !prev);
      setSelectedIndex(0);
      return;
    }

    if (!isOpen || filtered.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % filtered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      const selected = filtered[selectedIndex];
      if (selected && onChange) onChange(selected);
      setIsOpen(false);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', flex: style.flex || 1, display: 'flex', alignItems: 'center' }}>
      <input
        className={className}
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          if (onChange) onChange(e.target.value);
          setIsOpen(true);
          setSelectedIndex(0);
        }}
        onKeyDown={handleKeyDown}
        style={{
          ...style,
          width: '100%',
          paddingRight: endAdornment ? '120px' : style.paddingRight || '0.75rem'
        }}
      />

      {endAdornment && (
        <div
          style={{
            position: 'absolute',
            right: '8px',
            pointerEvents: 'none',
            display: 'flex',
            alignItems: 'center',
            zIndex: 2
          }}
        >
          {endAdornment}
        </div>
      )}

      {isOpen && filtered.length > 0 && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            maxHeight: '180px',
            overflowY: 'auto',
            backgroundColor: 'var(--panel-surface)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-lg)',
            zIndex: 100,
            padding: '0.25rem 0'
          }}
        >
          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', padding: '0.2rem 0.6rem', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between' }}>
            <span>Suggestions</span>
            <span>Ctrl + Space</span>
          </div>
          {filtered.map((item, idx) => {
            const isHighlighted = idx === selectedIndex;
            return (
              <div
                key={item}
                onClick={() => {
                  if (onChange) onChange(item);
                  setIsOpen(false);
                }}
                onMouseEnter={() => setSelectedIndex(idx)}
                style={{
                  padding: '0.35rem 0.6rem',
                  fontSize: '0.8rem',
                  fontFamily: 'var(--font-mono)',
                  cursor: 'pointer',
                  color: isHighlighted ? 'var(--accent-cyan)' : 'var(--text-primary)',
                  backgroundColor: isHighlighted ? 'rgba(6, 182, 212, 0.12)' : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <span>{item}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * KeyValueEditor component for managing Header and Query Parameter key-value pairs.
 */
export default function KeyValueEditor({
  items = [],
  onChange,
  title,
  placeholderKey = 'Key',
  placeholderValue = 'Value',
  addButtonText = '+ Add Row',
  collectionToken = ''
}) {
  const handleItemChange = (index, field, value) => {
    const updated = items.map((item, i) => {
      if (i === index) {
        return { ...item, [field]: value };
      }
      return item;
    });
    if (onChange) onChange(updated);
  };

  const handleToggleEnable = (index) => {
    const updated = items.map((item, i) => {
      if (i === index) {
        return { ...item, enabled: !item.enabled };
      }
      return item;
    });
    if (onChange) onChange(updated);
  };

  const handleDeleteRow = (index) => {
    const updated = items.filter((_, i) => i !== index);
    if (onChange) onChange(updated);
  };

  const handleAddRow = () => {
    const newItem = {
      id: Date.now().toString() + '_' + Math.random().toString(36).substring(2, 6),
      key: '',
      value: '',
      enabled: true
    };
    if (onChange) onChange([...items, newItem]);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {title && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>
            {title} ({items.filter(i => i.enabled && (i.key || i.value)).length})
          </h4>
        </div>
      )}

      {/* Rows Table / List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {items.length === 0 ? (
          <div 
            style={{ 
              padding: '1.25rem', 
              textAlign: 'center', 
              border: '1px dashed var(--border-color)', 
              borderRadius: 'var(--radius-md)',
              color: 'var(--text-muted)',
              fontSize: '0.85rem'
            }}
          >
            No key-value pairs added. Click below to add one.
          </div>
        ) : (
          items.map((item, index) => {
            const isAuthHeader = item.key && item.key.trim().toLowerCase() === 'authorization';
            const valuePlaceholder = isAuthHeader && !item.value && collectionToken
              ? `Bearer ${collectionToken.substring(0, 18)}... (Collection Key)`
              : placeholderValue;

            const headerKeyLower = (item.key || '').trim().toLowerCase();
            const valSuggestions = COMMON_HEADER_VALUES[headerKeyLower] || [];

            const authBadge = isAuthHeader && collectionToken && !item.value ? (
              <span
                className="badge"
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  padding: '0.2rem 0.5rem',
                  backgroundColor: 'rgba(6, 182, 212, 0.12)',
                  color: 'var(--accent-cyan)',
                  border: '1px solid rgba(6, 182, 212, 0.25)',
                  borderRadius: 'var(--radius-sm)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  whiteSpace: 'nowrap'
                }}
                title={`Default Collection Key active:\n${collectionToken}`}
              >
                <Key size={11} style={{ color: 'var(--accent-cyan)' }} />
                <span>Collection Key</span>
              </span>
            ) : null;

            return (
              <div 
                key={item.id || index}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  opacity: item.enabled ? 1 : 0.6,
                  transition: 'opacity 0.2s ease'
                }}
              >
                {/* Checkbox */}
                <input
                  type="checkbox"
                  checked={item.enabled ?? true}
                  onChange={() => handleToggleEnable(index)}
                  title={item.enabled ? "Disable row" : "Enable row"}
                  style={{
                    width: '16px',
                    height: '16px',
                    cursor: 'pointer',
                    accentColor: 'var(--accent-indigo)'
                  }}
                />

                {/* Key Input with Autocomplete */}
                <SuggestInput
                  placeholder={placeholderKey}
                  value={item.key || ''}
                  suggestions={COMMON_HEADER_KEYS}
                  onChange={(val) => handleItemChange(index, 'key', val)}
                  style={{ flex: 1, fontSize: '0.85rem' }}
                />

                {/* Value Input with Autocomplete & Embedded Badge */}
                <SuggestInput
                  placeholder={valuePlaceholder}
                  value={item.value || ''}
                  suggestions={valSuggestions}
                  onChange={(val) => handleItemChange(index, 'value', val)}
                  style={{ flex: 1.5, fontSize: '0.85rem' }}
                  endAdornment={authBadge}
                />

                {/* Delete Button */}
                <button
                  type="button"
                  className="btn-icon"
                  onClick={() => handleDeleteRow(index)}
                  title="Delete pair"
                  style={{ color: 'var(--text-muted)' }}
                  onMouseEnter={(e) => e.currentTarget.style.color = 'var(--status-4xx)'}
                  onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Add Row Action */}
      <div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleAddRow}
          style={{ fontSize: '0.8rem', padding: '0.4rem 0.75rem' }}
        >
          <Plus size={14} />
          <span>{addButtonText}</span>
        </button>
      </div>
    </div>
  );
}
