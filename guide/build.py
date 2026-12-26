#!/usr/bin/env python3
"""Builds the players' guide: guide/text/*.md → guide/<brand.file>-guide.pdf (CONTRACTS-M4 §4).
     node tools/build.mjs && TZ=UTC python3 guide/build.py      pictures, text, PDF
       --keep-pictures     the pictures of the last run
       --with draw / --without hide,world      parts on or off against guide/text/parts.json (writes to --out only)
       --out FILE          another PDF
     python3 guide/build.py --check [--release]     no browser: placeholders, claim ids, numbers, words, what has to stand together; with --release also that the PDF was built from exactly this text and these numbers
The build stops (exit 1) when
  - a {{placeholder}} can't be filled, or a claim or a picture doesn't exist
  - a number was typed by hand: about a study it has to stand in that claim, about the app it comes from a data file, anything else is written {{=7|why}}
  - a page of the text runs over its paper, a claim stands without the one its `say_beside` names, or a word is used that promises too much
  - the PDF names a file, another author, a time that isn't UTC, or has a link that isn't https

The text: small markdown. `=== id | flags | label` begins a page (flags: `if:draw`, `cover`, `plain`); # ## ### headings (# and ## become bookmarks), lists, tables, **bold**, *italic*, [text](address),
[^claim-id] a source ([^claim-id:1] or :2 where a claim has two), {{ref.claim-id}} its number, ![what it shows](picture){width}, ::: class … ::: a box, %name a … a piece made here (see PIECES)."""
import argparse, datetime, hashlib, html, json, os, pathlib, re, subprocess, sys, tempfile
os.environ['TZ'] = 'UTC'
ROOT = pathlib.Path(__file__).resolve().parent.parent; G = ROOT / 'guide'; TEXT = G / 'text'; PICS = G / 'pics'; MAKER = 'Chimera community'
esc = html.escape; bad = []
def fail(x): bad.append(x)
read = lambda p: (ROOT / p).read_text(encoding='utf-8'); js = lambda p: json.loads(re.search(r'\{.*\}', read(p), re.S).group(0))


# ---------- the numbers ----------
WORDS = 'no one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split()
def word(n): return WORDS[int(n)] if float(n) == int(float(n)) and 0 <= int(n) <= 20 else show(n)
def show(n): return f'{n:,}' if isinstance(n, int) else (f'{n:g}' if isinstance(n, float) else str(n))
FILTER = {'word': word, 'Word': lambda n: word(n).capitalize(), 'pct': lambda n: f'{round(n * 100)} %', 'nth': lambda n: 'no first second third fourth fifth'.split()[int(n)], 'min': lambda n: show(round(n / 60)), 'round': lambda n: show(round(n)), 'five': lambda n: show(int(5 * round(n / 5))), 'ten': lambda n: show(int(10 * round(n / 10))), 'less1': lambda n: show(n - 1), 'span': lambda n: f'about {int(5 * round(n / 5))} minutes' if n < 90 else f'about {int(n // 60)} hours' + (f' and {int(10 * round(n % 60 / 10))} minutes' if round(n % 60 / 10) else '')}

