#!/usr/bin/env python3
import re
import sys
import urllib.request
from pathlib import Path

PLAYLIST = Path("Kamery-pogodowe.m3u8")

SOURCES = {
    "Porto – Ribeira, Douro i Vila Nova de Gaia":
        "https://livevideoworld.net/video/live-porto-webcam-ribeira-and-",
    "Funchal – panorama miasta, zatoki i katedry Sé":
        "https://livevideoworld.net/video/live-funchal-city-webcam-from-",
    "Funchal – Muzeum CR7, Avenida do Mar i port":
        "https://livevideoworld.net/video/live-cr7-museum-ptz-webcam-fun",
    "Funchal – Avenida Arriaga, wydarzenia i centrum":
        "https://livevideoworld.net/video/Funchal-PraiaFormosaBeach",
    "Funchal – Marina i port":
        "https://livevideoworld.net/video/FunchalMarina1-Funchal",
}

UA = "Mozilla/5.0 (compatible; LG-INFO YouTube updater/1.0)"

def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html,*/*"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.read().decode("utf-8", "replace")

def youtube_id(html):
    patterns = [
        r'https://www\.youtube\.com/watch\?v=([A-Za-z0-9_-]{6,})',
        r'https://youtu\.be/([A-Za-z0-9_-]{6,})',
        r'"videoId"\s*:\s*"([A-Za-z0-9_-]{6,})"',
    ]
    for pat in patterns:
        m = re.search(pat, html)
        if m:
            return m.group(1)
    return None

def replace_camera(text, name, vid):
    pat = re.compile(
        r'(#EXTINF:-1[^\n]*group-title="Portugalia"[^\n]*,' + re.escape(name) +
        r'\s*\r?\n)https://(?:www\.)?youtube\.com/watch\?v=[A-Za-z0-9_-]+',
        re.M,
    )
    repl = r'\1https://www.youtube.com/watch?v=' + vid
    return pat.subn(repl, text, count=1)

def main():
    if not PLAYLIST.exists():
        print("Brak playlisty", file=sys.stderr)
        return 2
    text = PLAYLIST.read_text(encoding="utf-8-sig")
    changed = False
    failures = 0

    for name, source in SOURCES.items():
        try:
            html = fetch(source)
            vid = youtube_id(html)
            if not vid:
                print(f"WARN {name}: nie znaleziono videoId")
                failures += 1
                continue
            new_text, n = replace_camera(text, name, vid)
            if n != 1:
                print(f"WARN {name}: nie znaleziono wpisu w playliście")
                failures += 1
                continue
            old = re.search(
                re.escape(name) + r'\s*\r?\nhttps://(?:www\.)?youtube\.com/watch\?v=([A-Za-z0-9_-]+)',
                text,
            )
            old_id = old.group(1) if old else "?"
            text = new_text
            if old_id != vid:
                changed = True
                print(f"UPDATE {name}: {old_id} -> {vid}")
            else:
                print(f"OK {name}: {vid}")
        except Exception as e:
            print(f"WARN {name}: {e}")
            failures += 1

    if changed:
        PLAYLIST.write_text(text, encoding="utf-8")
        print("Playlist updated")
    else:
        print("No changes")
    # Do not fail the workflow just because one third-party page is temporarily unavailable.
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
