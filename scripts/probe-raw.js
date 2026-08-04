const net = require('net');
const sock = net.connect(80, 'frontend');
sock.on('connect', () => {
  sock.write('GET /api/health HTTP/1.1\r\nHost: frontend\r\nConnection: close\r\n\r\n');
});
let data = Buffer.alloc(0);
sock.on('data', d => { data = Buffer.concat([data, d]); });
sock.on('close', () => {
  console.log('--- raw bytes (hex for control chars) ---');
  for (let i = 0; i < data.length && i < 800; i++) {
    const b = data[i];
    if (b < 0x20 || b === 0x7f) process.stdout.write(`\\x${b.toString(16).padStart(2,'0')}`);
    else process.stdout.write(String.fromCharCode(b));
  }
  console.log('\n--- end ---');
});