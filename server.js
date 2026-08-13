import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';

// 1. Initialize SQLite Database
const dbDir = path.resolve(__dirname, 'data');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}
const dbPath = path.join(dbDir, 'api_tester.db');
const db = new DatabaseSync(dbPath);

// Initialize DB Tables
db.exec(`
  CREATE TABLE IF NOT EXISTS collections (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS requests (
    id TEXT PRIMARY KEY,
    collection_id TEXT,
    domain TEXT NOT NULL,
    method TEXT NOT NULL,
    url TEXT NOT NULL,
    name TEXT,
    headers TEXT,
    params TEXT,
    body TEXT,
    body_type TEXT,
    last_response TEXT,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS tokens (
    domain TEXT PRIMARY KEY,
    token TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`);

try { db.exec('ALTER TABLE requests ADD COLUMN name TEXT'); } catch {}

function getFullCollectionsData() {
  const collRows = db.prepare('SELECT * FROM collections ORDER BY updated_at ASC').all();
  const reqRows = db.prepare('SELECT * FROM requests ORDER BY updated_at DESC').all();
  const tokenRows = db.prepare('SELECT * FROM tokens').all();

  const tokenMap = {};
  tokenRows.forEach(t => { tokenMap[t.domain] = t.token; });

  const requestsByColl = {};
  reqRows.forEach(r => {
    const collId = r.collection_id || 'default_coll';
    if (!requestsByColl[collId]) requestsByColl[collId] = [];
    let parsedHeaders = [];
    let parsedParams = [];
    let parsedLastResponse = null;
    try { parsedHeaders = JSON.parse(r.headers || '[]'); } catch {}
    try { parsedParams = JSON.parse(r.params || '[]'); } catch {}
    try { parsedLastResponse = JSON.parse(r.last_response || 'null'); } catch {}

    requestsByColl[collId].push({
      id: r.id,
      name: r.name || '',
      method: r.method,
      url: r.url,
      headers: parsedHeaders,
      params: parsedParams,
      body: r.body || '',
      bodyType: r.body_type || 'json',
      lastResponse: parsedLastResponse,
      updatedAt: r.updated_at
    });
  });

  let collections = collRows.map(c => ({
    id: c.id,
    name: c.name,
    updatedAt: c.updated_at,
    requests: requestsByColl[c.id] || []
  }));

  if (collections.length === 0 && reqRows.length > 0) {
    collections = [{
      id: 'default_coll',
      name: 'API Collection',
      updatedAt: new Date().toISOString(),
      requests: reqRows.map(r => ({
        id: r.id,
        name: r.name || '',
        method: r.method,
        url: r.url,
        headers: JSON.parse(r.headers || '[]'),
        params: JSON.parse(r.params || '[]'),
        body: r.body || '',
        bodyType: r.body_type || 'json',
        lastResponse: JSON.parse(r.last_response || 'null'),
        updatedAt: r.updated_at
      }))
    }];
  }

  return { collections, collectionTokens: tokenMap };
}

// 2. MIME Types Helper
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

