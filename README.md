# Storefront Catalog Explorer (Modular Async JS & State Caching)

A lightweight, dependency-free storefront web app built with modular ES6 JavaScript (`api.js` and `app.js`) that fetches live product data from FakeStoreAPI, supports real-time search, category filtering, and sorting without page reloads, caches cart items and filter preferences in `localStorage`, and renders loading skeletons and error banners.

## Repository Structure

```text
storefront-async-explorer/
├── README.md
├── index.html                                     # Semantic storefront shell + module script entry
├── styles.css                                     # Responsive grid, skeleton shimmer, and error banner styles
├── api.js                                         # Async/await REST API client with timeout & localStorage cache
├── app.js                                         # DOM rendering, live search/tabs/sort, and cart persistence
├── docs/
│   └── screenshots/
│       └── storefront-async-demo.png              # Live catalog, filter controls, and saved cart screenshot
└── test/
    └── test_modular_js.py                         # Automated structural & module export verification
```

## Implemented Features

- **Async/Await REST Integration (`api.js`):** Queries `https://fakestoreapi.com/products` using `fetch()` and `AbortController` timeouts, caching responses in `localStorage` with an automatic offline fallback.
- **Instant DOM Filtering & Sorting (`app.js`):** Updates the product grid in real time as the user types in the search bar, switches category tabs, or changes the sort order (`price-asc`, `price-desc`, `rating-desc`, `title-asc`).
- **Client-Side State Persistence:** Saves cart items (`storefront_cart_v1`) and user filter/sort preferences (`storefront_prefs_v1`) in `localStorage` across browser refreshes.
- **Skeletons & Error Handling:** Displays animated loading skeleton cards while fetching and shows an accessible `role="alert"` error banner with a retry button if the network request fails.

## Run Locally

Because `index.html` loads `app.js` via `<script type="module">`, serve the folder over HTTP:

```bash
python -m http.server 3000
# Open http://127.0.0.1:3000 in your browser
```
