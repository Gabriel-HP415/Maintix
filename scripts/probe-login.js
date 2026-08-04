const http = require('http');
const data = JSON.stringify({ email: 'admin@maintix.io', password: 'Admin@123' });
const req = http.request({
  hostname: 'backend',
  port: 8080,
  path: '/api/auth/login',
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Content-Length': data.length }
}, r => {
  let d = '';
  r.on('data', c => d += c);
  r.on('end', () => console.log(`HTTP ${r.statusCode}\n${d}`));
});
req.write(data);
req.end();