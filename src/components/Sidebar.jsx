import { useState, useMemo } from 'react';
import { Bookmark, Search, Trash2, ChevronRight, ChevronDown, X, Globe, Key, ShieldCheck, Check } from 'lucide-react';

function extractDomain(url) {
  if (!url || typeof url !== 'string' || !url.trim()) return 'Other';
  try {
    const rawUrl = /^https?:\/\//i.test(url.trim()) ? url.trim() : 'http://' + url.trim();
    const parsed = new URL(rawUrl);
    return parsed.host || parsed.hostname || 'Other';
  } catch {
    return 'Other';
  }
}

function formatRelativePath(url) {
  if (!url || typeof url !== 'string' || !url.trim()) return url || '';
  try {
    const rawUrl = /^https?:\/\//i.test(url.trim()) ? url.trim() : 'http://' + url.trim();
    const parsed = new URL(rawUrl);
    const fullPath = (parsed.pathname || '') + (parsed.search || '');
    if (fullPath.startsWith('/')) {
      const stripped = fullPath.slice(1);
      return stripped || '/';
    }
    return fullPath || url;
  } catch {
    return url.replace(/^https?:\/\/[^/]+\/?/i, '') || url;
  }
}

function getMethodClass(method) {
  switch ((method || '').toUpperCase()) {
    case 'GET': return 'method-get';
    case 'POST': return 'method-post';
    case 'PUT': return 'method-put';
    case 'DELETE': return 'method-delete';
    case 'PATCH': return 'method-patch';
    default: return '';
  }
}

/**
 * Sidebar component for Collections grouped by domain.
 * 
 * @param {Object} props
 * @param {Array} [props.collections=[]] - List of collection objects { id, name, requests }
 * @param {Function} props.onSelectRequest - Callback when clicking an item to load into editor
 * @param {Function} [props.onDeleteCollectionRequest] - Callback to delete a single request from collection
 * @param {Function} [props.onDeleteDomainGroup] - Callback to delete an entire domain group
 * @param {Object} [props.collectionTokens={}] - Map of domain -> token
 * @param {Function} [props.onSetCollectionToken] - Callback to set collection token
 * @param {Function} [props.onRemoveCollectionToken] - Callback to remove collection token
 */
