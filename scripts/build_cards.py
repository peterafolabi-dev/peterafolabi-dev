#!/usr/bin/env python3
"""Draw the profile cards in assets/cards/ as SVG files.

Static cards (header, buttons, terminal, projects) never need the network.
The stat cards (stats, heatmap, trend) read real numbers from the GitHub GraphQL API using GH_TOKEN and are
refreshed nightly by .github/workflows/cards.yml. Without a token they draw an honest "waiting for data" state.

    python3 scripts/build_cards.py            # real data when GH_TOKEN is set
    python3 scripts/build_cards.py --demo DIR  # fake numbers into DIR, for looking at the layout only
"""
import base64
import html
import io
import json
import os
import sys
import urllib.request
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
USER = "peterafolabi-dev"

BG, CARD, EDGE = "#14110f", "#1e1a17", "#2e2823"
INK, MUTED, ACCENT = "#f4ece4", "#a89c91", "#d9472b"
GREEN, AMBER, BLUE = "#4ade80", "#fbbf24", "#60a5fa"
SANS = "'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif"
MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
W = 840


def esc(s):
    return html.escape(str(s), quote=True)


def svg(width, height, body, title):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" '
            f'role="img" aria-label="{esc(title)}"><title>{esc(title)}</title>'
            f'<rect width="{width}" height="{height}" rx="22" fill="{BG}"/>{body}</svg>')


def text(x, y, s, size=18, fill=INK, weight=400, family=SANS, anchor="start"):
    return (f'<text x="{x}" y="{y}" font-family="{family}" font-size="{size}" font-weight="{weight}" '
            f'fill="{fill}" text-anchor="{anchor}">{esc(s)}</text>')


def wrap(s, limit):
    words, lines, cur = s.split(), [], ""
    for w in words:
        if len((cur + " " + w).strip()) > limit:
            lines.append(cur)
            cur = w
        else:
            cur = (cur + " " + w).strip()
    return lines + ([cur] if cur else [])


def chip(x, y, label, color):
    w = 14 * 2 + len(label) * 8.6
    return (f'<rect x="{x}" y="{y}" width="{w:.0f}" height="34" rx="17" fill="{color}" fill-opacity="0.16" '
            f'stroke="{color}" stroke-opacity="0.55"/>' + text(x + w / 2, y + 22.5, label, 15, color, 600, anchor="middle")), w


# ---------------------------------------------------------------- static cards
def avatar_data_uri():
    from PIL import Image
    im = Image.open(ROOT / "assets" / "peter.png").convert("RGB")
    side = min(im.size)
    im = im.crop((0, 0, side, side)).resize((220, 220))
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=88)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()


def header():
    b = ('<defs><clipPath id="av"><circle cx="118" cy="130" r="74"/></clipPath>'
         f'<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{ACCENT}" stop-opacity="0.28"/>'
         f'<stop offset="1" stop-color="{ACCENT}" stop-opacity="0"/></linearGradient></defs>'
         f'<rect x="14" y="14" width="{W-28}" height="272" rx="18" fill="{CARD}" stroke="{EDGE}"/>'
         f'<rect x="14" y="14" width="{W-28}" height="272" rx="18" fill="url(#g)"/>')
    try:
        b += (f'<circle cx="118" cy="130" r="80" fill="{ACCENT}"/>'
              f'<image href="{avatar_data_uri()}" x="44" y="56" width="148" height="148" clip-path="url(#av)" '
              'preserveAspectRatio="xMidYMid slice"/>')
    except Exception:
        b += f'<circle cx="118" cy="130" r="74" fill="{EDGE}"/>'
    b += text(236, 96, "Hi, I'm", 34, MUTED, 600)
    b += f'<rect x="352" y="62" width="196" height="50" rx="12" fill="{ACCENT}"/>' + text(450, 98, "Peter", 38, "#fff", 800, anchor="middle")
    b += text(236, 150, "I build software people trust with their money.", 24, INK, 600)
    b += text(236, 182, "Payments checked on the server. Double bookings the database refuses.", 16, MUTED)
    x = 236
    for label, col in (("full-stack", BLUE), ("Django", GREEN), ("Next.js", AMBER), ("PostgreSQL", ACCENT)):
        c, w = chip(x, 206, label, col)
        b += c
        x += w + 12
    b += (f'<rect x="{W-218}" y="34" width="176" height="34" rx="17" fill="{GREEN}" fill-opacity="0.16" stroke="{GREEN}" stroke-opacity="0.6"/>'
          f'<circle cx="{W-198}" cy="51" r="5" fill="{GREEN}"/>' + text(W - 184, 56, "Open to work", 15, GREEN, 700))
    b += text(236, 262, "Junior full-stack engineer  ·  Minna, Nigeria  ·  FUT Minna, Computer Engineering", 14, MUTED)
    return svg(W, 300, b, "Hi, I'm Peter. I build software people trust with their money.")


