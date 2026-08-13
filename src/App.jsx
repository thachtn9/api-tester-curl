import { useState, useEffect } from 'react';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import RequestBar from './components/RequestBar';
import KeyValueEditor from './components/KeyValueEditor';
import BodyEditor from './components/BodyEditor';
import AuthEditor from './components/AuthEditor';
import ResponseViewer from './components/ResponseViewer';
import CurlModal from './components/CurlModal';
import { sendHttpRequest } from './services/apiService';
import { 
  getCollections, 
  deleteCollectionRequest,
  deleteDomainCollectionGroup,
  autoSaveToCollection,
  getAllCollectionTokens,
  getCollectionToken,
  setCollectionToken,
  removeCollectionToken,
  exportBackupData,
  importBackupData,
  getCollectionsAsync,
  autoSaveToCollectionAsync,
  deleteCollectionRequestAsync,
  deleteDomainCollectionGroupAsync,
  getAllCollectionTokensAsync,
  setCollectionTokenAsync,
  removeCollectionTokenAsync
} from './services/storageService';
import { generateCurl } from './utils/curlGenerator';
import { extractJwtToken } from './utils/tokenExtractor';

function extractDomainFromUrl(urlStr) {
  if (!urlStr || typeof urlStr !== 'string' || !urlStr.trim()) return '';
  try {
    const rawUrl = /^https?:\/\//i.test(urlStr.trim()) ? urlStr.trim() : 'http://' + urlStr.trim();
    const parsed = new URL(rawUrl);
    return parsed.host || parsed.hostname || '';
  } catch {
    return '';
  }
}

function buildFullUrl(baseUrl, params) {
  if (!baseUrl) return '';
  if (!Array.isArray(params) || params.length === 0) return baseUrl;
  
  const enabledParams = params.filter(p => p && p.enabled !== false && p.key && p.key.trim() !== '');
  if (enabledParams.length === 0) return baseUrl;

  try {
    const rawUrl = /^https?:\/\//i.test(baseUrl) ? baseUrl : 'http://' + baseUrl;
    const urlObj = new URL(rawUrl);
    enabledParams.forEach(p => {
      urlObj.searchParams.append(p.key.trim(), p.value || '');
    });
    return urlObj.toString();
  } catch {
    const queryString = enabledParams
      .map(p => `${encodeURIComponent(p.key.trim())}=${encodeURIComponent(p.value || '')}`)
      .join('&');
    const separator = baseUrl.includes('?') ? '&' : '?';
    return `${baseUrl}${separator}${queryString}`;
  }
}