def numbers():
    """Everything the text may ask for, each from its own file."""
    season, measure, cat = read('docs/dev/receipts/season_check.txt'), read('docs/dev/receipts/measure_check.txt'), json.loads(read('docs/dev/catalogue.json'))
    if 'All checks hold.' not in season or 'All as the plan says.' not in measure: fail('a receipt in docs/dev/receipts/ has a failed line')
    def find(text, rx, what):
        m = re.search(rx, text)
        if not m: fail('not found in the receipts: ' + what)
        return [float(x) if '.' in x else int(x) for x in m.groups()] if m else [0] * 9
    d = {'brand': js('data/brand.js'), 'p': json.loads(read('docs/dev/params.json')), 'count': {k: len(v) if isinstance(v, (list, dict)) else v for k, v in cat.items()}, 'live': {}, 'week': {}, 'sim': {}}
    node = "import('" + (ROOT / 'tests/load.mjs').as_uri() + "').then(({ load }) => { const TR = load(), t = TR.registry; console.log(JSON.stringify({ kinds: t.filter(x => !x.case).length, cases: t.filter(x => x.case).reduce((s, x) => s + TR.places[x.place].ideas.filter(i => !TR.params.case.held_settings.includes(i.setting)).length, 0), version: TR.version, questions: TR.moves.name, played: TR.about.played, chimera: TR.about.chimera, visitors: Object.values(TR.places).filter(x => x.visitor).length })) })"
    r = subprocess.run(['node', '-e', node], capture_output=True, text=True, cwd=ROOT)
    if r.returncode: raise SystemExit('the app does not load: ' + r.stderr[-300:])
    d['live'] = json.loads(r.stdout.strip().splitlines()[-1]); n = d['live']['played']
    d['live']['people'] = 'No person outside the project has tested this version yet.' if n < 1 else f"{word(n).capitalize()} {'person has' if n == 1 else 'people have'} tested it so far."
    for w in d['p']['goal_rounds_per_week']:
        h, puzzles, cases, types, kinds, lines, _, _ = find(season, rf'\n\s*{w} \| ([\d.]+) \| (\d+) \| (\d+) \| (\d+) \| (\d+) \| (\d+) \| ([\d.]+) \| ([\d.]+) \|', f'the season at {w} rounds a week')
        d['week'][str(w)] = {'rounds': w, 'minutes': h * 60 / 12, 'puzzles': puzzles, 'cases': cases, 'types': types, 'lines': lines}
    d['sim'] = dict(zip(('quick', 'middle', 'slow', 'opening', 'openingSlow'), find(season, r'A round takes ([\d.]+) min \(quick\), ([\d.]+) min \(middle\), ([\d.]+) min \(slow\); the introduction before the map ([\d.]+) min \(middle\), ([\d.]+) \(slow\)', 'length of a round')))
    d['sim']['dotted'], d['sim']['named'] = find(season, r'the first dotted line comes after (\d+) minutes of play, the first name after (\d+)', 'first line')
    d['sim']['players'], = find(season, r'^(\d+) players per cell', 'players per cell')
    three = measure[measure.index('3. Visitors'):] if '3. Visitors' in measure else ''
    for k in (30, 100): d['sim'][f'files{k}'], = find(three, rf'\n\s*{k} files: plus or minus [\d.]+ SD, ([\d.]+) of 100', f'visitors, {k} files')
    for k in (60, 100): d['sim'][f'draw{k}'], = find(measure, rf'\n\s*{k} files: 0\.2 SD is seen in \d+ %, 0\.3 SD is seen in (\d+) %', f'the draw, {k} files')
    d['sim']['falseUp'], = find(measure, r'no gain: "up" at ten hours \d+ %, by twenty hours (\d+) %', 'false up'); d['sim']['seenUp'], = find(measure, r'1 SD by twenty hours, 70 % of it by ten: "up" at ten hours \d+ %, by twenty hours (\d+) %', 'up')
    d['where'] = f"[{d['brand']['address'].replace('https://', '').rstrip('/')}]({d['brand']['address']})" if d['brand']['address'] else d['brand']['name'] + '’s web page'
    return d

def value(d, path):
    for k in path.split('.'):
        d = d[int(k)] if isinstance(d, list) else d[k]
    return d

def fill(text, d, where):
    def one(m):
        x = m.group(1).strip()
        if x.startswith('='):
            v, _, why = x[1:].partition('|')
            if not why.strip(): fail(f'{where}: {{{{{x}}}}} says no reason')
            return MARK + v.strip() + MARK
        path, *fs = [q.strip() for q in x.split('|')]
        if path.startswith('pageof.'): return MARK + '\x04' + path[7:] + '\x04' + MARK
        if path.startswith('ref.'): return MARK + '\x05' + path[4:] + '\x05' + MARK
        try: v = value(d, path)
        except (KeyError, IndexError, TypeError, ValueError): fail(f'{where}: nothing fills {{{{{x}}}}}'); return '?'
        for f in fs:
            if f not in FILTER: fail(f'{where}: no filter {f}'); return '?'
            v = FILTER[f](v)
        return MARK + (show(v) if not isinstance(v, str) else v) + MARK
    return re.sub(r'\{\{(.+?)\}\}', one, text)
MARK = '\x02'