def button(label, color):
    w = 40 + len(label) * 10
    body = (f'<rect x="2" y="2" width="{w-4}" height="46" rx="23" fill="{color}" fill-opacity="0.2" stroke="{color}" stroke-width="2"/>'
            + text(w / 2, 31, label, 17, INK, 700, anchor="middle"))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="50" viewBox="0 0 {w} 50" role="img" aria-label="{esc(label)}">'
            f'<title>{esc(label)}</title>{body}</svg>')


def terminal():
    rows = [
        ("$ whoami", INK, 700),
        ("peter  ·  full-stack developer", GREEN, 700),
        ("Minna, Nigeria", MUTED, 400),
        ("I build Django and Next.js apps where the money maths has to be right.", MUTED, 400),
        ("", INK, 400),
        ("$ cat now.txt", INK, 700),
        ("-> Open to junior full-stack, frontend or backend roles and internships", GREEN, 400),
        ("-> StudyFlow: 400+ students, 168 tests in CI", GREEN, 400),
        ("-> Benchmarking AI code reviewers on a nine-case protocol", GREEN, 400),
        ("$", ACCENT, 700),
    ]
    h = 96 + len(rows) * 30
    b = f'<rect x="14" y="14" width="{W-28}" height="{h-28}" rx="16" fill="{CARD}" stroke="{EDGE}"/>'
    b += f'<rect x="14" y="14" width="{W-28}" height="50" rx="16" fill="#191512"/><rect x="14" y="44" width="{W-28}" height="20" fill="#191512"/>'
    for i, c in enumerate(("#ff5f56", "#ffbd2e", "#27c93f")):
        b += f'<circle cx="{44 + i*26}" cy="39" r="7" fill="{c}"/>'
    b += text(W / 2, 45, "peter@minna: ~", 15, MUTED, 400, MONO, "middle")
    y = 100
    for s, col, wt in rows:
        if s:
            b += text(44, y, s, 17, col, wt, MONO)
        y += 30
    return svg(W, h, b, "Terminal card: who I am and what I am doing now")


PROJECTS = [
    ("oja", "Oja Ledger", "offline bookkeeping", BLUE, "Entries sealed with a SHA-256 chain, money in whole kobo, invariants checked on 200 generated histories."),
    ("travel", "Travel & Stays", "bookings", GREEN, "The database refuses double bookings; a booking is paid only after the server checks the exact amount."),
    ("redcart", "RedCart", "online store", ACCENT, "Paystack checkout and an AI assistant that answers from real store data. 98 tests in CI."),
    ("studyflow", "StudyFlow", "study platform", AMBER, "AI coach that knows your deadlines, CGPA and attendance trackers. 168 tests in CI."),
    ("logitrack", "LogiTrack", "shipment tracking", BLUE, "Bulk CSV manifest import with row-level checks and idempotent re-runs. 35 tests."),
    ("spendwise", "SpendWise", "naira budgeting", GREEN, "Decimal money maths and WebAuthn passkey sign-in. 33 tests in CI."),
]


