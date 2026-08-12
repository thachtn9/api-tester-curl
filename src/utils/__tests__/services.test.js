import assert from 'node:assert/strict';
import http from 'node:http';
import { parseCurl } from '../curlParser.js';
import { generateCurl } from '../curlGenerator.js';
import { getHistory, saveHistory, clearHistory, getCollections, saveCollection, deleteCollection } from '../../services/storageService.js';
import { sendHttpRequest } from '../../services/apiService.js';

// Polyfill localStorage for node environment test
if (typeof globalThis.localStorage === 'undefined') {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (key) => store.get(key) || null,
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear()
  };
}

async function runTests() {
  console.log('=== RUNNING UTILITY & SERVICE TESTS ===');

  // Test 1: parseCurl basic GET
  console.log('\n[1] Testing parseCurl (GET)...');
  const parsedGet = parseCurl("curl 'https://jsonplaceholder.typicode.com/todos/1'");
  assert.equal(parsedGet.method, 'GET');
  assert.equal(parsedGet.url, 'https://jsonplaceholder.typicode.com/todos/1');
  assert.equal(parsedGet.headers.length, 0);

  // Test 2: parseCurl POST with headers and data
  console.log('[2] Testing parseCurl (POST with headers and body)...');
  const curlPostStr = `curl -X POST "https://api.example.com/items" \\
    -H "Content-Type: application/json" \\
    -H "Authorization: Bearer token123" \\
    --data-raw '{"name":"item1"}'`;
  const parsedPost = parseCurl(curlPostStr);
  assert.equal(parsedPost.method, 'POST');
  assert.equal(parsedPost.url, 'https://api.example.com/items');
  assert.equal(parsedPost.headers.length, 2);
  assert.equal(parsedPost.headers[0].key, 'Content-Type');
  assert.equal(parsedPost.headers[0].value, 'application/json');
  assert.equal(parsedPost.headers[1].key, 'Authorization');
  assert.equal(parsedPost.headers[1].value, 'Bearer token123');
  assert.equal(parsedPost.body, '{"name":"item1"}');

  // Test 3: parseCurl implicit POST when data flag is provided
  console.log('[3] Testing parseCurl (Implicit POST with -d)...');
  const implicitPost = parseCurl("curl https://httpbin.org/post -d 'param1=val1'");
  assert.equal(implicitPost.method, 'POST');
  assert.equal(implicitPost.body, 'param1=val1');

  // Test 4: generateCurl
  console.log('\n[4] Testing generateCurl...');
  const reqObj = {
    method: 'POST',
    url: 'https://api.example.com/v1/resource',
    headers: [
      { key: 'Content-Type', value: 'application/json', enabled: true },
      { key: 'X-Custom-Header', value: 'test-val', enabled: true },
      { key: 'Disabled-Header', value: 'foo', enabled: false }
    ],
    body: '{"foo":"bar"}'
  };
  const generatedCurlStr = generateCurl(reqObj);
  assert.ok(generatedCurlStr.includes('-X POST'));
  assert.ok(generatedCurlStr.includes('"https://api.example.com/v1/resource"'));
  assert.ok(generatedCurlStr.includes('-H "Content-Type: application/json"'));
  assert.ok(generatedCurlStr.includes('-H "X-Custom-Header: test-val"'));
  assert.ok(!generatedCurlStr.includes('Disabled-Header'));
  assert.ok(generatedCurlStr.includes("-d '{\"foo\":\"bar\"}'"));

  // Test 5: storageService
  console.log('\n[5] Testing storageService...');
  clearHistory();
  assert.deepEqual(getHistory(), []);
  
  saveHistory({ method: 'GET', url: 'https://example.com' });
  const history = getHistory();
  assert.equal(history.length, 1);
  assert.equal(history[0].method, 'GET');
  assert.equal(history[0].url, 'https://example.com');
  
  clearHistory();
  assert.deepEqual(getHistory(), []);

  const collections1 = getCollections();
  assert.deepEqual(collections1, []);
  
  saveCollection({ id: 'c1', name: 'Test Collection', requests: [] });
  assert.equal(getCollections().length, 1);
  assert.equal(getCollections()[0].name, 'Test Collection');

  // Update collection
  saveCollection({ id: 'c1', name: 'Updated Collection', requests: [{ name: 'req1' }] });
  assert.equal(getCollections().length, 1);
  assert.equal(getCollections()[0].name, 'Updated Collection');
  assert.equal(getCollections()[0].requests.length, 1);

  deleteCollection('c1');
  assert.equal(getCollections().length, 0);

  // Test 6: apiService with local HTTP server
  console.log('\n[6] Testing sendHttpRequest against local server...');
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      res.writeHead(200, {
        'Content-Type': 'application/json',
        'X-Server-Response': 'ok'
      });
      res.end(JSON.stringify({ status: 'success', receivedMethod: req.method, receivedBody: body }));
    });
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const localUrl = `http://127.0.0.1:${port}/test`;

  try {
    const apiRes = await sendHttpRequest({
      method: 'POST',
      url: localUrl,
      headers: [{ key: 'Content-Type', value: 'application/json', enabled: true }],
      body: '{"ping":"pong"}'
    });

    console.log('API Response:', apiRes);
    assert.equal(apiRes.ok, true);
    assert.equal(apiRes.status, 200);
    assert.equal(apiRes.headers['x-server-response'], 'ok');
    assert.equal(apiRes.data.status, 'success');
    assert.equal(apiRes.data.receivedMethod, 'POST');
    assert.equal(apiRes.data.receivedBody, '{"ping":"pong"}');
    assert.ok(apiRes.timeMs >= 0);
    assert.ok(apiRes.sizeKb > 0);
  } finally {
    server.close();
  }

  console.log('\n✅ ALL TESTS PASSED SUCCESSFULLY!');
}

runTests().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
