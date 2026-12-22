"""Puts pictures side by side: python3 tools/sheet.py out.png a.png b.png … (height 900)"""
import sys
from PIL import Image
ims = [Image.open(f).convert('RGB') for f in sys.argv[2:]]; h = 900; ims = [i.resize((round(i.width * h / i.height), h), Image.LANCZOS) for i in ims]; w = sum(i.width + 12 for i in ims); s = Image.new('RGB', (w, h), (120, 120, 120)); x = 0
for i in ims: s.paste(i, (x, 0)); x += i.width + 12
s.save(sys.argv[1])
