#!/usr/bin/env python3
"""Privacy check: inspects exactly what a push would publish, commit data included.

The owner publishes under a handle, and nothing this tool publishes may lead back to who they
are or where they live. Run this before every push. The pre-push hook in tools/githooks/ runs
it automatically once `git config core.hooksPath tools/githooks` is set in the clone.

Usage
  python3 tools/privacy_check.py                     what `git push origin <current branch>` would publish
  python3 tools/privacy_check.py --push REMOTE BRANCH
  python3 tools/privacy_check.py --hook REMOTE [URL] the pre-push hook form (ref lines on stdin)
  python3 tools/privacy_check.py --tree REF          every file at REF (a full pass; no commit data)
  python3 tools/privacy_check.py --zip FILE          every member of a zip (build zips with `git archive`)
  python3 tools/privacy_check.py --release [FILE]    the playtest must be off by itself: in data/brand.js, or in FILE, which is then looked at like with --zip
  python3 tools/privacy_check.py --self-test         known-bad samples must fail, clean ones pass
  python3 tools/privacy_check.py --history [REF…]    every commit reachable from REF (default: all refs), as if pushed
  Any form may start with --repo PATH to check another clone (private values still come from this one).

It fails (exit 1) on any of these:
  - an author or committer email that is not a noreply address;
  - a commit time that is not in UTC (offset +0000);
  - a link to a chat, a session or a private page (claude.ai pages, shared chats, Discord message
    links, the harness's session-link line in a commit message);
  - an email address outside the allowlist;
  - the timezone name in the TZ variable (also its city part);
  - a home-folder path (a user folder under /home or /Users, the root user's home, a Windows user folder);
  - a time labelled UTC that lies after its commit's own time (a local clock written as UTC);
  - a session folder or session id (the harness's /tmp scratchpad path carries the chat session's id);
  - a time with another offset than UTC, or with the short name of a zone;
  - camera or location metadata in an image (EXIF make, model or GPS; XMP GPS), and any other text or date in a picture
    (PNG text, EXIF artist or software, a comment): our pictures carry none;
  - a browser string or a playtest report;
  - six or more words in a row from BRIEF.md (as they stand there; titles and the like are let through by `allow_run`);
  - any of these in the name of a file, a branch or a tag, or in what a tag says;
  - in a PDF (its information and its XMP): an author, creator or producer other than the Chimera community, a date that
    isn't marked as UTC, or information that can't be read (encrypted, or a filter this script doesn't know);
  - a file identical (SHA-256) to one the owner sent;
  - a file named like a private one (BRIEF.md, RULES.md, .privacy.local);
  - any private string listed in .privacy.local or in PRIVACY_STRINGS.

No private value lives in this file. They come from the environment or from the git-ignored file
.privacy.local at the repository root, one per line:
  string: TEXT          a private string (a name, an email, a domain, a place); case-insensitive
  sent_dir: PATH        a folder whose files the owner sent (hashed; default: /mnt/user-data/attachments
                        and /mnt/user-data/uploads when they exist)
  sha256: HEX           the hash of a file the owner sent
  allow_email: ADDRESS  a public address that may appear (for example in a vendored licence)
  allow_run: TEXT       words that stand in BRIEF.md and may be public too (the title of a paper, a term)
Environment: TZ, PRIVACY_STRINGS (separated by '|'), PRIVACY_SENT_DIRS (separated by ':').
"""
import hashlib
import io
import os
import pathlib
import re
import subprocess
import sys
import zipfile
import zlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
ZERO = '0' * 40

NOREPLY = re.compile(r'^(?:noreply@anthropic\.com|noreply@github\.com|(?:\d+\+)?[A-Za-z0-9-]+@users\.noreply\.github\.com)$', re.I)
EMAIL = re.compile(r'(?<![\w.%+-])[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,24}\b')
LINKS = re.compile(
    r'claude\.ai/[^\s)>\]"\'`]*'                          # any host of it: chats, sessions, artifacts, projects
    r'|\bClaude-Session\s*:'                              # the harness's session-link line
    r'|\b(?:chatgpt\.com|chat\.openai\.com)/(?:share|c|g)/[^\s)>\]"\']*'
    r'|\bgemini\.google\.com/(?:share|app)/[^\s)>\]"\']*'
    r'|\bdiscord(?:app)?\.com/channels/\d+[^\s)>\]"\']*'  # links to Discord messages (invites are fine)
    , re.I)
HOME = re.compile(r'(?<![\w.~-])(?:/home/[A-Za-z0-9._-]+/|/root(?=/)|/Users/[A-Za-z0-9._ -]+/|[A-Za-z]:\\{1,2}Users\\{1,2}[^\\\s"\']+)')
# Obviously invented user names that test fixtures may use in a sample path; a real user folder is still caught.
FAKE_USERS = {'someone', 'example', 'username'}


def home_user(path):
    """The user-folder name inside a matched home path ('' for the root user's home)."""
    parts = [p for p in re.split(r'[\\/]+', path) if p]
    for i, p in enumerate(parts):
        if p in ('home', 'Users') and i + 1 < len(parts):
            return parts[i + 1].lower()
    return ''
SESSION = re.compile(r'/tmp/claude-\d+/[^\s`)\]"\']*|\bsession_[A-Za-z0-9]{16,}\b')
PRIVATE_NAMES = {'BRIEF.md', 'RULES.md', '.privacy.local'}
IMAGE_EXT = re.compile(r'\.(png|jpe?g|webp|gif|tiff?|heic|avif)$', re.I)


