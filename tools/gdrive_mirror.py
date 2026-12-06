#!/usr/bin/env python3
"""Mirror a public Google Drive folder tree locally via embeddedfolderview."""
import os, re, sys, time, json, urllib.parse, http.cookiejar, urllib.request

ROOT_ID = sys.argv[1]
DEST    = sys.argv[2]
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121 Safari/537.36"

cj = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
opener.addheaders = [("User-Agent", UA), ("Accept-Language", "en-US,en;q=0.9")]

def get(url, tries=3):
    for i in range(tries):
        try:
            with opener.open(url, timeout=90) as r:
                return r.read()
        except Exception as e:
            if i == tries - 1:
                print(f"  !! FAIL {url[:90]} :: {e}", flush=True)
                return None
            time.sleep(2 + 2*i)

def list_folder(fid):
    data = get(f"https://drive.google.com/embeddedfolderview?id={fid}")
    if not data: return []
    h = data.decode("utf-8", "replace")
    out = []
    for b in re.split(r'<div class="flip-entry"', h)[1:]:
        m = re.search(r'href="([^"]+)"', b)
        t = re.search(r'flip-entry-title">([^<]*)<', b)
        if not (m and t): continue
        href, name = m.group(1), t.group(1)
        kind = "folder" if "/folders/" in href else "file"
        idm = (re.search(r'/drive/(?:u/\d+/)?folders/([A-Za-z0-9_-]{20,})', href)
               or re.search(r'/file/d/([A-Za-z0-9_-]{20,})', href)
               or re.search(r'/d/([A-Za-z0-9_-]{20,})', href))
        if not idm: continue
        size = re.search(r'flip-entry-size">([^<]*)<', b)
        out.append(dict(name=name, kind=kind, id=idm.group(1),
                        size=size.group(1) if size else ""))
    return out

def download(fid, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    url = f"https://drive.google.com/uc?export=download&id={fid}"
    data = get(url)
    if data is None: return False
    # big-file virus-scan interstitial
    if b"<html" in data[:400].lower() and b"download" in data.lower() and b"uc-download-link" not in data:
        txt = data.decode("utf-8", "replace")
        tok = re.search(r'name="confirm"\s+value="([^"]+)"', txt) or re.search(r'confirm=([0-9A-Za-z_-]+)', txt)
        if tok:
            data = get(f"https://drive.google.com/uc?export=download&confirm={tok.group(1)}&id={fid}")
    if data is None: return False
    with open(path, "wb") as f: f.write(data)
    return True

files_done = 0; folders_done = 0; failures = []
def walk(fid, path):
    global files_done, folders_done
    entries = list_folder(fid)
    for e in entries:
        safe = e["name"].replace("/", "_")
        target = os.path.join(path, safe)
        if e["kind"] == "folder":
            folders_done += 1
            print(f"[DIR ] {target}", flush=True)
            walk(e["id"], target)
        else:
            ok = download(e["id"], target)
            if ok:
                files_done += 1
                print(f"[FILE] {target} ({os.path.getsize(target)} B)", flush=True)
            else:
                failures.append(target); print(f"[MISS] {target}", flush=True)

os.makedirs(DEST, exist_ok=True)
walk(ROOT_ID, DEST)
print(json.dumps({"files": files_done, "folders": folders_done, "failed": failures}, indent=1))
