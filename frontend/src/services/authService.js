import { apiClient } from '../utils/apiClient';

export const authService = {
  /**
   * Log in user with email/username & password
   */
  async login({ email, password, rememberMe = false }) {
    try {
      // Use the raw apiClient but handle token setting explicitly here
      const result = await apiClient.post('/auth/login', { identifier: email, password });

      const token = result.data?.token;
      const user = result.data?.user || {};

      if (result.data?.isBlocked) {
        user.accountStatus = "BLOCKED";
        user.isBlocked = true;
        user.blockReason = result.data.blockReason;
        user.blockedUntil = result.data.blockedUntil;
        user.blockedAt = result.data.blockedAt;
      }

      if (token) {
        localStorage.setItem('karmika_token', token);
        localStorage.setItem('karmika_user', JSON.stringify(user));
        sessionStorage.setItem('karmika_token', token);
        sessionStorage.setItem('karmika_user', JSON.stringify(user));
      }

      return {
        success: true,
        user,
        token,
        isBlocked: result.data?.isBlocked || user.accountStatus === "BLOCKED",
      };
    } catch (err) {
      console.error('Login request error:', err.message);
      throw err;
    }
  },

  /**
   * Register a new user
   */
  async register({ name, email, phone = '', password }) {
    try {
      const result = await apiClient.post('/auth/signup', {
        name,
        email,
        phoneNumber: phone || '9876543210',
        password,
      });

      return {
        success: true,
        user: result.data?.user,
      };
    } catch (err) {
      console.error('Registration request error:', err.message);
      throw err;
    }
  },

  /**
   * Get current authenticated user
   */
  async getMe() {
    const token = this.getToken();
    if (!token) return null;

    try {
      const result = await apiClient.get('/auth/me');
      return result.data?.user || null;
    } catch (err) {
      // If unauthorized (401), the token is invalid/expired
      if (err.status === 401) {
        return null;
      }
      // Otherwise (network error, 500), throw it so App.jsx doesn't log the user out
      throw err;
    }
  },

  /**
   * Request password reset token
   */
  async forgotPassword(email) {
    try {
      const result = await apiClient.post('/auth/forgot-password', { email });
      return result.data; // { message, token }
    } catch (error) {
      console.error('Forgot password error:', error);
      throw error;
    }
  },

  /**
   * Reset password with email and OTP
   */
  async resetPassword(email, otp, newPassword) {
    try {
      const result = await apiClient.post('/auth/reset-password', { email, otp, newPassword });
      return result;
    } catch (error) {
      console.error('Reset password error:', error);
      throw error;
    }
  },

  /**
   * Get auth token from storage
   */
  getToken() {
    return localStorage.getItem('karmika_token') || sessionStorage.getItem('karmika_token');
  },

  /**
   * Log out user
   */
  logout() {
    localStorage.removeItem('karmika_token');
    localStorage.removeItem('karmika_user');
    localStorage.removeItem('currentPage');
    sessionStorage.removeItem('karmika_token');
    sessionStorage.removeItem('karmika_user');
    sessionStorage.removeItem('currentPage');
  },

  /**
   * Get currently logged-in user from storage
   */
  getCurrentUser() {
    const userStr = localStorage.getItem('karmika_user') || sessionStorage.getItem('karmika_user');
    return userStr ? JSON.parse(userStr) : null;
  }
};
