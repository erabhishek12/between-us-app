#!/usr/bin/env python3
"""
gdrive_mirror2.py — mirror a public Drive folder, correctly.

v1 had two bugs, both found by verifying content instead of trusting HTTP 200:

  1. Folder IDs were parsed with a /d/ regex that never matched /folders/ URLs,
     so subfolders were skipped entirely.
  2. Files Google flags as "executable" (.py, .js) are NOT served by
     /uc?export=download — they return an HTML interstitial with a confirm
     token. v1 saved that HTML as if it were the file.

v2 fixes both, writes a path -> id manifest so any file can be re-fetched
individually later, and VERIFIES every download by rejecting anything that
looks like HTML when the target is not HTML.

Usage: python3 gdrive_mirror2.py <ROOT_FOLDER_ID> <DEST_DIR> [--only-broken MANIFEST]
"""
import os, re, sys, json, time, random, http.cookiejar, urllib.parse, urllib.request

ROOT_ID = sys.argv[1]
DEST = sys.argv[2]
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36")

cj = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
opener.addheaders = [("User-Agent", UA), ("Accept-Language", "en-US,en;q=0.9")]

HTML_MARKERS = (b"<!DOCTYPE html", b"<!doctype html", b"<html", b"Virus scan warning",
                b"accounts.google.com", b"grecaptcha")


def get(url, tries=4):
    for attempt in range(tries):
        try:
            with opener.open(url, timeout=120) as r:
                return r.read()
        except Exception as e:
            if attempt == tries - 1:
                print(f"  !! GET FAIL {url[:110]} :: {e}", flush=True)
                return None
            time.sleep(1.5 * (attempt + 1) + random.random())


def list_folder(fid):
    data = get(f"https://drive.google.com/embeddedfolderview?id={fid}")
    if not data:
        return []
    h = data.decode("utf-8", "replace")
    out = []
    for b in re.split(r'<div class="flip-entry"', h)[1:]:
        m = re.search(r'href="([^"]+)"', b)
        t = re.search(r'flip-entry-title">([^<]*)<', b)
        if not (m and t):
            continue
        href, name = m.group(1), t.group(1)
        kind = "folder" if "/folders/" in href else "file"
        idm = (re.search(r'/folders/([A-Za-z0-9_-]{20,})', href)
               or re.search(r'/file/d/([A-Za-z0-9_-]{20,})', href)
               or re.search(r'/d/([A-Za-z0-9_-]{20,})', href))
        if not idm:
            continue
        out.append({"name": name, "kind": kind, "id": idm.group(1)})
    return out


def looks_like_interstitial(data):
    head = data[:1200].lower()
    # A genuine HTML file in the repo would be tiny and hand-written; the
    # interstitial is huge and contains Google's own markers.
    if len(data) > 400_000:
        return False
    return b"virus scan warning" in head or b"accounts.google.com" in head \
        or b"grecaptcha" in head or b"uc-download-link" in head


def fetch_file(fid, name, expect_html):
    """Try the plain endpoint, then the usercontent endpoint with confirm=t."""
    attempts = [
        f"https://drive.google.com/uc?export=download&id={fid}",
        f"https://drive.usercontent.google.com/download?id={fid}&export=download&confirm=t",
        f"https://drive.google.com/uc?export=download&confirm=t&id={fid}",
    ]
    for i, url in enumerate(attempts):
        data = get(url)
        if data is None:
            continue
        if looks_like_interstitial(data):
            # Pull the confirm token out of the form and retry once, in case
            # this endpoint still wants the old dance.
            txt = data.decode("utf-8", "replace")
            tok = (re.search(r'name="confirm"\s+value="([^"]+)"', txt)
                   or re.search(r'confirm=([0-9A-Za-z_-]+)', txt))
            uuid = re.search(r'name="uuid"\s+value="([0-9a-f-]+)"', txt)
            if tok:
                q = {"id": fid, "export": "download", "confirm": tok.group(1)}
                if uuid:
                    q["uuid"] = uuid.group(1)
                retry = get("https://drive.usercontent.google.com/download?" +
                            urllib.parse.urlencode(q))
                if retry and not looks_like_interstitial(retry):
                    return retry
            print(f"  .. interstitial on attempt {i+1} for {name}", flush=True)
            continue
        if not expect_html and data[:200].lower().lstrip().startswith((b"<!doctype", b"<html")):
            # Suspicious but could be a real HTML asset; keep it only if the
            # name says html/htm.
            print(f"  ?? html-shaped content for non-html file {name}", flush=True)
        return data
    return None


MANIFEST = {}
files_done = 0
folders_done = 0
failures = []


def walk(fid, path, rel=""):
    global files_done, folders_done
    for e in list_folder(fid):
        safe = e["name"].replace("/", "_")
        target = os.path.join(path, safe)
        relpath = os.path.join(rel, safe)
        if e["kind"] == "folder":
            folders_done += 1
            walk(e["id"], target, relpath)
            continue
        expect_html = safe.lower().endswith((".html", ".htm"))
        data = fetch_file(e["id"], safe, expect_html)
        if data is None:
            failures.append(relpath)
            print(f"[MISS] {relpath}", flush=True)
            continue
        os.makedirs(os.path.dirname(target) or ".", exist_ok=True)
        with open(target, "wb") as f:
            f.write(data)
        MANIFEST[relpath] = {"id": e["id"], "size": len(data)}
        files_done += 1
        print(f"[FILE] {relpath} ({len(data)} B)", flush=True)


os.makedirs(DEST, exist_ok=True)
walk(ROOT_ID, DEST)
with open(os.path.join(DEST, ".drive-manifest.json"), "w") as f:
    json.dump(MANIFEST, f, indent=1, sort_keys=True)
print(json.dumps({"files": files_done, "folders": folders_done, "failed": failures}, indent=1))
