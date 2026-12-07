import { apiClient } from '../utils/apiClient';

export const policeService = {
  async request(endpoint, options = {}) {
    const isGet = !options.method || options.method === 'GET';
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
      return result.data;
    } catch (err) {
      console.error(`Police Service Error fetching ${endpoint}:`, err.message);
      throw err;
    }
  },

  // 1. Live Stats
  async getStats() {
    return this.request('/police/stats');
  },

  // 2. Worker Queue
  async getWorkerRequests(params = {}) {
    const query = new URLSearchParams();
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.search) query.set('search', params.search);
    if (params.batchOrderId) query.set('batchOrderId', params.batchOrderId);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return this.request(`/police/workers${qs}`);
  },

  async getWorkerRequestById(id) {
    return this.request(`/police/workers/${id}`);
  },

  async approveWorkerRequest(id, remarks = '') {
    return this.request(`/police/workers/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify({ remarks }),
    });
  },

  async rejectWorkerRequest(id, reason, remarks = '') {
    return this.request(`/police/workers/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason, remarks }),
    });
  },

  // 3. Company Queue
  async getCompanyRequests(params = {}) {
    const query = new URLSearchParams();
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.search) query.set('search', params.search);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return this.request(`/police/companies${qs}`);
  },

  async getCompanyRequestById(id) {
    return this.request(`/police/companies/${id}`);
  },

  async approveCompanyRequest(id, remarks = '') {
    return this.request(`/police/companies/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify({ remarks }),
    });
  },

  async rejectCompanyRequest(id, reason, remarks = '') {
    return this.request(`/police/companies/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason, remarks }),
    });
  },
};
