/**
 * Centralized High-Performance API Client for Karmika
 * Features:
 * - Dynamic VITE_API_URL and automatic Authorization Bearer token attachment
 * - In-flight request deduplication (prevents duplicate simultaneous HTTP requests)
 * - Fast in-memory TTL caching for GET endpoints (instant 0ms retrieval on navigation/refetch)
 * - Automatic cache invalidation on write/mutation requests (POST/PUT/PATCH/DELETE)
 * - Global active request tracking with event dispatching for loading animations
 */

const getBaseUrl = () => {
  return import.meta.env.VITE_API_URL || 'http://127.0.0.1:8787/api/v1';
};

const getToken = () => {
  return localStorage.getItem('karmika_token') || sessionStorage.getItem('karmika_token');
};

const getHeaders = (customHeaders = {}) => {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...customHeaders,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return headers;
};

// Global in-memory cache and in-flight request maps
const apiCache = new Map();
const inFlightRequests = new Map();
let activeRequestCount = 0;

const notifyLoadingState = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('karmika_api_loading', {
        detail: {
          isLoading: activeRequestCount > 0,
          activeCount: activeRequestCount,
        },
      })
    );
  }
};

const incrementActive = () => {
  activeRequestCount++;
  notifyLoadingState();
};

const decrementActive = () => {
  activeRequestCount = Math.max(0, activeRequestCount - 1);
  notifyLoadingState();
};

/**
 * Handle fetch response
 * Rejects with a unified Error object if response.ok is false or success is false
 */
const handleResponse = async (response) => {
  let result;
  
  try {
    const text = await response.text();
    result = text ? JSON.parse(text) : {};
  } catch {
    result = {};
  }

  if (!response.ok || (result.hasOwnProperty('success') && !result.success)) {
    let msg = result.message;
    if (!msg && typeof result.error === 'string') msg = result.error;
    if (!msg && Array.isArray(result.error)) msg = result.error.map(e => e.message).join(', ');
    if (!msg) msg = `HTTP Error ${response.status}: ${response.statusText}`;

    const error = new Error(msg);
    error.status = response.status;
    error.data = result;
    throw error;
  }

  return result;
};

export const apiClient = {
  /**
   * High performance GET with caching and in-flight deduplication
   * @param {string} endpoint 
   * @param {object} customHeaders 
   * @param {object} options { bypassCache: boolean, ttl: number (ms) }
   */
  get: async (endpoint, customHeaders = {}, options = {}) => {
    const { bypassCache = false, ttl = 8000 } = options;
    const token = getToken() || 'anon';
    const cacheKey = `${token}:${endpoint}`;
    const now = Date.now();

    // Check cache unless bypassed or Cache-Control no-cache is passed
    const isNoCache = bypassCache || customHeaders['Cache-Control'] === 'no-cache';
    if (!isNoCache && apiCache.has(cacheKey)) {
      const cached = apiCache.get(cacheKey);
      if (now - cached.timestamp < ttl) {
        return structuredClone ? structuredClone(cached.data) : JSON.parse(JSON.stringify(cached.data));
      }
      apiCache.delete(cacheKey);
    }

    // In-flight request deduplication
    if (inFlightRequests.has(cacheKey)) {
      return inFlightRequests.get(cacheKey);
    }

    incrementActive();

    const requestPromise = (async () => {
      try {
        const response = await fetch(`${getBaseUrl()}${endpoint}`, {
          method: 'GET',
          headers: getHeaders(customHeaders),
        });
        const result = await handleResponse(response);
        
        // Cache successful response
        if (!isNoCache && result) {
          apiCache.set(cacheKey, {
            data: result,
            timestamp: Date.now(),
          });
        }
        return result;
      } finally {
        inFlightRequests.delete(cacheKey);
        decrementActive();
      }
    })();

    inFlightRequests.set(cacheKey, requestPromise);
    return requestPromise;
  },

  post: async (endpoint, body, customHeaders = {}) => {
    incrementActive();
    try {
      const response = await fetch(`${getBaseUrl()}${endpoint}`, {
        method: 'POST',
        headers: getHeaders(customHeaders),
        body: JSON.stringify(body),
      });
      const result = await handleResponse(response);
      apiClient.clearCache(); // Invalidate cache after state modification
      return result;
    } finally {
      decrementActive();
    }
  },

  put: async (endpoint, body, customHeaders = {}) => {
    incrementActive();
    try {
      const response = await fetch(`${getBaseUrl()}${endpoint}`, {
        method: 'PUT',
        headers: getHeaders(customHeaders),
        body: JSON.stringify(body),
      });
      const result = await handleResponse(response);
      apiClient.clearCache(); // Invalidate cache after state modification
      return result;
    } finally {
      decrementActive();
    }
  },

  patch: async (endpoint, body, customHeaders = {}) => {
    incrementActive();
    try {
      const response = await fetch(`${getBaseUrl()}${endpoint}`, {
        method: 'PATCH',
        headers: getHeaders(customHeaders),
        body: JSON.stringify(body),
      });
      const result = await handleResponse(response);
      apiClient.clearCache(); // Invalidate cache after state modification
      return result;
    } finally {
      decrementActive();
    }
  },

  delete: async (endpoint, customHeaders = {}) => {
    incrementActive();
    try {
      const response = await fetch(`${getBaseUrl()}${endpoint}`, {
        method: 'DELETE',
        headers: getHeaders(customHeaders),
      });
      const result = await handleResponse(response);
      apiClient.clearCache(); // Invalidate cache after state modification
      return result;
    } finally {
      decrementActive();
    }
  },

  /**
   * Clear all or specific cached API responses
   */
  clearCache: (endpointPrefix = null) => {
    if (!endpointPrefix) {
      apiCache.clear();
      return;
    }
    for (const key of apiCache.keys()) {
      if (key.includes(endpointPrefix)) {
        apiCache.delete(key);
      }
    }
  },

  /**
   * Check if any API calls are currently in flight
   */
  isLoading: () => activeRequestCount > 0,
};
