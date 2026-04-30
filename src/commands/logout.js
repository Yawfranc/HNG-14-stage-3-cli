const ora = require('ora');
const CredentialsManager = require('../services/credentials');
const ApiClient = require('../services/api');
const { formatSuccess, formatError, formatWarning } = require('../utils/format');

async function logout() {
  try {
    const credentials = CredentialsManager.loadRaw();

    if (!credentials) {
      console.log(formatWarning('Not logged in'));
      return;
    }

    const spinner = ora('Logging out...').start();
    const apiClient = new ApiClient();

    if (credentials.access_token) {
      apiClient.setAccessToken(credentials.access_token);
    }

    try {
      if (credentials.refresh_token) {
        await apiClient.logout(credentials.refresh_token);
      }
    } catch (error) {
      // Even if the API call fails, still clear local credentials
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
