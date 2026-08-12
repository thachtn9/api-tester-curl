import { useState, useEffect } from 'react';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import RequestBar from './components/RequestBar';
import KeyValueEditor from './components/KeyValueEditor';
import BodyEditor from './components/BodyEditor';
import ResponseViewer from './components/ResponseViewer';
import CurlModal from './components/CurlModal';
import { sendHttpRequest } from './services/apiService';
import { 
  getHistory, 
  saveHistory, 
  clearHistory, 
  getCollections, 
  saveCollection, 
  deleteCollection,
  deleteCollectionRequest,
  deleteDomainCollectionGroup
} from './services/storageService';
import { generateCurl } from './utils/curlGenerator';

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
  const [url, setUrl] = useState('https://jsonplaceholder.typicode.com/todos/1');
  const [headers, setHeaders] = useState([
    { id: '1', key: 'Accept', value: 'application/json', enabled: true },
    { id: '2', key: 'User-Agent', value: 'REST-API-Studio/1.0', enabled: true }
  ]);
  const [queryParams, setQueryParams] = useState([
    { id: '1', key: 'limit', value: '10', enabled: false }
  ]);
  const [body, setBody] = useState('{\n  "title": "foo",\n  "body": "bar",\n  "userId": 1\n}');
  const [bodyType, setBodyType] = useState('json');
  const [activeTab, setActiveTab] = useState('params'); // 'params' | 'headers' | 'body'

  // Response & Async execution state
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);

  // Storage state
  const [history, setHistoryList] = useState(() => getHistory());
  const [collections, setCollectionsList] = useState(() => getCollections());
  const [activeRequestId, setActiveRequestId] = useState(null);

  // Modal control state
  const [isCurlModalOpen, setIsCurlModalOpen] = useState(false);

  // Panel Resizing State
  const [sidebarWidth, setSidebarWidth] = useState(280);
  const [requestWidth, setRequestWidth] = useState(480);
  const [isDraggingSidebar, setIsDraggingSidebar] = useState(false);
  const [isDraggingRequest, setIsDraggingRequest] = useState(false);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (isDraggingSidebar) {
        const newWidth = Math.max(200, Math.min(500, e.clientX));
        setSidebarWidth(newWidth);
      } else if (isDraggingRequest) {
        const newReqWidth = Math.max(300, Math.min(window.innerWidth - sidebarWidth - 300, e.clientX - sidebarWidth - 6));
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
    const activeHeaders = headers.filter(h => h && h.enabled !== false && h.key && h.key.trim() !== '');

    const requestPayload = {
      method,
      url: fullUrl,
      headers: activeHeaders,
      body: bodyType !== 'none' ? finalBody : ''
    };

    const res = await sendHttpRequest(requestPayload);
    setResponse(res);
    setLoading(false);

    // Save executed request to history storage
    const historyItem = {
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
      timestamp: new Date().toISOString()
    };
    const updatedHistory = saveHistory(historyItem);
    setHistoryList(updatedHistory);

    // Auto-save & replace in collections
    const updatedCollections = autoSaveToCollection(historyItem);
    setCollectionsList(updatedCollections);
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

  // Clear all history
  const handleClearHistory = () => {
    const updated = clearHistory();
    setHistoryList(updated);
  };

  // Save current request to collection
  const handleSaveToCollection = (reqItem) => {
    let reqToSave = reqItem;
    if (!reqToSave) {
      let reqName = 'New Request';
      try {
        if (url) reqName = new URL(/^https?:\/\//i.test(url) ? url : 'http://' + url).pathname || url;
      } catch {
        reqName = url || 'New Request';
      }
      reqToSave = {
        id: activeRequestId || Date.now().toString() + '_' + Math.random().toString(36).substring(2, 7),
        name: `${method} ${reqName}`,
        method,
        url,
        headers,
        params: queryParams,
        body,
        bodyType
      };
    } else if (!reqToSave.id) {
      reqToSave = {
        ...reqToSave,
        id: activeRequestId || Date.now().toString() + '_' + Math.random().toString(36).substring(2, 7)
      };
    }

    const updated = saveCollection({
      name: 'API Collection',
      requests: [reqToSave]
    });
    setCollectionsList(updated);
  };

  // Select request item from Sidebar (History or Collection)
  const handleSelectRequest = (req, isCollection = false) => {
    if (!req) return;
    setActiveRequestId(isCollection ? (req.id || null) : null);
    if (req.method) setMethod(req.method);
    if (req.url) setUrl(req.url);
    if (req.headers && Array.isArray(req.headers)) setHeaders(req.headers);
    if (req.params && Array.isArray(req.params)) setQueryParams(req.params);
    if (req.body !== undefined) setBody(req.body);
    if (req.bodyType) setBodyType(req.bodyType);
  };

  // Delete single history item by ID
  const handleDeleteHistoryItem = (id) => {
    const filtered = history.filter(item => item.id !== id);
    setHistoryList(filtered);
    try {
      localStorage.setItem('api_tester_history', JSON.stringify(filtered));
    } catch (e) {
      console.error('Failed to update history in localStorage:', e);
    }
  };

  // Delete single collection by ID
  const handleDeleteCollection = (id) => {
    const updated = deleteCollection(id);
    setCollectionsList(updated);
  };

  // Delete single request from collection
  const handleDeleteCollectionRequest = (reqId) => {
    const updated = deleteCollectionRequest(reqId);
    setCollectionsList(updated);
  };

  // Delete entire domain group from collections
  const handleDeleteDomainGroup = (domain) => {
    const updated = deleteDomainCollectionGroup(domain);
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
        onClearHistory={handleClearHistory}
        onResetRequest={handleResetRequest}
        onOpenCurlModal={() => setIsCurlModalOpen(true)}
      />

      {/* Main 3-Column Flat Layout Container */}
      <div style={{ display: 'flex', flex: 1, height: 'calc(100vh - 58px)', overflow: 'hidden' }}>
        
        {/* Frame 1: Left Sidebar (History & Collections) */}
        <div style={{ width: `${sidebarWidth}px`, flexShrink: 0, height: '100%', overflow: 'hidden' }}>
          <Sidebar
            history={history}
            collections={collections}
            onSelectRequest={handleSelectRequest}
            onDeleteHistory={handleDeleteHistoryItem}
            onDeleteCollection={handleDeleteCollection}
            onDeleteCollectionRequest={handleDeleteCollectionRequest}
            onDeleteDomainGroup={handleDeleteDomainGroup}
            onSaveToCollection={handleSaveToCollection}
            onClearHistory={handleClearHistory}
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
