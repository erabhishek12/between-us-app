#!/usr/bin/env python3
"""
audit.py — sweep the whole codebase for the mistakes this project can actually make.

Not a linter. Every rule here encodes a spec requirement or a bug that has
already happened once, so a regression is caught rather than rediscovered.
"""
import glob, json, os, re, sys

def _glob_norm(pattern, recursive=False):
    """
    glob with forward slashes on every OS.

    Windows returns 'src\\games\\x.tsx', so every path test written with
    '/' silently failed there — the audit reported 42 phantom errors on a
    perfectly good tree. Normalising once, here, keeps every downstream
    string comparison portable.
    """
    import glob as _g
    return [p.replace(os.sep, '/') for p in _g.glob(pattern, recursive=recursive)]


errors, warns, notes = [], [], []
def err(m): errors.append(m)
def warn(m): warns.append(m)
def note(m): notes.append(m)

GAMES = ['between-us','tic-tac-toe','heart-match','know-me','would-you-rather',
         'truth-or-challenge','love-dice','brain-battle','couple-puzzle',
         'confession-cherry','dare-me','spin-the-heart','scene-setter',
         'truth-or-tease','passion-dice','blush-quiz','draw-together']

src = {}
for f in _glob_norm('src/**/*.ts', recursive=True) + _glob_norm('src/**/*.tsx', recursive=True):
    src[f] = open(f, encoding='utf-8').read()

# ---------------------------------------------------------------- 1. games
print("\n[1] GAMES")
missing = [g for g in GAMES if not os.path.isdir(f'src/games/{g}')]
if missing: err(f"missing game directories: {missing}")
else: print(f"  all 17 game directories present")

reg = src.get('src/games/registry.ts', '')
for g in GAMES:
    if f"'{g}'" not in reg: err(f"{g} not in registry")
loaders = re.findall(r"'([\w-]+)': \(\) => import", reg)
_meta_ids = set(re.findall(r"id: '([a-z0-9-]+)'", reg))
if len(loaders) != len(_meta_ids):
    err(f"gameLoaders has {len(loaders)} entries but GAMES lists {len(_meta_ids)}")
else:
    print(f"  all {len(loaders)} lazy loaders registered")

# ------------------------------------------------------- 2. no Math.random
print("\n[2] DETERMINISM")
bad = []
for f, s in src.items():
    if '/games/' not in f: continue
    for i, line in enumerate(s.split('\n'), 1):
        if 'Math.random' in line and 'eslint' not in line and '*' not in line.strip()[:2]:
            bad.append(f"{f}:{i}")
if bad: err(f"Math.random in game code (must use ctx.rng): {bad}")
else: print("  no Math.random in games/ — seeded RNG only")

# --------------------------------------------------------- 3. LD sync
print("\n[3] LONG DISTANCE")
engines = {'PromptGame': ['confession-cherry','dare-me','truth-or-tease','truth-or-challenge'],
           'SimultaneousReveal': ['would-you-rather','blush-quiz','know-me']}
synced = 0
for e, gs in engines.items():
    if 'useSyncedGame' in src.get(f'src/games/_shared/{e}.tsx',''): synced += len(gs)
    else: err(f"{e} does not sync — {len(gs)} games affected")
for g in GAMES:
    if any(g in v for v in engines.values()): continue
    target = 'love-dice' if g == 'passion-dice' else g
    has = any('useSyncedGame' in src.get(f, '') or 'ctx.realtime' in src.get(f, '')
              for f in src if f.startswith(f'src/games/{target}/'))
    if has: synced += 1
    else: err(f"{g} has no realtime sync")
print(f"  {synced}/17 games sync in long distance")

# Echo guard: the receive path must never emit.
hook = src.get('src/games/_shared/useSyncedGame.ts', '')
if 'applyRef.current(payload as A, \'remote\')' not in hook:
    warn("useSyncedGame receive path changed — verify it does not emit")
else: print("  echo guard intact (remote path never emits)")

