// api.js - Modular REST API service with async/await and localStorage response caching

const PRODUCTS_ENDPOINT = "https://fakestoreapi.com/products";
const CACHE_KEY = "storefront_products_cache_v1";
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

export async function fetchProducts({ forceRefresh = false } = {}) {
  // Return fresh cached catalog if available and not forced
  if (!forceRefresh) {
    const cached = readProductCache();
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return { items: cached.items, source: "cache" };
    }
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(PRODUCTS_ENDPOINT, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(`API returned HTTP ${response.status}`);
    }

    const data = await response.json();
    if (!Array.isArray(data)) {
      throw new Error("Unexpected response format from product API.");
    }

    writeProductCache(data);
    return { items: data, source: "network" };
  } catch (error) {
    // Fallback to stale cache if offline or API fails
    const stale = readProductCache();
    if (stale && Array.isArray(stale.items) && stale.items.length > 0) {
      return {
        items: stale.items,
        source: "stale-cache",
        warning: "Showing saved offline catalog because the live API could not be reached."
      };
    }

    const message =
      error.name === "AbortError"
        ? "Request timed out while loading products. Please try again."
        : `Unable to load products (${error.message}). Check your internet connection and retry.`;

    throw new Error(message);
  } finally {
    clearTimeout(timeoutId);
  }
}

function readProductCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeProductCache(items) {
  try {
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ timestamp: Date.now(), items })
    );
  } catch {
    // Ignore storage quota errors
  }
}
