"""Draws the app icons from assets/icon.svg: python3 tools/icons.py. Only needed when the icon changes."""
import pathlib, re
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent; svg = (ROOT / 'assets/icon.svg').read_text()
square = svg.replace(' rx="14"', ''); small = re.sub(r'(<rect[^>]*/>)(.*)(</svg>)', r'\1<g transform="translate(32 32) scale(.78) translate(-32 -32)">\2</g>\3', square, flags=re.S)
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for name, size, art in (('icon-192', 192, svg), ('icon-512', 512, svg), ('icon-maskable', 512, small), ('icon-180', 180, square)):
        p = b.new_page(viewport={'width': size, 'height': size}); p.set_content(f'<style>*{{margin:0}}svg{{display:block;width:{size}px;height:{size}px}}</style>{art}')
        p.screenshot(path=str(ROOT / f'assets/{name}.png'), omit_background=True); p.close()
    b.close()
print('four icons')
