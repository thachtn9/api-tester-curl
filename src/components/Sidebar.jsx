import { useState, useMemo } from 'react';
import { History, Bookmark, Search, Trash2, FolderPlus, Clock, ChevronRight, ChevronDown, Plus, X, Globe } from 'lucide-react';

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

/**
 * Sidebar component supporting History and Saved Collections tabs, search, item loading, deletion, and saving.
 * 
 * @param {Object} props
 * @param {Array} [props.history=[]] - List of history request objects
 * @param {Array} [props.collections=[]] - List of collection objects { id, name, requests }
 * @param {Function} props.onSelectRequest - Callback when clicking an item to load into editor
 * @param {Function} [props.onDeleteHistory] - Callback to delete a history item by ID
 * @param {Function} [props.onDeleteCollection] - Callback to delete a collection or item by ID
 * @param {Function} [props.onDeleteCollectionRequest] - Callback to delete a single request from collection
 * @param {Function} [props.onDeleteDomainGroup] - Callback to delete an entire domain group
 * @param {Function} [props.onSaveToCollection] - Callback to save a request item into a collection
 * @param {Function} [props.onClearHistory] - Callback to clear all history
 */
export default function Sidebar({
  history = [],
  collections = [],
  onSelectRequest,
  onDeleteHistory,
  onDeleteCollection,
  onDeleteCollectionRequest,
  onDeleteDomainGroup,
  onSaveToCollection,
  onClearHistory
}) {
  const [activeTab, setActiveTab] = useState('history'); // 'history' | 'collections'
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCollections, setExpandedCollections] = useState({});

  const toggleCollection = (id) => {
    setExpandedCollections(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const getMethodClass = (method = 'GET') => {
    const m = method.toUpperCase();
    switch (m) {
      case 'GET': return 'method-get';
      case 'POST': return 'method-post';
      case 'PUT': return 'method-put';
      case 'DELETE': return 'method-delete';
      case 'PATCH': return 'method-patch';
      default: return 'text-secondary';
    }
  };

  const formatTimestamp = (ts) => {
    if (!ts) return '';
    try {
      const date = new Date(ts);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  // Filter history based on search query
  const filteredHistory = history.filter(item => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    const urlMatch = item.url && item.url.toLowerCase().includes(query);
    const methodMatch = item.method && item.method.toLowerCase().includes(query);
    const nameMatch = item.name && item.name.toLowerCase().includes(query);
    return urlMatch || methodMatch || nameMatch;
  });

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

  // Group by Domain
  const domainGroups = useMemo(() => {
    const groupsMap = {};
    allCollectionRequests.forEach((req) => {
      const domain = extractDomain(req.url);
      if (!groupsMap[domain]) {
        groupsMap[domain] = [];
      }
      groupsMap[domain].push(req);
    });

    return Object.entries(groupsMap).map(([domain, requests]) => ({
      domain,
      requests
    }));
  }, [allCollectionRequests]);

  // Filter domain groups based on search query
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
      {/* Tabs Switcher */}
      <div 
        style={{ 
          display: 'flex', 
          borderBottom: '1px solid var(--border-color)',
          backgroundColor: 'rgba(0, 0, 0, 0.2)'
        }}
      >
        <button
          className="btn"
          style={{
            flex: 1,
            borderRadius: 0,
            padding: '0.75rem 0.5rem',
            fontSize: '0.85rem',
            borderBottom: activeTab === 'history' ? '2px solid var(--accent-indigo)' : '2px solid transparent',
            color: activeTab === 'history' ? 'var(--text-primary)' : 'var(--text-secondary)',
            backgroundColor: activeTab === 'history' ? 'var(--panel-surface)' : 'transparent',
            fontWeight: activeTab === 'history' ? 600 : 400
          }}
          onClick={() => setActiveTab('history')}
        >
          <History size={15} />
          <span>History</span>
          {history.length > 0 && (
            <span 
              style={{ 
                fontSize: '0.7rem', 
                padding: '0.1rem 0.35rem', 
                borderRadius: '10px', 
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                color: 'var(--text-secondary)'
              }}
            >
              {history.length}
            </span>
          )}
        </button>

        <button
          className="btn"
          style={{
            flex: 1,
            borderRadius: 0,
            padding: '0.75rem 0.5rem',
            fontSize: '0.85rem',
            borderBottom: activeTab === 'collections' ? '2px solid var(--accent-indigo)' : '2px solid transparent',
            color: activeTab === 'collections' ? 'var(--text-primary)' : 'var(--text-secondary)',
            backgroundColor: activeTab === 'collections' ? 'var(--panel-surface)' : 'transparent',
            fontWeight: activeTab === 'collections' ? 600 : 400
          }}
          onClick={() => setActiveTab('collections')}
        >
          <Bookmark size={15} />
          <span>Collections</span>
          {allCollectionRequests.length > 0 && (
            <span 
              style={{ 
                fontSize: '0.7rem', 
                padding: '0.1rem 0.35rem', 
                borderRadius: '10px', 
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                color: 'var(--text-secondary)'
              }}
            >
              {allCollectionRequests.length}
            </span>
          )}
        </button>
      </div>

      {/* Search Input Bar */}
      <div style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <Search size={14} style={{ position: 'absolute', left: '0.75rem', color: 'var(--text-muted)' }} />
          <input
            className="input"
            type="text"
            placeholder={activeTab === 'history' ? "Filter history..." : "Filter collections by domain/URL..."}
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

      {/* Main List Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0.5rem' }}>
        {activeTab === 'history' ? (
          <div>
            {filteredHistory.length === 0 ? (
              <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                <Clock size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                <p>{searchQuery ? "No history matching search" : "No request history yet"}</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                {filteredHistory.map((item) => (
                  <div
                    key={item.id}
                    className="history-item"
                    onClick={() => onSelectRequest && onSelectRequest(item, false)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.5rem 0.65rem',
                      borderRadius: 'var(--radius-sm)',
                      cursor: 'pointer',
                      transition: 'background-color 0.15s ease',
                      backgroundColor: 'transparent'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--panel-surface-hover)'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', overflow: 'hidden', flex: 1 }}>
                      <span className={`font-mono ${getMethodClass(item.method)}`} style={{ fontSize: '0.75rem', fontWeight: 700, minWidth: '42px' }}>
                        {item.method || 'GET'}
                      </span>
                      <div style={{ overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
                        <div className="font-mono" style={{ fontSize: '0.8rem', color: 'var(--text-primary)', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                          {item.url || 'http://localhost'}
                        </div>
                        {item.timestamp && (
                          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                            {formatTimestamp(item.timestamp)}
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                      {onSaveToCollection && (
                        <button
                          className="btn-icon"
                          title="Save to Collection"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSaveToCollection(item);
                          }}
                          style={{ padding: '0.25rem' }}
                        >
                          <FolderPlus size={13} />
                        </button>
                      )}
                      {onDeleteHistory && (
                        <button
                          className="btn-icon"
                          title="Delete"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteHistory(item.id);
                          }}
                          style={{ padding: '0.25rem', color: 'var(--status-4xx)' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Collections Tab - Grouped by Domain API */
          <div>
            {filteredDomainGroups.length === 0 ? (
              <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                <Bookmark size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                <p>{searchQuery ? "No collections matching search" : "No saved collections"}</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {filteredDomainGroups.map((group) => {
                  const isExpanded = expandedCollections[group.domain] ?? true;
                  const reqs = group.requests || [];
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

                      {/* Domain Group Items */}
                      {isExpanded && (
                        <div style={{ padding: '0.25rem 0.25rem 0.25rem 0.75rem', backgroundColor: 'var(--bg-primary)' }}>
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
                                  <span 
                                    className="font-mono" 
                                    style={{ fontSize: '0.78rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                                    title={req.url || req.name}
                                  >
                                    {formatRelativePath(req.url || req.name)}
                                  </span>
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
                                    <Trash2 size={12} />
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
        )}
      </div>

      {/* Footer Clear / Action bar */}
      {activeTab === 'history' && history.length > 0 && onClearHistory && (
        <div style={{ padding: '0.5rem 0.75rem', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end' }}>
          <button
            className="btn btn-secondary"
            onClick={onClearHistory}
            style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem', color: 'var(--text-secondary)' }}
          >
            <Trash2 size={12} />
            <span>Clear History</span>
          </button>
        </div>
      )}
    </aside>
  );
}
