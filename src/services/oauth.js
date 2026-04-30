const http = require('http');
const url = require('url');
const crypto = require('crypto');
const chalk = require('chalk');

class OAuthHandler {
  /**
   * Generate PKCE code_verifier and code_challenge (S256).
   */
  static generatePKCE() {
    const codeVerifier = crypto.randomBytes(32)
      .toString('base64url')
      .slice(0, 64);

    const hash = crypto.createHash('sha256').update(codeVerifier).digest();
    const codeChallenge = hash
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    return { codeVerifier, codeChallenge };
  }

  /**
   * Start a temporary local HTTP server to capture the OAuth callback.
   * Returns a promise that resolves with { code } when the redirect arrives.
   */
  static startCallbackServer(port = 8080) {
    return new Promise((resolve, reject) => {
      const server = http.createServer((req, res) => {
        const parsedUrl = url.parse(req.url, true);

        if (parsedUrl.pathname === '/callback') {
          const { code } = parsedUrl.query;

          // Optional debug: print the incoming callback query to help diagnose PKCE/session issues.
          // Enable by setting INSIGHTA_DEBUG=1 or passing --debug on the CLI process.
          const debug = process.env.INSIGHTA_DEBUG === '1' || process.argv.includes('--debug');
          if (debug) {
            try {
              console.log('\n[insighta debug] Received OAuth callback:');
              console.log('  path:', parsedUrl.pathname);
              console.log('  query:', JSON.stringify(parsedUrl.query, null, 2));
            } catch (e) {
              // ignore logging failures
            }
          }

          if (!code) {
            res.writeHead(400, { 'Content-Type': 'text/html' });
            res.end(
              '<html><body style="font-family:sans-serif;text-align:center;padding:3rem">' +
              '<h1 style="color:#f87171">❌ Login Failed</h1>' +
              '<p>Missing authorization code. Please try again.</p></body></html>'
            );
            server.close();
            reject(new Error('Missing authorization code'));
            return;
          }

          res.writeHead(200, { 'Content-Type': 'text/html' });
          res.end(
            '<html><body style="font-family:sans-serif;text-align:center;padding:3rem;background:#0a0e1a;color:#f1f5f9">' +
            '<h1 style="color:#34d399">✓ Login Successful!</h1>' +
            '<p style="color:#94a3b8">You can close this window and return to your terminal.</p></body></html>'
          );

          server.close();
          resolve({ code });
        } else {
          res.writeHead(404);
          res.end('Not Found');
        }
      });

      server.listen(port, () => {
        console.log(chalk.gray(`  Callback server listening on http://localhost:${port}`));
      });

      server.on('error', (error) => {
        if (error.code === 'EADDRINUSE') {
          reject(new Error(`Port ${port} is already in use. Close the other process or try again.`));
        } else {
          reject(error);
        }
      });

      // 5-minute timeout
      setTimeout(() => {
        server.close();
        reject(new Error('OAuth callback timeout (5 minutes). Please try again.'));
      }, 300000);
    });
  }
}

module.exports = OAuthHandler;
