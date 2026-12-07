import { apiClient } from '../utils/apiClient';

export const workerService = {
  // Auth Token & Session Helpers
  getToken() {
    return localStorage.getItem('karmika_token') || sessionStorage.getItem('karmika_token') || null;
  },

  getCurrentUser() {
    try {
      const user = localStorage.getItem('karmika_user') || sessionStorage.getItem('karmika_user');
      return user ? JSON.parse(user) : null;
    } catch {
      return null;
    }
  },

  isLoggedIn() {
    return !!this.getToken();
  },

  logout() {
    localStorage.removeItem('karmika_token');
    localStorage.removeItem('karmika_user');
    sessionStorage.removeItem('karmika_token');
    sessionStorage.removeItem('karmika_user');
  },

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
      console.error(`Worker Service Error fetching ${endpoint}:`, err.message);
      throw err;
    }
  },

  // 1. Worker Dashboard Overview
  async getDashboard() {
    return this.request('/worker/dashboard');
  },

  // 2. Profile Management
  async getProfile() {
    return this.request('/worker/profile');
  },

  async updateProfile(payload) {
    return this.request('/worker/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  // 3. Worker Services & Skills
  async getServices() {
    return this.request('/worker/services');
  },

  async getServiceById(id) {
    return this.request(`/worker/services/${id}`);
  },

  async createService(payload) {
    return this.request('/worker/services', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateService(id, payload) {
    return this.request(`/worker/services/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async deleteService(id) {
    return this.request(`/worker/services/${id}`, {
      method: 'DELETE',
    });
  },

  // 4. Job Opportunities & Marketplace
  async getAvailableJobs() {
    return this.request('/worker/jobs');
  },

  async acceptJob(jobId) {
    return this.request(`/worker/jobs/${jobId}/accept`, {
      method: 'POST',
    });
  },

  async declineJob(jobId) {
    return this.request(`/worker/jobs/${jobId}/decline`, {
      method: 'POST',
    });
  },

  // 5. Assigned Jobs & Status Management
  async getMyJobs() {
    return this.request('/worker/my-jobs');
  },

  async getJobDetails(jobId) {
    return this.request(`/worker/jobs/${jobId}`);
  },

  async updateJobStatus(jobId, status, notes = '') {
    return this.request(`/worker/jobs/${jobId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, notes }),
    });
  },

  // Biometric Face Arrival & Presence Verification
  async verifyJobArrival(jobId, payload) {
    return this.request(`/worker/jobs/${jobId}/verify-arrival`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Register / Update Worker Face Profile
  async registerFaceProfile(payload) {
    return this.request('/worker/register-face', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Get Face Verification Status
  async getFaceStatus() {
    return this.request('/worker/face-status');
  },

  // 6. Availability & Working Hours
  async getAvailability() {
    return this.request('/worker/availability');
  },

  async updateAvailability(payload) {
    return this.request('/worker/availability', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  // 7. Schedule
  async getSchedule() {
    return this.request('/worker/schedule');
  },

  // 8. Earnings & Payouts
  async getEarnings() {
    return this.request('/worker/earnings');
  },

  async getPaymentHistory() {
    return this.request('/worker/payment-history');
  },

  async getWithdrawals() {
    return this.request('/worker/withdraw');
  },

  async requestWithdrawal(payload) {
    return this.request('/worker/withdraw', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // 9. In-app Messages
  async getConversations() {
    return this.request('/worker/messages');
  },

  async getMessages(otherUserId) {
    return this.request(`/worker/messages/${otherUserId}`);
  },

  async sendMessage(payload) {
    return this.request('/worker/messages', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // 10. Notifications
  async getNotifications() {
    return this.request('/worker/notifications');
  },

  async markNotificationRead(id) {
    return this.request(`/worker/notifications/${id}/read`, {
      method: 'PATCH',
    });
  },

  async markAllNotificationsRead() {
    return this.request('/worker/notifications/read-all', {
      method: 'PATCH',
    });
  },

  // 11. Reviews & Performance
  async getReviews() {
    return this.request('/worker/reviews');
  },

  async getPerformance() {
    return this.request('/worker/performance');
  },

  // 12. Verification & Documents
  async getVerification() {
    return this.request('/worker/verification');
  },

  async submitVerification(payload) {
    return this.request('/worker/verification/submit', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getDocuments() {
    return this.request('/worker/documents');
  },

  async uploadDocument(payload) {
    return this.request('/worker/documents', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async deleteDocument(id) {
    return this.request(`/worker/documents/${id}`, {
      method: 'DELETE',
    });
  },

  // 13. Settings
  async getSettings() {
    return this.request('/worker/settings');
  },

  async updateSettings(payload) {
    return this.request('/worker/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  // 14. Support & Tickets
  async getHelpSupport() {
    return this.request('/worker/help-support');
  },

  async getTickets() {
    return this.request('/worker/help-support/tickets');
  },

  async createTicket(payload) {
    return this.request('/worker/help-support/tickets', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // 15. Cooperative / Company Applications
  async getCompanies() {
    return this.request('/worker/companies');
  },

  async applyToCompany(payload) {
    return this.request('/worker/apply-company', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getMyApplications() {
    return this.request('/worker/my-applications');
  },

  // 16. Messages
  async getConversations() {
    return this.request('/worker/messages');
  },

  async getMessages(otherUserId) {
    return this.request(`/worker/messages/${otherUserId}`);
  },

  async sendMessage(payload) {
    return this.request('/worker/messages', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // 17. Reviews & Ratings
  async getReviews() {
    return this.request('/worker/reviews');
  },

  // 18. Performance
  async getPerformance() {
    return this.request('/worker/performance');
  },
};