# Times that say where somebody is: an offset that isn't zero (noon on 1 January 2026 is the made-up time of the samples below), or the short name of a zone behind a clock time (the names of the whole world, so the list says nothing).
OFFSET = re.compile(r'\b(?!2026-01-01T12:00:00)20\d\d-\d\d-\d\d[T ]\d\d:\d\d(?::\d\d(?:\.\d+)?)? ?[+\u2212-](?!00:?00\b)\d\d:?\d\d\b|\b(?:UTC|GMT) ?[+\u2212-] ?(?!0?0(?::?00)?\b)\d{1,2}(?::?\d\d)?\b')
ZONE = re.compile(r'\b\d{1,2}[:.]\d\d(?::\d\d)?(?: ?[ap]\.?m\.?)? \(?(?:EET|EEST|CET|CEST|MET|MEST|WET|WEST|BST|IST|MSK|TRT|GST|PKT|ICT|WIB|SGT|HKT|PHT|JST|KST|AWST|ACST|ACDT|AEST|AEDT|NZST|NZDT|SAST|EAT|CAT|WAT|BRT|ART|CLT|CLST|COT|PET|NST|NDT|AST|ADT|EST|EDT|CST|CDT|MST|MDT|PST|PDT|AKST|AKDT|HST)\b')
BROWSER = re.compile(r'(?<!user_agent=[\'"])Mozilla/\d\.\d \([^)\n]*;[^)\n]*\)')      # not the one a browser test gives itself
PLAYTEST = re.compile(r'\\?"format\\?"\s*:\s*\\?"playtest\\?"')
WORD = re.compile(r'[a-z0-9]+')
RUN = 6
MONTHS = {m: i + 1 for i, m in enumerate('January February March April May June July August September October November December'.split())}
LONG_STAMP = re.compile(r'\b(\d{1,2}) (' + '|'.join(MONTHS) + r') (20\d\d),? (?:at )?(\d\d):(\d\d) ?UTC\b')


def words_of(text):
    text = re.sub(r'(?<![\w.])[a-z.]{1,40}~\d{1,3}~[\w.~-]{1,90}', ' ', text)      # the code of a puzzle isn't words
    return WORD.findall(text.lower().replace('\u2019', '').replace("'", ''))


def runs_of(words):
    return zip(*(words[i:] for i in range(RUN)))


UTC_STAMP = re.compile(r'\b(20\d\d-\d\d-\d\d)[ T](\d\d):(\d\d)(?::\d\d)?\s*(?:UTC|Z)\b')


def future_utc_stamps(text, commit_iso, slack_min=20):
    """Times labelled UTC that lie after the commit's own time: usually a local clock written as UTC,
    which leaks the writer's offset. Returns the offending stamps."""
    import datetime as _dt
    try:
        ct = _dt.datetime.strptime(commit_iso.strip()[:19], '%Y-%m-%d %H:%M:%S')
    except ValueError:
        return []
    out = []
    for m in list(UTC_STAMP.finditer(text)) + list(LONG_STAMP.finditer(text)):
        day = m.group(1) if '-' in m.group(1) else f'{m.group(3)}-{MONTHS[m.group(2)]:02d}-{int(m.group(1)):02d}'
        try:
            t = _dt.datetime.strptime(f'{day} {m.group(m.re.groups - 1)}:{m.group(m.re.groups)}', '%Y-%m-%d %H:%M')
        except ValueError:
            continue
        if (t - ct).total_seconds() > slack_min * 60:
            out.append(m.group(0))
    return out


def git(*args, binary=False, check=True):
    r = subprocess.run(['git', *args], cwd=ROOT, capture_output=True)
    if check and r.returncode != 0:
        raise SystemExit(f'git {" ".join(args)} failed: {r.stderr.decode(errors="replace").strip()}')
    return r.stdout if binary else r.stdout.decode('utf-8', 'replace')


# ---------- private values (never stored in this file) ----------

def load_config_from(root):
    global ROOT
    keep, ROOT = ROOT, root
    try:
        return load_config()
    finally:
        ROOT = keep


