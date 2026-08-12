import { useState } from 'react';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import RequestBar from './components/RequestBar';
import KeyValueEditor from './components/KeyValueEditor';
import BodyEditor from './components/BodyEditor';
import { parseCurl } from './utils/curlParser';
import { getHistory, saveHistory, clearHistory, getCollections, saveCollection, deleteCollection } from './services/storageService';

function App() {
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
  const [loading, setLoading] = useState(false);

  // Storage state
  const [history, setHistoryList] = useState(() => getHistory());
  const [collections, setCollectionsList] = useState(() => getCollections());

  const handleImportCurl = (curlString) => {
    try {
      const parsed = parseCurl(curlString);
      if (parsed.method) setMethod(parsed.method);
      if (parsed.url) setUrl(parsed.url);
      if (parsed.headers && parsed.headers.length > 0) {
        setHeaders(parsed.headers.map((h, i) => ({ id: String(i + 1), ...h })));
      }
      if (parsed.body) {
        setBody(parsed.body);
        setBodyType('json');
      }
    } catch (err) {
      console.error('Failed to parse cURL:', err);
    }
  };

  const handleResetRequest = () => {
    setMethod('GET');
    setUrl('');
    setHeaders([]);
    setQueryParams([]);
    setBody('');
    setBodyType('json');
  };

  const handleClearHistory = () => {
    const updated = clearHistory();
    setHistoryList(updated);
  };

  const handleSendRequest = () => {
    setLoading(true);
    const newHistoryItem = {
      method,
      url,
      headers,
      params: queryParams,
      body,
      bodyType,
      timestamp: new Date().toISOString()
    };
    
    // Save to history list
    const updatedHistory = saveHistory(newHistoryItem);
    setHistoryList(updatedHistory);

    setTimeout(() => {
      setLoading(false);
    }, 800);
  };

  const handleSaveToCollection = (reqItem) => {
    const itemToSave = reqItem || {
      name: url ? new URL(url).pathname : 'New Request',
      method,
      url,
      headers,
      params: queryParams,
      body,
      bodyType
    };

    const updated = saveCollection({
      name: 'Default Collection',
      requests: [itemToSave]
    });
    setCollectionsList(updated);
  };

  const handleSelectRequest = (req) => {
    if (req.method) setMethod(req.method);
    if (req.url) setUrl(req.url);
    if (req.headers) setHeaders(req.headers);
    if (req.params) setQueryParams(req.params);
    if (req.body !== undefined) setBody(req.body);
    if (req.bodyType) setBodyType(req.bodyType);
  };

  const handleDeleteHistoryItem = (id) => {
    const filtered = history.filter(item => item.id !== id);
    setHistoryList(filtered);
    localStorage.setItem('api_tester_history', JSON.stringify(filtered));
  };

  const handleDeleteCollection = (id) => {
    const updated = deleteCollection(id);
    setCollectionsList(updated);
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-primary)', padding: '1rem' }}>
      <Header 
        onImportCurl={handleImportCurl}
        onClearHistory={handleClearHistory}
        onResetRequest={handleResetRequest}
      />

      <div style={{ display: 'flex', gap: '1rem', flex: 1, height: 'calc(100vh - 120px)' }}>
        <Sidebar
          history={history}
          collections={collections}
          onSelectRequest={handleSelectRequest}
          onDeleteHistory={handleDeleteHistoryItem}
          onDeleteCollection={handleDeleteCollection}
          onSaveToCollection={handleSaveToCollection}
          onClearHistory={handleClearHistory}
        />

        <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <RequestBar
            method={method}
            setMethod={setMethod}
            url={url}
            setUrl={setUrl}
            onSend={handleSendRequest}
            onSave={() => handleSaveToCollection(null)}
            loading={loading}
          />

          <div className="card-panel" style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '1rem', overflow: 'hidden' }}>
            {/* Request Details Tabs */}
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', marginBottom: '1rem', gap: '0.5rem' }}>
              <button
                className="btn"
                style={{
                  borderBottom: activeTab === 'params' ? '2px solid var(--accent-indigo)' : '2px solid transparent',
                  borderRadius: 0,
                  color: activeTab === 'params' ? 'var(--text-primary)' : 'var(--text-secondary)'
                }}
                onClick={() => setActiveTab('params')}
              >
                Params ({queryParams.length})
              </button>
              <button
                className="btn"
                style={{
                  borderBottom: activeTab === 'headers' ? '2px solid var(--accent-indigo)' : '2px solid transparent',
                  borderRadius: 0,
                  color: activeTab === 'headers' ? 'var(--text-primary)' : 'var(--text-secondary)'
                }}
                onClick={() => setActiveTab('headers')}
              >
                Headers ({headers.length})
              </button>
              <button
                className="btn"
                style={{
                  borderBottom: activeTab === 'body' ? '2px solid var(--accent-indigo)' : '2px solid transparent',
                  borderRadius: 0,
                  color: activeTab === 'body' ? 'var(--accent-indigo)' : 'var(--text-secondary)'
                }}
                onClick={() => setActiveTab('body')}
              >
                Body ({bodyType.toUpperCase()})
              </button>
            </div>

            {/* Tab Contents */}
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
        </main>
      </div>
    </div>
  );
}

export default App;
