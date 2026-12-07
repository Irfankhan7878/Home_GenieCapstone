import { apiClient } from '../utils/apiClient';

export const userService = {
  // Base request method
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
      console.error(`User Service Error fetching ${endpoint}:`, err.message);
      throw err;
    }
  },

  // 1. Profile
  async getProfile() {
    return this.request('/user/profile');
  },

  async updateProfile(payload) {
    return this.request('/user/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  // 2. Services
  async getServices() {
    return this.request('/user/services');
  },

  async getServiceById(id) {
    return this.request(`/user/services/${id}`);
  },

  // 3. Workers
  async searchWorkers(params = {}) {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.category) query.set('category', params.category);
    if (params.sortBy) query.set('sortBy', params.sortBy);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return this.request(`/user/workers/search${qs}`);
  },

  async searchCompanies(params = {}) {
    const query = new URLSearchParams();
    if (params.search) query.set('query', params.search);
    if (params.category) query.set('category', params.category);
    if (params.city) query.set('city', params.city);
    if (params.state) query.set('state', params.state);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return this.request(`/user/companies/search${qs}`);
  },

  async getMarketplaceStats(params = {}) {
    const query = new URLSearchParams();
    if (params.city) query.set('city', params.city);
    if (params.state) query.set('state', params.state);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return this.request(`/user/marketplace-stats${qs}`);
  },

  async getWorkerById(id) {
    return this.request(`/user/workers/${id}`);
  },

  // 4. Bookings
  async createBooking(payload) {
    return this.request('/user/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getBookings() {
    return this.request('/user/bookings');
  },

  async getBookingById(id) {
    return this.request(`/user/bookings/${id}`);
  },

  async updateBookingStatus(id, status, notes = '') {
    return this.request(`/user/bookings/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, notes }),
    });
  },

  async confirmBookingComplete(id) {
    return this.request(`/user/bookings/${id}/confirm-complete`, {
      method: 'PATCH',
    });
  },

  // 5. Saved Workers (Favorites)
  async getSavedWorkers() {
    return this.request('/user/saved-workers');
  },

  async saveWorker(workerProfileId) {
    return this.request(`/user/saved-workers/${workerProfileId}`, {
      method: 'POST',
    });
  },

  async removeSavedWorker(workerProfileId) {
    return this.request(`/user/saved-workers/${workerProfileId}`, {
      method: 'DELETE',
    });
  },

  // 5b. Saved Companies (Favorites)
  async getSavedCompanies() {
    return this.request('/user/saved-companies');
  },

  async saveCompany(companyProfileId) {
    return this.request(`/user/saved-companies/${companyProfileId}`, {
      method: 'POST',
    });
  },

  async removeSavedCompany(companyProfileId) {
    return this.request(`/user/saved-companies/${companyProfileId}`, {
      method: 'DELETE',
    });
  },

  // 6. Messages
  async getConversations() {
    return this.request('/user/messages/conversations');
  },

  async getMessages(otherUserId) {
    return this.request(`/user/messages/${otherUserId}`);
  },

  async sendMessage(payload) {
    return this.request('/user/messages', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // 7. Payments
  async getPayments() {
    return this.request('/user/payments');
  },

  async recordPayment(payload) {
    return this.request('/user/payments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getBookingById(id) {
    return this.request(`/user/bookings/${id}`);
  },

  async createPaymentIntent(payload) {
    return this.request('/user/payments/intent', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async confirmPayment(payload) {
    return this.request('/user/payments/confirm', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },


  // 8. Reviews
  async getUserReviews() {
    return this.request('/user/reviews');
  },

  async submitReview(payload) {
    return this.request('/user/reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // 9. Settings
  async getSettings() {
    return this.request('/user/settings');
  },

  async updateSettings(payload) {
    return this.request('/user/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  // 10. Support
  async getFaqs() {
    return this.request('/user/support/faqs');
  },

  async getTickets() {
    return this.request('/user/support/tickets');
  },

  async createTicket(payload) {
    return this.request('/user/support/tickets', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // 11. Notifications
  async getNotifications() {
    return this.request('/user/notifications');
  },

  async getUnreadCount() {
    return this.request('/user/notifications/unread-count');
  },

  async markAsRead(id) {
    return this.request(`/user/notifications/${id}/read`, {
      method: 'PATCH',
    });
  },

  async markAllAsRead() {
    return this.request('/user/notifications/read-all', {
      method: 'PATCH',
    });
  },
};
