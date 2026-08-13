import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { DatabaseSync } from 'node:sqlite'
import fs from 'node:fs'
import path from 'node:path'

// Custom Host mapping for internal FPT domains
const HOST_MAPPINGS = {
  'ihubapi-stag.fpt.net': '172.24.107.200',
  'ihubapi-dev.fpt.net': '172.24.107.200'
}

// SQLite database initialization
const dbDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}
const dbPath = path.join(dbDir, 'api_tester.db');
const db = new DatabaseSync(dbPath);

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

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'sqlite-db-middleware',
      configureServer(server) {
        server.middlewares.use('/_db', async (req, res) => {
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
          res.setHeader('Access-Control-Allow-Headers', '*');

          if (req.method === 'OPTIONS') {
            res.statusCode = 200;
            res.end();
            return;
          }

          const reqUrl = new URL(req.url, 'http://localhost');
          const pathname = reqUrl.pathname;

          try {
            // GET /_db/data
            if (req.method === 'GET' && (pathname === '/data' || pathname === '' || pathname === '/')) {
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(getFullCollectionsData()));
              return;
            }

            // Read JSON body for POST
            let bodyObj = {};
            if (req.method === 'POST') {
              const buffers = [];
              for await (const chunk of req) buffers.push(chunk);
              const raw = Buffer.concat(buffers).toString('utf-8');
              try { bodyObj = JSON.parse(raw); } catch {}
            }

            // POST /_db/requests
            if (req.method === 'POST' && pathname === '/requests') {
              const targetId = bodyObj.id || Date.now().toString() + '_' + Math.random().toString(36).substring(2, 7);
              const targetUrl = (bodyObj.url || '').trim();
              const method = (bodyObj.method || 'GET').toUpperCase();
              const now = new Date().toISOString();

              let domain = 'Other';
              try {
                const rawUrl = /^https?:\/\//i.test(targetUrl) ? targetUrl : 'http://' + targetUrl;
                const parsed = new URL(rawUrl);
                domain = parsed.host || parsed.hostname || 'Other';
              } catch {}

              // Ensure default collection exists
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

              const reqName = (bodyObj.name || '').trim();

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

            // DELETE /_db/requests?id=xxx
            if (req.method === 'DELETE' && pathname === '/requests') {
              const id = reqUrl.searchParams.get('id');
              if (id) {
                db.prepare('DELETE FROM requests WHERE id = ?').run(id);
              }
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(getFullCollectionsData()));
              return;
            }

            // DELETE /_db/domain-groups?domain=xxx
            if (req.method === 'DELETE' && pathname === '/domain-groups') {
              const domain = reqUrl.searchParams.get('domain');
              if (domain) {
                db.prepare('DELETE FROM requests WHERE domain = ?').run(domain);
              }
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(getFullCollectionsData()));
              return;
            }

            // POST /_db/tokens
            if (req.method === 'POST' && pathname === '/tokens') {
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

            // DELETE /_db/tokens?domain=xxx
            if (req.method === 'DELETE' && pathname === '/tokens') {
              const domain = reqUrl.searchParams.get('domain');
              if (domain) {
                db.prepare('DELETE FROM tokens WHERE domain = ?').run(domain);
              }
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(getFullCollectionsData()));
              return;
            }

            res.statusCode = 404;
            res.end();
          } catch (err) {
            res.statusCode = 500;
            res.end(JSON.stringify({ error: err.message }));
          }
        });
      }
    },
    {
      name: 'cors-proxy-middleware',
      configureServer(server) {
        server.middlewares.use('/_proxy', async (req, res) => {
          if (req.method === 'OPTIONS') {
            res.setHeader('Access-Control-Allow-Origin', '*')
            res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, HEAD, OPTIONS')
            res.setHeader('Access-Control-Allow-Headers', '*')
            res.end()
            return
          }

          try {
            const reqUrl = new URL(req.url, 'http://localhost')
            let targetUrlStr = reqUrl.searchParams.get('url')

            if (!targetUrlStr) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Missing target URL parameter' }))
              return
            }

            const parsedTarget = new URL(targetUrlStr)
            const originalHost = parsedTarget.hostname

            // Check if domain requires custom IP override
            if (HOST_MAPPINGS[originalHost]) {
              parsedTarget.hostname = HOST_MAPPINGS[originalHost]
              targetUrlStr = parsedTarget.toString()
            }

            let bodyData = null
            if (req.method !== 'GET' && req.method !== 'HEAD') {
              const buffers = []
              for await (const chunk of req) {
                buffers.push(chunk)
              }
              bodyData = Buffer.concat(buffers)
            }

            const forwardHeaders = {}
            for (const [key, val] of Object.entries(req.headers)) {
              const lowerKey = key.toLowerCase()
              if (!['host', 'connection', 'content-length', 'sec-fetch-dest', 'sec-fetch-mode', 'sec-fetch-site', 'referer', 'origin'].includes(lowerKey)) {
                forwardHeaders[key] = val
              }
            }

            // Always forward the original Host header for routing
            forwardHeaders['host'] = originalHost

            const fetchOptions = {
              method: req.method,
              headers: forwardHeaders
            }
            if (bodyData && bodyData.length > 0) {
              fetchOptions.body = bodyData
            }

            const response = await fetch(targetUrlStr, fetchOptions)
            const arrayBuffer = await response.arrayBuffer()

            res.statusCode = response.status
            res.setHeader('Access-Control-Allow-Origin', '*')
            res.setHeader('Access-Control-Allow-Headers', '*')

            response.headers.forEach((val, key) => {
              const lowerKey = key.toLowerCase()
              if (!['content-encoding', 'content-length', 'transfer-encoding'].includes(lowerKey)) {
                try {
                  res.setHeader(key, val)
                } catch {
                  // Ignore invalid header set errors
                }
              }
            })

            res.end(Buffer.from(arrayBuffer))
          } catch (err) {
            res.statusCode = 502
            res.setHeader('Access-Control-Allow-Origin', '*')
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: err.message || 'Proxy request failed' }))
          }
        })
      }
    }
  ]
})

