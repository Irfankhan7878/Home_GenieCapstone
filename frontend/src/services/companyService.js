import { apiClient } from '../utils/apiClient';

/**
 * Company Service - Connected to Cloudflare Workers / Hono Backend
 * Base URL defaults to http://localhost:8787/api/v1
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8787/api/v1';

const cache = {};

export const companyService = {
  /**
   * Clear in-memory cache
   */
  clearCache() {
    for (const key in cache) {
      delete cache[key];
    }
  },

  /**
   * Helper to make authenticated API requests directly to the database
   */
  async request(endpoint, options = {}) {
    const isGet = !options.method || options.method === 'GET';
    const cacheKey = endpoint;
    
    // Only use cache if explicitly requested via options.useCache
    if (isGet && options.useCache && !options.forceRefresh && cache[cacheKey]) {
      return cache[cacheKey].data;
    }

    try {
      let result;
      if (isGet) {
        result = await apiClient.get(endpoint, options.headers);
      } else if (options.method === 'POST') {
        result = await apiClient.post(endpoint, options.body ? JSON.parse(options.body) : {}, options.headers);
      } else if (options.method === 'PUT') {
        result = await apiClient.put(endpoint, options.body ? JSON.parse(options.body) : {}, options.headers);
      } else if (options.method === 'PATCH') {
        result = await apiClient.patch(endpoint, options.body ? JSON.parse(options.body) : {}, options.headers);
      } else if (options.method === 'DELETE') {
        result = await apiClient.delete(endpoint, options.headers);
      }

      if (isGet && options.useCache) {
        cache[cacheKey] = {
          data: result.data,
          timestamp: Date.now()
        };
      }

      return result.data;
    } catch (err) {
      console.error(`Error fetching ${endpoint}:`, err.message);
      throw err;
    }
  },

  /**
   * Fetch company dashboard summary
   */
  async getDashboard(options = {}) {
    return this.request('/company/dashboard', options);
  },

  /**
   * Fetch company profile
   */
  async getProfile(options = {}) {
    return this.request('/company/profile', options);
  },

  /**
   * Fetch enrolled workers
   */
  async getWorkers(options = {}) {
    return this.request('/company/workers', options);
  },

  /**
   * Fetch service requests
   */
  async getRequests(options = {}) {
    return this.request('/company/requests', options);
  },

  /**
   * Fetch service request details
   */
  async getRequestDetails(requestId, options = {}) {
    return this.request(`/company/requests/${requestId}`, options);
  },

  /**
   * Fetch assignments
   */
  async getAssignments(options = {}) {
    return this.request('/company/assignments', options);
  },

  /**
   * Fetch worker performance
   */
  async getPerformance(options = {}) {
    return this.request('/company/performance', options);
  },

  /**
   * Fetch settings
   */
  async getSettings(options = {}) {
    return this.request('/company/settings', options);
  },

  /**
   * Fetch company earnings
   */
  async getEarnings(options = {}) {
    return this.request('/company/earnings', options);
  },

  /**

   * Fetch company police verification status
   */
  async getPoliceStatus() {
    return this.request('/company/police-status');
  },

  /**
   * Fetch job applicants
   */
  async getApplicants() {
    return this.request('/company/applicants');
  },

  /**
   * Batch dispatch selected workers to police verification
   */
  async sendWorkersToPolice(payload) {
    return this.request('/company/workers/send-to-police', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * Hire police-verified worker
   */
  async hireWorker(applicationId) {
    return this.request(`/company/applicants/${applicationId}/hire`, {
      method: 'POST',
    });
  },

  /**
   * Auto assign worker to a request (legacy/fallback)
   */
  async autoAssignWorker(requestId) {
    return this.request(`/company/requests/${requestId}/auto-assign`, {
      method: 'POST',
    });
  },

  /**
   * Manually assign a specific worker to a request
   */
  async manualAssignWorker(requestId, payload) {
    return this.request(`/company/requests/${requestId}/assign`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  /**
   * Send automated opportunity request to fairest worker
   */
  async sendOpportunityRequest(requestId) {
    return this.request(`/company/requests/${requestId}/send-request`, {
      method: 'POST',
    });
  },

  /**
   * Re-route request to the next fairest worker
   */
  async reRouteRequest(requestId) {
    return this.request(`/company/requests/${requestId}/re-route`, {
      method: 'POST',
    });
  }
};