def curly(t): return re.sub(r'"([^"]*)"', '“\\1”', t).replace("'", '’')
def plain(x): return re.sub(r'[,\s]', '', x)
def by_hand(text, claims, where):
    """Numbers that nobody filled in: each has to stand in one of the claims named in the same block."""
    known = ' '.join(json.dumps([c['text'], c['limits'], c['numbers'], c['source']['year']], ensure_ascii=False) for c in claims); have = {plain(x).rstrip('.') for x in re.findall(r'\d[\d,.]*', known)}
    have |= {str(round(float(x))) for x in have if re.fullmatch(r'\d+\.\d+', x)}
    t = re.sub(MARK + '.*?' + MARK, ' ', text, flags=re.S); t = re.sub(r'\]\([^)]*\)(\{[^}]*\})?|\[\^[\w-]+(:[12])?\]', ' ', t)
    for x in re.findall(r'\d[\d,.]*', t):
        if plain(x).rstrip('.') not in have: fail(f'{where}: the number {x} was typed by hand and no claim here has it: {" ".join(t.split())[:70]} …')


# ---------- the small markdown ----------
class Guide:
    def __init__(self, d, on):
        self.d, self.on = d, on; C = json.loads((G / 'claims.json').read_text(encoding='utf-8')); self.all = C; self.claims = {c['id']: c for c in C['claims']}
        self.refs, self.refOf, self.pages, self.used = [], {}, [], {}      # refs: sources in the order in which they are met · used: claim → page
    def ref(self, claim, page, which=None):
        """The number of a claim's source(s); which: 1 the source, 2 the one under `also`."""
        c = self.claims[claim]; self.used.setdefault(claim, page); out = []; both = [c['source']] + ([c['also']] if c.get('also') else [])
        if which and int(which) > len(both): fail(f'page {page}: {claim} has no source {which}'); which = None
        for s in both[int(which) - 1:int(which)] if which else both:
            key = s['link'] if not s.get('doi') else s['doi']
            if key not in self.refOf: self.refOf[key] = len(self.refs) + 1; self.refs.append((s, c, c.get('also') is s))
            out.append(self.refOf[key])
        return out
    def source_of(self, claim): s = self.claims[claim]['source']; return self.refOf[s['doi'] or s['link']]
    def inline(self, t, page):
        t = esc(t.replace(MARK, ''), quote=False).replace(' %', '\u00a0%')
        t = re.sub(r'\[\^([\w-]+)(?::([12]))?\]', lambda m: ('<sup>' + '<span class="vh">, </span>'.join(f'<a href="#s{n}" aria-label="Source {n}">{n}</a>' for n in self.ref(m[1], page, m[2])) + '</sup>') if m[1] in self.claims else (fail(f'page {page}: no claim {m[1]}') or ''), t)
        t = re.sub(r'\[([^\]]+)\]\(([^)]+)\)', lambda m: f'<a href="{m[2]}">{m[1]}</a>', t)
        t = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t); return re.sub(r'(?<![*\w])\*(?!\s)(.+?)\*', r'<i>\1</i>', t)
    def block(self, lines, page):
        out, i, para = [], 0, []
        def flush():
            if para:
                t = ' '.join(para); para.clear(); self.numbers(t, page); out.append(f'<p>{self.inline(t, page)}</p>')
        while i < len(lines):
            l = lines[i].rstrip(); i += 1
            if not l.strip(): flush(); continue
            if l.startswith(':::'):
                flush(); cls, deep, inner = l[3:].strip(), 1, []
                while i < len(lines):
                    q = lines[i].rstrip(); i += 1
                    if q.startswith(':::'):
                        deep += 1 if q[3:].strip() else -1
                        if not deep: break
                    inner.append(q)
                if deep: fail(f'page {page}: ::: {cls} is not closed')
                out.append(f'<div class="{cls}">{self.block(inner, page)}</div>'); continue
            m = re.match(r'(#{1,3}) (.+)', l)
            if m: flush(); self.numbers(m[2], page); n = len(m[1]); out.append(f'<h{n}>{self.inline(m[2], page)}</h{n}>'); continue
            m = re.match(r'!\[(.+?)\]\(([\w.-]+)\)(?:\{(.+?)\})?(.*)$', l)
            if m: flush(); out.append(self.picture(*m.groups()[:3], page) if not m[4].strip() else self.picture(m[1], m[2], m[3], page, m[4].strip())); continue
            if l.startswith('%'): flush(); name, _, rest = l[1:].partition(' '); out.append(getattr(self, 'piece_' + name)(rest.strip(), page) if hasattr(self, 'piece_' + name) else fail(f'page {page}: no piece {name}') or ''); continue
            if re.match(r'(- |\d+\. )', l):
                flush(); num = l[0] != '-'; items = [re.sub(r'^(- |\d+\. )', '', l)]
                while i < len(lines) and (re.match(r'(- |\d+\. )', lines[i]) or lines[i].startswith('  ')): q = lines[i].rstrip(); i += 1; items.append(re.sub(r'^(- |\d+\. )', '', q)) if not q.startswith('  ') else items.__setitem__(-1, items[-1] + ' ' + q.strip())
                for x in items: self.numbers(x, page)
                out.append(f'<{"ol" if num else "ul"}>' + ''.join(f'<li>{self.inline(x, page)}</li>' for x in items) + f'</{"ol" if num else "ul"}>'); continue
            if l.startswith('|'):
                flush(); rows = [l]
                while i < len(lines) and lines[i].startswith('|'): rows.append(lines[i].rstrip()); i += 1
                cells = [[c.strip() for c in r.strip('|').split('|')] for r in rows if not re.fullmatch(r'\|[\s|:-]+\|', r)]
                for r in cells: self.numbers(' '.join(r), page)
                out.append('<table><thead><tr>' + ''.join(f'<th scope="col">{self.inline(c, page)}</th>' for c in cells[0]) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join((f'<th scope="row">{self.inline(c, page)}</th>' if not k else f'<td>{self.inline(c, page)}</td>') for k, c in enumerate(r)) + '</tr>' for r in cells[1:]) + '</tbody></table>'); continue
            para.append(l.strip())
        flush(); return '\n'.join(out)
    def numbers(self, t, page): by_hand(t, [self.claims[c] for c in re.findall(r'\[\^([\w-]+)(?::[12])?\]', t) if c in self.claims], f'page {page}')
    def picture(self, alt, name, size, page, cap=''):
        f = next((PICS / (name + e) for e in ('.svg', '.png') if (PICS / (name + e)).exists()), None)
        if not f: fail(f'page {page}: no picture {name} (guide/pictures.py makes them)'); return ''
        body = f'<div class="svg" role="img" aria-label="{esc(alt)}">{f.read_text(encoding="utf-8")}</div>' if f.suffix == '.svg' else f'<img src="{f.as_uri()}" alt="{esc(alt)}">'
        if cap: self.numbers(cap, page)
        return f'<figure class="p-{re.sub(r"[^a-z].*", "", name)}"{f" style=width:{size}" if size else ""}>{body}{f"<figcaption>{self.inline(cap, page)}</figcaption>" if cap else ""}</figure>'

    # ---------- PIECES ----------
    def piece_bars(self, a, page):
        """%bars claim-id | most | unit | label = value | label = value : two bars, the first one is the one the sentence is about. The values have to stand in the claim."""
        claim, most, unit, *rows = [x.strip() for x in a.split('|')]
        if claim not in self.claims: fail(f'page {page}: no claim {claim}'); return ''
        out = ''
        for k, r in enumerate(rows):
            label, _, v = r.rpartition('='); by_hand(v, [self.claims[claim]], f'page {page}, bars'); w = float(v) / float(most) * 100
            out += f'<div class="bar{" on" if not k else ""}"><span class="bl">{self.inline(label.strip(), page)}</span><span class="bt"><i style="width:{w:.1f}%"></i><b>{v.strip()}{(chr(160) + unit) if unit else ""}</b></span></div>'
        return f'<div class="bars">{out}</div>'
    def piece_plates(self, a, page):
        """%plates type = name | … : small pictures of puzzles"""
        out = ''
        for x in a.split('|'):
            t, _, n = [q.strip() for q in x.partition('=')]; f = PICS / f'plate-{t}.png'
            if not f.exists(): fail(f'page {page}: no picture of {t}'); continue
            out += f'<div class="plate"><div><img src="{f.as_uri()}" alt="A puzzle of {esc(n)}"></div><span>{esc(n)}</span></div>'
        return f'<div class="plates">{out}</div>'
    def piece_visitors(self, a, page): return '<div class="visitors">' + ''.join(f'<img src="{f.as_uri()}" alt="">' for f in sorted(PICS.glob('visitor-*.png')) if f.stem[8:] in a.split()) + '</div>'
    def piece_contents(self, a, page): return '\x03contents\x03'
    def piece_sources(self, a, page): return f'\x03sources {a}\x03'
    def sources(self, a, z):
        out = ''
        for n, (s, c, also) in list(enumerate(self.refs, 1))[a:z]:
            names = s['authors'].split('., '); who = esc(curly(s['authors'].replace(', et al.', ', and others') if len(names) < 7 else '., '.join(names[:3]) + '., and others')); link = 'https://doi.org/' + s['doi'] if s.get('doi') and s.get('doi_confirmed') else s['link']
            seen = c['read']['seen'].split(';'); eyes = seen[-1 if also else 0]; open_ = '' if link == s['link'] else f' · <a href="{esc(s["link"])}">copy we read</a>'
            out += f'<li id="s{n}" value="{n}">{who} ({s["year"]}). <i>{esc(curly(s["title"]))}</i>{"" if s["title"][-1] in "?!." else "."} {esc(s["journal"])}. <span class="go"><a href="{esc(link)}">{"DOI" if "doi.org" in link else "where to find it" if "own eyes" in eyes else "copy we read"}</a>{open_}{" · ●" if "own eyes" in eyes else ""}</span></li>'
        return f'<ol class="sources">{out}</ol>'

    # ---------- the pages ----------
    def make(self):
        for f in sorted(TEXT.glob('*.md')):
            t = re.sub(r'<!--.*?-->', '', f.read_text(encoding='utf-8'), flags=re.S); parts = re.split(r'^=== (.+)$', t, flags=re.M)
            if parts[0].strip(): fail(f'{f.name}: text before the first ===')
            for head, body in zip(parts[1::2], parts[2::2]):
                pid, flags, label = ([x.strip() for x in head.split('|')] + ['', ''])[:3]; flags = flags.split(); cond = [x[3:] for x in flags if x.startswith('if:')]; no = [x[4:] for x in flags if x.startswith('not:')]
                if not all(self.on.get(c) for c in cond) or any(self.on.get(c) for c in no): continue
                body = self.switch(body, f.name); n = len(self.pages) + 1; body = fill(body, self.d, f'{f.name}, {pid}')
                if '{{' in body or '}}' in body: fail(f'{f.name}, {pid}: an open placeholder')
                self.pages.append({'id': pid, 'n': n, 'flags': flags, 'label': label, 'html': self.block(body.split('\n'), n), 'raw': body})
        at = {p['id']: p['n'] for p in self.pages}
        for p in self.pages: p['html'] = re.sub('\x04(.+?)\x04', lambda m: f'<a href="#{m[1]}">{at[m[1]]}</a>' if m[1] in at else (fail(f'{p["id"]}: no page {m[1]}') or '?'), p['html'])
        for p in self.pages: p['html'] = re.sub('\x05(.+?)\x05', lambda m: f'<a href="#s{self.source_of(m[1])}">{self.source_of(m[1])}</a>' if m[1] in self.used else (fail(f'{p["id"]}: no page uses {m[1]}') or '?'), p['html'])
        self.numbered = [p for p in self.pages if p['label'] and 'more' not in p['flags']]
        for p in self.pages:
            p['html'] = p['html'].replace('\x03contents\x03', '<ol class="contents">' + ''.join(f'<li><a href="#{q["id"]}"><span>{esc(q["label"])}</span><b>{q["n"]}</b></a></li>' for q in self.numbered if q['id'] != p['id']) + '</ol>')
            p['html'] = re.sub('\x03sources (\\d*):(\\d*)\x03', lambda m: self.sources(int(m[1] or 0), int(m[2]) if m[2] else None), p['html'])
        total = sum(len(re.findall(r'<li id="s', p['html'])) for p in self.pages)
        if total != len(self.refs): fail(f'{len(self.refs)} sources are used, {total} stand on the pages of sources')
        for c, n in self.used.items():
            b = self.claims[c].get('say_beside'); near = {n}
            if b and b != 'closest-study' and self.used.get(b) != n: fail(f'{c} (page {n}) has to stand beside {b} (page {self.used.get(b)})')
        first = self.used.get('closest-study')
        for c, x in self.claims.items():
            if x['part'] == 'bets' and c in self.used and (not first or self.used[c] < first): fail(f'{c} stands before closest-study')
        self.left_out = [c for c in self.claims if c not in self.used]
        text = re.sub(r'<[^>]+>', ' ', ' '.join(p['html'] for p in self.pages if not p['id'].startswith('sources')))
        for w in (r'\bIQ\b', r'\bbrains?\b', r'smarter', r'\bproven\b', r'guarantee', r'\battribute\b', r'\binvariant\b', r'\bhypothes', r'neuro', r'—', r'\bsealed\b' if not self.on['draw'] else r'\x00'):
            for m in re.finditer(w, text, re.I): fail(f'the word "{m.group(0)}": … {" ".join(text[max(0, m.start() - 40):m.end() + 30].split())} …')
        for law in json.loads(read('docs/dev/catalogue.json'))['laws'].values():      # the thoughts behind the lines are not given away
            for x in (law['name'], law['tells']):
                if x.lower() in text.lower(): fail('a thought behind a line is given away: ' + x)
        return self
    def switch(self, t, name):
        """{if:draw} … {end} inside a page"""
        t = re.sub(r'^\{(if|not):(\w+)\}\n(.*?)^\{end\}\n', lambda m: m[3] if bool(self.on.get(m[2])) == (m[1] == 'if') else '', t, flags=re.S | re.M)
        if re.search(r'^\{(if|not|end)', t, re.M): fail(f'{name}: an open {{if}}')
        return t
    def page_html(self):
        strips = sorted(PICS.glob('strip-*.svg')); k = 0; out = []
        for p in self.pages:
            cls = ' '.join(['page'] + [f for f in p['flags'] if ':' not in f]); top = ''
            if '<h1>' in p['html'] and 'cover' not in p['flags'] and 'plain' not in p['flags']: top = f'<div class="strip" aria-hidden="true">{strips[k % len(strips)].read_text(encoding="utf-8").replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ', 1)}</div>' if strips else ''; k += 1
            label = p['label'] or next((q['label'] for q in reversed(self.pages[:p['n']]) if q['label']), ''); foot = '' if 'cover' in p['flags'] else f'<div class="foot"><span>{esc(label)}</span><b>{p["n"]}</b></div>'
            out.append(f'<section class="{cls}" id="{p["id"]}">{top}<div class="body"><div class="in">{p["html"]}</div></div>{foot}</section>')
        b = self.d['brand']; return f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>{esc(b["name"])}: the guide</title><style>{FONTS}{(G / "style.css").read_text(encoding="utf-8")}</style></head><body>{"".join(out)}</body></html>'
    def digest(self): return hashlib.sha256('\n'.join(p['html'] for p in self.pages).replace(ROOT.as_uri(), '').encode()).hexdigest()[:16]


