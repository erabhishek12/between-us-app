#!/usr/bin/env python3
"""
pre-push-check.py — run this before every `git push`.

Answers one question: is anything about to leave this machine that should not?

Checks, in order of how much damage they prevent:
  1. Secrets staged or tracked            (worst case: keys leak)
  2. Rebuildable folders being committed  (bloat, merge conflicts)
  3. Hardcoded credentials in source      (a .gitignore cannot save you)
  4. Repo size sanity

Exit code 0 = safe to push. Non-zero = stop and read.
"""
import fnmatch
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)

RED = '\033[31m'
YEL = '\033[33m'
GRN = '\033[32m'
OFF = '\033[0m'

errors = []
warnings = []


def sh(cmd):
    """Run a command, return stdout, or None if it fails (e.g. no git repo)."""
    try:
        r = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=30)
        return r.stdout if r.returncode == 0 else None
    except Exception:
        return None


in_repo = sh('git rev-parse --is-inside-work-tree') is not None

print('=' * 62)
print('  PRE-PUSH CHECK')
print('=' * 62)

# ---------------------------------------------------------------
# 1. Secrets
# ---------------------------------------------------------------
print('\n[1] Secrets')

SECRET_FILES = ['.env', '.env.local', '.env.production.local']
SECRET_GLOBS = ['*.keystore', '*.jks', 'signing-key-info.txt']

if in_repo:
    tracked = sh('git ls-files') or ''
    tracked_set = set(tracked.split('\n'))
    for f in SECRET_FILES:
        if f in tracked_set:
            errors.append(
                f'{f} is TRACKED by git. Untrack it and ROTATE THE KEYS:\n'
                f'      git rm --cached {f}\n'
                f'      (then regenerate the keys in the Supabase dashboard —\n'
                f'       deleting the file does not remove it from history)'
            )
    for pat in SECRET_GLOBS:
        hits = [t for t in tracked_set if t and re.fullmatch(pat.replace('*', '.*'), os.path.basename(t))]
        for h in hits:
            errors.append(f'{h} is TRACKED. A leaked signing key means anyone can '
                          f'publish updates as you.')
    if not errors:
        print(f'  {GRN}ok{OFF}  no secret files tracked')
else:
    # No repo yet: just confirm .gitignore would catch them.
    rules = set()
    if os.path.exists('.gitignore'):
        for line in open('.gitignore'):
            line = line.strip()
            if line and not line.startswith('#'):
                rules.add(line.rstrip('/'))
    for f in SECRET_FILES:
        # .env.local is covered by an exact rule or by the .env.*.local glob.
        covered = f in rules or any(
            fnmatch.fnmatch(f, r) for r in rules if '*' in r
        )
        if os.path.exists(f) and not covered:
            errors.append(f'{f} exists but no .gitignore rule covers it')
    if not errors:
        print(f'  {GRN}ok{OFF}  .gitignore covers the secret files (no repo yet)')

# ---------------------------------------------------------------
# 2. Rebuildable / local-only folders
# ---------------------------------------------------------------
print('\n[2] Rebuildable and local-only folders')

SHOULD_IGNORE = {
    'node_modules': 'npm install',
    'dist': 'npm run build',
    'raw': 'local working files (~9 MB)',
    'uploads': 'the spec pack, not source code',
    'archive': 'superseded drafts',
    '.cache': 'tool cache',
    '.npm': 'tool cache',
}

if in_repo:
    tracked = sh('git ls-files') or ''
    for folder, why in SHOULD_IGNORE.items():
        if any(t.startswith(folder + '/') for t in tracked.split('\n')):
            errors.append(f'{folder}/ is being committed — it should not be ({why})')
    if not any(e for e in errors if '/ is being committed' in e):
        print(f'  {GRN}ok{OFF}  none of the rebuildable folders are tracked')
else:
    # Match whole .gitignore lines, not substrings: 'dist' appears inside
    # 'dist-ssr/' and would give a false pass on a missing 'dist/' rule.
    rules = set()
    if os.path.exists('.gitignore'):
        for line in open('.gitignore'):
            line = line.strip()
            if line and not line.startswith('#'):
                rules.add(line.rstrip('/'))
    missing = [f for f in SHOULD_IGNORE if os.path.isdir(f) and f not in rules]
    if missing:
        errors.append(f'.gitignore is missing a rule for: {", ".join(missing)}')
    else:
        print(f'  {GRN}ok{OFF}  .gitignore covers all of them')

# ---------------------------------------------------------------
# 3. Hardcoded credentials in source
#    .gitignore does not help if a key is pasted into a .ts file.
# ---------------------------------------------------------------
print('\n[3] Hardcoded credentials in source')