def load_config():
    cfg = {'strings': [], 'sent_dirs': [], 'sha256': set(), 'allow_email': set(), 'runs': set()}
    allow = []
    f = ROOT / '.privacy.local'
    if f.exists():
        for line in f.read_text(encoding='utf-8').splitlines():
            if not line.strip() or line.lstrip().startswith('#') or ':' not in line:
                continue
            key, val = line.split(':', 1)
            key, val = key.strip().lower(), val.strip()
            if not val:
                continue
            if key == 'string':
                cfg['strings'].append(val)
            elif key == 'sent_dir':
                cfg['sent_dirs'].append(val)
            elif key == 'sha256':
                cfg['sha256'].add(val.lower())
            elif key == 'allow_email':
                cfg['allow_email'].add(val.lower())
            elif key == 'allow_run':
                allow.append(val)
    brief = ROOT / 'BRIEF.md'
    if brief.exists():
        cfg['runs'] = {r for r in runs_of(words_of(brief.read_text(encoding='utf-8'))) if sum(w.isalpha() for w in r) >= 3}      # rows of numbers say nothing
        for val in allow:
            cfg['runs'] -= set(runs_of(words_of(val)))
    cfg['strings'] += [s for s in os.environ.get('PRIVACY_STRINGS', '').split('|') if s.strip()]
    cfg['sent_dirs'] += [s for s in os.environ.get('PRIVACY_SENT_DIRS', '').split(':') if s.strip()]
    for d in ('/mnt/user-data/attachments', '/mnt/user-data/uploads'):
        if os.path.isdir(d):
            cfg['sent_dirs'].append(d)
    for d in cfg['sent_dirs']:
        for dirpath, _, files in os.walk(d):
            for name in files:
                try:
                    cfg['sha256'].add(hashlib.sha256(pathlib.Path(dirpath, name).read_bytes()).hexdigest())
                except OSError:
                    pass
    tz = os.environ.get('TZ', '').lstrip(':').strip()
    cfg['tz'] = []
    if tz and tz.upper() not in ('UTC', 'GMT', 'ZULU', 'ETC/UTC', 'ETC/GMT', 'UCT', 'UNIVERSAL'):
        cfg['tz'].append(tz)
        city = tz.split('/')[-1].replace('_', ' ')
        if len(city) >= 4 and city != tz:
            cfg['tz'].append(city)
    return cfg


# ---------- content checks ----------

class Report:
    def __init__(self):
        self.items = []

    def add(self, where, rule, detail):
        self.items.append((where, rule, detail))


def excerpt(text, m):
    a, b = max(0, m.start() - 30), min(len(text), m.end() + 30)
    return text[a:b].replace('\n', ' ')


def lines_with(text, sign):
    """The lines that hold a sign, so that a slow pattern isn't tried on the rest."""
    i = text.find(sign)
    while i >= 0:
        a, b = text.rfind('\n', 0, i) + 1, text.find('\n', i)
        b = len(text) if b < 0 else b
        yield text[max(a, i - 400):min(b, i + 400)] if b - a > 2000 else text[a:b]
        i = text.find(sign, min(b, i + 400) if b - a > 2000 else b)


LINK_SIGNS = ('claude', 'chatgpt', 'openai', 'gemini', 'discord')


def check_text(text, where, cfg, rep):
    low = text.lower()
    for m in LINKS.finditer(text) if any(s in low for s in LINK_SIGNS) else ():
        rep.add(where, 'link to a chat, session or private page', excerpt(text, m))
    for m in (m for part in lines_with(text, '@') for m in EMAIL.finditer(part)):
        addr = m.group(0).lower()
        if NOREPLY.match(addr) or addr in cfg['allow_email']:
            continue
        rep.add(where, 'email address outside the allowlist', m.group(0))
    for m in HOME.finditer(text):
        if home_user(m.group(0)) in FAKE_USERS:
            continue
        rep.add(where, 'home-folder path', excerpt(text, m))
    for m in SESSION.finditer(text):
        rep.add(where, 'session folder or session id', excerpt(text, m))
    for rule, what in ((OFFSET, 'a time that is not in UTC'), (ZONE, 'a time with the name of a zone'), (BROWSER, 'a browser string'), (PLAYTEST, 'a playtest report')):
        for m in rule.finditer(text):
            rep.add(where, what, excerpt(text, m))
    if cfg.get('runs'):
        w = words_of(text)
        if not cfg['runs'].isdisjoint(runs_of(w)):
            i = 0
            while i <= len(w) - RUN:
                j = i
                while j <= len(w) - RUN and tuple(w[j:j + RUN]) in cfg['runs']:
                    j += 1
                if j > i:
                    rep.add(where, 'words in a row from BRIEF.md', f'{j - i + RUN - 1} words, beginning with “{" ".join(w[i:i + 3])} …”')
                i = j + 1
    for s in cfg['tz']:
        i = low.find(s.lower())
        if i >= 0:
            rep.add(where, 'timezone name from TZ', text[max(0, i - 30):i + len(s) + 30].replace('\n', ' '))
    for s in cfg['strings']:
        if s.lower() in low:
            rep.add(where, 'private string from .privacy.local or PRIVACY_STRINGS', '(value not shown)')


def png_parts(data):
    """(kind, content) of every part of a PNG that holds words, a date or EXIF."""
    out, i = [], 8
    while i + 8 <= len(data):
        n, kind = int.from_bytes(data[i:i + 4], 'big'), data[i + 4:i + 8]
        if kind in (b'tEXt', b'zTXt', b'iTXt', b'tIME', b'eXIf'):
            out.append((kind.decode(), data[i + 8:i + 8 + n]))
        i += n + 12
    return out


def image_text(data, where, rep):
    """Our pictures carry no words and no dates at all, so any of them is a finding. The content isn't printed."""
    if data[:8] == b'\x89PNG\r\n\x1a\n':
        for kind, body in png_parts(data):
            rep.add(where, 'text, a date or EXIF in a picture', kind + ('' if kind in ('tIME', 'eXIf') else ' ' + body.split(b'\x00')[0].decode('latin-1')[:40]))
        return
    try:
        from PIL import Image, ExifTags
        im = Image.open(io.BytesIO(data)); ex = im.getexif()
        tags = dict(ex); tags.update(ex.get_ifd(0x8769))
    except Exception:
        if b'Exif\x00\x00' in data[:65536] or b'http://ns.adobe.com/xap' in data[:65536]:
            rep.add(where, 'text, a date or EXIF in a picture', 'EXIF or XMP marker present')
        return
    for tag, val in tags.items():
        if isinstance(val, (str, bytes)) and len(val) and tag not in (0x9000, 0xA000, 0x9101, 0xA300, 0xA301):      # versions and channel orders are no words
            rep.add(where, 'text, a date or EXIF in a picture', ExifTags.TAGS.get(tag, hex(tag)))
    for key in ('comment', 'xmp', 'XML:com.adobe.xmp', 'photoshop'):
        if (im.info or {}).get(key):
            rep.add(where, 'text, a date or EXIF in a picture', key)