export default function App() {
  // Request configuration state
  const [method, setMethod] = useState('GET');
  const [url, setUrl] = useState('');
  const [headers, setHeaders] = useState([]);
  const [queryParams, setQueryParams] = useState([]);
  const [body, setBody] = useState('');
  const [bodyType, setBodyType] = useState('json');
  const [activeTab, setActiveTab] = useState('params'); // 'params' | 'headers' | 'body' | 'auth'

  // Auth state
  const [authMode, setAuthMode] = useState('inherit'); // 'inherit' | 'custom' | 'none'
  const [customToken, setCustomToken] = useState('');
  const [collectionTokens, setCollectionTokens] = useState(() => getAllCollectionTokens());

  // Response & Async execution state
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);

  // Storage state (Collections only)
  const [collections, setCollectionsList] = useState(() => getCollections());
  const [activeRequestId, setActiveRequestId] = useState(null);

  useEffect(() => {
    async function loadDbData() {
      const colls = await getCollectionsAsync();
      setCollectionsList(colls);
      const tokens = await getAllCollectionTokensAsync();
      setCollectionTokens(tokens);
    }
    loadDbData();
  }, []);

  // Modal control state
  const [isCurlModalOpen, setIsCurlModalOpen] = useState(false);

  // Panel Resizing State (persisted in localStorage)
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    try {
      const saved = localStorage.getItem('api_tester_sidebar_width');
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed >= 180 && parsed <= 600) return parsed;
      }
    } catch {}
    return 280;
  });

  const [requestWidth, setRequestWidth] = useState(() => {
    try {
      const saved = localStorage.getItem('api_tester_request_width');
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed >= 250 && parsed <= 1200) return parsed;
      }
    } catch {}
    return 480;
  });

  const [isDraggingSidebar, setIsDraggingSidebar] = useState(false);
  const [isDraggingRequest, setIsDraggingRequest] = useState(false);

  // Persist sidebar width on change
  useEffect(() => {
    try {
      localStorage.setItem('api_tester_sidebar_width', String(sidebarWidth));
    } catch (e) {
      console.error('Failed to save sidebar width to localStorage:', e);
    }
  }, [sidebarWidth]);

  // Persist request panel width on change
  useEffect(() => {
    try {
      localStorage.setItem('api_tester_request_width', String(requestWidth));
    } catch (e) {
      console.error('Failed to save request panel width to localStorage:', e);
    }
  }, [requestWidth]);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (isDraggingSidebar) {
        const newWidth = Math.max(200, Math.min(600, e.clientX));
        setSidebarWidth(newWidth);
      } else if (isDraggingRequest) {
        const newReqWidth = Math.max(280, Math.min(window.innerWidth - sidebarWidth - 280, e.clientX - sidebarWidth - 6));
        setRequestWidth(newReqWidth);
      }
    };

    const handleMouseUp = () => {
      setIsDraggingSidebar(false);
      setIsDraggingRequest(false);
    };

    if (isDraggingSidebar || isDraggingRequest) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'col-resize';
    } else {
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDraggingSidebar, isDraggingRequest, sidebarWidth]);

  // Send HTTP Request Handler
  const handleSendRequest = async () => {
    if (!url || !url.trim()) return;

    // Auto-format JSON body if valid
    let finalBody = body;
    if (bodyType === 'json' && body && body.trim()) {
      try {
        const parsed = JSON.parse(body);
        finalBody = JSON.stringify(parsed, null, 2);
        if (finalBody !== body) {
          setBody(finalBody);
        }
      } catch {
        // keep original if invalid
      }
    }

    setLoading(true);
    setResponse(null);

    const fullUrl = buildFullUrl(url.trim(), queryParams);
    const activeDomain = extractDomainFromUrl(url);

    let activeHeaders = headers.filter(h => h && h.enabled !== false && h.key && h.key.trim() !== '');
    activeHeaders = activeHeaders.filter(h => h.key.trim().toLowerCase() !== 'authorization');

    if (authMode === 'inherit') {
      const domainToken = getCollectionToken(activeDomain);
      if (domainToken) {
        const formatted = domainToken.startsWith('Bearer ') ? domainToken : `Bearer ${domainToken}`;
        activeHeaders.push({ key: 'Authorization', value: formatted, enabled: true });
      }
    } else if (authMode === 'custom' && customToken && customToken.trim()) {
      const formatted = customToken.trim().startsWith('Bearer ') ? customToken.trim() : `Bearer ${customToken.trim()}`;
      activeHeaders.push({ key: 'Authorization', value: formatted, enabled: true });
    }

    const requestPayload = {
      method,
      url: fullUrl,
      headers: activeHeaders,
      body: bodyType !== 'none' ? finalBody : ''
    };

    const res = await sendHttpRequest(requestPayload);
    setResponse(res);
    setLoading(false);

    const extracted = extractJwtToken(res.data);
    if (extracted && activeDomain) {
      const updatedTokens = await setCollectionTokenAsync(activeDomain, extracted);
      setCollectionTokens(updatedTokens);
    }

    // Save executed request directly to collections
    const reqItem = {
      id: activeRequestId || undefined,
      method,
      url: fullUrl,
      headers,
      params: queryParams,
      body: finalBody,
      bodyType,
      status: res.status,
      statusText: res.statusText,
      timeMs: res.timeMs,
      lastResponse: res,
      timestamp: new Date().toISOString()
    };

    const updatedCollections = await autoSaveToCollectionAsync(reqItem);
    setCollectionsList(updatedCollections);
  };

  const handleSaveDetectedToken = async (token) => {
    const activeDomain = extractDomainFromUrl(url);
    if (!activeDomain || !token) return;
    const updatedTokens = await setCollectionTokenAsync(activeDomain, token);
    setCollectionTokens(updatedTokens);
  };

  // Import parsed cURL object
  const handleImportCurl = (parsed) => {
    if (!parsed) return;
    setActiveRequestId(null);
    if (parsed.method) setMethod(parsed.method);
    if (parsed.url) setUrl(parsed.url);
    if (parsed.headers && parsed.headers.length > 0) {
      setHeaders(parsed.headers.map((h, i) => ({
        id: String(Date.now() + i),
        key: h.key,
        value: h.value,
        enabled: h.enabled ?? true
      })));
    } else {
      setHeaders([]);
    }
    if (parsed.body) {
      setBody(parsed.body);
      setBodyType('json');
    }
  };

  // Reset current request form
  const handleResetRequest = () => {
    setActiveRequestId(null);
    setMethod('GET');
    setUrl('');
    setHeaders([]);
    setQueryParams([]);
    setBody('');
    setBodyType('json');
    setResponse(null);
  };

  // Select request item from Collections
  const handleSelectRequest = (req) => {
    if (!req) return;
    setActiveRequestId(req.id || null);
    if (req.method) setMethod(req.method);
    if (req.url) setUrl(req.url);
    if (req.headers && Array.isArray(req.headers)) setHeaders(req.headers);
    if (req.params && Array.isArray(req.params)) setQueryParams(req.params);
    if (req.body !== undefined) setBody(req.body);
    if (req.bodyType) setBodyType(req.bodyType);
    if (req.lastResponse) {
      setResponse(req.lastResponse);
    } else {
      setResponse(null);
    }
  };

  const handleExportBackup = () => {
    const backup = exportBackupData();
    const jsonStr = JSON.stringify(backup, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().split('T')[0];
    a.href = url;
    a.download = `api-tester-backup-${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (backupObj) => {
    const success = importBackupData(backupObj);
    if (success) {
      setCollectionsList(getCollections());
      setCollectionTokens(getAllCollectionTokens());
      alert('Backup imported successfully!');
    } else {
      alert('Invalid backup file format.');
    }
  };

  // Delete single request from collection
  const handleDeleteCollectionRequest = async (reqId) => {
    const updated = await deleteCollectionRequestAsync(reqId);
    setCollectionsList(updated);
  };

  // Delete entire domain group from collections
  const handleDeleteDomainGroup = async (domain) => {
    const updated = await deleteDomainCollectionGroupAsync(domain);
    setCollectionsList(updated);
  };

  // Generate and copy cURL command string
  const handleCopyCurl = () => {
    const fullUrl = buildFullUrl(url, queryParams);
    const activeHeaders = headers.filter(h => h && h.enabled !== false && h.key && h.key.trim() !== '');
    const curlCmd = generateCurl({
      method,
      url: fullUrl,
      headers: activeHeaders,
      body: bodyType !== 'none' ? body : ''
    });
    navigator.clipboard.writeText(curlCmd);
  };

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-primary)', overflow: 'hidden' }}>
      {/* Flat Top Navbar Header */}
      <Header 
        onImportCurl={handleImportCurl}
        onCopyCurl={handleCopyCurl}
        onResetRequest={handleResetRequest}
        onOpenCurlModal={() => setIsCurlModalOpen(true)}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
      />

      {/* Main 3-Column Flat Layout Container */}
      <div style={{ display: 'flex', flex: 1, height: 'calc(100vh - 58px)', overflow: 'hidden' }}>
        
        {/* Frame 1: Left Sidebar (Collections only) */}
        <div style={{ width: `${sidebarWidth}px`, flexShrink: 0, height: '100%', overflow: 'hidden' }}>
          <Sidebar
            collections={collections}
            onSelectRequest={handleSelectRequest}
            onDeleteCollectionRequest={handleDeleteCollectionRequest}
            onDeleteDomainGroup={handleDeleteDomainGroup}
            collectionTokens={collectionTokens}
            onSetCollectionToken={async (dom, tok) => {
              const updated = await setCollectionTokenAsync(dom, tok);
              setCollectionTokens(updated);
            }}
            onRemoveCollectionToken={async (dom) => {
              const updated = await removeCollectionTokenAsync(dom);
              setCollectionTokens(updated);
            }}
          />
        </div>

        {/* Resize Divider 1 */}
        <div 
          className={`resize-divider ${isDraggingSidebar ? 'dragging' : ''}`}
          onMouseDown={() => setIsDraggingSidebar(true)}
          title="Drag to resize Sidebar"
        />

        {/* Frame 2: Center Request Builder */}
        <div 
          style={{ 
            width: `${requestWidth}px`, 
            flexShrink: 0, 
            height: '100%', 
            display: 'flex', 
            flexDirection: 'column', 
            padding: '0.875rem',
            backgroundColor: 'var(--panel-surface)',
            borderRight: '1px solid var(--border-color)',
            borderLeft: '1px solid var(--border-color)',
            overflow: 'hidden'
          }}
        >
          {/* Top Request Input Bar */}
          <RequestBar
            method={method}
            setMethod={setMethod}
            url={url}
            setUrl={setUrl}
            headers={headers}
            body={body}
            onSend={handleSendRequest}
            loading={loading}
          />

          {/* Request Details Tabs */}
          <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', marginTop: '0.75rem', marginBottom: '0.75rem', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn"
              style={{
                borderBottom: activeTab === 'params' ? '2px solid var(--accent-indigo)' : '2px solid transparent',
                borderRadius: 0,
                backgroundColor: activeTab === 'params' ? 'var(--accent-indigo-alpha)' : 'transparent',
                color: activeTab === 'params' ? 'var(--accent-indigo)' : 'var(--text-secondary)',
                fontWeight: activeTab === 'params' ? 600 : 400
              }}
              onClick={() => setActiveTab('params')}
            >
              Params ({queryParams.filter(p => p.enabled && p.key).length})
            </button>
            <button
              type="button"
              className="btn"
              style={{
                borderBottom: activeTab === 'headers' ? '2px solid var(--accent-indigo)' : '2px solid transparent',
                borderRadius: 0,
                backgroundColor: activeTab === 'headers' ? 'var(--accent-indigo-alpha)' : 'transparent',
                color: activeTab === 'headers' ? 'var(--accent-indigo)' : 'var(--text-secondary)',
                fontWeight: activeTab === 'headers' ? 600 : 400
              }}
              onClick={() => setActiveTab('headers')}
            >
              Headers ({headers.filter(h => h.enabled && h.key).length})
            </button>
            <button
              type="button"
              className="btn"
              style={{
                borderBottom: activeTab === 'body' ? '2px solid var(--accent-indigo)' : '2px solid transparent',
                borderRadius: 0,
                backgroundColor: activeTab === 'body' ? 'var(--accent-indigo-alpha)' : 'transparent',
                color: activeTab === 'body' ? 'var(--accent-indigo)' : 'var(--text-secondary)',
                fontWeight: activeTab === 'body' ? 600 : 400
              }}
              onClick={() => setActiveTab('body')}
            >
              Body ({bodyType.toUpperCase()})
            </button>
            <button
              type="button"
              className="btn"
              style={{
                borderBottom: activeTab === 'auth' ? '2px solid var(--accent-indigo)' : '2px solid transparent',
                borderRadius: 0,
                backgroundColor: activeTab === 'auth' ? 'var(--accent-indigo-alpha)' : 'transparent',
                color: activeTab === 'auth' ? 'var(--accent-indigo)' : 'var(--text-secondary)',
                fontWeight: activeTab === 'auth' ? 600 : 400
              }}
              onClick={() => setActiveTab('auth')}
            >
              Auth ({authMode === 'inherit' ? 'Collection Key' : authMode === 'custom' ? 'Custom' : 'None'})
            </button>
          </div>

          {/* Tab Contents Container */}
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {activeTab === 'params' && (
              <KeyValueEditor
                items={queryParams}
                onChange={setQueryParams}
                title="URL Query Parameters"
                placeholderKey="Parameter"
                placeholderValue="Value"
                addButtonText="+ Add Parameter"
              />
            )}

            {activeTab === 'headers' && (
              <KeyValueEditor
                items={headers}
                onChange={setHeaders}
                title="HTTP Headers"
                placeholderKey="Header"
                placeholderValue="Value"
                addButtonText="+ Add Header"
              />
            )}

            {activeTab === 'body' && (
              <BodyEditor
                body={body}
                onChange={setBody}
                bodyType={bodyType}
                onBodyTypeChange={setBodyType}
              />
            )}

            {activeTab === 'auth' && (
              <AuthEditor
                authMode={authMode}
                customToken={customToken}
                activeDomain={extractDomainFromUrl(url)}
                collectionToken={getCollectionToken(extractDomainFromUrl(url))}
                onAuthModeChange={setAuthMode}
                onCustomTokenChange={setCustomToken}
              />
            )}
          </div>
        </div>

        {/* Resize Divider 2 */}
        <div 
          className={`resize-divider ${isDraggingRequest ? 'dragging' : ''}`}
          onMouseDown={() => setIsDraggingRequest(true)}
          title="Drag to resize Request Editor vs Response Viewer"
        />

        {/* Frame 3: Right Response Viewer */}
        <div style={{ flex: 1, minWidth: '300px', height: '100%', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-secondary)', overflow: 'hidden' }}>
          <ResponseViewer 
            response={response} 
            loading={loading}
            onSaveToken={handleSaveDetectedToken}
          />
        </div>

      </div>

      {/* cURL Import Modal Overlay */}
      <CurlModal
        isOpen={isCurlModalOpen}
        onClose={() => setIsCurlModalOpen(false)}
        onImport={handleImportCurl}
      />
    </div>
  );
}