# Side effects inside a setState updater run twice under StrictMode.
for f, s2 in src.items():
    # Only match a real updater: setX((prev) => { ... }). A plain
    # setX('value') is fine, as is an arrow with no body braces.
    for m in re.finditer(r'set[A-Z]\w*\(\(\s*\w+\s*\)\s*=>\s*\{(.{0,500}?)\n\s*\}\)', s2, re.S):
        body = m.group(1)
        if re.search(r'(dispatch|emit|sound\.play|\.play\()', body):
            line = s2[:m.start()].count('\n') + 1
            err(f"{f}:{line}: side effect inside a setState updater (runs twice in StrictMode)")

# ------------------------------------------------------------ 4. cleanup
print("\n[4] LEAKS")
for f, s in src.items():
    if 'createObjectURL' in s and 'revokeObjectURL' not in s:
        err(f"{f}: createObjectURL without revokeObjectURL")
    if 'setInterval' in s and 'clearInterval' not in s:
        warn(f"{f}: setInterval without clearInterval")
    if 'addEventListener' in s and 'removeEventListener' not in s and 'once: true' not in s:
        # A module-level singleton that lives for the whole page has nothing to
        # clean up to. Accept it when the file says so explicitly.
        if 'Deliberately never removed' not in s:
            warn(f"{f}: addEventListener without cleanup")
print("  object URLs, intervals and listeners checked")

# ------------------------------------------------------------ 5. content
print("\n[5] CONTENT")
pools = {'confession-cherry.json':200,'dare-me.json':200,'truth-or-tease.json':200,
         'would-you-rather.json':200,'blush-quiz.json':200}
for f, floor in pools.items():
    d = json.load(open(f'content/{f}', encoding='utf-8'))
    for band, items in d['bands'].items():
        if len(items) < floor: err(f"{f} {band}: {len(items)} < {floor}")
ids = {}
dupes = 0
for f in _glob_norm('content/*.json'):
    d = json.load(open(f, encoding='utf-8'))
    # Generated per-band splits (tools/split-bands.py) are subsets of their
    # combined source, so every id in them legitimately appears twice on disk.
    # Count the source only.
    if isinstance(d, dict) and str(d.get('_note', '')).startswith('GENERATED'):
        continue
    def walk(o):
        global dupes
        if isinstance(o, dict):
            i = o.get('id')
            if isinstance(i, str):
                if i in ids: err(f"duplicate id {i} in {f} and {ids[i]}"); dupes += 1
                ids[i] = f
            for v in o.values(): walk(v)
        elif isinstance(o, list):
            for x in o: walk(x)
    walk(d)
print(f"  {len(ids):,} unique content ids, {dupes} duplicates")

# ------------------------------------------------------------- 6. routes
print("\n[6] ROUTES")
app = src.get('src/app/App.tsx', '')
routes = re.findall(r'path="([^"]+)"', app)
for r in ['/', '/play', '/notes', '/memories', '/progress', '/us', '/settings',
          '/developer', '/welcome', '/signin', '/join']:
    if r not in routes: err(f"route {r} missing")
screens = set(re.findall(r"from '@/screens/(\w+)'", app))
for f in _glob_norm('src/screens/*.tsx'):
    n = os.path.basename(f).replace('.tsx','')
    if n in ('GameHost','Room') or n.startswith('use'): continue
    if n not in screens: warn(f"screen {n} exists but is not routed")
print(f"  {len(routes)} routes wired")

# Auth gate must actually guard.
if 'Gate' not in app: err("no auth Gate in App.tsx")
elif 'isBackendConfigured' not in app: warn("Gate has no offline escape hatch")
else: print("  auth gate present with offline fallback")

# --------------------------------------------------------------- 7. assets
print("\n[7] ASSETS")
prompts = json.load(open('tools/prompts.json', encoding='utf-8'))['assets']
declared = set()
for group in prompts.values():
    if isinstance(group, dict): declared |= set(group)
used = set()
for f, s in src.items():
    used |= set(re.findall(r"name=\"([a-z]{2,3}-[\w-]+)\"", s))
    used |= set(re.findall(r"icon: '([a-z]{2,3}-[\w-]+)'", s))
