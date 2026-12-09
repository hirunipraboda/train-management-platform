/**
 * Base contract for all Railway Tracking Data Providers.
 */
export class BaseTrackingProvider {
  constructor(name) {
    this.name = name;
  }

  isConfigured() {
    return false;
  }

  getCapabilities() {
    return {
      providesGps: false,
      providesStationUpdates: false,
      providesDelays: false,
      recommendedPollingMs: 30000,
    };
  }

  async fetchUpdates() {
    return [];
  }

  /**
   * Shared HTTP fetch with timeout, rate-limit detection, and exponential backoff retries.
   */
  async fetchJsonWithRetry(
    url,
    { headers = {}, timeoutMs = 8000, maxRetries = 2, fetchImpl = globalThis.fetch } = {}
  ) {
    let lastError = null;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetchImpl(url, {
          method: 'GET',
          headers: { Accept: 'application/json', ...headers },
          signal: controller.signal,
        });

        if (res.status === 429) {
          const err = new Error(`Provider '${this.name}' rate limit exceeded (HTTP 429).`);
          err.statusCode = 429;
          throw err;
        }
        if (!res.ok) {
          const err = new Error(`Provider '${this.name}' returned HTTP ${res.status}.`);
          err.statusCode = 502;
          throw err;
        }
        return await res.json();
      } catch (err) {
        lastError = err;
        if (err.statusCode === 429 || attempt === maxRetries) {
          throw err;
        }
        const backoffMs = 200 * Math.pow(2, attempt);
        await new Promise((r) => setTimeout(r, backoffMs));
      } finally {
        clearTimeout(timer);
      }
    }
    throw lastError;
  }
}
