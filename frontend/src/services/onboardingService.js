import { apiClient } from '../utils/apiClient';

export const onboardingService = {
  /**
   * Fetch current onboarding status
   * GET /api/v1/onboarding/status
   */
  async getStatus() {
    try {
      const result = await apiClient.get('/onboarding/status');
      return result.data; // { onboardingCompleted: boolean, role: string | null }
    } catch (err) {
      console.error('Error fetching onboarding status:', err.message);
      throw err;
    }
  },

  /**
   * Fetch full profile after onboarding
   * GET /api/v1/onboarding
   */
  async getProfile() {
    try {
      const result = await apiClient.get('/onboarding');
      return result.data;
    } catch (err) {
      console.error('Error fetching profile:', err.message);
      throw err;
    }
  },

  /**
   * Submit initial onboarding details
   * POST /api/v1/onboarding
   */
  async submitOnboarding(payload) {
    try {
      const result = await apiClient.post('/onboarding', payload);

      // If backend returns updated user, sync to localStorage
      if (result.data?.user) {
        localStorage.setItem('karmika_user', JSON.stringify(result.data.user));
        sessionStorage.setItem('karmika_user', JSON.stringify(result.data.user));
      }

      return result.data;
    } catch (err) {
      console.error('Error submitting onboarding:', err.message);
      throw err;
    }
  },

  /**
   * Quick Join as any role (bypasses multi-step onboarding when enforcement is OFF)
   * POST /api/v1/onboarding/quick-join
   */
  async quickJoin(role, customData = {}) {
    try {
      const result = await apiClient.post('/onboarding/quick-join', { role, ...customData });

      if (result.data?.user) {
        localStorage.setItem('karmika_user', JSON.stringify(result.data.user));
        sessionStorage.setItem('karmika_user', JSON.stringify(result.data.user));
      }

      return result.data;
    } catch (err) {
      console.error('Error quick joining role:', err.message);
      throw err;
    }
  },
};