def project_card(name, title, tag, color, blurb):
    w, h = 408, 190
    b = (f'<rect x="3" y="3" width="{w-6}" height="{h-6}" rx="18" fill="{CARD}" stroke="{color}" stroke-opacity="0.7" stroke-width="2"/>'
         f'<rect x="3" y="3" width="10" height="{h-6}" rx="5" fill="{color}"/>')
    b += text(34, 52, title, 28, INK, 800)
    ch, cw = chip(34, 68, tag, color)
    b += ch
    y = 130
    for line in wrap(blurb, 46)[:3]:
        b += text(34, y, line, 14.5, MUTED)
        y += 21
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" aria-label="{esc(title)}">'
            f'<title>{esc(title)}: {esc(blurb)}</title>{b}</svg>')


# ---------------------------------------------------------------- data cards
def graphql(query, token):
    req = urllib.request.Request(
        "https://api.github.com/graphql", data=json.dumps({"query": query}).encode(),
        headers={"Authorization": f"bearer {token}", "Content-Type": "application/json", "User-Agent": "profile-cards"})
    with urllib.request.urlopen(req, timeout=30) as r:
        out = json.load(r)
    if "errors" in out:
        raise RuntimeError(out["errors"])
    return out["data"]


def fetch(token):
    today = datetime.now(timezone.utc).date()
    frm = datetime.combine(today - timedelta(days=364), datetime.min.time(), timezone.utc).isoformat()
    to = datetime.combine(today, datetime.max.time(), timezone.utc).replace(microsecond=0).isoformat()
    base = graphql(f'''query {{ user(login:"{USER}") {{ createdAt
        repositories(privacy: PUBLIC, ownerAffiliations: OWNER, first: 100) {{ totalCount nodes {{ stargazerCount }} }}
        contributionsCollection(from:"{frm}", to:"{to}") {{ contributionCalendar {{ totalContributions
          weeks {{ contributionDays {{ date contributionCount }} }} }} }} }} }}''', token)["user"]
    days = {}
    for wk in base["contributionsCollection"]["contributionCalendar"]["weeks"]:
        for d in wk["contributionDays"]:
            days[d["date"]] = d["contributionCount"]
    first_year = int(base["createdAt"][:4])
    parts = " ".join(
        f'y{y}: contributionsCollection(from:"{y}-01-01T00:00:00Z", to:"{y}-12-31T23:59:59Z") {{ contributionCalendar {{ totalContributions }} }}'
        for y in range(first_year, today.year + 1))
    yearly = graphql(f'query {{ user(login:"{USER}") {{ {parts} }} }}', token)["user"]
    total = sum(v["contributionCalendar"]["totalContributions"] for v in yearly.values())
    return {
        "days": days, "last_year": base["contributionsCollection"]["contributionCalendar"]["totalContributions"],
        "since": first_year, "total": total, "repos": base["repositories"]["totalCount"],
        "stars": sum(n["stargazerCount"] for n in base["repositories"]["nodes"]),
    }


def demo_data():
    import random
    random.seed(7)
    today = date.today()
    days = {(today - timedelta(days=i)).isoformat(): random.choice([0, 0, 2, 5, 9, 14, 23, 41, 66]) for i in range(365)}
    return {"days": days, "last_year": sum(days.values()), "since": 2025, "total": sum(days.values()) + 300, "repos": 21, "stars": 15}


def streaks(days):
    today = date.today()
    cur = 0
    d = today if days.get(today.isoformat(), 0) else today - timedelta(days=1)
    while days.get(d.isoformat(), 0):
        cur += 1
        d -= timedelta(days=1)
    best = run = 0
    for i in range(364, -1, -1):
        if days.get((today - timedelta(days=i)).isoformat(), 0):
            run += 1
            best = max(best, run)
        else:
            run = 0
    return cur, best