def check_name(name, where, cfg, rep):
    """The name of a file, a branch or a tag: as it stands, and with its signs read as spaces."""
    check_text(name + '\n' + re.sub(r'[-_./+]+', ' ', name), where + ' (its name)', cfg, rep)


def image_meta(data, where, rep):
    image_text(data, where, rep)
    try:
        from PIL import Image
    except ImportError:
        if b'Exif\x00\x00' in data or b'GPS' in data[:65536]:
            rep.add(where, 'image metadata (install Pillow to inspect it)', 'EXIF or GPS marker present')
        return
    try:
        im = Image.open(io.BytesIO(data))
    except Exception:
        return
    try:
        ex = im.getexif()
    except Exception:
        ex = {}
    bad = [name for tag, name in ((0x010F, 'camera make'), (0x0110, 'camera model'), (0x8825, 'GPS')) if tag in ex]
    if bad:
        rep.add(where, 'camera or location metadata in an image', ', '.join(bad))
    for key, val in (im.info or {}).items():
        sval = val.decode('latin-1', 'replace') if isinstance(val, bytes) else str(val)
        if re.search(r'GPS|Latitude|Longitude|\bLocation\b|\bMake\b|\bModel\b', f'{key} {sval}', re.I) and key not in ('dpi', 'icc_profile'):
            rep.add(where, 'camera or location metadata in an image', f'{key}')


PDF_MAKER = 'Chimera community'      # the only name a PDF of ours may carry
PDF_ESC = {b'n': b'\n', b'r': b'\r', b't': b'\t', b'b': b'\b', b'f': b'\f'}
PDF_STRING = rb'\((?:[^()\\]|\\.|\((?:[^()\\]|\\.)*\))*\)|<[0-9A-Fa-f\s]*>'
PDF_UTC = re.compile(r"^D:\d{4,14}(?:Z(?:00'?00'?)?|[+-]00'?(?:00'?)?)$")
XMP_UTC = re.compile(r'^\d{4}-\d\d-\d\dT[\d:.]+(?:Z|[+-]00:00)$')


def pdf_string(raw):
    """The text of a string as it stands in a PDF: (literal) or <hex>, one byte a letter or UTF-16."""
    if raw[:1] == b'<':
        h = re.sub(rb'\s', b'', raw[1:-1]); out = bytes.fromhex((h + b'0' * (len(h) % 2)).decode())
    else:
        out = re.sub(rb'\\([0-7]{1,3}|\r?\n|.)', lambda m: bytes([int(m[1], 8) & 255]) if m[1][:1].isdigit() else b'' if m[1][-1:] == b'\n' else PDF_ESC.get(m[1], m[1]), raw[1:-1], flags=re.S)
    if out[:2] in (b'\xfe\xff', b'\xff\xfe'):
        return out.decode('utf-16', 'replace')
    return out[3:].decode('utf-8', 'replace') if out[:3] == b'\xef\xbb\xbf' else out.decode('latin-1')


def pdf_parts(data):
    """The file as it is, and every stream that can be unpacked."""
    parts = [data]
    for m in re.finditer(rb'stream\r?\n(.*?)\r?\n?endstream', data, re.S):
        try:
            parts.append(zlib.decompressobj().decompress(m.group(1)))
        except zlib.error:
            pass
    return parts


def pdf_text(data):
    """Everything readable: the bytes, and the strings once more as text, because a path or a name can stand there as UTF-16 or in hex."""
    parts = pdf_parts(data)
    strings = [pdf_string(m.group(0)) for x in parts for m in re.finditer(rb'\((?:\\376\\377|\xfe\xff)(?:[^()\\]|\\.)*\)|<[Ff][Ee][Ff][Ff][0-9A-Fa-f\s]*>', x, re.S)]
    return b'\n'.join(parts).decode('latin-1', 'replace') + '\n' + '\n'.join(strings)