missing_prompt = sorted(used - declared - {'em-soft','em-sensual','em-wild'})
if missing_prompt: warn(f"icons used but not in prompts.json: {missing_prompt}")
present = {os.path.basename(p).rsplit('.',1)[0] for p in _glob_norm('public/assets/ui/*')}
note(f"UI art present: {len(present)}/{len(declared)}  (missing art degrades gracefully)")
cards = len(_glob_norm('public/assets/between-us/cards/*.webp'))
note(f"deck cards present: {cards}/180")
print(f"  {len(used)} icon references checked")

# ------------------------------------------------------------- 8. secrets
print("\n[8] SECRETS")
for f, s in src.items():
    if re.search(r'sb_secret_|service_role|SUPABASE_SERVICE', s):
        err(f"{f}: service-role key referenced in client code")
if os.path.exists('.gitignore'):
    gi = open('.gitignore', encoding='utf-8').read()
    if '.env.local' not in gi: err(".env.local not gitignored")
    else: print("  .env.local gitignored, no service keys in client")

# ------------------------------------------------------------- 9. spec
print("\n[9] SPEC RULES")
for f, s in src.items():
    if "padStart(3, '0')" in s and 'card' in f.lower():
        err(f"{f}: card naming must not zero-pad to 3")
    if re.search(r'transition:[^;]*box-shadow', s):
        warn(f"{f}: animating box-shadow (spec forbids)")
emoji = re.compile("[\U0001F300-\U0001FAFF\u2764]")
for f, s in src.items():
    if '/components/ReactionTray' in f: continue
    for i, line in enumerate(s.split('\n'), 1):
        if emoji.search(line) and 'eslint' not in line:
            warn(f"{f}:{i} emoji outside the reaction tray")
print("  card naming, box-shadow, emoji policy checked")

# ---------------------------------------------------- [10] LONG-DISTANCE SYNC
# A shipped bug: partners in the same room saw different cards, because the
# lobby rolled a seed independently on each device and dropped the host flag
# from the play URL. Both are silent failures — the pair believes they are in
# the same game. These rules make the regression impossible to reintroduce.
print("\n[10] LONG-DISTANCE SYNC")

room_src = src.get('src/screens/Room.tsx', '')
host_src = src.get('src/screens/GameHost.tsx', '')

def strip_comments(text):
    """Drop // and /* */ so a rule cannot fire on prose that merely NAMES the
    thing it forbids. The comment explaining this very bug mentions
    makeSeed(), and flagging it would be a false positive."""
    text = re.sub(r'/\*.*?\*/', '', text, flags=re.S)
    return re.sub(r'^\s*\*.*$|//.*$', '', text, flags=re.M)

if room_src:
    room_code_only = strip_comments(room_src)
    # The lobby must derive the seed from the room code, never roll its own.
    if re.search(r'\bmakeSeed\s*\(', room_code_only):
        err("src/screens/Room.tsx: calls makeSeed() — the long-distance seed "
            "must come from seedFromRoom(code) or the two devices desync")
    if 'seedFromRoom' not in room_src:
        err("src/screens/Room.tsx: does not use seedFromRoom() — partners will "
            "build different decks")

    # Every navigation into a long-distance game must carry the host flag.
    for m in re.finditer(r'/play/\$\{[^}]+\}\?([^`\'"]*)', room_code_only):
        qs = m.group(1)
        if 'mode=ld' in qs and 'host=' not in qs:
            err("src/screens/Room.tsx: long-distance play URL is missing host= "
                "— both devices then read host=false and turn order breaks")
    if 'host=' not in room_code_only:
        err("src/screens/Room.tsx: no host= anywhere in the play URL")

if host_src:
    # GameHost must prefer the room code over a hand-editable ?seed=.
    if 'seedFromRoom' not in host_src:
        err("src/screens/GameHost.tsx: must derive the seed from the room code "
            "in long distance, not trust ?seed= alone")

print("  seed derivation and host flag checked")

# Any game that draws content AND supports long distance must branch to
# drawShared(). draw() weights by a localStorage seen-set, which differs per
# device, so two phones land on different cards from the same seed. That was
# the "different cards on each phone" and "matched on different questions"
# bug pair — the worst class of failure here, because both screens look
# plausible while disagreeing.
ld_offenders = []
for f, body in src.items():
    if not f.startswith('src/games/'):
        continue
    if 'draw(' not in body:
        continue
    if "'long-distance'" not in body:
        continue        # together-only game, local seen-set is correct
    if 'drawShared' not in body:
        ld_offenders.append(f)
