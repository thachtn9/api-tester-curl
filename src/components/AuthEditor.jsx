import { Key, Shield, ShieldOff, Check } from 'lucide-react';

export default function AuthEditor({
  authMode = 'inherit', // 'inherit' | 'custom' | 'none'
  customToken = '',
  activeDomain = '',
  collectionToken = '',
  onAuthModeChange,
  onCustomTokenChange
}) {
  return (
    <div style={{ padding: '0.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Key size={16} style={{ color: 'var(--accent-indigo)' }} />
        <span>Authorization Header Settings</span>
      </div>

      {/* Auth Mode Select Options */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {/* Option 1: Inherit Collection Key (Default) */}
        <label 
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.75rem',
            padding: '0.75rem',
            borderRadius: 'var(--radius-md)',
            border: authMode === 'inherit' ? '1px solid var(--accent-indigo)' : '1px solid var(--border-color)',
            backgroundColor: authMode === 'inherit' ? 'var(--accent-indigo-alpha)' : 'var(--bg-primary)',
            cursor: 'pointer'
          }}
        >
          <input
            type="radio"
            name="authMode"
            checked={authMode === 'inherit'}
            onChange={() => onAuthModeChange && onAuthModeChange('inherit')}
            style={{ marginTop: '2px' }}
          />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Shield size={14} style={{ color: 'var(--accent-cyan)' }} />
              <span>🔑 Use Collection Key (Default)</span>
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
              Automatically injects <code style={{ color: 'var(--accent-cyan)' }}>Authorization: Bearer &lt;collection_token&gt;</code> for domain: <strong>{activeDomain || 'Active Domain'}</strong>
            </div>
            {collectionToken ? (
              <div style={{ marginTop: '0.35rem', fontSize: '0.75rem', color: 'var(--status-2xx)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <Check size={12} />
                <span className="font-mono">Active Key: {collectionToken.substring(0, 24)}...</span>
              </div>
            ) : (
              <div style={{ marginTop: '0.35rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                (No token stored yet for this collection. Execute login API to auto-fetch or set in Sidebar)
              </div>
            )}
          </div>
        </label>

        {/* Option 2: Custom Key */}
        <label 
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.75rem',
            padding: '0.75rem',
            borderRadius: 'var(--radius-md)',
            border: authMode === 'custom' ? '1px solid var(--accent-indigo)' : '1px solid var(--border-color)',
            backgroundColor: authMode === 'custom' ? 'var(--accent-indigo-alpha)' : 'var(--bg-primary)',
            cursor: 'pointer'
          }}
        >
          <input
            type="radio"
            name="authMode"
            checked={authMode === 'custom'}
            onChange={() => onAuthModeChange && onAuthModeChange('custom')}
            style={{ marginTop: '2px' }}
          />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
              ✏️ Enter Custom Key / Token
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.25rem', marginBottom: '0.5rem' }}>
              Override collection token with a custom token string. <code style={{ color: 'var(--accent-indigo)' }}>Bearer</code> prefix will be added automatically.
            </div>
            {authMode === 'custom' && (
              <input
                type="text"
                className="input input-mono"
                placeholder="Paste JWT token string (e.g. eyJhbGci...)"
                value={customToken}
                onChange={(e) => onCustomTokenChange && onCustomTokenChange(e.target.value)}
                style={{ fontSize: '0.8rem' }}
              />
            )}
          </div>
        </label>

        {/* Option 3: No Auth */}
        <label 
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.75rem',
            padding: '0.75rem',
            borderRadius: 'var(--radius-md)',
            border: authMode === 'none' ? '1px solid var(--accent-indigo)' : '1px solid var(--border-color)',
            backgroundColor: authMode === 'none' ? 'var(--accent-indigo-alpha)' : 'var(--bg-primary)',
            cursor: 'pointer'
          }}
        >
          <input
            type="radio"
            name="authMode"
            checked={authMode === 'none'}
            onChange={() => onAuthModeChange && onAuthModeChange('none')}
            style={{ marginTop: '2px' }}
          />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <ShieldOff size={14} style={{ color: 'var(--text-muted)' }} />
              <span>🚫 No Authorization Header</span>
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
              Do not send any automatic Authorization header for this API request.
            </div>
          </div>
        </label>
      </div>
    </div>
  );
}
