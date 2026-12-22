"""Met à jour data.json depuis Bzzoiro Sports Data. N'écrit rien si les données reçues paraissent incohérentes.
Seuls les chiffres utiles à la Roma sont publiés, jamais les réponses brutes. La clé n'est jamais affichée."""
import json, os, sys, unicodedata, urllib.request, urllib.error, urllib.parse
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo
B, TZ = "https://sports.bzzoiro.com/api/v2", ZoneInfo("Europe/Rome")
SERIE_A, COPPA, UCL = 4, 42, 7
TEAMS = "Atalanta Bologna Cagliari Como Fiorentina Frosinone Genoa Inter Juventus Lazio Lecce Milan Monza Napoli Parma Roma Sassuolo Torino Udinese Venezia".split()
FR = {"Hellas Verona": "Vérone", "Verona": "Vérone", "AEK Athens": "AEK Athènes", "LOSC Lille": "Lille", "Lille OSC": "Lille"}
DONE = {"finished", "ended", "ft", "aet", "ap"}
MONTHS = "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split()

def fail(m): sys.exit("ARRÊT, data.json inchangé : " + m)
def norm(s): return "".join(c for c in unicodedata.normalize("NFD", s or "") if not unicodedata.combining(c)).lower().strip()
def team(n):
    w = norm(n).replace("internazionale", "inter").split()
    hit = [t for t in TEAMS if norm(t) in w]
    if len(hit) != 1: fail(f"équipe inconnue « {n} »")
    return hit[0]
def is_roma(e): return "roma" in norm(e["home_team"]).split() or "roma" in norm(e["away_team"]).split()
def when(e): return datetime.fromisoformat(e["event_date"].replace("Z", "+00:00")).astimezone(TZ)
def done(e): return str(e["status"]).lower() in DONE and e["home_score"] is not None and e["away_score"] is not None

class Api:
    def __init__(s, tok): s.tok = tok
    def get(s, path, **q):
        u = B + path + ("?" + urllib.parse.urlencode(q) if q else "")
        r = urllib.request.Request(u, headers={"Authorization": "Token " + s.tok, "Accept": "application/json", "User-Agent": "labo-roma"})
        try:
            with urllib.request.urlopen(r, timeout=30) as x: return json.load(x)
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            fail(f"réponse {e.code} de la source sur {path}")
        except Exception as e: fail(f"source injoignable ({type(e).__name__})")
    def all(s, path, **q):
        out, off = [], 0
        while True:
            d = s.get(path, limit=200, offset=off, **q) or {}
            r = d.get("results", []); out += r; off += len(r)
            if not r or not d.get("next") or off > 3000: return out

def player_name(short, known):
    """« D. Malen » -> « Malen », en gardant l'écriture déjà utilisée dans l'app."""
    n = (short or "").split(". ", 1)[-1].strip()
    return next((k for k in known if norm(k) == norm(n)), n)

