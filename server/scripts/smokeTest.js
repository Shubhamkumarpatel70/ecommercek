import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../app.js';

const run = async () => {
  process.env.NODE_ENV = 'test';
  const app = createApp();
  const server = http.createServer(app);

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const results = [];
  const check = async (name, fn) => {
    try {
      await fn();
      results.push({ name, ok: true });
      console.log(`  PASS  ${name}`);
    } catch (err) {
      results.push({ name, ok: false, err: err.message });
      console.error(`  FAIL  ${name}: ${err.message}`);
    }
  };

  try {
    console.log(`[SMOKE] Testing API at ${baseUrl}`);

    await check('GET / returns API metadata', async () => {
      const res = await fetch(`${baseUrl}/`);
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.success, true);
      assert.equal(body.data?.apiBase, '/api');
    });

    await check('GET /api/health returns healthy envelope', async () => {
      const res = await fetch(`${baseUrl}/api/health`);
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.success, true);
      assert.equal(body.data?.status, 'ok');
    });

    await check('GET /go/invalid-id safely redirects (302)', async () => {
      const res = await fetch(`${baseUrl}/go/not-an-object-id`, { redirect: 'manual' });
      assert.equal(res.status, 302);
      const loc = res.headers.get('location') || '';
      assert.ok(loc.endsWith('/products'), `Unexpected redirect location: ${loc}`);
    });

    const protectedPaths = [
      '/api/analytics/overview',
      '/api/analytics/clicks',
      '/api/analytics/export',
      '/api/banners/manage',
      '/api/contact',
      '/api/newsletter',
      '/api/settings',
    ];

    for (const path of protectedPaths) {
      await check(`GET ${path} rejects unauthenticated request (401)`, async () => {
        const res = await fetch(`${baseUrl}${path}`);
        assert.equal(res.status, 401);
        const body = await res.json();
        assert.equal(body.success, false);
      });
    }

    await check('POST /api/contact validates required fields (400)', async () => {
      const res = await fetch(`${baseUrl}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'bad-email' }),
      });
      assert.equal(res.status, 400);
      const body = await res.json();
      assert.equal(body.success, false);
    });

    await check('POST /api/newsletter/subscribe validates email (400)', async () => {
      const res = await fetch(`${baseUrl}/api/newsletter/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'not-an-email' }),
      });
      assert.equal(res.status, 400);
      const body = await res.json();
      assert.equal(body.success, false);
    });

    await check('Unknown API route returns 404 envelope', async () => {
      const res = await fetch(`${baseUrl}/api/does-not-exist`);
      assert.equal(res.status, 404);
      const body = await res.json();
      assert.equal(body.success, false);
    });

    await check('GET /api/health/ready returns 503 when DB is disconnected', async () => {
      const res = await fetch(`${baseUrl}/api/health/ready`);
      assert.equal(res.status, 503);
      const body = await res.json();
      assert.equal(body.success, false);
    });

    await check('GET /robots.txt serves crawler directives', async () => {
      const res = await fetch(`${baseUrl}/robots.txt`);
      assert.equal(res.status, 200);
      const text = await res.text();
      assert.ok(text.includes('Sitemap:'), 'robots.txt should reference Sitemap');
    });

    await check('Disallowed CORS origin returns 403 (not 500)', async () => {
      const res = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://evil-example.invalid' },
      });
      assert.equal(res.status, 403);
    });

    await check('POST /api/affiliate-links/sync-all-prices rejects unauthenticated (401)', async () => {
      const res = await fetch(`${baseUrl}/api/affiliate-links/sync-all-prices`, { method: 'POST' });
      assert.equal(res.status, 401);
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`[SMOKE] ${results.length - failed.length}/${results.length} checks passed.`);
  if (failed.length > 0) {
    process.exitCode = 1;
  }
};

run().catch((err) => {
  console.error('[SMOKE ERROR]', err);
  process.exit(1);
});
