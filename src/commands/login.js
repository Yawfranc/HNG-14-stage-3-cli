const open = require('open');
const ora = require('ora');
const CredentialsManager = require('../services/credentials');
const ApiClient = require('../services/api');
const OAuthHandler = require('../services/oauth');
const { formatSuccess, formatError } = require('../utils/format');

async function login() {
  try {
    // Check if already logged in
    const existing = CredentialsManager.load();
    if (existing) {
      console.log(formatWarning('Already logged in as @' + existing.user.username));
      console.log('Run "insighta logout" to log out.');
      return;
    }

    const spinner = ora('Starting login process...').start();
    const apiClient = new ApiClient();

    // Start callback server
    spinner.text = 'Starting callback server...';
    const callbackServer = await OAuthHandler.startCallbackServer(3000);

    // Open GitHub OAuth URL
    spinner.text = 'Opening GitHub login page...';
    const authUrl = await apiClient.getGithubAuthUrl('http://localhost:3000/callback');
    
    await open(authUrl);
    spinner.text = 'Waiting for GitHub authentication...';

    // The Promise resolution happens when callback is received
    const { code, state } = callbackServer;

    spinner.text = 'Exchanging code for tokens...';
    const response = await apiClient.handleCallbackCode(code, state);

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
      access_token_expires_at: new Date(Date.now() + 3 * 60 * 1000).toISOString(), // 3 minutes
      refresh_token_expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString() // 5 minutes
    });

    spinner.succeed(formatSuccess('Logged in as @' + response.user.username));
    console.log(`\nUser ID: ${response.user.id}`);
    console.log(`Email: ${response.user.email}`);
    console.log(`Role: ${response.user.role}`);
  } catch (error) {
    console.error(formatError(error.message));
    process.exit(1);
  }
}

module.exports = login;

const { formatWarning } = require('../utils/format');
