const http = require('http');
function req(method, port, path, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const headers = { 'Content-Type': 'application/json' };
    if (data) headers['Content-Length'] = Buffer.byteLength(data);
    const r = http.request({ host: 'localhost', port, path, method, headers }, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => resolve({ status: res.statusCode, body: d }));
    });
    r.on('error', reject);
    if (data) r.write(data);
    r.end();
  });
}
(async () => {
  const credentials = [
    { email: 'admin@maintix.io', password: 'Admin@123' },
    { email: 'admin@maintix.io', password: 'admin@123' },
    { email: 'admin@maintix.io', password: 'admin123' },
    { email: 'manager@maintix.io', password: 'Manager@123' },
  ];
  for (const c of credentials) {
    const r = await req('POST', 5173, '/api/auth/login', c);
    console.log(`${c.email} / ${c.password} → HTTP ${r.status}`);
    console.log('  body:', r.body.slice(0, 200));
  }
})();