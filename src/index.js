const { Command } = require('commander');

const loginCommand = require('./commands/login');
const logoutCommand = require('./commands/logout');
const whoamiCommand = require('./commands/whoami');
const profilesCommand = require('./commands/profiles');

const program = new Command();

program
  .name('insighta')
  .description('Insighta Labs+ CLI - Manage profiles with ease')
  .version('1.0.0');

// Login command
program
  .command('login')
  .description('Authenticate with GitHub')
  .action(loginCommand);

// Logout command
program
  .command('logout')
  .description('Logout and clear stored credentials')
  .action(logoutCommand);

// Whoami command
program
  .command('whoami')
  .description('Show current authenticated user')
  .action(whoamiCommand);

// Profiles command
program
  .command('profiles')
  .description('Manage profiles')
  .addCommand(createProfilesListCommand())
  .addCommand(createProfilesGetCommand())
  .addCommand(createProfilesSearchCommand())
  .addCommand(createProfilesCreateCommand())
  .addCommand(createProfilesExportCommand());

program.parse(process.argv);

function createProfilesListCommand() {
  const cmd = new Command().command('list');
  cmd
    .description('List profiles with filtering and pagination')
    .option('--gender <gender>', 'Filter by gender (male/female)')
    .option('--age-group <group>', 'Filter by age group (child/teenager/adult/senior)')
    .option('--country <id>', 'Filter by country code')
    .option('--min-age <age>', 'Minimum age', (val) => parseInt(val))
    .option('--max-age <age>', 'Maximum age', (val) => parseInt(val))
    .option('--sort-by <field>', 'Sort by field (age/created_at/gender_probability)', 'created_at')
    .option('--order <order>', 'Sort order (asc/desc)', 'desc')
    .option('--page <page>', 'Page number', (val) => parseInt(val), 1)
    .option('--limit <limit>', 'Items per page', (val) => parseInt(val), 10)
    .action((options) => {
      profilesCommand.list(options);
    });
  return cmd;
}

function createProfilesGetCommand() {
  const cmd = new Command().command('get <id>');
  cmd
    .description('Get a specific profile by ID')
    .action((id) => {
      profilesCommand.get(id);
    });
  return cmd;
}

function createProfilesSearchCommand() {
  const cmd = new Command().command('search <query>');
  cmd
    .description('Search profiles using natural language')
    .option('--page <page>', 'Page number', (val) => parseInt(val), 1)
    .option('--limit <limit>', 'Items per page', (val) => parseInt(val), 10)
    .action((query, options) => {
      profilesCommand.search(query, options);
    });
  return cmd;
}

function createProfilesCreateCommand() {
  const cmd = new Command().command('create');
  cmd
    .description('Create a new profile (admin only)')
    .option('--name <name>', 'Profile name (required)', '')
    .action((options) => {
      profilesCommand.create(options);
    });
  return cmd;
}

function createProfilesExportCommand() {
  const cmd = new Command().command('export');
  cmd
    .description('Export profiles to CSV')
    .option('--format <format>', 'Export format', 'csv')
    .option('--gender <gender>', 'Filter by gender')
    .option('--age-group <group>', 'Filter by age group')
    .option('--country <id>', 'Filter by country code')
    .option('--min-age <age>', 'Minimum age', (val) => parseInt(val))
    .option('--max-age <age>', 'Maximum age', (val) => parseInt(val))
    .action((options) => {
      profilesCommand.export(options);
    });
  return cmd;
}
