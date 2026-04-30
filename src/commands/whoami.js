const chalk = require('chalk');
const CredentialsManager = require('../services/credentials');
const { formatError, formatInfo } = require('../utils/format');

async function whoami() {
  try {
    const credentials = CredentialsManager.load();

    if (!credentials || !credentials.user) {
      console.log(formatInfo('Not logged in. Run "insighta login" to get started.'));
      return;
    }

    const user = credentials.user;
    console.log(chalk.cyan('\n  Current User:'));
    console.log(`    Username: ${chalk.bold('@' + user.username)}`);
    console.log(`    Email:    ${user.email}`);
    console.log(`    Role:     ${user.role}`);
    console.log(`    User ID:  ${user.id}\n`);
  } catch (error) {
    console.error(formatError(error.message));
    process.exit(1);
  }
}

module.exports = whoami;