PATTERNS = [
    (r'sb_secret_[A-Za-z0-9_-]{10,}', 'Supabase SERVICE ROLE key'),
    (r'service_role', 'the words "service_role"'),
    (r'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9_-]{20,}', 'a JWT'),
    (r'AIza[0-9A-Za-z_-]{35}', 'a Google API key'),
    (r'-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----', 'a private key'),
]

scanned = 0
found = []
for dirpath, dirnames, filenames in os.walk('src'):
    dirnames[:] = [d for d in dirnames if d not in {'node_modules', '__pycache__'}]
    for fn in filenames:
        if not fn.endswith(('.ts', '.tsx', '.js', '.jsx', '.json')):
            continue
        p = os.path.join(dirpath, fn)
        scanned += 1
        try:
            body = open(p, encoding='utf-8').read()
        except Exception:
            continue
        for pat, label in PATTERNS:
            if re.search(pat, body):
                found.append(f'{p}: {label}')

if found:
    for f in found:
        errors.append(f'possible credential in source — {f}')
else:
    print(f'  {GRN}ok{OFF}  scanned {scanned} source files, nothing that looks like a key')

# The anon/publishable key is safe by design (RLS protects the data), but it
# still belongs in an env var so it can be rotated without a code change.
anon_inline = []
for dirpath, dirnames, filenames in os.walk('src'):
    dirnames[:] = [d for d in dirnames if d not in {'node_modules'}]
    for fn in filenames:
        if fn.endswith(('.ts', '.tsx')):
            p = os.path.join(dirpath, fn)
            try:
                if re.search(r'sb_publishable_[A-Za-z0-9_-]{10,}', open(p, encoding='utf-8').read()):
                    anon_inline.append(p)
            except Exception:
                pass
if anon_inline:
    warnings.append(f'anon key hardcoded (safe, but prefer an env var): {", ".join(anon_inline)}')

# ---------------------------------------------------------------
# 4. Size sanity
# ---------------------------------------------------------------
print('\n[4] Repository size')


def dir_size(path):
    total = 0
    for dp, dn, fn in os.walk(path):
        dn[:] = [d for d in dn if d not in {'node_modules', '.git', '__pycache__'}]
        for f in fn:
            try:
                total += os.path.getsize(os.path.join(dp, f))
            except OSError:
                pass
    return total


COMMITTED = ['src', 'content', 'public', 'supabase', 'tools', 'scripts', '.github']
total = sum(dir_size(d) for d in COMMITTED if os.path.isdir(d))
for f in os.listdir('.'):
    if os.path.isfile(f) and not f.startswith('.env.local'):
        try:
            total += os.path.getsize(f)
        except OSError:
            pass

mb = total / (1024 * 1024)
print(f'  {mb:.1f} MB will be committed')
if mb > 100:
    errors.append(f'repo is {mb:.0f} MB — GitHub warns above 100 MB per file / 1 GB per repo')
elif mb > 50:
    warnings.append(f'repo is {mb:.0f} MB, larger than expected — check for stray large files')
else:
    print(f'  {GRN}ok{OFF}  comfortably within limits')

# Any single file over 50 MB will be rejected outright by GitHub.
big = []
for dirpath, dirnames, filenames in os.walk('.'):
    dirnames[:] = [d for d in dirnames
                   if d not in {'node_modules', '.git', 'dist', 'raw', 'uploads',
                                'archive', '.cache', '.npm', '__pycache__'}]
    for fn in filenames:
        p = os.path.join(dirpath, fn)
        try:
            s = os.path.getsize(p)
        except OSError:
            continue
        if s > 50 * 1024 * 1024:
            big.append(f'{p} ({s // (1024 * 1024)} MB)')
if big:
    for b in big:
        errors.append(f'file over GitHub 50 MB limit: {b}')

# ---------------------------------------------------------------
# Verdict
# ---------------------------------------------------------------
print('\n' + '=' * 62)
if warnings:
    for w in warnings:
        print(f'  {YEL}WARN{OFF}  {w}')
if errors:
    for e in errors:
        print(f'  {RED}STOP{OFF}  {e}')
    print('=' * 62)
    print(f'\n{RED}Do not push yet.{OFF} Fix the items above and run this again.\n')
    sys.exit(1)

print(f'  {GRN}SAFE TO PUSH{OFF}' + (f' ({len(warnings)} warning)' if warnings else ' — no problems found'))
print('=' * 62)
print("""
Next:
    git add .
    git status          <- eyeball it one more time
    git commit -m "Your message"
    git push
""")
sys.exit(0)
