import { Plus, Trash2, Key } from 'lucide-react';

/**
 * KeyValueEditor component for managing Header and Query Parameter key-value pairs.
 * 
 * @param {Object} props
 * @param {Array} [props.items=[]] - List of { id, key, value, enabled } items
 * @param {Function} props.onChange - Callback triggered with updated items list
 * @param {string} [props.title] - Section heading title (optional)
 * @param {string} [props.placeholderKey='Key'] - Key input placeholder
 * @param {string} [props.placeholderValue='Value'] - Value input placeholder
 * @param {string} [props.addButtonText='+ Add Row'] - Button text for adding a row
 * @param {string} [props.collectionToken=''] - Collection token for Authorization placeholder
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

                {/* Key Input */}
                <input
                  className="input input-mono"
                  type="text"
                  placeholder={placeholderKey}
                  value={item.key || ''}
                  onChange={(e) => handleItemChange(index, 'key', e.target.value)}
                  style={{ flex: 1, fontSize: '0.85rem' }}
                />

                {/* Value Input */}
                <input
                  className="input input-mono"
                  type="text"
                  placeholder={valuePlaceholder}
                  value={item.value || ''}
                  onChange={(e) => handleItemChange(index, 'value', e.target.value)}
                  style={{ flex: 1.5, fontSize: '0.85rem' }}
                />

                {isAuthHeader && collectionToken && !item.value && (
                  <span
                    style={{
                      fontSize: '0.7rem',
                      color: 'var(--accent-cyan)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.2rem',
                      whiteSpace: 'nowrap'
                    }}
                    title="Will use Collection Key by default when sending request"
                  >
                    <Key size={12} />
                    <span>Collection Key</span>
                  </span>
                )}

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
