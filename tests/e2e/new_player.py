"""A browser page that stays open, for a tester who may only look and tap.
  python3 tests/e2e/new_player.py start NAME [--size 390x844] [--file dist/isoline.html] &     start it in the background
  python3 tests/e2e/new_player.py NAME shot            -> writes a picture, prints its path and the texts one can see
  python3 tests/e2e/new_player.py NAME tap 195 700     -> taps there (CSS pixels of the picture), then a picture
  python3 tests/e2e/new_player.py NAME type "words"  ·  key Enter  ·  wait 2  ·  scroll 300  ·  stop"""
import sys, os, socket, json, pathlib, time
ROOT = pathlib.Path(__file__).resolve().parents[2]; OUT = ROOT / 'tests/out'
def sock(n): return f'/tmp/new_player_{n}.sock'
if sys.argv[1] == 'start':
    from playwright.sync_api import sync_playwright
    name = sys.argv[2]; opt = dict(zip(sys.argv[3::2], sys.argv[4::2])); w, h = map(int, opt.get('--size', '390x844').split('x')); d = OUT / ('np_' + name); d.mkdir(parents=True, exist_ok=True)
    if os.path.exists(sock(name)): os.unlink(sock(name))
    s = socket.socket(socket.AF_UNIX); s.bind(sock(name)); s.listen(1); n = 0
    with sync_playwright() as pw:
        b = pw.chromium.launch(); c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=True, is_mobile=w < 700); p = c.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e))); p.goto(f"file://{ROOT}/{opt.get('--file', 'dist/isoline.html')}")
        while True:
            k, _ = s.accept(); a = json.loads(k.recv(65536).decode()); out = ''
            try:
                if a[0] == 'stop': k.send(b'stopped'); k.close(); break
                if a[0] == 'tap': p.touchscreen.tap(float(a[1]), float(a[2])) if w < 700 else p.mouse.click(float(a[1]), float(a[2])); p.wait_for_timeout(700)
                elif a[0] == 'type': p.keyboard.type(a[1])
                elif a[0] == 'key': p.keyboard.press(a[1]); p.wait_for_timeout(500)
                elif a[0] == 'wait': p.wait_for_timeout(int(float(a[1]) * 1000))
                elif a[0] == 'scroll': p.mouse.move(w / 2, h / 2); p.mouse.wheel(0, float(a[1])); p.wait_for_timeout(300)
                n += 1; f = d / f'{n:03d}.png'; p.screenshot(path=str(f)); t = p.evaluate("()=>[...document.querySelectorAll('body *')].filter(e=>!['SCRIPT','STYLE','NOSCRIPT'].includes(e.tagName)&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())).map(e=>{const r=e.getBoundingClientRect(),q=e.getClientRects().length;return q&&r.width>3&&r.top<innerHeight&&r.bottom>0&&getComputedStyle(e).visibility!=='hidden'?e.textContent.trim().slice(0,120)+' @'+Math.round(r.left+r.width/2)+','+Math.round(r.top+r.height/2):null}).filter(Boolean)")
                out = f'{f}\n' + '\n'.join(dict.fromkeys(t)) + ('\nPAGE ERRORS: ' + ' | '.join(errs[-3:]) if errs else '')
            except Exception as e: out = 'could not do that: ' + str(e)[:300]
            k.sendall(out.encode()); k.close()
        b.close()
    os.unlink(sock(name))
else:
    c = socket.socket(socket.AF_UNIX)
    for _ in range(60):
        try: c.connect(sock(sys.argv[1])); break
        except OSError: time.sleep(.5)
    c.sendall(json.dumps(sys.argv[2:]).encode()); r = b''
    while True:
        x = c.recv(65536)
        if not x: break
        r += x
    print(r.decode())