def pdf_meta(data, where, rep):
    """Who made it, with what and when: the information dictionary (also inside object streams) and the XMP."""
    if re.search(rb'/Encrypt\s*(?:\d+\s+\d+\s+R|<<)', data):
        rep.add(where, 'an encrypted PDF', 'its information can’t be read'); return
    parts = pdf_parts(data); objects = b'\n'.join(p for p in parts if b'beginbfchar' not in p[:4000])
    for key, raw in re.findall(rb'/(Author|Creator|Producer|CreationDate|ModDate)\s*(' + PDF_STRING + rb'|\d+\s+\d+\s+R)', objects, re.S):
        key = key.decode()
        if raw.endswith(b'R'):
            rep.add(where, 'PDF information that can’t be read', f'{key} points to another object'); continue
        val = pdf_string(raw)
        if key in ('Author', 'Creator', 'Producer'):
            if val and val != PDF_MAKER:
                rep.add(where, f'PDF {key.lower()} is not the {PDF_MAKER}', val[:80])
        elif not PDF_UTC.match(val):
            rep.add(where, 'a PDF date that is not marked as UTC', f'{key} {val[:40]}')
    packets = [m.group(0).decode('utf-8', 'replace') for p in parts for m in re.finditer(rb'<rdf:RDF.*?</rdf:RDF>', p, re.S)]
    if re.search(rb'/Type\s*/Metadata', objects) and not packets:
        rep.add(where, 'PDF information that can’t be read', 'there is XMP, but not in a form this script knows')
    for x in packets:
        for key, val in re.findall(r'<(dc:creator|xmp:CreatorTool|pdf:Producer|pdf:Author|photoshop:\w+)\b[^>]*>(.*?)</\1>', x, re.S) + re.findall(r'\b(xmp:CreatorTool|pdf:Producer|pdf:Author|photoshop:\w+)="([^"]*)"', x):
            for v in (re.findall(r'<rdf:li[^>]*>(.*?)</rdf:li>', val, re.S) or [val]):
                if v.strip() and v.strip() != PDF_MAKER:
                    rep.add(where, f'XMP {key} is not the {PDF_MAKER}', v.strip()[:80])
        for key, val in re.findall(r'<(\w+:(?:\w*Date|when))\b[^>]*>([^<]*)<', x) + re.findall(r'\b(\w+:(?:\w*Date|when))="([^"]*)"', x):
            if not XMP_UTC.match(val.strip()):
                rep.add(where, 'an XMP date that is not marked as UTC', f'{key} {val.strip()[:40]}')


def check_blob(data, path, where, cfg, rep, seen=None):
    name = path.rsplit('/', 1)[-1]
    if name in PRIVATE_NAMES:
        rep.add(where, 'file named like a private one', name)
    if seen is not None:
        check_name(path, where, cfg, rep)
    digest = hashlib.sha256(data).hexdigest()
    if digest in cfg['sha256']:
        rep.add(where, 'file identical to one the owner sent', digest[:16])
    if IMAGE_EXT.search(path):
        image_meta(data, where, rep)
        return
    if path.lower().endswith('.pdf') or data[:5] == b'%PDF-':
        check_text(pdf_text(data), where, cfg, rep)
        pdf_meta(data, where, rep)
        return
    if path.lower().endswith('.zip') or data[:4] == b'PK\x03\x04':
        try:
            z = zipfile.ZipFile(io.BytesIO(data))
        except zipfile.BadZipFile:
            return
        for n in z.namelist():
            if not n.endswith('/'):
                check_blob(z.read(n), n, f'{where} > {n}', cfg, rep)
        return
    if b'\x00' in data[:8000]:
        # other binary files (fonts, compiled code): paths, session ids and private strings; the looser patterns would misfire
        raw = data.decode('latin-1')
        for m in HOME.finditer(raw):
            if home_user(m.group(0)) not in FAKE_USERS:
                rep.add(where, 'home-folder path in a binary file', m.group(0)[:60])
                break
        if SESSION.search(raw):
            rep.add(where, 'session folder or session id in a binary file', '(value not shown)')
        if any(s.lower() in raw.lower() for s in cfg['strings']):
            rep.add(where, 'private string from .privacy.local or PRIVACY_STRINGS', '(value not shown)')
        return
    check_text(data.decode('utf-8', 'replace'), where, cfg, rep)


# ---------- what a push publishes ----------

def commits_to_push(local_sha, remote_sha, remote):
    if local_sha == ZERO:
        return []  # a branch deletion publishes nothing
    known = remote_sha and remote_sha != ZERO and subprocess.run(
        ['git', 'cat-file', '-e', remote_sha], cwd=ROOT, capture_output=True).returncode == 0
    if known:
        return git('rev-list', '--reverse', local_sha, f'^{remote_sha}').split()
    return git('rev-list', '--reverse', local_sha, '--not', f'--remotes={remote}').split()


def check_commits(commits, cfg, rep):
    seen, names = set(), set()
    for c in commits:
        short = c[:7]
        meta = git('show', '-s', '--format=%an%x00%ae%x00%cn%x00%ce%x00%ai%x00%ci%x00%B', c).split('\x00')
        an, ae, cn, ce, ad, cd, body = (meta + [''] * 7)[:7]
        for role, email in (('author', ae), ('committer', ce)):
            if not NOREPLY.match(email.strip()):
                rep.add(f'commit {short}', f'{role} email is not a noreply address', email)
        for role, date in (('author', ad), ('committer', cd)):
            if not date.strip().endswith('+0000'):
                rep.add(f'commit {short}', f'{role} time is not in UTC', date.strip())
        check_text(f'{an}\n{cn}\n{body}', f'commit {short} message', cfg, rep)
        for line in git('diff-tree', '-r', '--root', '--no-commit-id', '-M', '--diff-filter=ACMRT', '--raw', c).splitlines():
            if not line.startswith(':') or '\t' not in line:
                continue
            fields, paths = line.split('\t', 1)
            sha = fields.split()[3]
            path = paths.split('\t')[-1]
            if sha in seen:
                if path not in names:
                    check_name(path, f'commit {short}: {path}', cfg, rep)
                names.add(path)
                continue
            names.add(path)
            seen.add(sha)
            data = git('cat-file', 'blob', sha, binary=True)
            check_blob(data, path, f'commit {short}: {path}', cfg, rep, seen)
            if b'\x00' not in data[:4096] and not path.startswith('tests/'):      # tests set made-up clocks
                for st in future_utc_stamps(data.decode('utf-8', 'ignore'), cd):
                    rep.add(f'commit {short}: {path}', 'a time labelled UTC lies after the commit (a local clock written as UTC?)', st)