for f in ld_offenders:
    err(f"{f}: calls draw() in a long-distance game without a drawShared() "
        "branch — the two devices will show different content")

# The reveal engine must carry the round id with a released answer, or a
# desync is reported to the couple as a match.
rev = src.get('src/games/_shared/SimultaneousReveal.tsx', '')
if rev and 'roundId' not in rev:
    err("SimultaneousReveal.tsx: released answers must carry roundId, "
        "otherwise two different questions can be scored as a match")

print("  long-distance draw path checked")

# CSS custom properties fail SILENTLY. var(--does-not-exist) drops the whole
# declaration: no console error, no build warning, the element just falls back
# to a browser default and looks subtly broken. Eleven stylesheets shipped
# that way before a manual diff caught it, so it is a hard error now.
import glob as _glob

_defined = set()
for _f in _glob_norm('src/styles/*.css'):
    _defined |= set(re.findall(r'(?:^|[\s;{])(--[a-z0-9-]+)\s*:', open(_f, encoding='utf-8').read(), re.M))

_undef = {}
for _f in _glob_norm('src/**/*.css', recursive=True):
    if _f.startswith('src/styles/'):
        continue
    _body = open(_f, encoding='utf-8').read()
    # A local definition in the same file is legitimate.
    _local = set(re.findall(r'(?:^|[\s;{])(--[a-z0-9-]+)\s*:', _body, re.M))
    # var(--x, fallback) is SAFE: the fallback applies when --x is missing.
    # Only the bare one-argument form drops the whole declaration, so match
    # a closing paren rather than any occurrence.
    for _v in set(re.findall(r'var\(\s*(--[a-z0-9-]+)\s*\)', _body)):
        # Some properties are assigned from JS via element.style.setProperty.
        # Those are legitimate; the stylesheet marks them with a runtime note.
        _runtime = f'{_v} is set from JS' in _body
        if _v not in _defined and _v not in _local and not _runtime:
            _undef.setdefault(_v, []).append(_f)

for _v, _files in sorted(_undef.items()):
    err(f"{_v} is used in {len(_files)} file(s) but never defined — "
        f"var() fails silently and the style is dropped. "
        f"First: {_files[0]}")

print(f"  css custom properties resolved ({len(_defined)} defined, {len(_undef)} dangling)")

# A literal pastel gradient cannot invert with the theme. Six stylesheets
# shipped hero and tile surfaces as hardcoded light hexes; in dark mode they
# stayed pale while the text on them (--pink-700) became a LIGHT tint, so it
# was light-on-light and unreadable. Any file that hardcodes a pale surface
# must also ship a dark override.
def _is_pale(hexstr):
    """True only for genuinely pale surfaces.

    #FF7EB3 starts with F but is a saturated pink that carries white text
    correctly on either theme. A pale surface is one where EVERY channel is
    high, so the colour is close to white.
    """
    h = hexstr.lstrip('#')
    if len(h) == 3:
        h = ''.join(c * 2 for c in h)
    if len(h) != 6:
        return False
    try:
        r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    except ValueError:
        return False
    return min(r, g, b) >= 0xC8
_no_dark = []
for _f in _glob_norm('src/**/*.module.css', recursive=True):
    _body = open(_f, encoding='utf-8').read()
    _stripped = re.sub(r'/\*[\s\S]*?\*/', '', _body)
    # Only consider declarations OUTSIDE an existing dark block.
    _light_part = re.sub(r":root\[data-theme='dark'\][^{]*\{[^}]*\}", '', _stripped)
    _decls = re.findall(r'background\s*:\s*([^;]*(?:gradient|#)[^;]*);', _light_part)
    _pales = [d for d in _decls
              if any(_is_pale(x) for x in re.findall(r'#[0-9A-Fa-f]{3,6}', d))]
    if not _pales:
        continue
    _has_dark = "data-theme='dark'" in _stripped
    # An explicit note means the author decided it stays light on purpose.
    _justified = 'Intentionally white in BOTH themes' in _body
    if not _has_dark and not _justified:
        _no_dark.append((_f, len(_pales)))

