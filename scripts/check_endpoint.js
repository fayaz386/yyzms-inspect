const http = require('http');

// Simple check to see if POST /inspections returns 404 or 401 (auth required)
// If 404 -> Endpoint missing (Old server code)
// If 401 -> Endpoint exists (New server code, just need auth)
// If 500 -> Endpoint exists but crashed

const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/inspections',
    method: 'POST',
};

const req = http.request(options, (res) => {
    console.log(`STATUS: ${res.statusCode}`);
});

req.on('error', (e) => {
    console.error(`problem with request: ${e.message}`);
});

req.end();