# ---------- fonts ----------
FONTS = ''
def fonts(folder):
    """Fixed weights of the app's typeface: a font with variable weight would be drawn into the PDF letter by letter."""
    global FONTS; import types
    try: import brotli  # noqa: F401
    except ImportError:
        b = types.ModuleType('brotli'); b.MODE_FONT = 2; b.compress = None
        b.decompress = lambda x: subprocess.run(['node', '-e', 'const c=[];process.stdin.on("data",x=>c.push(x)).on("end",()=>process.stdout.write(require("zlib").brotliDecompressSync(Buffer.concat(c))))'], input=x, capture_output=True, check=True).stdout
        sys.modules['brotli'] = b
    from fontTools.ttLib import TTFont; from fontTools.varLib import instancer
    for name, w, mono in (('a', 400, 0), ('b', 700, 0), ('c', 800, 0), ('m', 700, 1)):
        f = instancer.instantiateVariableFont(TTFont(ROOT / 'assets/fonts/recursive.woff2'), {'wght': w, 'MONO': mono}); f.flavor = None; p = pathlib.Path(folder) / f'{name}.ttf'
        for n in f['name'].names:
            if n.nameID == 6: n.string = f'Recursive-{ {"a": "Regular", "b": "Bold", "c": "ExtraBold", "m": "MonoBold"}[name] }'
        f.save(p); FONTS += f'@font-face{{font-family:{"Mono" if mono else "Recursive"};font-weight:{w};src:url({p.as_uri()})}}'


