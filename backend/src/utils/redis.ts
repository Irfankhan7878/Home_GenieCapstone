import { Redis } from "@upstash/redis";

// In-Memory Fallback
class MemoryStore {
  private store = new Map<string, { value: any; expiresAt: number | null }>();

  async get<T = any>(key: string): Promise<T | null> {
    const item = this.store.get(key);
    if (!item) return null;
    if (item.expiresAt !== null && Date.now() > item.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return item.value as T;
  }

  async set(key: string, value: any, ttlSeconds?: number): Promise<void> {
    const expiresAt = ttlSeconds ? Date.now() + ttlSeconds * 1000 : null;
    this.store.set(key, { value, expiresAt });
  }

  async del(...keys: string[]): Promise<void> {
    for (const key of keys) this.store.delete(key);
  }

  async keys(pattern: string): Promise<string[]> {
    const regex = new RegExp("^" + pattern.replace(/\*/g, ".*") + "$");
    const now = Date.now();
    const matched: string[] = [];
    for (const [key, item] of this.store.entries()) {
      if (item.expiresAt !== null && now > item.expiresAt) {
        this.store.delete(key);
        continue;
      }
      if (regex.test(key)) matched.push(key);
    }
    return matched;
  }
}

// Upstash Adapter - wraps SDK in uniform interface to avoid type conflicts
class UpstashAdapter {
  constructor(private client: Redis) {}

  async get<T = any>(key: string): Promise<T | null> {
    return this.client.get<T>(key);
  }

  async set(key: string, value: any, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.client.set(key, value, { ex: ttlSeconds });
    } else {
      await this.client.set(key, value);
    }
  }

  async del(...keys: string[]): Promise<void> {
    if (keys.length > 0) await this.client.del(...keys);
  }

  async keys(pattern: string): Promise<string[]> {
    return this.client.keys(pattern);
  }
}

type Store = MemoryStore | UpstashAdapter;

function buildCache(store: Store) {
  return {
    async get<T>(key: string): Promise<T | null> {
      try { return await store.get<T>(key); } catch { return null; }
    },
    async set(key: string, value: any, ttlSeconds = 300): Promise<void> {
      try { await store.set(key, value, ttlSeconds); } catch (err) { console.warn(`[Redis] set failed "${key}":`, err); }
    },
    async del(...keys: string[]): Promise<void> {
      try { if (keys.length > 0) await store.del(...keys); } catch (err) { console.warn("[Redis] del failed:", err); }
    },
    async getOrSet<T>(key: string, fetcher: () => Promise<T>, ttlSeconds = 300): Promise<T> {
      try {
        const cached = await store.get<T>(key);
        if (cached !== null && cached !== undefined) return cached;
      } catch { /* cache miss */ }
      const fresh = await fetcher();
      if (fresh !== null && fresh !== undefined) {
        try { await store.set(key, fresh, ttlSeconds); } catch (err) { console.warn(`[Redis] bg set failed "${key}":`, err); }
      }
      return fresh;
    },
    async invalidatePattern(prefix: string): Promise<void> {
      try {
        const keys = await store.keys(`${prefix}*`);
        if (keys.length > 0) await store.del(...keys);
      } catch (err) { console.warn(`[Redis] invalidatePattern failed "${prefix}":`, err); }
    },
  };
}

const memoryStore = new MemoryStore();
const upstashPool = new Map<string, UpstashAdapter>();

/**
 * getCache(env) - returns Upstash Redis cache when credentials are present,
 * or in-memory TTL store as fallback.
 *
 * In Cloudflare Workers, env vars only exist on c.env at request time.
 * Always call: getCache(c.env).getOrSet(...)
 */
export function getCache(env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }) {
  const url = env?.UPSTASH_REDIS_REST_URL;
  const token = env?.UPSTASH_REDIS_REST_TOKEN;

  if (url && token && !url.includes("YOUR_DB_NAME")) {
    let adapter = upstashPool.get(url);
    if (!adapter) {
      try {
        adapter = new UpstashAdapter(new Redis({ url, token }));
        upstashPool.set(url, adapter);
        console.log("[Redis] Connected to Upstash Redis");
      } catch (e) {
        console.warn("[Redis] Upstash init failed, using in-memory fallback:", e);
        return buildCache(memoryStore);
      }
    }
    return buildCache(adapter);
  }

  return buildCache(memoryStore);
}

// Legacy exports for backward compatibility
export const cache = buildCache(memoryStore);
export const redis = memoryStore;
