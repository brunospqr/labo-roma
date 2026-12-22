"""Vérifie ce que Bzzoiro fournit pour la Roma. N'affiche jamais la clé ; journal public, donc résumé seulement."""
import json, os, sys, urllib.request, urllib.error, urllib.parse
from datetime import date, timedelta
TOK = os.environ.get("BSD_TOKEN", "").strip()
B = "https://sports.bzzoiro.com/api/v2"
if not TOK: sys.exit("ECHEC : secret BSD_TOKEN absent ou vide")
def get(p, **q):
    u = B + p + ("?" + urllib.parse.urlencode(q) if q else "")
    r = urllib.request.Request(u, headers={"Authorization": "Token " + TOK, "Accept": "application/json", "User-Agent": "labo-roma"})
    try:
        with urllib.request.urlopen(r, timeout=30) as x: return json.load(x)
    except urllib.error.HTTPError as e:
        print("HTTP", e.code, p, list(q), e.read(250).decode(errors="replace").replace(TOK, "***")); return None
def rows(d): return d.get("results", d.get("data", [])) if isinstance(d, dict) else (d or [])
def shape(x, n=0):
    if isinstance(x, dict): return {k: shape(v, n+1) if n < 3 else type(v).__name__ for k, v in list(x.items())[:45]}
    if isinstance(x, list): return [len(x), shape(x[0], n+1)] if x else []
    return type(x).__name__
def show(t, x): print("\n##", t); print(json.dumps(x, ensure_ascii=False)[:3500])
ls = []
for c in ("Italy", "Europe", "International", "World"):
    ls += [{k: l.get(k) for k in ("id", "name", "country")} for l in rows(get("/leagues/", country=c, limit=200))]
show("compétitions", ls)
sa = next((l for l in ls if l["name"] and l["name"].strip().lower() == "serie a" and "ital" in str(l["country"]).lower()), None)
if not sa: sys.exit("ECHEC : Serie A introuvable")
t = date.today(); ev = []
for a, b in ((t - timedelta(12), t), (t, t + timedelta(20))):
    d = get("/events/", league_id=sa["id"], date_from=a.isoformat(), date_to=b.isoformat(), limit=200)
    if d is None: continue
    ev += rows(d)
print("\nmatchs Serie A lus :", len(ev))
if ev: show("champs d'un match", shape(ev[0]))
rm = {}
for e in ev:
    if "roma" in json.dumps([e.get("home_team"), e.get("away_team")], ensure_ascii=False).lower(): rm[e["id"]] = e
show("matchs Roma", [{k: v for k, v in e.items() if k in ("id", "event_date", "date", "home_team", "away_team", "home_score", "away_score", "status")} for e in rm.values()])
for e in list(rm.values())[:3]:
    done = str(e.get("status")).lower() in ("finished", "ended", "ft")
    show(f"cotes {e['id']}", get(f"/events/{e['id']}/odds/"))
    show(f"absents {e['id']}", (lambda d: {"cles": list(d), "unavailable": d.get("unavailable_players"), "statut": d.get("lineup_status")} if isinstance(d, dict) else d)(get(f"/events/{e['id']}/lineups/")))
    if done:
        inc = get(f"/events/{e['id']}/incidents/"); inc = rows(inc) if not isinstance(inc, dict) or "results" in inc else inc.get("incidents", inc)
        show(f"buts {e['id']}", [i for i in inc if isinstance(i, dict) and i.get("type") == "goal"] if isinstance(inc, list) else shape(inc))