// 3. Create HTTP Server
const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');

  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    res.end();
    return;
  }

  const reqUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = reqUrl.pathname;

  // Handle SQLite DB endpoints /_db/*
  if (pathname.startsWith('/_db')) {
    const dbPathname = pathname.replace('/_db', '');
    try {
      if (req.method === 'GET' && (dbPathname === '/data' || dbPathname === '' || dbPathname === '/')) {
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(getFullCollectionsData()));
        return;
      }

      let bodyObj = {};
      if (req.method === 'POST') {
        const buffers = [];
        for await (const chunk of req) buffers.push(chunk);
        const raw = Buffer.concat(buffers).toString('utf-8');
        try { bodyObj = JSON.parse(raw); } catch {}
      }

      if (req.method === 'POST' && dbPathname === '/requests') {
        const targetId = bodyObj.id || Date.now().toString() + '_' + Math.random().toString(36).substring(2, 7);
        const targetUrl = (bodyObj.url || '').trim();
        const method = (bodyObj.method || 'GET').toUpperCase();
        const reqName = (bodyObj.name || '').trim();
        const now = new Date().toISOString();

        let domain = 'Other';
        try {
          const rawUrl = /^https?:\/\//i.test(targetUrl) ? targetUrl : 'http://' + targetUrl;
          const parsed = new URL(rawUrl);
          domain = parsed.host || parsed.hostname || 'Other';
        } catch {}

        const existingColl = db.prepare('SELECT id FROM collections LIMIT 1').get();
        let collId = 'default_coll';
        if (!existingColl) {
          db.prepare('INSERT INTO collections (id, name, updated_at) VALUES (?, ?, ?)').run('default_coll', 'API Collection', now);
        } else {
          collId = existingColl.id;
        }

        const headersJson = JSON.stringify(bodyObj.headers || []);
        const paramsJson = JSON.stringify(bodyObj.params || []);
        const lastResponseJson = JSON.stringify(bodyObj.lastResponse || null);

        db.prepare(`
          INSERT INTO requests (id, collection_id, domain, method, url, name, headers, params, body, body_type, last_response, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            method = excluded.method,
            url = excluded.url,
            name = excluded.name,
            headers = excluded.headers,
            params = excluded.params,
            body = excluded.body,
            body_type = excluded.body_type,
            last_response = excluded.last_response,
            updated_at = excluded.updated_at
        `).run(targetId, collId, domain, method, targetUrl, reqName, headersJson, paramsJson, bodyObj.body || '', bodyObj.bodyType || 'json', lastResponseJson, now);

        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(getFullCollectionsData()));
        return;
      }

      if (req.method === 'DELETE' && dbPathname === '/requests') {
        const id = reqUrl.searchParams.get('id');
        if (id) db.prepare('DELETE FROM requests WHERE id = ?').run(id);
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(getFullCollectionsData()));
        return;
      }

      if (req.method === 'DELETE' && dbPathname === '/domain-groups') {
        const domain = reqUrl.searchParams.get('domain');
        if (domain) db.prepare('DELETE FROM requests WHERE domain = ?').run(domain);
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(getFullCollectionsData()));
        return;
      }

      if (req.method === 'POST' && dbPathname === '/tokens') {
        const { domain, token } = bodyObj;
        const now = new Date().toISOString();
        if (domain && token && token.trim()) {
          db.prepare(`
            INSERT INTO tokens (domain, token, updated_at)
            VALUES (?, ?, ?)
            ON CONFLICT(domain) DO UPDATE SET token = excluded.token, updated_at = excluded.updated_at
          `).run(domain, token.trim(), now);
        } else if (domain) {
          db.prepare('DELETE FROM tokens WHERE domain = ?').run(domain);
        }
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(getFullCollectionsData()));
        return;
      }

      if (req.method === 'DELETE' && dbPathname === '/tokens') {
        const domain = reqUrl.searchParams.get('domain');
        if (domain) db.prepare('DELETE FROM tokens WHERE domain = ?').run(domain);
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(getFullCollectionsData()));
        return;
      }

      res.statusCode = 404;
      res.end(JSON.stringify({ error: 'Not Found' }));
    } catch (err) {
      res.statusCode = 500;
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  // Handle CORS Proxy /_proxy/*
  if (pathname.startsWith('/_proxy')) {
    try {
      const targetUrlStr = reqUrl.searchParams.get('url');
      if (!targetUrlStr) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: 'Missing url parameter' }));
        return;
      }

      let bodyData = '';
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        const buffers = [];
        for await (const chunk of req) buffers.push(chunk);
        bodyData = Buffer.concat(buffers).toString('utf-8');
      }

      const proxyHeaders = {};
      Object.keys(req.headers).forEach(k => {
        if (!['host', 'connection', 'content-length', 'accept-encoding'].includes(k.toLowerCase())) {
          proxyHeaders[k] = req.headers[k];
        }
      });

      // Special host mapping for FPT domains
      let targetUrl = targetUrlStr;
      if (targetUrlStr.includes('ihubapi-stag.fpt.net') || targetUrlStr.includes('ihubapi-dev.fpt.net')) {
        targetUrl = targetUrlStr.replace(/(ihubapi-stag|ihubapi-dev)\.fpt\.net/, '172.24.107.200');
        if (targetUrlStr.includes('ihubapi-stag.fpt.net')) proxyHeaders['Host'] = 'ihubapi-stag.fpt.net';
        if (targetUrlStr.includes('ihubapi-dev.fpt.net')) proxyHeaders['Host'] = 'ihubapi-dev.fpt.net';
      }

      const fetchOptions = {
        method: req.method,
        headers: proxyHeaders
      };
      if (bodyData && req.method !== 'GET' && req.method !== 'HEAD') {
        fetchOptions.body = bodyData;
      }

      const response = await fetch(targetUrl, fetchOptions);
      const responseData = await response.text();

      res.statusCode = response.status;
      response.headers.forEach((v, k) => {
        if (!['content-encoding', 'transfer-encoding', 'content-length'].includes(k.toLowerCase())) {
          res.setHeader(k, v);
        }
      });
      res.end(responseData);
    } catch (err) {
      res.statusCode = 500;
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  // Serve static files from dist/
  const distDir = path.resolve(__dirname, 'dist');
  let filePath = path.join(distDir, pathname === '/' ? 'index.html' : pathname);

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(distDir, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  try {
    const content = fs.readFileSync(filePath);
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('404 Not Found');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`====================================================`);
  console.log(`🚀 REST API Studio is running live!`);
  console.log(`👉 Access URL: http://localhost:${PORT}`);
  console.log(`👉 Dedicated Domain: http://api-tester.localhost:${PORT}`);
  console.log(`====================================================`);
});