def check_ref(ref, sha, cfg, rep):
    """A branch or a tag: its name, and what an annotated tag says and who made it."""
    name = re.sub(r'^refs/(?:heads|tags|remotes)/', '', ref)
    check_name(name, ref, cfg, rep)
    if sha == ZERO or git('cat-file', '-t', sha, check=False).strip() != 'tag':
        return
    text = git('cat-file', 'tag', sha)
    m = re.search(r'^tagger (.*) <(.*?)> \d+ ([+-]\d{4})$', text, re.M)
    if m:
        if not NOREPLY.match(m.group(2)):
            rep.add(ref, 'tagger email is not a noreply address', m.group(2))
        if m.group(3) != '+0000':
            rep.add(ref, 'tagger time is not in UTC', m.group(3))
    check_text(text, ref + ' message', cfg, rep)


TEST_ON = re.compile(r'"test"\s*:\s*true|\bplaytest\s*:\s*true\b')
TEST_OFF = re.compile(r'"test"\s*:\s*false')


def check_release(text, where, rep):
    """In a release the playtest is off until a player switches it on."""
    if TEST_ON.search(text):
        rep.add(where, 'playtest is on by itself in a release', 'build with: node tools/build.mjs --release')
    elif not TEST_OFF.search(text):
        rep.add(where, 'nothing says that the playtest is off', 'data/brand.js needs "test": false')


def check_tree(ref, cfg, rep):
    for line in git('ls-tree', '-r', ref).splitlines():
        meta, path = line.split('\t', 1)
        kind, sha = meta.split()[1:3]
        if kind == 'blob':
            check_blob(git('cat-file', 'blob', sha, binary=True), path, f'{ref}:{path}', cfg, rep, set())


