require('http').get('http://frontend/', r => {
  console.log(JSON.stringify(r.headers, null, 2));
  process.exit(0);
});