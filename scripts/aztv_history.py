"""Read-only AZTV availability history. No stream URLs, credentials or media retained."""
import argparse
import csv
import datetime as dt
import json
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from zoneinfo import ZoneInfo
import test_aztv_token as base

UTC=dt.timezone.utc
TZ=ZoneInfo("Europe/Warsaw")
OUT=base.ROOT/"aztv-history"
WINDOW=7
RETENTION=14
TARGET_SLOTS=("06:30","08:00","10:00","12:00","16:00","18:00","20:00","23:00")

def now():
    return dt.datetime.now(UTC)

def save_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")

def write_csv(path, rows, fields):
    with path.open("w", encoding="utf-8-sig", newline="") as f:
        w=csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        w.writerows(rows)

def identities(rows):
    counts=Counter()
    out=[]
    for group,name,url in rows:
        counts[(group,name)]+=1
        out.append((group,name,counts[(group,name)],url))
    return out

def probe(row):
    group,name,ordinal,url=row
    result=base.probe((group,name,url))
    return {"group":group,"camera":name,"ordinal":ordinal,"host":result["host"],
            "http":result["http"],"reason":result["reason"],"hls":result["hls"]=="tak",
            "media_ok":bool(result["segment_sample_ok"]),"segment_cors":bool(result["segment_cors"])}

def key(r):
    return r["group"],r["camera"],r["ordinal"]

def status(rows):
    good=sum(r["media_ok"] for r in rows)
    if not rows:return "NO_OBSERVATIONS"
    if good==len(rows):return "AVAILABLE_ALL_SAMPLES"
    if good:return "VARIABLE_AVAILABILITY"
    if all(r["reason"]=="connection_refused" for r in rows):return "CONNECTION_REFUSED_ALL"
    if all(r["http"] in ("404","410") for r in rows):return "NOT_FOUND_ALL"
    return "NO_MEDIA_SAMPLE"

def summarize(snapshots, current):
    by=defaultdict(list)
    hourly=defaultdict(list)
    for snap in snapshots:
        t=dt.datetime.fromisoformat(snap["timestamp_utc"]).astimezone(TZ)
        for r in snap["results"]:
            by[key(r)].append((t,r))
            hourly[(key(r),t.hour)].append(r)
    totals=[]
    hours=[]
    for row in current:
        k=key(row)
        seq=sorted(by[k],key=lambda x:x[0])
        rr=[r for t,r in seq]
        good=sum(r["media_ok"] for r in rr)
        last_good=next((t.isoformat() for t,r in reversed(seq) if r["media_ok"]),"")
        totals.append({"group":k[0],"camera":k[1],"ordinal":k[2],"host_latest":row["host"],
                       "checks":len(rr),"media_ok":good,"hls_ok":sum(r["hls"] for r in rr),
                       "availability_pct":round(100*good/len(rr),1) if rr else "",
                       "last_good_local":last_good,"last_http":row["http"],"last_reason":row["reason"],
                       "status":status(rr)})
        for hour in range(24):
            h=hourly[(k,hour)]
            hours.append({"group":k[0],"camera":k[1],"ordinal":k[2],"local_hour":hour,
                          "checks":len(h),"media_ok":sum(r["media_ok"] for r in h),
                          "availability_pct":round(100*sum(r["media_ok"] for r in h)/len(h),1) if h else ""})
    return totals,hours

