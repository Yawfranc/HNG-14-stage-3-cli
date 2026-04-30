const ora = require('ora');
const fs = require('fs');
const path = require('path');
const CredentialsManager = require('../services/credentials');
const ApiClient = require('../services/api');
const { formatSuccess, formatError, formatProfile, displayTable } = require('../utils/format');

async function ensureAuthenticated() {
  let credentials = CredentialsManager.load();
  
  if (!credentials) {
    throw new Error('Not logged in. Run "insighta login" first.');
  }

  // Check if token needs refresh
  if (credentials.access_token_expires_at && new Date(credentials.access_token_expires_at) < new Date()) {
    console.log('Access token expired, refreshing...');
    const apiClient = new ApiClient();
    
    try {
      const response = await apiClient.refreshToken(credentials.refresh_token);
      credentials.access_token = response.access_token;
      credentials.refresh_token = response.refresh_token;
      credentials.access_token_expires_at = new Date(Date.now() + 3 * 60 * 1000).toISOString();
      credentials.refresh_token_expires_at = new Date(Date.now() + 5 * 60 * 1000).toISOString();
      CredentialsManager.save(credentials);
    } catch (error) {
      throw new Error('Token refresh failed. Please run "insighta login" again.');
    }
  }

  return credentials;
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
    params.sort_by = filters.sortBy;
    params.order = filters.order;
    params.page = filters.page;
    params.limit = filters.limit;

    const response = await apiClient.listProfiles(params);
    spinner.stop();

    if (response.status !== 'success') {
      console.log(formatError(response.message));
      return;
    }

    const rows = response.data.map(p => formatProfile(p));
    displayTable(`Profiles (Page ${response.page} of ${response.total_pages})`, 
      ['ID', 'Name', 'Gender', 'Gender %', 'Age', 'Age Group', 'Country', 'Country Name', 'Country %'],
      rows
    );

    console.log(`Total: ${response.total} | Page: ${response.page}/${response.total_pages}`);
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
    console.log(`ID: ${profile.id}`);
    console.log(`Name: ${profile.name}`);
    console.log(`Gender: ${profile.gender || 'N/A'} (${(profile.gender_probability * 100).toFixed(1)}%)`);
    console.log(`Age: ${profile.age || 'N/A'} (${profile.age_group || 'N/A'})`);
    console.log(`Country: ${profile.country_name || 'N/A'} (${profile.country_id || 'N/A'}) (${(profile.country_probability * 100).toFixed(1)}%)`);
    console.log(`Created: ${profile.created_at}\n`);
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

    const response = await apiClient.searchProfiles(query, filters.page, filters.limit);
    spinner.stop();

    if (response.status !== 'success') {
      console.log(formatError(response.message));
      return;
    }

    const rows = response.data.map(p => formatProfile(p));
    displayTable(`Search Results (Page ${response.page} of ${response.total_pages})`, 
      ['ID', 'Name', 'Gender', 'Gender %', 'Age', 'Age Group', 'Country', 'Country Name', 'Country %'],
      rows
    );

    console.log(`Total: ${response.total} | Page: ${response.page}/${response.total_pages}`);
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
    console.log(`ID: ${response.data.id}`);
  } catch (error) {
    console.error(formatError(error.message));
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
      format: filters.format || 'csv'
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
  export: exportProfiles
};
