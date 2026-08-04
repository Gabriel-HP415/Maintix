const http = require('http');
function check(url) {
  return new Promise((resolve, reject) => {
    http.get(url, r => {
      let d = '';
      r.on('data', c => d += c);
      r.on('end', () => resolve({ status: r.statusCode, type: r.headers['content-type'], body: d, headers: r.headers }));
    }).on('error', reject);
  });
}
(async () => {
  for (const path of ['/api/health', '/', '/v3/api-docs', '/swagger-ui/index.html', '/api/auth/login']) {
    try {
      const r = await check('http://frontend' + path);
      console.log(`GET ${path}: ${r.status} | ${r.body.slice(0, 80).replace(/\n/g, '\\n')}`);
    } catch (e) {
      console.log(`GET ${path}: ERR ${e.message}`);
    }
  }
})();