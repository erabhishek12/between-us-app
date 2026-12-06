#!/usr/bin/env python3
"""
check-rls.py — catch RLS mistakes in migrations before they reach the database.

Two failure modes this exists for, both of which shipped in 0001:

  1. A policy on table X whose USING/WITH CHECK body selects from X. Postgres
     re-enters the policy to satisfy the subquery and raises 42P17 at query
     time, not at migration time — so the migration "succeeds" and the table
     is dead. Route it through a SECURITY DEFINER helper instead.

  2. A table created with no RLS, or RLS enabled with no policy. The first is
     world-readable through the anon key; the second is unreachable.

    python3 tools/check-rls.py
"""
import glob, re, sys

def _glob_norm(pattern, recursive=False):
    """glob with forward slashes on every OS — Windows returns
    backslashes and every '/'-based path test fails silently."""
    import glob as _g, os as _o
    return [p.replace(_o.sep, "/") for p in _g.glob(pattern, recursive=recursive)]



DEFINER_HELPERS = set()
errors, warns = [], []

sql = ""
for f in sorted(_glob_norm("supabase/migrations/*.sql")):
    sql += "\n" + open(f, encoding="utf-8").read()

# Helpers declared SECURITY DEFINER are safe to call from a policy.
for m in re.finditer(r"create or replace function public\.(\w+)\s*\(.*?security definer", sql, re.S | re.I):
    DEFINER_HELPERS.add(m.group(1))

tables = set(re.findall(r"create table if not exists public\.(\w+)", sql, re.I))
rls_on = set(re.findall(r"alter table public\.(\w+)\s+enable row level security", sql, re.I))

# Track the final state of each policy name (later files override earlier).
policies = {}
for m in re.finditer(r"create policy (\w+)\s+on public\.(\w+)(.*?);\s*(?=\n)", sql, re.S | re.I):
    policies[(m.group(1), m.group(2))] = m.group(3)

dropped = set(re.findall(r"drop policy if exists (\w+)\s+on public\.(\w+)", sql, re.I))

# 1. recursion
for (name, table), body in policies.items():
    # A policy that was dropped and recreated later wins; check the last one.
    occurrences = [m.group(1) for m in re.finditer(
        rf"create policy {name}\s+on public\.{table}(.*?);\s*(?=\n)", sql, re.S | re.I)]
    last = occurrences[-1] if occurrences else body
    refs_self = re.search(rf"\bfrom\s+(?:public\.)?{table}\b", last, re.I)
    uses_helper = any(h in last for h in DEFINER_HELPERS)
    if refs_self and not uses_helper:
        errors.append(
            f"RECURSION: policy '{name}' on '{table}' selects from '{table}'.\n"
            f"           Postgres will raise 42P17 at query time.\n"
            f"           Use a SECURITY DEFINER helper instead.")

# 2. unprotected / unreachable
for t in sorted(tables):
    if t not in rls_on:
        errors.append(f"NO RLS: table '{t}' never gets 'enable row level security'.")
    elif not any(tab == t for _, tab in policies):
        errors.append(f"NO POLICY: '{t}' has RLS on but no policy — unreachable.")

print("\nRLS MIGRATION CHECK\n" + "-" * 58)
print(f"tables: {len(tables)}   policies: {len(policies)}   definer helpers: {sorted(DEFINER_HELPERS)}")
if warns:
    print(f"\n{len(warns)} warning(s):")
    for w in warns: print("  " + w)
if errors:
    print(f"\n{len(errors)} ERROR(S):\n")
    for e in errors: print("  " + e + "\n")
    sys.exit(1)
print("\nno recursion, every table protected and reachable\n")