def tile(x, y, w, h, big, small, color):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="16" fill="{color}" fill-opacity="0.16" stroke="{color}" stroke-opacity="0.7" stroke-width="2"/>'
            + text(x + 22, y + 52, big, 38, INK, 800) + text(x + 22, y + 82, small, 15, MUTED, 400, MONO))


def stats_card(d):
    if d is None:
        b = text(40, 60, "On GitHub", 28, INK, 800) + text(40, 110, "Waiting for the first nightly refresh.", 17, MUTED)
        return svg(W, 150, b, "GitHub statistics, waiting for data")
    cur, best = streaks(d["days"])
    b = text(40, 56, "On GitHub", 28, INK, 800) + text(W - 40, 54, "refreshed nightly", 14, MUTED, 400, MONO, "end")
    b += tile(30, 80, W - 60, 110, f'{d["last_year"]:,}', "contributions in the last year", BLUE)
    cw = (W - 60 - 20) // 2
    rows = [(f"{cur} days", "current streak", GREEN), (f"{best} days", "longest streak in the last year", AMBER),
            (f'{d["total"]:,}', f'contributions since {d["since"]}', "#a78bfa"), (f'{d["repos"]}', "public repos", "#2dd4bf"),
            (f'{d["stars"]}', "stars earned", ACCENT)]
    y = 206
    for i, (big, small, col) in enumerate(rows):
        x = 30 + (i % 2) * (cw + 20)
        last_alone = i == len(rows) - 1 and i % 2 == 0
        b += tile(30 if last_alone else x, y, (W - 60) if last_alone else cw, 100, big, small, col)
        if i % 2:
            y += 116
    h = 206 + 116 * 3 + 20
    return svg(W, h, b, f'{d["last_year"]} contributions in the last year, {cur} day current streak')


def heat_color(n):
    if n == 0:
        return "#2a2420", MUTED
    if n < 10:
        return "#7a2a1a", INK
    if n < 30:
        return "#b53a22", INK
    if n < 60:
        return ACCENT, "#fff"
    return "#f2704f", "#1a0f0c"


def heatmap(d):
    weeks = 13
    if d is None:
        return svg(W, 150, text(40, 60, "Last 13 weeks", 28, INK, 800) + text(40, 110, "Waiting for the first nightly refresh.", 17, MUTED), "Heatmap, waiting for data")
    today = date.today()
    start = today - timedelta(days=(today.weekday() + 1) % 7) - timedelta(weeks=weeks - 1)  # Sunday weeks
    total = sum(d["days"].get((start + timedelta(days=i)).isoformat(), 0) for i in range(weeks * 7) if start + timedelta(days=i) <= today)
    cw, ch, gap, x0, y0 = 84, 40, 8, 86, 120
    h = y0 + weeks * (ch + gap) + 60
    b = text(36, 56, f"{total:,}", 38, INK, 800) + text(36, 84, "contributions in the last 13 weeks", 15, MUTED, 400, MONO)
    for i, n in enumerate("SMTWTFS"):
        b += text(x0 + i * (cw + gap) + cw / 2, y0 - 12, n, 14, MUTED, 600, MONO, "middle")
    last_month = None
    for r in range(weeks):
        y = y0 + r * (ch + gap)
        wk = start + timedelta(weeks=r)
        if wk.month != last_month:
            b += text(36, y + 26, wk.strftime("%b"), 15, MUTED, 400, MONO)
            last_month = wk.month
        for c in range(7):
            day = wk + timedelta(days=c)
            if day > today:
                continue
            n = d["days"].get(day.isoformat(), 0)
            fill, ink = heat_color(n)
            b += (f'<rect x="{x0 + c*(cw+gap)}" y="{y}" width="{cw}" height="{ch}" rx="8" fill="{fill}"><title>{day.isoformat()}: {n}</title></rect>'
                  + text(x0 + c * (cw + gap) + cw / 2, y + 27, n if n else "0", 17, ink, 700, MONO, "middle"))
    b += text(36, h - 22, "per day", 14, MUTED, 400, MONO)
    return svg(W, h, b, f"{total} contributions in the last 13 weeks")


