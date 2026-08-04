const http = require('http');
http.get('http://localhost:5173/', r => {
  console.log('CSP:', r.headers['content-security-policy']);
  console.log('X-Frame-Options:', r.headers['x-frame-options']);
  console.log('X-Content-Type-Options:', r.headers['x-content-type-options']);
});