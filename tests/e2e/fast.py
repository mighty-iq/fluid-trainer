"""Imported by the browser tests that tap at once: the app doesn't wait 0.6 seconds after a result before "Next" counts (js/ui/item.js, LATE). late_tap_test.py tests that wait itself and doesn't import this."""
from playwright.sync_api import Browser
_page, _context = Browser.new_page, Browser.new_context
def new_page(self, **k): p = _page(self, **k); p.add_init_script('window.LATE_TAP=0'); return p
def new_context(self, **k): c = _context(self, **k); c.add_init_script('window.LATE_TAP=0'); return c
Browser.new_page, Browser.new_context = new_page, new_context
