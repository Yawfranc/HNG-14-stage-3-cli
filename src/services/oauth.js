const http = require('http');
const url = require('url');
const chalk = require('chalk');

class OAuthHandler {
  static async startCallbackServer(port = 3000) {
    return new Promise((resolve, reject) => {
      const server = http.createServer((req, res) => {
        const parsedUrl = url.parse(req.url, true);

        if (parsedUrl.pathname === '/callback') {
          const { code, state } = parsedUrl.query;

          if (!code || !state) {
            res.writeHead(400, { 'Content-Type': 'text/html' });
            res.end(
              '<h1>Error: Missing authorization code or state</h1><p>Please try logging in again.</p>'
            );
            reject(new Error('Missing code or state parameter'));
            return;
          }

          res.writeHead(200, { 'Content-Type': 'text/html' });
          res.end(
            `<h1>✓ Login successful!</h1><p>You can close this window and return to your terminal.</p>`
          );

          server.close();
          resolve({ code, state });
        } else {
          res.writeHead(404);
          res.end('Not Found');
        }
      });

      server.listen(port, () => {
        console.log(chalk.gray(`Callback server listening on http://localhost:${port}`));
      });

      server.on('error', (error) => {
        reject(error);
      });

      setTimeout(() => {
        server.close();
        reject(new Error('OAuth callback timeout - please try again'));
      }, 300000); // 5 minute timeout
    });
  }
}

module.exports = OAuthHandler;