def update(d, api, now):
    y = d["season"]; span = dict(date_from=f"{y}-08-01", date_to=f"{y+1}-06-30")
    ev = {e["id"]: e for e in api.all("/events/", league_id=SERIE_A, **span) if str(e["status"]).lower() not in ("cancelled", "canceled")}
    ev = sorted(ev.values(), key=lambda e: e["event_date"])
    fin = [e for e in ev if done(e)]
    cur = d["seasons"][-1]
    if len(fin) < 160: fail(f"seulement {len(fin)} matchs terminés reçus")
    roma = [e for e in ev if is_roma(e)]; rf = [e for e in roma if done(e)]
    if len(rf) < cur["n"]: fail(f"{len(rf)} matchs de la Roma reçus, {cur['n']} déjà connus")
    # Bilan de la saison
    s = dict(s=y, n=0, w=0, d=0, l=0, gf=0, ga=0)
    for e in rf:
        h = team(e["home_team"]) == "Roma"; a, b = (e["home_score"], e["away_score"]) if h else (e["away_score"], e["home_score"])
        s["n"] += 1; s["w"] += a > b; s["d"] += a == b; s["l"] += a < b; s["gf"] += a; s["ga"] += b
    d["seasons"][-1] = s; d["teamGoals"] = s["gf"]
    # Forme de chaque équipe
    form = {t: [] for t in TEAMS}
    for e in fin:
        h, a, x, z = team(e["home_team"]), team(e["away_team"]), e["home_score"], e["away_score"]; txt = f"{h} {x}-{z} {a}"
        form[h].append(["V" if x > z else "N" if x == z else "D", txt]); form[a].append(["V" if z > x else "N" if x == z else "D", txt])
    d["form"] = {t: f[-5:] for t, f in form.items()}
    # Buteurs de la Roma
    known = [p["n"] for p in d["players"]]; goals, per = {}, {}
    for e in rf:
        h = team(e["home_team"]) == "Roma"; r = api.get(f"/events/{e['id']}/incidents/") or {}
        inc = r if isinstance(r, list) else r.get("incidents") or r.get("results") or []
        p = {}
        for i in inc:
            if i.get("type") != "goal" or "own" in str(i.get("goal_type", "")).lower() or bool(i.get("is_home")) != h: continue
            n = player_name(i.get("player"), known)
            if n: p[n] = p.get(n, 0) + 1; goals[n] = goals.get(n, 0) + 1
        us = e["home_score"] if h else e["away_score"]
        if sum(p.values()) > us: fail(f"buteurs incohérents pour le match {e['id']}")
        per[e["id"]] = p
    if sum(goals.values()) < .8 * s["gf"]: fail(f"{sum(goals.values())} buteurs reçus pour {s['gf']} buts")
    for p in d["players"]: p["g"] = goals.get(p["n"], 0)
    d["players"] += [dict(n=n, g=g, k=.05) for n, g in sorted(goals.items(), key=lambda x: -x[1]) if g >= 2 and n not in known]
    # Calendrier, résultats, cotes et absents
    fx = {f["h"] + "-" + f["a"]: f for f in d["fixtures"]}; soon = 0
    for e in roma:
        k = team(e["home_team"]) + "-" + team(e["away_team"]); f = fx.get(k)
        if not f: continue
        t = when(e); f["d"], f["t"], f["k"] = t.date().isoformat(), t.strftime("%H:%M"), t.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        if done(e): d["results"][k] = dict(s=[e["home_score"], e["away_score"]], p=per[e["id"]]); continue
        if t <= now or soon >= 3: continue
        soon += 1
        o = ((api.get(f"/events/{e['id']}/odds/") or {}).get("odds")) or {}
        v = [o.get(x) for x in ("home_win", "draw", "away_win", "over_25_goals", "under_25_goals")]
        if all(isinstance(x, (int, float)) and x > 1 for x in v) and 1 < sum(1/x for x in v[:3]) < 1.25 and 1 < 1/v[3] + 1/v[4] < 1.25:
            new = [f"{x:.2f}".replace(".", ",") for x in v]
            if new != f.get("o"): f["o"], f["od"] = new, now.date().isoformat()
        if soon == 1:
            u = (api.get(f"/events/{e['id']}/lineups/") or {}).get("unavailable_players")
            side = (u or {}).get("home" if team(e["home_team"]) == "Roma" else "away")
            if side is not None:
                kn = [p["n"] for p in d["players"]]
                nm = [(player_name(p.get("short_name") or p.get("name"), kn), p.get("status")) for p in side if p.get("status") in ("injured", "suspended")]
                db = [player_name(p.get("short_name") or p.get("name"), kn) for p in side if p.get("status") not in ("injured", "suspended")]
                d.setdefault("out", {})[k] = [n for n, _ in nm if n in kn]
                inj, sus = [n for n, x in nm if x == "injured"], [n for n, x in nm if x == "suspended"]
                d["notes"][k] = [f"{a} : {', '.join(b)}." for a, b in (("Blessés", inj), ("Suspendus", sus), ("Incertains", db)) if b] or ["Aucun absent annoncé pour l'instant."]
    d["fixtures"].sort(key=lambda f: f["d"])
    # Coupes et dernier match joué
    cups = []
    for lid, name in ((COPPA, "Coupe d'Italie"), (UCL, "Ligue des champions")):
        for e in api.all("/events/", league_id=lid, **span):
            if is_roma(e) and str(e["status"]).lower() not in ("cancelled", "canceled", "postponed"):
                o = e["away_team"] if "roma" in norm(e["home_team"]).split() else e["home_team"]
                cups.append([when(e).date().isoformat(), name, FR.get(o, o), done(e)])
    played = [[when(e).date().isoformat(), "Serie A", team(e["away_team"]) if team(e["home_team"]) == "Roma" else team(e["home_team"])] for e in rf] + [c[:3] for c in cups if c[3]]
    d["last"] = max(played); first = d["fixtures"][0]["d"]
    d["cups"] = sorted(c[:3] for c in cups if c[0] >= first or c[0] >= d["last"][0])
    d["updated"] = max(when(e) for e in fin).date().isoformat()
    return d

if __name__ == "__main__":
    tok = os.environ.get("BSD_TOKEN", "").strip()
    if not tok: fail("clé BSD_TOKEN absente")
    old = json.load(open("data.json", encoding="utf-8")); now = datetime.now(TZ)
    new = update(json.loads(json.dumps(old)), Api(tok), now)
    strip = lambda x: {k: v for k, v in x.items() if k != "checked"}
    s = new["seasons"][-1]; nx = next((f for f in new["fixtures"] if f["h"] + "-" + f["a"] not in new["results"]), None)
    print(f"Roma : {s['n']} matchs, {s['w']}V {s['d']}N {s['l']}D, {s['gf']}-{s['ga']}. Buteurs : " + ", ".join(f"{p['n']} {p['g']}" for p in new["players"]))
    if nx: print("Prochain match :", nx["h"], "-", nx["a"], nx["d"], nx.get("t"), "cotes", nx.get("o"), nx.get("od"), new["notes"].get(nx["h"] + "-" + nx["a"]))
    print("Coupes :", new["cups"], "| dernier match :", new["last"])
    if strip(new) == strip(old): print("Rien de nouveau."); sys.exit()
    new["checked"] = now.isoformat(timespec="minutes")
    json.dump(new, open("data.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1); print("data.json mis à jour.")
