import re
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from concurrent.futures import ThreadPoolExecutor
from collections import Counter
import requests

ORIGIN = "https://mariuszmjm.github.io"
HEADERS = {"Origin": ORIGIN, "Referer": ORIGIN + "/", "User-Agent": "LG-INFO availability audit/1.0"}
def probe(url, depth=0):
    if depth > 3:
        return "LIMIT wariantow"
    if urlsplit(url).scheme != "https":
        return "HTTP bez TLS - wymaga oceny"
    try:
        with requests.get(url, headers=HEADERS, timeout=(4, 8), stream=True, allow_redirects=False) as r:
            if r.status_code != 200:
                return f"manifest HTTP {r.status_code}"
            cors = r.headers.get("Access-Control-Allow-Origin") in ("*", ORIGIN)
            data = bytearray()
            for chunk in r.iter_content(8192):
                data.extend(chunk)
                if len(data) > 524288:
                    return "manifest za duzy"
            lines = data.decode("utf-8-sig", errors="replace").splitlines()
            if not lines or lines[0].strip() != "#EXTM3U":
                return "nieprawidlowy manifest"
            uris = [x.strip() for x in lines if x.strip() and not x.startswith("#")]
            if not uris:
                return "brak URI"
            if any(x.startswith("#EXT-X-STREAM-INF:") for x in lines):
                result = probe(urljoin(url, uris[0]), depth+1)
                return result if cors else "CORS master; " + result
            if not any(x.startswith("#EXTINF:") for x in lines):
                return "brak pelnych segmentow"
            segment = urljoin(url, uris[-1])
            if urlsplit(segment).scheme != "https":
                return "segment bez TLS"
        with requests.get(segment, headers={**HEADERS, "Range": "bytes=0-2047"}, timeout=(4,8), stream=True, allow_redirects=False) as r:
            if r.status_code not in (200,206):
                return f"segment HTTP {r.status_code}"
            if not next(r.iter_content(2048), b""):
                return "pusty segment"
            if "text/html" in r.headers.get("Content-Type","").lower():
                return "segment HTML"
            if not cors or r.headers.get("Access-Control-Allow-Origin") not in ("*",ORIGIN):
                return "segment dostepny; brak CORS manifestu lub segmentu"
            return "OK HTTP+CORS (bez dekodowania)"
    except requests.RequestException as e:
        return type(e).__name__

def main():
    rows = {}
    name = ""
    for line in Path("Kamery-pogodowe.m3u8").read_text(encoding="utf-8-sig").splitlines():
        line = line.strip()
        if line.startswith("#EXTINF:"):
            name = line.rsplit(",",1)[-1]
        elif line.startswith(("https://","http://")):
            host = urlsplit(line).hostname or ""
            if re.search(r"\.m3u8$",urlsplit(line).path,re.I) and not (host == "webcamera.pl" or host.endswith(".webcamera.pl")):
                rows.setdefault(line,[]).append(name)
            name = ""
    urls = sorted(rows,key=lambda u: ("airmax.pl" not in u, u))
    counts = Counter()
    with ThreadPoolExecutor(max_workers=4) as pool:
        for url,result in zip(urls,pool.map(probe,urls)):
            counts[result]+=1
            print(f"{urlsplit(url).hostname} | {', '.join(rows[url])} | {result}",flush=True)
    print("PODSUMOWANIE",len(urls),dict(counts))
    print("Test HTTP nie potwierdza dekodowania, kluczy, wszystkich wariantow ani odtwarzania na LG.")
if __name__ == "__main__":
    main()
