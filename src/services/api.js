const axios = require('axios');
const CredentialsManager = require('./credentials');

class ApiClient {
  constructor(baseURL = process.env.INSIGHTA_API_URL || 'http://localhost:8000') {
    this.baseURL = baseURL;
    this.client = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Auto-refresh interceptor
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          try {
            const credentials = CredentialsManager.loadRaw();
            if (!credentials?.refresh_token) {
              throw new Error('No refresh token');
            }

            const response = await axios.post(`${this.baseURL}/api/v1/auth/refresh`, {
              refresh_token: credentials.refresh_token,
              client_type: 'cli',
            }, {
              headers: { 'Content-Type': 'application/json' },
            });

            const { access_token, refresh_token } = response.data;

            // Update stored credentials
            credentials.access_token = access_token;
            credentials.refresh_token = refresh_token;
            credentials.access_token_expires_at = new Date(Date.now() + 15 * 60 * 1000).toISOString();
            CredentialsManager.save(credentials);

            // Retry with new token
            this.setAccessToken(access_token);
            originalRequest.headers.Authorization = `Bearer ${access_token}`;
            return this.client(originalRequest);
          } catch (refreshError) {
            throw new Error('Session expired. Please run "insighta login" again.');
          }
        }
        throw error;
      }
    );
  }

  setAccessToken(token) {
    this.client.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }

  clearAccessToken() {
    delete this.client.defaults.headers.common['Authorization'];
  }

  async request(method, endpoint, data = null, config = {}) {
    try {
      const response = await this.client({
        method,
        url: endpoint,
        data,
        ...config,
      });
      return response.data;
    } catch (error) {
      if (error.response) {
        throw new Error(error.response.data?.message || error.message);
      }
      throw error;
    }
  }

  // Auth endpoints
  getGithubAuthUrl(redirectUri = '', codeChallenge = '') {
    let url = `${this.baseURL}/api/v1/auth/github`;
    const params = [`clientType=cli`];
    if (redirectUri) params.push(`redirectUri=${encodeURIComponent(redirectUri)}`);
    if (codeChallenge) params.push(`codeChallenge=${encodeURIComponent(codeChallenge)}`);
    url += '?' + params.join('&');
    return url;
  }

  async exchangeToken(code, codeVerifier) {
    return this.request('POST', '/api/v1/auth/token', {
      code,
      code_verifier: codeVerifier,
      client_type: 'cli',
    }, {
      headers: { 'X-API-Version': '1' },
    });
  }

  async refreshToken(refreshToken) {
    return this.request('POST', '/api/v1/auth/refresh', {
      refresh_token: refreshToken,
      client_type: 'cli',
    }, {
      headers: { 'X-API-Version': '1' },
    });
  }

  async logout(refreshToken) {
    return this.request('POST', '/api/v1/auth/logout', {
      refresh_token: refreshToken,
      client_type: 'cli',
    }, {
      headers: { 'X-API-Version': '1' },
    });
  }

  // Profile endpoints
  async listProfiles(filters = {}) {
    return this.request('GET', '/api/v1/profiles', null, {
      params: filters,
    });
  }

  async getProfile(id) {
    return this.request('GET', `/api/v1/profiles/${id}`);
  }

  async searchProfiles(query, page = 1, limit = 10) {
    return this.request('GET', '/api/v1/profiles/search', null, {
      params: { q: query, page, limit },
    });
  }

  async createProfile(name) {
    return this.request('POST', '/api/v1/profiles', { name }, {
      headers: { 'X-API-Version': '1' },
    });
  }

  async exportProfiles(filters = {}) {
    return this.client({
      method: 'GET',
      url: '/api/v1/profiles/export',
      params: { format: 'csv', ...filters },
      responseType: 'arraybuffer',
    });
  }
}

module.exports = ApiClient;
