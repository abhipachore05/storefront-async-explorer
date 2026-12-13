// app.js - UI state management, live search/filter/sort, cart localStorage persistence, and skeleton states

import { fetchProducts } from "./api.js";

const CART_STORAGE_KEY = "storefront_cart_v1";
const PREFS_STORAGE_KEY = "storefront_prefs_v1";

const state = {
  allProducts: [],
  searchQuery: "",
  selectedCategory: "all",
  sortBy: "featured",
  cart: loadCart(),
  isLoading: false
};

const elements = {
  grid: document.getElementById("product-grid"),
  searchInput: document.getElementById("search-input"),
  categoryTabs: document.getElementById("category-tabs"),
  sortSelect: document.getElementById("sort-select"),
  errorBanner: document.getElementById("error-banner"),
  errorText: document.getElementById("error-text"),
  retryBtn: document.getElementById("retry-btn"),
  refreshBtn: document.getElementById("refresh-btn"),
  resultCount: document.getElementById("result-count"),
  cartCount: document.getElementById("cart-count"),
  cartList: document.getElementById("cart-list"),
  cartTotal: document.getElementById("cart-total"),
  clearCartBtn: document.getElementById("clear-cart-btn")
};

function loadCart() {
  try {
    const saved = localStorage.getItem(CART_STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.cart));
  } catch {
    // Ignore storage errors
  }
}

function loadPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(PREFS_STORAGE_KEY) || "{}");
    if (saved.selectedCategory) state.selectedCategory = saved.selectedCategory;
    if (saved.sortBy) {
      state.sortBy = saved.sortBy;
      if (elements.sortSelect) elements.sortSelect.value = saved.sortBy;
    }
  } catch {
    // Ignore malformed preferences
  }
}

function savePreferences() {
  try {
    localStorage.setItem(
      PREFS_STORAGE_KEY,
      JSON.stringify({
        selectedCategory: state.selectedCategory,
        sortBy: state.sortBy
      })
    );
  } catch {
    // Ignore storage errors
  }
}

function renderSkeletonCards(count = 6) {
  elements.grid.innerHTML = Array.from({ length: count })
    .map(
      () => `
      <article class="card skeleton-card" aria-hidden="true">
        <div class="skeleton-box skeleton-img"></div>
        <div class="skeleton-box skeleton-line short"></div>
        <div class="skeleton-box skeleton-line"></div>
        <div class="skeleton-box skeleton-line medium"></div>
      </article>`
    )
    .join("");
}

function showErrorBanner(message) {
  elements.errorText.textContent = message;
  elements.errorBanner.hidden = false;
}

function hideErrorBanner() {
  elements.errorBanner.hidden = true;
  elements.errorText.textContent = "";
}

function buildCategoryTabs(products) {
  const categories = ["all", ...new Set(products.map((item) => item.category))];
  elements.categoryTabs.innerHTML = categories
    .map((cat) => {
      const active = cat === state.selectedCategory;
      const label = cat === "all" ? "All Products" : cat.charAt(0).toUpperCase() + cat.slice(1);
      return `<button type="button" class="tab-btn ${active ? "active" : ""}" data-category="${escapeHtml(
        cat
      )}" aria-pressed="${active}">${escapeHtml(label)}</button>`;
    })
    .join("");
}

function getFilteredAndSortedProducts() {
  const query = state.searchQuery.trim().toLowerCase();

  const filtered = state.allProducts.filter((item) => {
    const matchesCategory =
      state.selectedCategory === "all" || item.category === state.selectedCategory;
    const matchesQuery =
      !query ||
      item.title.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query);
    return matchesCategory && matchesQuery;
  });

  const sorted = [...filtered];
  if (state.sortBy === "price-asc") {
    sorted.sort((a, b) => a.price - b.price);
  } else if (state.sortBy === "price-desc") {
    sorted.sort((a, b) => b.price - a.price);
  } else if (state.sortBy === "rating-desc") {
    sorted.sort((a, b) => (b.rating?.rate || 0) - (a.rating?.rate || 0));
  } else if (state.sortBy === "title-asc") {
    sorted.sort((a, b) => a.title.localeCompare(b.title));
  }

  return sorted;
}