def run():
    OUT.mkdir(exist_ok=True)
    directory=OUT/"snapshots"
    directory.mkdir(exist_ok=True)
    stamp=now()
    rows=identities(base.playlist((base.ROOT/"Kamery-pogodowe.m3u8").read_text(encoding="utf-8-sig")))
    if not rows:raise RuntimeError("No AZTV playlist entries; previous history retained")
    with ThreadPoolExecutor(max_workers=3) as pool:
        results=list(pool.map(probe,rows))
    snap={"version":1,"timestamp_utc":stamp.isoformat(),"timestamp_local":stamp.astimezone(TZ).isoformat(),"results":results}
    save_json(directory/(stamp.strftime("%Y%m%dT%H%M%SZ")+".json"),snap)
    save_json(OUT/"latest.json",snap)
    recent=[]
    for p in sorted(directory.glob("*.json")):
        try:
            old=json.loads(p.read_text(encoding="utf-8"))
            t=dt.datetime.fromisoformat(old["timestamp_utc"])
            if t<stamp-dt.timedelta(days=RETENTION):
                p.unlink()
            elif t>=stamp-dt.timedelta(days=WINDOW):
                recent.append(old)
        except (ValueError,KeyError,TypeError):
            print("Invalid history snapshot skipped:",p.name)
    totals,hours=summarize(recent,results)
    write_csv(OUT/"availability-7d.csv",totals,list(totals[0]))
    write_csv(OUT/"hours-7d.csv",hours,["group","camera","ordinal","local_hour","checks","media_ok","availability_pct"])
    lines=["# AZTV – monitoring dostępności","",
           "Czas rozpoczęcia: "+snap["timestamp_local"],
           f"Kontrole w ostatnich 7 dniach: {len(recent)}; wpisy w aktualnej playliście: {len(results)}.",
           f"Poprawna próbka w najnowszym teście: {sum(r['media_ok'] for r in results)} / {len(results)}.","",
           "## Serwery – ostatnia kontrola"]
    for host in sorted({r["host"] for r in results}):
        rr=[r for r in results if r["host"]==host]
        lines.append(f"- {host}: media {sum(r['media_ok'] for r in rr)}/{len(rr)}; HLS {sum(r['hls'] for r in rr)}/{len(rr)}; przyczyny: "+", ".join(f"{k}={v}" for k,v in sorted(Counter(r["reason"] for r in rr).items())))
    lines+=["","## Kompletność historii", "",
            "Cel minimalny: 8 pomiarów dziennie. Dodatkowe i opóźnione kontrole są zachowywane.",
            "Brak pomiaru to brak danych, nie awaria kamery.",
            "Godziny w CSV są godzinami faktycznego rozpoczęcia; puste procenty oznaczają brak próbek.",
            "Raport jest aktualny na czas ostatniego zapisanego pomiaru; po 4 godzinach od niego należy traktować wynik jako historyczny.",
            "", "| Data lokalna | Pomiary | Ocena liczby pomiarów |", "|---|---:|---|"]
    daily=Counter(dt.datetime.fromisoformat(x["timestamp_utc"]).astimezone(TZ).date() for x in recent)
    today=stamp.astimezone(TZ).date()
    for delta in range(6,-1,-1):
        day=today-dt.timedelta(days=delta)
        count=daily[day]
        label="dzień w toku" if day==today else ("minimum osiągnięte" if count>=8 else "niepełne dane")
        lines.append(f"| {day} | {count} | {label} |")
    lines+=["","## Statusy w oknie 7 dni"]
    for k,v in sorted(Counter(r["status"] for r in totals).items()):
        lines.append(f"- {k}: {v}")
    lines+=["","## Zmienna dostępność (nie dowodzi harmonogramu)"]
    for r in totals:
        if r["status"]=="VARIABLE_AVAILABILITY":
            lines.append(f"- {r['camera']} ({r['host_latest']}): {r['media_ok']}/{r['checks']}; ostatnia poprawna próbka: {r['last_good_local']}")
    lines+=["","Próbka segmentu nie dowodzi ciągłego obrazu na żywo ani działania na LG. Brak próbki nie oznacza trwałego wyłączenia. Nie zmieniamy playlisty. Godziny dotyczą czasu Europe/Warsaw."]
    (OUT/"summary.md").write_text("\n".join(lines)+"\n",encoding="utf-8")
    print("\n".join(lines))

def test():
    r={"group":"Kościoły","camera":"Test","ordinal":1,"host":"cdn01.aztv.pl","http":"200","reason":"ok","hls":True,"media_ok":True,"segment_cors":True}
    bad={**r,"http":"404","reason":"not_found_or_removed_unconfirmed","hls":False,"media_ok":False}
    s1={"timestamp_utc":"2026-12-03T07:00:00+00:00","results":[r]}
    s2={"timestamp_utc":"2026-12-03T17:00:00+00:00","results":[bad]}
    totals,hours=summarize([s1,s2],[bad])
    assert totals[0]["status"]=="VARIABLE_AVAILABILITY" and totals[0]["availability_pct"]==50
    assert [h["local_hour"] for h in hours if h["checks"]]==[8,18]
    assert len(hours)==24 and hours[0]["availability_pct"]=="" and hours[0]["checks"]==0
    assert status([bad])=="NOT_FOUND_ALL"
    assert status([{**bad,"reason":"connection_refused"}])=="CONNECTION_REFUSED_ALL"
    assert status([r])=="AVAILABLE_ALL_SAMPLES"
    assert [x[2] for x in identities([("G","X","a"),("G","X","b")])]==[1,2]
    print("AZTV history tests OK")

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--test",action="store_true")
    test() if p.parse_args().test else run()