export default function Sidebar({
  collections = [],
  onSelectRequest,
  onDeleteCollectionRequest,
  onDeleteDomainGroup,
  onRenameRequest,
  collectionTokens = {}
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCollections, setExpandedCollections] = useState({});
  const [copiedDomain, setCopiedDomain] = useState(null);
  const [editingReqId, setEditingReqId] = useState(null);
  const [editingName, setEditingName] = useState('');

  const handleCopyToken = (e, domain, token) => {
    e.stopPropagation();
    if (!token) return;
    navigator.clipboard.writeText(token);
    setCopiedDomain(domain);
    setTimeout(() => setCopiedDomain(null), 2000);
  };

  const toggleCollection = (id) => {
    setExpandedCollections(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // Extract all collection requests and group by domain API
  const allCollectionRequests = useMemo(() => {
    const reqs = [];
    (collections || []).forEach((coll, collIdx) => {
      if (coll.requests && Array.isArray(coll.requests)) {
        coll.requests.forEach((r, reqIdx) => {
          reqs.push({
            ...r,
            id: r.id || `${coll.id || collIdx}_${reqIdx}`,
            collectionId: coll.id
          });
        });
      } else if (coll.url) {
        reqs.push({
          ...coll,
          id: coll.id || `req_${collIdx}`
        });
      }
    });
    return reqs;
  }, [collections]);

  // Group collection requests by domain
  const domainGroups = useMemo(() => {
    const groupsMap = {};

    allCollectionRequests.forEach(req => {
      const domain = extractDomain(req.url);
      if (!groupsMap[domain]) {
        groupsMap[domain] = [];
      }
      groupsMap[domain].push(req);
    });

    return Object.keys(groupsMap).map(domain => ({
      domain,
      requests: groupsMap[domain]
    })).sort((a, b) => a.domain.localeCompare(b.domain));
  }, [allCollectionRequests]);

  // Filter domain groups by search query
  const filteredDomainGroups = useMemo(() => {
    if (!searchQuery.trim()) return domainGroups;
    const query = searchQuery.toLowerCase();

    return domainGroups.map(group => {
      const domainMatches = group.domain.toLowerCase().includes(query);
      const matchingReqs = group.requests.filter(req => {
        const urlMatch = req.url && req.url.toLowerCase().includes(query);
        const methodMatch = req.method && req.method.toLowerCase().includes(query);
        const nameMatch = req.name && req.name.toLowerCase().includes(query);
        return urlMatch || methodMatch || nameMatch;
      });

      if (domainMatches) {
        return group;
      } else if (matchingReqs.length > 0) {
        return {
          ...group,
          requests: matchingReqs
        };
      }
      return null;
    }).filter(Boolean);
  }, [domainGroups, searchQuery]);

  return (
    <aside 
      className="card-panel" 
      style={{ 
        width: '100%', 
        height: '100%', 
        display: 'flex', 
        flexDirection: 'column',
        overflow: 'hidden',
        borderTop: 'none',
        borderBottom: 'none',
        borderLeft: 'none',
        borderRight: 'none',
        borderRadius: 0
      }}
    >
      {/* Sidebar Header Title */}
      <div 
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          padding: '0.75rem 1rem',
          borderBottom: '1px solid var(--border-color)',
          backgroundColor: 'rgba(0, 0, 0, 0.2)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-primary)' }}>
          <Bookmark size={16} style={{ color: 'var(--accent-indigo)' }} />
          <span>Collections</span>
        </div>

        {allCollectionRequests.length > 0 && (
          <span 
            style={{ 
              fontSize: '0.7rem', 
              padding: '0.1rem 0.45rem', 
              borderRadius: '10px', 
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              color: 'var(--text-secondary)'
            }}
          >
            {allCollectionRequests.length}
          </span>
        )}
      </div>

      {/* Search Input Bar */}
      <div style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <Search size={14} style={{ position: 'absolute', left: '0.75rem', color: 'var(--text-muted)' }} />
          <input
            className="input"
            type="text"
            placeholder="Filter collections by domain/URL..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ paddingLeft: '2.25rem', paddingRight: searchQuery ? '2rem' : '0.75rem', fontSize: '0.8rem' }}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              style={{
                position: 'absolute',
                right: '0.5rem',
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center'
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Main Collections Content - Grouped by Domain API */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0.5rem' }}>
        {filteredDomainGroups.length === 0 ? (
          <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <Bookmark size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
            <p>{searchQuery ? "No collections matching search" : "No saved collections yet"}</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {filteredDomainGroups.map((group) => {
              const isExpanded = expandedCollections[group.domain] ?? true;
              const reqs = group.requests || [];
              const currentToken = collectionTokens[group.domain];
              return (
                <div key={group.domain} style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                  {/* Domain Group Header */}
                  <div
                    onClick={() => toggleCollection(group.domain)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.5rem 0.65rem',
                      backgroundColor: 'rgba(255, 255, 255, 0.03)',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflow: 'hidden' }}>
                      {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      <Globe size={14} style={{ color: 'var(--accent-cyan)' }} />
                      <span className="font-mono" style={{ fontSize: '0.82rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {group.domain}
                      </span>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>({reqs.length})</span>
                      {currentToken && (
                        <button
                          type="button"
                          className="btn-icon"
                          style={{
                            padding: '0.15rem 0.35rem',
                            backgroundColor: copiedDomain === group.domain ? 'var(--status-2xx-bg)' : 'rgba(6, 182, 212, 0.15)',
                            color: copiedDomain === group.domain ? 'var(--status-2xx)' : 'var(--accent-cyan)',
                            border: copiedDomain === group.domain ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid rgba(6, 182, 212, 0.3)',
                            borderRadius: 'var(--radius-sm)',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                          title={copiedDomain === group.domain ? 'Token Copied!' : `Click to copy active Collection Key:\n${currentToken}`}
                          onClick={(e) => handleCopyToken(e, group.domain, currentToken)}
                        >
                          {copiedDomain === group.domain ? <Check size={12} /> : <Key size={12} />}
                        </button>
                      )}
                    </div>

                    {onDeleteDomainGroup && (
                      <button
                        className="btn-icon"
                        title="Delete Domain Group"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteDomainGroup(group.domain);
                        }}
                        style={{ padding: '0.2rem', color: 'var(--status-4xx)' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>

                  {/* Requests inside Domain Group */}
                  {isExpanded && (
                    <div style={{ padding: '0.25rem 0.4rem', backgroundColor: 'rgba(0, 0, 0, 0.15)' }}>
                      {reqs.length === 0 ? (
                        <div style={{ padding: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Domain group is empty
                        </div>
                      ) : (
                        reqs.map((req, idx) => (
                          <div
                            key={req.id || idx}
                            onClick={() => onSelectRequest && onSelectRequest(req, true)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '0.4rem 0.5rem',
                              borderRadius: 'var(--radius-sm)',
                              cursor: 'pointer',
                              margin: '0.1rem 0'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--panel-surface-hover)'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflow: 'hidden', flex: 1 }}>
                              <span className={`font-mono ${getMethodClass(req.method)}`} style={{ fontSize: '0.7rem', fontWeight: 700, minWidth: '38px' }}>
                                {req.method || 'GET'}
                              </span>
                              {editingReqId === req.id ? (
                                <input
                                  autoFocus
                                  type="text"
                                  className="input font-mono"
                                  value={editingName}
                                  placeholder={formatRelativePath(req.url)}
                                  onChange={(e) => setEditingName(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      if (onRenameRequest) onRenameRequest(req, editingName);
                                      setEditingReqId(null);
                                    } else if (e.key === 'Escape') {
                                      setEditingReqId(null);
                                    }
                                  }}
                                  onBlur={() => {
                                    if (onRenameRequest) onRenameRequest(req, editingName);
                                    setEditingReqId(null);
                                  }}
                                  onClick={(e) => e.stopPropagation()}
                                  style={{
                                    fontSize: '0.78rem',
                                    padding: '0.1rem 0.4rem',
                                    height: '22px',
                                    backgroundColor: 'var(--bg-primary)',
                                    borderColor: 'var(--accent-indigo)',
                                    flex: 1
                                  }}
                                />
                              ) : (
                                <span 
                                  className="font-mono" 
                                  onDoubleClick={(e) => {
                                    e.stopPropagation();
                                    setEditingReqId(req.id);
                                    setEditingName(req.name || '');
                                  }}
                                  style={{
                                    fontSize: '0.78rem',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                    color: req.name ? 'var(--accent-cyan)' : 'inherit',
                                    fontWeight: req.name ? 600 : 400
                                  }}
                                  title={`Double-click to rename!\nRaw URL: ${req.url}`}
                                >
                                  {req.name ? req.name : formatRelativePath(req.url)}
                                </span>
                              )}
                            </div>

                            {onDeleteCollectionRequest && (
                              <button
                                className="btn-icon"
                                title="Delete Item"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteCollectionRequest(req.id);
                                }}
                                style={{ padding: '0.2rem', color: 'var(--status-4xx)' }}
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