def self_test():
    """Known-bad samples must fail and clean ones pass. The samples are assembled at run time so
    that this file never contains them whole (it is checked like any other file)."""
    cfg = {'strings': ['priv' + 'atevalue'], 'sha256': set(), 'allow_email': set(), 'tz': ['Mars/' + 'Olympus', 'Olym' + 'pus']}
    bad = ['https://claude' + '.ai/chat/abc', 'Claude' + '-Session: x', 'mail someone' + '@' + 'example.org',
           '/ho' + 'me/alice/notes', '/ro' + 'ot/.config', 'C:' + '\\Users\\Bob\\x', '/Us' + 'ers/Carol/x',
           'zone Mars/' + 'Olympus', 'a privatevalue'.replace('privatevalue', 'priv' + 'atevalue'),
           'https://discord' + '.com/channels/1/2/3', '/tmp/claude-' + '0/-x/abc/scratchpad/f', 'session' + '_01ABCDEFGHIJKLMNOPQRS',
           'file:///ho' + 'me/someones/x.js', '/Us' + 'ers/Example2/x']
    good = ['https://discord.gg/chmr', 'Co-Authored-By: Claude <noreply' + '@anthropic.com>',
            'https://docs.claude.com/en/docs', 'home/away', 'tests/e2e/out/x.png', '12345+someone' + '@users.noreply.github.com',
            'file:///ho' + 'me/someone/parallax/js/ui/play.js', 'C:' + '\\Users\\username\\x']
    zone, ua = 'E' + 'ST', 'Mozilla' + '/5.0 (X11; Linux x86_64) Gecko/1'
    cfg['runs'] = set(runs_of(words_of('the green horse sleeps under my old kitchen table')))
    bad += ['saved 2026-12-26T20:00:00' + '+05:30', 'at 2026-12-26 20:00 ' + '-0800', 'noon in UTC' + '+3', 'Sat Dec 26 20:00:01 ' + zone + ' 2026', 'at 8:15 pm ' + zone, '{"ua":"' + ua + '"}',
            '{"format"' + ': "playtest","app":"1"}', '{\\"format\\"' + ':\\"playtest\\"}', 'so The green horse sleeps, under my chair']
    good += ['2026-12-26T20:00:00+00:00', '2026-12-26 20:00 +0000', '20:00 UTC', 'pages 12:30 E' + 'STONIA', 'ratio 10:15 is best', "format: 'playtest'", 'a green horse sleeps under your old kitchen table', '2026-12-26 to 2026-12-28']
    ok = True
    for s in bad:
        rep = Report(); check_text(s, 'sample', cfg, rep)
        if not rep.items:
            ok = False; print('self-test: not caught:', s)
    for s in good:
        rep = Report(); check_text(s, 'sample', cfg, rep)
        if rep.items:
            ok = False; print('self-test: false alarm:', s, rep.items)
    rep = Report(); check_blob(b'\x00\x01' + ('/ho' + 'me/alice/notes').encode() + b'\x00', 'x.pyc', 'sample', cfg, rep)
    if not rep.items:
        ok = False; print('self-test: not caught: a home folder inside a binary file')
    rep = Report(); check_blob(b'\x00\x01OTTO' + bytes(range(256)) * 8, 'font.woff2', 'sample', cfg, rep)
    if rep.items:
        ok = False; print('self-test: false alarm in a clean binary file', rep.items)
    # one good PDF, and the same with one thing wrong each: in the information, in the XMP, packed or as it is
    def small_pdf(author='Chimera ' + 'community', date="D:20260101120000+00'00'", xdate='2026-01-01T12:00:00Z', tool='Chimera ' + 'community', title=b'(The guide)', pack=False, more=b''):
        xmp = f'<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF><rdf:Description xmp:CreatorTool="{tool}"><dc:creator><rdf:Seq><rdf:li>{author}</rdf:li></rdf:Seq></dc:creator><xmp:CreateDate>{xdate}</xmp:CreateDate></rdf:Description></rdf:RDF></x:xmpmeta>'.encode()
        info = f'<</Author ({author})/Creator (Chimera community)/Producer <{"Chimera community".encode().hex()}>/CreationDate ({date})/Title '.encode() + title + b'>>'
        stream = lambda kind, x: b'<<' + kind + b'/Length %d>>\nstream\n%s\nendstream' % (len(x), x)
        body = b'1 0 obj\n' + (stream(b'/Type/ObjStm/Filter/FlateDecode', zlib.compress(info)) if pack else info) + b'\nendobj\n2 0 obj\n' + stream(b'/Type/Metadata/Subtype/XML' + (b'/Filter/FlateDecode' if pack else b''), zlib.compress(xmp) if pack else xmp) + b'\nendobj\n'
        return b'%PDF-1.7\n' + body + more + b'trailer <</Info 1 0 R>>\n%%EOF\n'
    path16 = ('/ho' + 'me/alice/guide.html').encode('utf-16')
    path16 = b'<' + (path16 if path16[:2] == b'\xfe\xff' else b'\xfe\xff' + ('/ho' + 'me/alice/guide.html').encode('utf-16-be')).hex().encode() + b'>'
    for pack in (False, True):
        rep = Report(); check_blob(small_pdf(pack=pack), 'guide.pdf', 'sample', cfg, rep)
        if rep.items:
            ok = False; print('self-test: false alarm in a clean PDF', rep.items)
        for what, args, rule in (('another author', {'author': 'Jane Doe'}, 'PDF author'), ('another author in the XMP', {'author': 'Jane Doe'}, 'XMP dc:creator'), ('a program that names itself', {'tool': 'Mozilla' + '/5.0 (X11)'}, 'XMP xmp:CreatorTool'), ('a date with an offset', {'date': "D:20260101120000+02'00'"}, 'a PDF date'),
                                 ('a date without a zone', {'date': 'D:20260101120000'}, 'a PDF date'), ('an XMP date with an offset', {'xdate': '2026-01-01T12:00:00+02:00'}, 'an XMP date'), ('a home folder in UTF-16', {'title': path16}, 'home-folder'), ('an encrypted PDF', {'more': b'<</Encrypt 9 0 R>>\n'}, 'an encrypted PDF')):
            rep = Report(); check_blob(small_pdf(pack=pack, **args), 'guide.pdf', 'sample', cfg, rep)
            if not any(x[1].startswith(rule) for x in rep.items):
                ok = False; print(f'self-test: not caught in a PDF{" with packed streams" if pack else ""}: {what}')
    # pictures: words, dates and EXIF, by hand, so that this works without Pillow
    part = lambda kind, body: len(body).to_bytes(4, 'big') + kind + body + zlib.crc32(kind + body).to_bytes(4, 'big')
    png = lambda *more: b'\x89PNG\r\n\x1a\n' + part(b'IHDR', b'\0\0\0\1\0\0\0\1\x08\0\0\0\0') + part(b'IDAT', zlib.compress(b'\0\0')) + b''.join(part(*m) for m in more) + part(b'IEND', b'')
    tag = lambda code, text: b'II*\0\x08\0\0\0\1\0' + code.to_bytes(2, 'little') + b'\2\0' + len(text).to_bytes(4, 'little') + (26).to_bytes(4, 'little') + b'\0\0\0\0' + text
    rep = Report(); check_blob(png(), 'a.png', 'sample', cfg, rep)
    if rep.items:
        ok = False; print('self-test: false alarm in a clean picture', rep.items)
    planted = [('PNG text', 'a.png', png((b'tEXt', b'Author\0Jane Doe'))), ('packed PNG text', 'a.png', png((b'zTXt', b'Comment\0\0' + zlib.compress(b'hello')))), ('a PNG date', 'a.png', png((b'tIME', b'\x07\xea\x0c\x1a\x14\0\0'))), ('EXIF in a PNG', 'a.png', png((b'eXIf', tag(0x013B, b'Jane Doe\0'))))]
    try:
        from PIL import Image
        for what, code in (('EXIF artist', 0x013B), ('EXIF date', 0x0132), ('EXIF software', 0x0131)):
            o, e = io.BytesIO(), Image.Exif(); e[code] = 'Something'; Image.new('RGB', (2, 2)).save(o, 'JPEG', exif=e); planted.append((what, 'a.jpg', o.getvalue()))
        o = io.BytesIO(); Image.new('RGB', (2, 2)).save(o, 'JPEG'); rep = Report(); check_blob(o.getvalue(), 'a.jpg', 'sample', cfg, rep)
        if rep.items:
            ok = False; print('self-test: false alarm in a clean photo', rep.items)
    except ImportError:
        print('self-test: photos not tried, Pillow is missing')
    for what, name, data in planted:
        rep = Report(); check_blob(data, name, 'sample', cfg, rep)
        if not any(x[1].startswith('text, a date') for x in rep.items):
            ok = False; print('self-test: not caught in a picture:', what)
    for name in ('notes/priv' + 'atevalue.md', 'the-green-horse_sleeps/under-my.txt', 'Olym' + 'pus-fix'):
        rep = Report(); check_name(name, 'sample', cfg, rep)
        if not rep.items:
            ok = False; print('self-test: not caught in a name:', name)
    rep = Report(); check_name('js/engine/level.js', 'sample', cfg, rep)
    if rep.items:
        ok = False; print('self-test: false alarm in a name', rep.items)
    for text, want in (('"test"' + ': true', True), ('"test"' + ': false, playtest' + ': true', True), ('nothing', True), ('"test": false', False)):
        rep = Report(); check_release(text, 'sample', rep)
        if bool(rep.items) != want:
            ok = False; print('self-test: a release with', text, 'was', 'not caught' if want else 'a false alarm')
    if not future_utc_stamps('done on 18 November 2026, 17:55 ' + 'UTC', '2026-11-18 15:55:00 +0000') or future_utc_stamps('done on 18 November 2026, 15:40 ' + 'UTC', '2026-11-18 15:55:00 +0000'):
        ok = False; print('self-test: a UTC stamp written out in words')
    if not future_utc_stamps('- [2026-11-18 17:55 ' + 'UTC, from A to B]', '2026-11-18 15:55:00 +0000'):
        ok = False; print('self-test: not caught: a UTC stamp two hours after its commit')
    if future_utc_stamps('- [2026-11-18 15:40 ' + 'UTC, from A to B]', '2026-11-18 15:55:00 +0000'):
        ok = False; print('self-test: false alarm: a UTC stamp before its commit')
    print('privacy check self-test:', 'ok' if ok else 'FAILED')
    return 0 if ok else 1