# ---------- the PDF ----------
LOOK = """() => [...document.querySelectorAll('.page')].map((p, k) => { if (p.matches('.cover')) return { n: k + 1, id: p.id, full: 100, out: [] }; const b = p.querySelector('.body'), i = p.querySelector('.body>.in'), B = b.getBoundingClientRect(), P = p.getBoundingClientRect(), out = [];
  for (const n of i.querySelectorAll('*')) { if (n.closest('svg') || n.closest('.vh')) continue; const r = n.getBoundingClientRect(); if (r.width && (r.right > P.right - 20 && !n.closest('.bleed') || r.left < P.left + 20 && !n.closest('.bleed') || r.bottom > B.bottom + 1)) out.push(n.tagName + ' ' + n.className + ' ' + n.textContent.trim().slice(0, 30)); }
  for (const n of i.querySelectorAll('img')) if (!n.naturalWidth) out.push('picture missing ' + n.alt);
  return { n: k + 1, id: p.id, full: Math.round(i.getBoundingClientRect().height / B.height * 100), out: out.slice(0, 3) }; })"""
def pdf(guide, out):
    from playwright.sync_api import sync_playwright; import pikepdf
    with tempfile.TemporaryDirectory() as t:
        fonts(t); page = pathlib.Path(t) / 'guide.html'; page.write_text(guide.page_html(), encoding='utf-8'); raw = pathlib.Path(t) / 'raw.pdf'
        with sync_playwright() as pw:
            b = pw.chromium.launch(); p = b.new_context(timezone_id='UTC', locale='en-GB').new_page(); p.goto(page.as_uri()); p.evaluate('() => document.fonts.ready'); p.emulate_media(media='print', color_scheme='light'); p.set_viewport_size({'width': 559, 'height': 794}); looked = p.evaluate(LOOK)
            for x in looked:
                for o in x['out']: fail(f'page {x["n"]} ({x["id"]}) does not fit: {o}')
            print('how full the pages are: ' + ' '.join(f'{x["n"]}:{x["full"]}%' for x in looked)); p.pdf(path=str(raw), prefer_css_page_size=True, print_background=True, tagged=True, outline=True); b.close()
        now = datetime.datetime.now(datetime.timezone.utc); name = guide.d['brand']['name']; title = f'{name}: the guide'
        with pikepdf.open(raw) as f:
            if len(f.pages) != len(guide.pages): fail(f'{len(guide.pages)} pages were written, the PDF has {len(f.pages)}')
            for k in list(f.docinfo.keys()): del f.docinfo[k]
            for k, v in {'/Title': title, '/Author': MAKER, '/Creator': MAKER, '/Producer': MAKER, '/Subject': 'How to train with it, and the research behind each choice', '/CreationDate': now.strftime("D:%Y%m%d%H%M%S+00'00'"), '/ModDate': now.strftime("D:%Y%m%d%H%M%S+00'00'")}.items(): f.docinfo[k] = v
            with f.open_metadata(set_pikepdf_as_editor=False, update_docinfo=False) as m:
                m['dc:title'], m['dc:creator'], m['dc:rights'], m['dc:language'] = title, [MAKER], 'CC BY-SA 4.0', ['en']; m['pdf:Producer'], m['xmp:CreatorTool'] = MAKER, MAKER; m['xmp:CreateDate'] = m['xmp:ModifyDate'] = m['xmp:MetadataDate'] = now.strftime('%Y-%m-%dT%H:%M:%SZ')
            f.Root.Metadata.write(f.Root.Metadata.read_bytes().replace(b'x:xmptk="pikepdf"', b'x:xmptk="' + MAKER.encode() + b'"'))
            f.Root.ViewerPreferences = pikepdf.Dictionary(DisplayDocTitle=True); f.save(out, deterministic_id=True, object_stream_mode=pikepdf.ObjectStreamMode.generate, compress_streams=True)
        after(out, guide)

