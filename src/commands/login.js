const open = require('open');
const ora = require('ora');
const CredentialsManager = require('../services/credentials');
const ApiClient = require('../services/api');
const OAuthHandler = require('../services/oauth');
const { formatSuccess, formatError, formatWarning } = require('../utils/format');

async function login() {
  try {
    // Check if already logged in
    const existing = CredentialsManager.load();
    if (existing && existing.access_token) {
      console.log(formatWarning('Already logged in as @' + (existing.user?.username || 'unknown')));
      console.log('Run "insighta logout" to log out first.');
      return;
    }

    const spinner = ora('Starting login process...').start();
    const apiClient = new ApiClient();

    // Generate PKCE credentials
    spinner.text = 'Generating PKCE credentials...';
    const { codeVerifier, codeChallenge } = OAuthHandler.generatePKCE();

    // Start callback server on port 8080
    spinner.text = 'Starting callback server...';
    const callbackPromise = OAuthHandler.startCallbackServer(8080);

    // Build the GitHub OAuth URL with PKCE
    const authUrl = apiClient.getGithubAuthUrl('http://localhost:8080/callback', codeChallenge);

    // Open browser (also print the URL so the user can open it manually in the same browser/profile)
    spinner.text = 'Opening GitHub login in your browser...';
    console.log('\nIf your browser did not open or you have multiple profiles, open this URL in the browser where you want to complete authentication:\n');
    console.log(authUrl + '\n');

    const noOpen = process.env.INSIGHTA_NO_OPEN === '1' || process.argv.includes('--no-open');
    const debug = process.env.INSIGHTA_DEBUG === '1' || process.argv.includes('--debug');

    if (noOpen) {
      spinner.info('Not opening the browser automatically (INSIGHTA_NO_OPEN or --no-open). Open the URL above in your browser to continue.');
    } else {
      try {
        await open(authUrl);
      } catch (err) {
        // If open fails (some environments), fall back to instructing the user to open the URL manually
        spinner.warn('Failed to automatically open the browser. Please open the URL above manually.');
      }
    }
    if (debug) {
      console.log('[insighta debug] Callback server will wait for the redirect on http://localhost:8080/callback');
    }
    spinner.text = 'Waiting for GitHub authentication (check your browser)...';

    // Wait for the callback
    const { code } = await callbackPromise;

    // Exchange authorization code + code_verifier for tokens
    spinner.text = 'Exchanging authorization code for tokens...';
    const response = await apiClient.exchangeToken(code, codeVerifier);

    if (response.status !== 'success') {
      spinner.fail('Authentication failed');
      console.log(formatError(response.message || 'Unknown error'));
      return;
    }

    // Save credentials
    CredentialsManager.save({
      access_token: response.access_token,
      refresh_token: response.refresh_token,
      user: response.user,
      access_token_expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      refresh_token_expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    });

    spinner.succeed(formatSuccess('Logged in as @' + response.user.username));
    console.log(`\n  User ID: ${response.user.id}`);
    console.log(`  Email:   ${response.user.email}`);
    console.log(`  Role:    ${response.user.role}\n`);
  } catch (error) {
    console.error(formatError(error.message));
    process.exit(1);
  }
}

module.exports = login;