function renderProducts() {
  const visibleItems = getFilteredAndSortedProducts();
  elements.resultCount.textContent = `Showing ${visibleItems.length} of ${state.allProducts.length} items`;

  if (visibleItems.length === 0) {
    elements.grid.innerHTML = `
      <div class="empty-state">
        <p>No matching products found for "${escapeHtml(state.searchQuery)}".</p>
      </div>`;
    return;
  }

  elements.grid.innerHTML = visibleItems
    .map(
      (item) => `
      <article class="card product-card">
        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy" />
        <span class="badge">${escapeHtml(item.category)}</span>
        <h3 class="product-title">${escapeHtml(item.title)}</h3>
        <div class="product-meta">
          <span class="price">$${Number(item.price).toFixed(2)}</span>
          <span class="rating">★ ${item.rating?.rate ?? "4.5"} (${item.rating?.count ?? 0})</span>
        </div>
        <button type="button" class="btn btn-primary add-cart-btn" data-id="${item.id}">
          Add to Cart
        </button>
      </article>`
    )
    .join("");
}

function renderCart() {
  const totalQty = state.cart.reduce((sum, entry) => sum + entry.qty, 0);
  const totalAmount = state.cart.reduce((sum, entry) => sum + entry.price * entry.qty, 0);

  elements.cartCount.textContent = String(totalQty);
  elements.cartTotal.textContent = `$${totalAmount.toFixed(2)}`;

  if (state.cart.length === 0) {
    elements.cartList.innerHTML = `<li class="muted">Your cart is empty. Items stay saved in localStorage.</li>`;
    return;
  }

  elements.cartList.innerHTML = state.cart
    .map(
      (entry) => `
      <li class="cart-item">
        <div>
          <strong>${escapeHtml(entry.title)}</strong>
          <div class="muted">$${entry.price.toFixed(2)} × ${entry.qty}</div>
        </div>
        <button type="button" class="btn btn-small remove-cart-btn" data-remove-id="${entry.id}" aria-label="Remove ${escapeHtml(
        entry.title
      )}">Remove</button>
      </li>`
    )
    .join("");
}

function addToCart(productId) {
  const product = state.allProducts.find((p) => p.id === productId);
  if (!product) return;

  const existing = state.cart.find((item) => item.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    state.cart.push({
      id: product.id,
      title: product.title,
      price: Number(product.price),
      qty: 1
    });
  }

  saveCart();
  renderCart();
}

function removeFromCart(productId) {
  state.cart = state.cart.filter((item) => item.id !== productId);
  saveCart();
  renderCart();
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

async function initCatalog(forceRefresh = false) {
  hideErrorBanner();
  renderSkeletonCards(6);

  try {
    const { items, warning } = await fetchProducts({ forceRefresh });
    state.allProducts = items;
    if (warning) showErrorBanner(warning);
    buildCategoryTabs(items);
    renderProducts();
  } catch (err) {
    elements.grid.innerHTML = "";
    showErrorBanner(err.message);
  }
}

function bindEvents() {
  elements.searchInput.addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    renderProducts();
  });

  elements.categoryTabs.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-category]");
    if (!btn) return;
    state.selectedCategory = btn.getAttribute("data-category");
    savePreferences();
    buildCategoryTabs(state.allProducts);
    renderProducts();
  });

  elements.sortSelect.addEventListener("change", (e) => {
    state.sortBy = e.target.value;
    savePreferences();
    renderProducts();
  });

  elements.grid.addEventListener("click", (e) => {
    const addBtn = e.target.closest("[data-id]");
    if (!addBtn) return;
    addToCart(Number(addBtn.getAttribute("data-id")));
  });

  elements.cartList.addEventListener("click", (e) => {
    const remBtn = e.target.closest("[data-remove-id]");
    if (!remBtn) return;
    removeFromCart(Number(remBtn.getAttribute("data-remove-id")));
  });

  elements.clearCartBtn.addEventListener("click", () => {
    state.cart = [];
    saveCart();
    renderCart();
  });

  elements.retryBtn.addEventListener("click", () => initCatalog(true));
  elements.refreshBtn.addEventListener("click", () => initCatalog(true));
}

loadPreferences();
renderCart();
bindEvents();
initCatalog(false);