def after(out, guide):
    """The finished file, read again."""
    import pikepdf; sys.path.insert(0, str(ROOT / 'tools')); import privacy_check as P
    rep = P.Report(); P.check_blob(pathlib.Path(out).read_bytes(), str(out), 'the PDF', P.load_config(), rep); [fail(f'{w}: {r}: {x}') for w, r, x in rep.items]
    with pikepdf.open(out) as f:
        links, inside, names = 0, 0, set(); dests = f.Root.get('/Dests'); names |= {str(k)[1:] for k in dests.keys()} if dests is not None else set()
        def walk(o, n=0):
            if '/Names' in o:
                l = list(o.Names); names.update(str(x) for x in l[::2])
            for k in o.get('/Kids', []): walk(k)
        if '/Names' in f.Root and '/Dests' in f.Root.Names: walk(f.Root.Names.Dests)
        for n, pg in enumerate(f.pages, 1):
            for a in pg.get('/Annots', []):
                if a.get('/Subtype') != '/Link': continue
                act = a.get('/A'); uri = str(act.URI) if act is not None and '/URI' in act else None
                if uri is not None:
                    links += 1
                    if not uri.startswith('https://'): fail(f'page {n}: a link to {uri}')
                else:
                    inside += 1; d = a.get('/Dest', act.get('/D') if act is not None else None)
                    if d is None or (not isinstance(d, pikepdf.Array) and str(d).lstrip('/') not in names): fail(f'page {n}: a link inside the guide leads nowhere: {d}')
        marks = []
        with f.open_outline() as o:
            def down(l, deep=0):
                for x in l: marks.append('  ' * deep + x.title); down(x.children, deep + 1)
            down(o.root)
        print(f'{pathlib.Path(out).name}: {len(f.pages)} pages, {pathlib.Path(out).stat().st_size // 1024} KB, {links} links to the web, {inside} inside, {len(marks)} bookmarks, {len(guide.refs)} sources')


