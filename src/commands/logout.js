const ora = require('ora');
const CredentialsManager = require('../services/credentials');
const ApiClient = require('../services/api');
const { formatSuccess, formatError, formatWarning } = require('../utils/format');

async function logout() {
  try {
    const credentials = CredentialsManager.load();
    
    if (!credentials) {
      console.log(formatWarning('Not logged in'));
      return;
    }

    const spinner = ora('Logging out...').start();
    const apiClient = new ApiClient();
    apiClient.setAccessToken(credentials.access_token);

    try {
      await apiClient.logout(credentials.refresh_token);
    } catch (error) {
      // Even if the API call fails, we should still clear local credentials
      spinner.warn('Could not revoke token on server, but clearing local credentials');
    }

    CredentialsManager.clear();
    spinner.succeed(formatSuccess('Logged out successfully'));
  } catch (error) {
    console.error(formatError(error.message));
    process.exit(1);
  }
}

module.exports = logout;
