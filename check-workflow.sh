#!/usr/bin/env bash
# check-workflow.sh — GitHub pe push karne se pehle chalao.
# Batata hai ki tumhare paas nayi keep-alive.yml hai ya purani.
f=.github/workflows/keep-alive.yml
echo "Checking $f"
echo ""
ok=1
grep -q "Supabase ko ping karo"     "$f" && echo "  [ok] naya step naam"        || { echo "  [PURANI FILE] step naam nahi mila"; ok=0; }
grep -q "buvqkqpubgutolklgysx"      "$f" && echo "  [ok] URL file me likha hai" || { echo "  [PURANI FILE] URL hardcoded nahi"; ok=0; }
grep -q "sb_publishable"            "$f" && echo "  [ok] key file me likhi hai" || { echo "  [PURANI FILE] key hardcoded nahi"; ok=0; }
grep -q "Koshish"                   "$f" && echo "  [ok] retry logic"           || { echo "  [PURANI FILE] retry nahi"; ok=0; }
grep -q "Timestamp commit karo"     "$f" && echo "  [ok] 60-din wala fix"       || { echo "  [PURANI FILE] timestamp step nahi"; ok=0; }
grep -q "khali hai"                 "$f" && echo "  [ok] khali-value guard"     || { echo "  [PURANI FILE] guard nahi"; ok=0; }
echo ""
[ $ok = 1 ] && echo "NAYI FILE HAI — push kar sakte ho." || echo "PURANI FILE HAI — file save nahi hui."
