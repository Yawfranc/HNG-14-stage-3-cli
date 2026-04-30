const ora = require('ora');
const fs = require('fs');
const path = require('path');
const CredentialsManager = require('../services/credentials');
const ApiClient = require('../services/api');
const { formatSuccess, formatError, formatProfile, displayTable } = require('../utils/format');

async function ensureAuthenticated() {
  const credentials = CredentialsManager.load();

  if (!credentials) {
    throw new Error('Not logged in. Run "insighta login" first.');
  }

  return credentials;
}

/**
 * Extract pagination info from both old and new response shapes.
 */
function extractPagination(response) {
  const pagination = response.meta?.pagination;
  if (pagination) {
    return {
      page: pagination.page,
      totalPages: pagination.total_pages,
      total: pagination.total,
    };
  }
  // Legacy fallback
  return {
    page: response.page || 1,
    totalPages: response.total_pages || 1,
    total: response.total || 0,
  };
}

async function list(filters) {
  try {
    const credentials = await ensureAuthenticated();
    const spinner = ora('Fetching profiles...').start();

    const apiClient = new ApiClient();
    apiClient.setAccessToken(credentials.access_token);

    const params = {};
    if (filters.gender) params.gender = filters.gender;
    if (filters.ageGroup) params.age_group = filters.ageGroup;
    if (filters.country) params.country_id = filters.country;
    if (filters.minAge) params.min_age = filters.minAge;
    if (filters.maxAge) params.max_age = filters.maxAge;
    params.sort_by = filters.sortBy || 'created_at';
    params.order = filters.order || 'desc';
    params.page = filters.page || 1;
    params.limit = filters.limit || 10;

    const response = await apiClient.listProfiles(params);
    spinner.stop();

    if (response.status !== 'success') {
      console.log(formatError(response.message));
      return;
    }

    const { page, totalPages, total } = extractPagination(response);
    const rows = response.data.map((p) => formatProfile(p));
    displayTable(
      `Profiles (Page ${page} of ${totalPages})`,
      ['ID', 'Name', 'Gender', 'Gender %', 'Age', 'Age Group', 'Country', 'Country Name', 'Country %'],
      rows
    );

    console.log(`Total: ${total} | Page: ${page}/${totalPages}`);
  } catch (error) {
    console.error(formatError(error.message));
    process.exit(1);
  }
}

async function get(id) {
  try {
    const credentials = await ensureAuthenticated();
    const spinner = ora('Fetching profile...').start();

    const apiClient = new ApiClient();
    apiClient.setAccessToken(credentials.access_token);

    const response = await apiClient.getProfile(id);
    spinner.stop();

    if (response.status !== 'success') {
      console.log(formatError(response.message));
      return;
    }

    const profile = response.data;
    console.log(`\n${formatSuccess('Profile Found')}\n`);
    console.log(`  ID:      ${profile.id}`);
    console.log(`  Name:    ${profile.name}`);
    console.log(`  Gender:  ${profile.gender || 'N/A'} (${(profile.gender_probability * 100).toFixed(1)}%)`);
    console.log(`  Age:     ${profile.age || 'N/A'} (${profile.age_group || 'N/A'})`);
    console.log(`  Country: ${profile.country_name || 'N/A'} (${profile.country_id || 'N/A'}) (${(profile.country_probability * 100).toFixed(1)}%)`);
    console.log(`  Created: ${profile.created_at}\n`);
  } catch (error) {
    console.error(formatError(error.message));
    process.exit(1);
  }
}

async function search(query, filters) {
  try {
    const credentials = await ensureAuthenticated();
    const spinner = ora(`Searching for: "${query}"...`).start();

    const apiClient = new ApiClient();
    apiClient.setAccessToken(credentials.access_token);

    const response = await apiClient.searchProfiles(query, filters.page || 1, filters.limit || 10);
    spinner.stop();

    if (response.status !== 'success') {
      console.log(formatError(response.message));
      return;
    }

    const { page, totalPages, total } = extractPagination(response);
    const rows = response.data.map((p) => formatProfile(p));
    displayTable(
      `Search Results (Page ${page} of ${totalPages})`,
      ['ID', 'Name', 'Gender', 'Gender %', 'Age', 'Age Group', 'Country', 'Country Name', 'Country %'],
      rows
    );

    console.log(`Total: ${total} | Page: ${page}/${totalPages}`);
  } catch (error) {
    console.error(formatError(error.message));
    process.exit(1);
  }
}

async function create(options) {
  try {
    if (!options.name) {
      console.error(formatError('Profile name is required. Use --name "Name"'));
      process.exit(1);
    }

    const credentials = await ensureAuthenticated();
    const spinner = ora(`Creating profile "${options.name}"...`).start();

    const apiClient = new ApiClient();
    apiClient.setAccessToken(credentials.access_token);

    const response = await apiClient.createProfile(options.name);
    spinner.stop();

    if (response.status !== 'success') {
      console.log(formatError(response.message));
      return;
    }

    console.log(formatSuccess(`Profile created successfully`));
    console.log(`  ID: ${response.data.id}`);
  } catch (error) {
    if (error.message.includes('403') || error.message.includes('Access denied')) {
      console.error(formatError('Access denied. Only admins can create profiles.'));
    } else {
      console.error(formatError(error.message));
    }
    process.exit(1);
  }
}

async function exportProfiles(filters) {
  try {
    const credentials = await ensureAuthenticated();
    const spinner = ora('Exporting profiles...').start();

    const apiClient = new ApiClient();
    apiClient.setAccessToken(credentials.access_token);

    const params = {
      format: filters.format || 'csv',
    };
    if (filters.gender) params.gender = filters.gender;
    if (filters.ageGroup) params.age_group = filters.ageGroup;
    if (filters.country) params.country_id = filters.country;
    if (filters.minAge) params.min_age = filters.minAge;
    if (filters.maxAge) params.max_age = filters.maxAge;

    const response = await apiClient.exportProfiles(params);
    spinner.stop();

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = path.join(process.cwd(), `profiles_${timestamp}.csv`);

    fs.writeFileSync(filename, response.data);
    console.log(formatSuccess(`Export complete: ${filename}`));
  } catch (error) {
    console.error(formatError(error.message));
    process.exit(1);
  }
}

module.exports = {
  list,
  get,
  search,
  create,
  export: exportProfiles,
};