for _f, _n in _no_dark:
    warn(f"{_f}: {_n} hardcoded pale background(s) with no dark-theme override "
         "— these stay light in dark mode while the text on them inverts")

print(f"  dark-theme coverage checked ({len(_no_dark)} stylesheet(s) uncovered)")

# ---------------------------------------------------- raw <img> needs a guard
# A referenced file that does not exist renders as the browser's broken-image
# placeholder. <Icon> handles that internally; a bare <img> must do it itself
# or a missing asset becomes a visible grey box in the middle of the UI.
_bare_img = []
for _f, _b in src.items():
    if not _f.endswith('.tsx'):
        continue
    for _m in re.finditer(r'<img\b[^>]*?/>', _b, re.S):
        tag = _m.group(0)
        if 'onError' in tag:
            continue
        # A src that is a literal path or a helper call can 404.
        if 'src=' not in tag:
            continue
        line = _b[:_m.start()].count('\n') + 1
        _bare_img.append(f'{_f}:{line}')

if _bare_img:
    warn(f"<img> without onError (a missing file shows a broken-image box): {_bare_img}")
else:
    print("  every raw <img> guards against a missing file")

# ctx.rng is a SINGLE MUTABLE STREAM. Its next value depends on how many times
# it has already been called, so two devices agree only if they consume it
# identically through every render, animation and retry. They never do — one
# stray call and the pair diverges for the rest of the session. That is the
# real root of "different content on each phone", and it survived the first
# fix because only four games were converted.
#
# In a long-distance game the only safe sources are derive(seed, label, index)
# and drawShared(pool, seed, turnIndex), which have no position at all.
rng_offenders = []
for f, body in src.items():
    if not f.startswith('src/games/'):
        continue
    if "'long-distance'" not in body and 'useSyncedGame' not in body:
        continue
    stripped = strip_comments(body)
    if re.search(r'\bctx\.rng\b', stripped):
        rng_offenders.append(f)
for f in rng_offenders:
    err(f"{f}: uses ctx.rng in a synced game — it is a positional stream and "
        "the two devices will drift. Use derive(ctx.seed, label, index).")

print(f"  positional-rng check ({len(rng_offenders)} offenders)")

# ---------------------------------------------------- [11] CONTENT CLARITY
# The user's complaint, verbatim: "what is this nonsence senetnce nothing to
# understable ... say proper and clearly". Three faults were mixed together:
#
#   1. English euphemism that names an act by refusing to name it
#      ("allowed to come", "go down on", "edge them", "work on").
#   2. Hindi produced by translating that euphemism WORD FOR WORD, which
#      yields literal nonsense: "आने की बात कब हो" (when to come),
#      "कुर्सी पर सवार" (riding a chair), "नक्शे से बाहर" (off the map).
#   3. Pronouns with no antecedent: "do the thing", "that way", "it happens".
#
# Being direct is not the same as being crude. Every rewrite is plainer AND
# less lurid, because the vagueness was doing work that clarity should.
print("\n[11] CONTENT CLARITY")

import glob as _glob

BANNED_EN = [
    (r'\ballowed to come\b', 'euphemism — say "finish"'),
    (r'\bstraddle\b', 'say "sit with one leg on each side"'),
    (r'\bgo down on\b', 'say "use your mouth between their legs"'),
    (r'\bedge (them|me|him|her)\b', 'say "stop just before they finish"'),
    (r'\bpin (them|me|him|her) down\b', 'say "hold their wrists down"'),
    (r'\bbelow the waist\b', 'name the body part'),
    (r'\boff the map\b', 'say "out of bounds"'),
    (r'\bdo the thing\b', 'no antecedent — say which thing'),
    (r'\bthe thing itself\b', 'no antecedent'),
    (r'\bthat way\b', 'no antecedent — say how'),
    (r'\bwork on (you|them)\b', 'vague — say what is done'),
    (r'\bride (them|me|while|facing)\b', 'say "sit on top and move"'),
]
BANNED_HI = [
    ('आने की बात', 'literal calque of "come" — meaningless in Hindi'),
    ('सवार', '"riding" — wrong register for a person'),
    ('कगार', 'literal "edge"'),
    ('नक्शे से बाहर', 'literal "off the map"'),
    ('चरम', 'abstract — say "पूरा होने से ठीक पहले"'),
    ('पूरा ले लो', 'literal and unclear'),
    ('नीचे जाओ', 'literal "go down" — say what to do'),
    # Note: plain "मुँह इस्तेमाल करो" as a standalone instruction is banned,
    # because on its own it does not say where. But the same words inside a
    # fuller sentence ("तुम पर मुँह इस्तेमाल करो") are correct and clear, so
    # only flag it when the line is short enough to BE the whole instruction.
    ('__SHORT_MUNH__', 'says "use your mouth" without saying where'),
    ('ख़िदमतगार', 'archaic'),
]