def trend(d):
    if d is None:
        return svg(W, 150, text(40, 60, "Last 30 days", 28, INK, 800) + text(40, 110, "Waiting for the first nightly refresh.", 17, MUTED), "Trend, waiting for data")
    today = date.today()
    series = [d["days"].get((today - timedelta(days=29 - i)).isoformat(), 0) for i in range(30)]
    total, top = sum(series), max(max(series), 10)
    x0, x1, y0, y1 = 90, W - 50, 150, 380
    step = (x1 - x0) / 29
    pts = [(x0 + i * step, y1 - (v / top) * (y1 - y0)) for i, v in enumerate(series)]
    b = text(36, 56, f"{total:,}", 38, INK, 800) + text(36, 84, "contributions in the last 30 days", 15, MUTED, 400, MONO)
    for frac in (0, 0.5, 1):
        y = y1 - frac * (y1 - y0)
        b += (f'<line x1="{x0}" y1="{y:.0f}" x2="{x1}" y2="{y:.0f}" stroke="{EDGE}" stroke-dasharray="6 6"/>'
              + text(x0 - 14, y + 5, round(top * frac), 14, MUTED, 400, MONO, "end"))
    area = f"M{pts[0][0]:.1f},{y1} " + " ".join(f"L{x:.1f},{y:.1f}" for x, y in pts) + f" L{pts[-1][0]:.1f},{y1} Z"
    b += f'<path d="{area}" fill="{ACCENT}" fill-opacity="0.18"/>'
    b += f'<polyline points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in pts)}" fill="none" stroke="{ACCENT}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>'
    for (x, y), v in zip(pts, series):
        b += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="4.5" fill="{ACCENT}" stroke="{BG}" stroke-width="2"><title>{v}</title></circle>'
    for i in (0, 7, 14, 21, 29):
        day = today - timedelta(days=29 - i)
        b += text(x0 + i * step, y1 + 30, day.strftime("%d %b"), 13, MUTED, 400, MONO, "middle")
    return svg(W, 430, b, f"{total} contributions in the last 30 days")


# ---------------------------------------------------------------- main
def write(out, name, content):
    out.mkdir(parents=True, exist_ok=True)
    tmp = out / (name + ".tmp")
    tmp.write_text(content, encoding="utf-8")
    tmp.replace(out / name)


def main():
    demo = sys.argv[sys.argv.index("--demo") + 1] if "--demo" in sys.argv else None
    out = Path(demo) if demo else ROOT / "assets" / "cards"
    write(out, "header.svg", header())
    write(out, "terminal.svg", terminal())
    for label, color, name in (("Portfolio", ACCENT, "portfolio"), ("Download CV", BLUE, "cv"),
                               ("LinkedIn", "#0a66c2", "linkedin"), ("Email me", GREEN, "email")):
        write(out, f"btn-{name}.svg", button(label, color))
    for p in PROJECTS:
        write(out, f"project-{p[0]}.svg", project_card(*p))
    data = None
    if demo:
        data = demo_data()
    elif os.environ.get("GH_TOKEN"):
        try:
            data = fetch(os.environ["GH_TOKEN"])
        except Exception as e:  # keep yesterday's cards rather than draw a broken one
            print("could not fetch GitHub data:", e, file=sys.stderr)
            if (out / "stats.svg").exists():
                return
    write(out, "stats.svg", stats_card(data))
    write(out, "heatmap.svg", heatmap(data))
    write(out, "trend.svg", trend(data))
    print("wrote cards to", out)


if __name__ == "__main__":
    main()
