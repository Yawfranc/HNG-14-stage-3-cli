const axios = require('axios');

class ApiClient {
  constructor(baseURL = process.env.INSIGHTA_API_URL || 'http://localhost:8000') {
    this.baseURL = baseURL;
    this.client = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Content-Type': 'application/json'
      }
    });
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
        ...config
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
  async getGithubAuthUrl(redirectUri = '') {
    return `${this.baseURL}/auth/github${redirectUri ? '?redirect_uri=' + encodeURIComponent(redirectUri) : ''}`;
  }

  async handleCallbackCode(code, state) {
    return this.request('GET', '/auth/github/callback', null, {
      params: { code, state }
    });
  }

  async refreshToken(refreshToken) {
    return this.request('POST', '/auth/refresh', { refresh_token: refreshToken });
  }

  async logout(refreshToken) {
    return this.request('POST', '/auth/logout', { refresh_token: refreshToken });
  }

  // Profile endpoints
  async listProfiles(filters = {}) {
    return this.request('GET', '/api/profiles', null, {
      params: filters
    });
  }

  async getProfile(id) {
    return this.request('GET', `/api/profiles/${id}`);
  }

  async searchProfiles(query, page = 1, limit = 10) {
    return this.request('GET', '/api/profiles/search', null, {
      params: { q: query, page, limit }
    });
  }

  async createProfile(name) {
    return this.request('POST', '/api/profiles', { name }, {
      headers: { 'X-API-Version': '1' }
    });
  }

  async exportProfiles(filters = {}) {
    return this.client({
      method: 'GET',
      url: '/api/profiles/export',
      params: { format: 'csv', ...filters },
      responseType: 'arraybuffer'
    });
  }
}

module.exports = ApiClient;
