"""check-sql.py — parse every migration with a real Postgres parser.

A syntax error found here costs seconds. The same error found in the Supabase
SQL console costs a confusing round trip, and a half-applied migration.
"""
import glob, sys

def _glob_norm(pattern, recursive=False):
    """glob with forward slashes on every OS — Windows returns
    backslashes and every '/'-based path test fails silently."""
    import glob as _g, os as _o
    return [p.replace(_o.sep, "/") for p in _g.glob(pattern, recursive=recursive)]


try:
    import pglast
except ImportError:
    print("  pglast not installed — pip install pglast")
    sys.exit(0)

bad = 0
for f in sorted(_glob_norm('supabase/migrations/*.sql')):
    try:
        pglast.parse_sql(open(f, encoding='utf-8').read())
        print(f'  OK    {f.split("/")[-1]}')
    except Exception as e:
        bad += 1
        print(f'  ERROR {f.split("/")[-1]}: {str(e).splitlines()[0][:110]}')

print()
print('ALL MIGRATIONS PARSE' if not bad else f'{bad} MIGRATION(S) FAILED')
sys.exit(1 if bad else 0)