clarity_hits = 0
for cf in sorted(_glob_norm('content/*.json')):
    doc = json.load(open(cf, encoding='utf-8'))
    if isinstance(doc, dict) and str(doc.get('_note', '')).startswith('GENERATED'):
        continue   # split copies are regenerated from their source

    def scan(node):
        global clarity_hits
        if isinstance(node, dict):
            en, hi = node.get('en'), node.get('hi')
            if isinstance(en, str):
                for pat, why in BANNED_EN:
                    if re.search(pat, en, re.I):
                        err(f"{cf} {node.get('id') or ''}: {why} — \"{en[:60]}\"")
                        clarity_hits += 1
                        break
            if isinstance(hi, str):
                for tok, why in BANNED_HI:
                    if tok == '__SHORT_MUNH__':
                        hit = 'मुँह इस्तेमाल' in hi and len(hi) < 34
                    else:
                        hit = tok in hi
                    if hit:
                        err(f"{cf} {node.get('id') or ''}: Hindi {why} — \"{hi[:50]}\"")
                        clarity_hits += 1
                        break
            for v in node.values():
                scan(v)
        elif isinstance(node, list):
            for v in node:
                scan(v)

    scan(doc)

print(f"  {len(BANNED_EN)} English and {len(BANNED_HI)} Hindi clarity rules checked")

# Second clarity fault, reported separately: the Hindi was written as a
# HEADLINE with words removed, so it is not a sentence.
#
#   EN  How would they react if you danced badly in the kitchen?
#   HI  रसोई में बुरा डांस तो?        <- "kitchen bad dance so?"
#
# A Hindi line far shorter than its English almost always means words were
# dropped to save space. That was never a real constraint: the cards wrap.
# 0.52 is empirical — normal Devanagari translations of this content sit
# between 0.75 and 1.15 of the English length.
telegraphic = []
for cf in sorted(_glob_norm('content/*.json')):
    doc = json.load(open(cf, encoding='utf-8'))
    if isinstance(doc, dict) and str(doc.get('_note', '')).startswith('GENERATED'):
        continue

    def scan_len(node):
        if isinstance(node, dict):
            en, hi = node.get('en'), node.get('hi')
            if isinstance(en, str) and isinstance(hi, str) and len(en) > 34:
                if len(hi) / len(en) < 0.52:
                    telegraphic.append((cf, node.get('id'), en, hi))
            for v in node.values():
                scan_len(v)
        elif isinstance(node, list):
            for v in node:
                scan_len(v)

    scan_len(doc)

for cf, cid, en, hi in telegraphic[:12]:
    err(f"{cf} {cid or ''}: Hindi is a fragment, not a sentence — "
        f"\"{hi[:40]}\" for \"{en[:45]}\"")
if len(telegraphic) > 12:
    err(f"...and {len(telegraphic) - 12} more truncated Hindi lines")

print(f"  bilingual length parity checked ({len(telegraphic)} truncated)")

# ------------------------------------------------------------- report
print("\n" + "=" * 62)
for n in notes: print(f"  NOTE  {n}")
if warns:
    print(f"\n  {len(warns)} WARNING(S)")
    for w in warns[:20]: print(f"    {w}")
    if len(warns) > 20: print(f"    ... and {len(warns)-20} more")
if errors:
    print(f"\n  {len(errors)} ERROR(S)")
    for e in errors[:25]: print(f"    {e}")
    print("=" * 62)
    sys.exit(1)
print(f"\n  NO ERRORS — {len(warns)} warnings")
print("=" * 62)
