const fs = require('fs');
const path = require('path');
const os = require('os');

const CREDENTIALS_DIR = path.join(os.homedir(), '.insighta');
const CREDENTIALS_FILE = path.join(CREDENTIALS_DIR, 'credentials.json');

class CredentialsManager {
  static ensureDir() {
    if (!fs.existsSync(CREDENTIALS_DIR)) {
      fs.mkdirSync(CREDENTIALS_DIR, { recursive: true, mode: 0o700 });
    }
  }

  static save(credentials) {
    this.ensureDir();
    fs.writeFileSync(CREDENTIALS_FILE, JSON.stringify(credentials, null, 2), { mode: 0o600 });
  }

  /**
   * Load credentials, returning null if expired or missing.
   * Will still return credentials with an expired access_token if
   * a refresh_token is present (so the caller can attempt refresh).
   */
  static load() {
    try {
      if (fs.existsSync(CREDENTIALS_FILE)) {
        const content = fs.readFileSync(CREDENTIALS_FILE, 'utf-8');
        const credentials = JSON.parse(content);

        // If we have a refresh token, always return — the API interceptor will handle refresh
        if (credentials.refresh_token) {
          return credentials;
        }

        // No refresh token + expired access token = not logged in
        if (credentials.access_token_expires_at && new Date(credentials.access_token_expires_at) < new Date()) {
          return null;
        }

        return credentials;
      }
    } catch (error) {
      console.error('Error loading credentials:', error.message);
    }
    return null;
  }

  /**
   * Load raw credentials without expiry checks (for refresh logic).
   */
  static loadRaw() {
    try {
      if (fs.existsSync(CREDENTIALS_FILE)) {
        const content = fs.readFileSync(CREDENTIALS_FILE, 'utf-8');
        return JSON.parse(content);
      }
    } catch (error) {
      console.error('Error loading credentials:', error.message);
    }
    return null;
  }

  static clear() {
    try {
      if (fs.existsSync(CREDENTIALS_FILE)) {
        fs.unlinkSync(CREDENTIALS_FILE);
      }
    } catch (error) {
      console.error('Error clearing credentials:', error.message);
    }
  }

  static exists() {
    return fs.existsSync(CREDENTIALS_FILE);
  }
}

module.exports = CredentialsManager;
