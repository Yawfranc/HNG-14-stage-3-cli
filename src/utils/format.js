const chalk = require('chalk');
const { table } = require('table');

function formatTable(headers, rows) {
  const data = [
    headers.map(h => chalk.bold(h)),
    ...rows
  ];

  return table(data, {
    border: {
      topBody: '─',
      topJoin: '┬',
      topLeft: '┌',
      topRight: '┐',
      bottomBody: '─',
      bottomJoin: '┴',
      bottomLeft: '└',
      bottomRight: '┘',
      bodyLeft: '│',
      bodyRight: '│',
      bodyJoin: '│',
      joinBody: '─',
      joinLeft: '├',
      joinRight: '┤',
      joinJoin: '┼'
    }
  });
}

function formatProfile(profile) {
  return [
    profile.id,
    profile.name,
    profile.gender || 'N/A',
    (profile.gender_probability * 100).toFixed(1) + '%',
    profile.age || 'N/A',
    profile.age_group || 'N/A',
    profile.country_id || 'N/A',
    profile.country_name || 'N/A',
    (profile.country_probability * 100).toFixed(1) + '%'
  ];
}

function displayTable(title, headers, rows) {
  if (rows.length === 0) {
    console.log(chalk.yellow(`No results found`));
    return;
  }

  console.log(chalk.bold.cyan(`\n${title}\n`));
  console.log(formatTable(headers, rows));
  console.log();
}

function formatError(message) {
  return chalk.red(`✗ Error: ${message}`);
}

function formatSuccess(message) {
  return chalk.green(`✓ ${message}`);
}

function formatInfo(message) {
  return chalk.cyan(`ℹ ${message}`);
}

function formatWarning(message) {
  return chalk.yellow(`⚠ ${message}`);
}

module.exports = {
  formatTable,
  formatProfile,
  displayTable,
  formatError,
  formatSuccess,
  formatInfo,
  formatWarning
};
