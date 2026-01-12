const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;

const mimeTypes = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml'
};

const server = http.createServer((req, res) => {
    // Handle routing
    let filePath;

    // Route mapping
    const routes = {
        '/': '/index.html',
        '/home': '/home.html',
        '/features': '/features.html',
        '/login': '/login.html',
        '/dashboard': '/dashboard.html'
    };

    // Check if the URL is a route (without extension)
    if (routes[req.url]) {
        filePath = path.join(__dirname, routes[req.url]);
    } else {
        filePath = req.url === '/' ? '/index.html' : req.url;
        filePath = path.join(__dirname, filePath);
    }

    const ext = path.extname(filePath);
    const contentType = mimeTypes[ext] || 'text/plain';

    fs.readFile(filePath, (err, content) => {
        if (err) {
            if (err.code === 'ENOENT') {
                res.writeHead(404, { 'Content-Type': 'text/html' });
                res.end('<h1>404 - Page Not Found</h1>');
            } else {
                res.writeHead(500);
                res.end(`Server Error: ${err.code}`);
            }
        } else {
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content, 'utf-8');
        }
    });
});

server.listen(PORT, () => {
    console.log('╔════════════════════════════════════════════════════════╗');
    console.log('║           Sample Test Application Server              ║');
    console.log('╚════════════════════════════════════════════════════════╝');
    console.log('');
    console.log(`✓ Server running at http://localhost:${PORT}`);
    console.log('');
    console.log('Test Credentials:');
    console.log('  Username: admin      | Password: password123');
    console.log('  Username: testuser   | Password: test123');
    console.log('');
    console.log('Press Ctrl+C to stop the server');
    console.log('');
});