def main():
    a = argparse.ArgumentParser(); a.add_argument('--check', action='store_true'); a.add_argument('--release', action='store_true'); a.add_argument('--keep-pictures', action='store_true'); a.add_argument('--with', dest='plus', default=''); a.add_argument('--without', default=''); a.add_argument('--out'); o = a.parse_args()
    d = numbers(); on = json.loads((TEXT / 'parts.json').read_text(encoding='utf-8')); on['draw'] = bool(d['brand']['draw'])
    for x in filter(None, o.plus.split(',')): on[x] = True
    for x in filter(None, o.without.split(',')): on[x] = False
    if (o.plus or o.without) and not (o.out or o.check): raise SystemExit('--with and --without need --out: the guide itself is built from parts.json')
    if not o.check and not o.keep_pictures: sys.path.insert(0, str(G)); import pictures; pictures.make()
    g = Guide(d, on).make(); stamp = G / 'built.json'; main_ = G / f"{d['brand']['file']}-guide.pdf"
    if o.check:
        if o.release:
            if not d['brand']['address']: fail('data/brand.js has no address: the page about the home screen has to print it')
            got = json.loads(stamp.read_text()) if stamp.exists() else {}
            if got.get('text') != g.digest(): fail('the PDF was built from another text or other numbers: TZ=UTC python3 guide/build.py')
            if not main_.exists() or hashlib.sha256(main_.read_bytes()).hexdigest()[:16] != got.get('pdf'): fail(f'{main_.name} is not the file that was built last')
    elif not bad:
        out = pathlib.Path(o.out) if o.out else main_; pdf(g, out)
        if not o.out and not bad: stamp.write_text(json.dumps({'text': g.digest(), 'pdf': hashlib.sha256(out.read_bytes()).hexdigest()[:16], 'pages': len(g.pages)}) + '\n')
    if g.left_out: print('claims without a page: ' + ', '.join(g.left_out))
    for x in dict.fromkeys(bad): print('  FAIL ' + x)
    print(f'guide: {len(g.pages)} pages, {len(g.used)} claims, {len(bad)} failed'); sys.exit(1 if bad else 0)


if __name__ == '__main__': main()