def main(argv):
    global ROOT
    if argv[:1] == ['--repo'] and len(argv) >= 2:
        cfg_root = ROOT
        ROOT = pathlib.Path(argv[1]).resolve()
        argv = argv[2:]
        cfg = load_config_from(cfg_root)
    else:
        cfg = None
    if argv[:1] == ['--self-test']:
        return self_test()
    cfg = cfg or load_config()
    rep = Report()
    if argv[:1] == ['--release'] and len(argv) <= 2:
        f = pathlib.Path(argv[1]) if len(argv) == 2 else ROOT / 'data/brand.js'
        data = f.read_bytes()
        check_blob(data, f.name, f.name, cfg, rep)
        check_release(data.decode('utf-8', 'replace'), f.name, rep)
        if len(argv) == 1:
            check_release((ROOT / 'js/core/store.js').read_text(encoding='utf-8') + '"test": false', 'js/core/store.js', rep)
        scope = f'{f.name} as a release'
    elif argv[:1] == ['--history']:
        refs = argv[1:] or ['--all']
        for line in git('for-each-ref', '--format=%(refname) %(objectname)', 'refs/heads', 'refs/tags', 'refs/remotes').splitlines():
            check_ref(*line.split(' '), cfg, rep)
        commits = git('rev-list', '--reverse', *refs).split()
        check_commits(commits, cfg, rep)
        scope = f'{len(commits)} commit(s) reachable from {" ".join(refs)}'
    elif argv[:1] == ['--tree'] and len(argv) == 2:
        check_tree(argv[1], cfg, rep)
        scope = f'every file at {argv[1]}'
    elif argv[:1] == ['--zip'] and len(argv) == 2:
        check_blob(pathlib.Path(argv[1]).read_bytes(), argv[1], argv[1], cfg, rep)
        scope = f'every member of {argv[1]}'
    elif argv[:1] == ['--hook']:
        remote = argv[1] if len(argv) > 1 else 'origin'
        commits = []
        for line in sys.stdin.read().splitlines():
            parts = line.split()
            if len(parts) == 4:
                commits += [c for c in commits_to_push(parts[1], parts[3], remote) if c not in commits]
                check_ref(parts[2], parts[1], cfg, rep)
        check_commits(commits, cfg, rep)
        scope = f'{len(commits)} commit(s) to push to {remote}'
    else:
        if argv[:1] == ['--push'] and len(argv) == 3:
            remote, branch = argv[1], argv[2]
        elif not argv:
            remote, branch = 'origin', git('rev-parse', '--abbrev-ref', 'HEAD').strip()
        else:
            print(__doc__)
            return 2
        local = git('rev-parse', f'refs/heads/{branch}').strip()
        r = subprocess.run(['git', 'rev-parse', '--verify', '-q', f'refs/remotes/{remote}/{branch}'], cwd=ROOT, capture_output=True, text=True)
        check_ref(f'refs/heads/{branch}', local, cfg, rep)
        commits = commits_to_push(local, r.stdout.strip() or ZERO, remote)
        check_commits(commits, cfg, rep)
        scope = f'{len(commits)} commit(s) to push to {remote}/{branch}'
    for where, rule, detail in rep.items:
        print(f'FAIL {where}: {rule}: {detail}')
    print(f'privacy check: {scope}: {"FAILED, " + str(len(rep.items)) + " finding(s)" if rep.items else "clean"}')
    return 1 if rep.items else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
