"""Generate the test-only hosted webOS TV application and required PNG assets.
No dependency beyond Python 3; no changes to the hosted LG-INFO player."""
import json, struct, zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent
APP = ROOT / "app"
ART = ROOT / "store-assets"
URL = "https://mariuszmjm.github.io/M3U8-TV-KAMERA-POLSKA/test/lg-info/?app=webos"
ID = "io.github.mariuszmjm.app.smarttvinfo"
VERSION = "0.1.1"
BG = (14, 37, 51)
TEAL = (46, 184, 176)
WHITE = (237, 247, 248)
BLUE = (31, 82, 106)
AMBER = (255, 202, 105)

def png(path, width, height, rows):
    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xffffffff)
    data = b"".join(b"\0" + row for row in rows)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">2I5B", width, height, 8, 2, 0, 0, 0)) +
                     chunk(b"IDAT", zlib.compress(data, 9)) + chunk(b"IEND", b""))

def icon_pixel(x, y):
    # TV frame, landscape, sun and broadcast symbol; original geometric artwork.
    if 0.12 <= x <= 0.88 and 0.20 <= y <= 0.73:
        if x < .155 or x > .845 or y < .24 or y > .69:
            return TEAL
        if (x-.72)**2+(y-.34)**2 <= .052**2:
            return AMBER
        if y >= .62 - .42*max(0, 1-abs(x-.40)/.28):
            return BLUE
        if y >= .69 - .24*max(0, 1-abs(x-.67)/.22):
            return TEAL
        return BG
    if .45<=x<=.55 and .73<=y<=.79 or .34<=x<=.66 and .79<=y<=.83:
        return TEAL
    return BG

def icon(path, size):
    png(path,size,size,(bytes(c for x in range(size) for c in icon_pixel((x+.5)/size,(y+.5)/size)) for y in range(size)))

def splash(path):
    w,h=1920,1080
    size=480; x0=(w-size)//2; y0=(h-size)//2
    def rows():
        for y in range(h):
            bg=tuple(int(a+(b-a)*y/(h-1)) for a,b in zip(BG,(20,57,72)))
            if y0<=y<y0+size:
                yield bytes(bg)*x0+bytes(c for x in range(size) for c in (lambda p: bg if p==BG else p)(icon_pixel((x+.5)/size,(y-y0+.5)/size)))+bytes(bg)*(w-x0-size)
            else:
                yield bytes(bg)*w
    png(path,w,h,rows())

def main():
    APP.mkdir(parents=True,exist_ok=True)
    ART.mkdir(parents=True,exist_ok=True)
    info={"id":ID,"version":VERSION,"title":"Smart TV Info","vendor":"Smart TV Info",
          "type":"web","main":"index.html","icon":"icon.png","largeIcon":"largeicon.png",
          "appDescription":"Kamery na zywo, radio i informacje","resolution":"1920x1080",
          "iconColor":"#0E2533","splashBackground":"splash.png","splashColor":"#0E2533"}
    (APP/"appinfo.json").write_text(json.dumps(info,indent=2)+"\n",encoding="utf-8")
    (APP/"index.html").write_text("""<!doctype html>
<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Smart TV Info</title>
<style>body{margin:0;background:#0e2533;color:#edf7f8;font:32px Arial,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center}a{display:inline-block;color:white;background:#176b73;padding:16px 30px;border-radius:8px}a:focus{outline:5px solid #ffca69}</style></head>
<body><main><img src="largeicon.png" alt="" width="130" height="130"><h1>Smart TV Info</h1><p>Otwieranie odtwarzacza kamer i radia…</p><p><a id="open" href="URL_HERE">Otwórz odtwarzacz</a></p><p>Jeśli połączenie nie działa, sprawdź sieć i uruchom ponownie.</p></main>
<script>document.getElementById('open').focus();setTimeout(function(){window.location.replace('URL_HERE')},500);</script></body></html>
""".replace("URL_HERE",URL),encoding="utf-8")
    icon(APP/"icon.png",80);icon(APP/"largeicon.png",130)
    icon(ART/"store-icon-400.png",400);splash(APP/"splash.png")
    assert all((APP/info[k]).exists() for k in ("main","icon","largeIcon","splashBackground"))
    print("Hosted app sources generated:", ID, VERSION)

if __name__=="__main__":
    main()
