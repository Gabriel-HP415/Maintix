const http = require('http');
function req(method, host, port, path, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const headers = { 'Content-Type': 'application/json' };
    if (data) headers['Content-Length'] = Buffer.byteLength(data);
    const r = http.request({ host, port, path, method, headers }, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => resolve({ status: res.statusCode, body: d, headers: res.headers }));
    });
    r.on('error', reject);
    if (data) r.write(data);
    r.end();
  });
}
(async () => {
  let pass = 0, fail = 0;
  function check(name, ok, detail) {
    console.log(`${ok ? '✅' : '❌'} ${name} ${detail || ''}`);
    ok ? pass++ : fail++;
  }

  // 1. Frontend SPA
  let r = await req('GET', 'frontend', 80, '/');
  check('Frontend SPA (nginx)', r.status === 200, `→ ${r.status}`);
  check('SPA serves HTML', r.body.includes('<!doctype html>'));

  // 2. Backend health (direct)
  r = await req('GET', 'backend', 8080, '/api/health');
  check('Backend /api/health direct', r.status === 200, `→ ${r.status}`);
  const j = JSON.parse(r.body);
  check('Backend profile=prod', j.profile === 'prod');
  check('Backend status=UP', j.status === 'UP');

  // 3. Backend root
  r = await req('GET', 'backend', 8080, '/');
  check('Backend root', r.status === 200);

  // 4. Proxy: nginx → backend
  r = await req('GET', 'frontend', 80, '/api/health');
  check('Frontend proxies /api/*', r.status === 200, `→ ${r.status}`);
  check('Proxy returns JSON', r.body.startsWith('{'));

  // 5. Swagger JSON via proxy
  r = await req('GET', 'frontend', 80, '/v3/api-docs');
  check('Swagger JSON via proxy', r.status === 200);
  check('Swagger has paths', JSON.parse(r.body).paths && Object.keys(JSON.parse(r.body).paths).length > 5, `(${Object.keys(JSON.parse(r.body).paths || {}).length} paths)`);

  // 6. Swagger UI via proxy
  r = await req('GET', 'frontend', 80, '/swagger-ui/index.html');
  check('Swagger UI HTML', r.status === 200 && r.body.includes('Swagger UI'));

  // 7. Security headers (case-insensitive lookup)
  r = await req('GET', 'frontend', 80, '/');
  const H = r.headers;
  const has = (n) => Object.keys(H).some(k => k.toLowerCase() === n);
  check('X-Frame-Options DENY', H['x-frame-options'] === 'DENY' || H['X-Frame-Options'] === 'DENY');
  check('X-Content-Type-Options nosniff', H['x-content-type-options'] === 'nosniff' || H['X-Content-Type-Options'] === 'nosniff');
  check('CSP present', has('content-security-policy'));
  check('Referrer-Policy', (H['referrer-policy'] || H['Referrer-Policy']) === 'strict-origin-when-cross-origin');

  // 8. SPA HTML cache headers
  check('SPA HTML no-cache', /no-cache/.test(r.headers['cache-control'] || ''));

  // 9. Static asset long-cache
  r = await req('GET', 'frontend', 80, '/');
  // check via the html — find a hashed asset path
  const match = r.body.match(/\/assets\/[A-Za-z0-9_\-]+\.js/);
  if (match) {
    r = await req('GET', 'frontend', 80, match[0]);
    check('Static asset long-cache', /max-age=31536000/.test(r.headers['cache-control'] || ''), `(${match[0]})`);
  } else {
    check('Static asset long-cache', false, 'no asset path in HTML');
  }

  // 10. Health endpoint via backend root proxy
  r = await req('GET', 'frontend', 80, '/actuator/health');
  check('Actuator health via proxy', r.status === 200 || r.status === 503, `→ ${r.status}`);

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail > 0 ? 1 : 0);
})();