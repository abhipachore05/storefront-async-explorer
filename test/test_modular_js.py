import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class ModularJSArchitectureTests(unittest.TestCase):
    def test_api_js_uses_async_await_fetch_and_cache(self):
        api_code = (ROOT / "api.js").read_text(encoding="utf-8")
        self.assertIn("export async function fetchProducts", api_code)
        self.assertIn("await fetch(", api_code)
        self.assertIn("localStorage.getItem", api_code)
        self.assertIn("localStorage.setItem", api_code)

    def test_app_js_imports_api_and_handles_dom_cart_and_errors(self):
        app_code = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('from "./api.js"', app_code)
        self.assertIn("renderSkeletonCards", app_code)
        self.assertIn("showErrorBanner", app_code)
        self.assertIn("localStorage.setItem(CART_STORAGE_KEY", app_code)
        self.assertIn("getFilteredAndSortedProducts", app_code)

    def test_index_html_loads_es_module(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn('type="module"', html)
        self.assertIn('src="app.js"', html)
        self.assertIn('id="error-banner"', html)


if __name__ == "__main__":
    unittest.main(verbosity=2)
