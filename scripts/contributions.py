"""Draws assets/cards/contributions.svg: my real GitHub contributions as a heatmap of the last 26 weeks.
Runs every night in .github/workflows/cards.yml with GitHub's own numbers. Without them it leaves yesterday's card alone."""
import datetime as dt
import json
import os
import sys
import urllib.request
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "assets" / "cards" / "contributions.svg"
USER, WEEKS = "peterafolabi-dev", 26
COLORS = ["#161b22", "#0e4429", "#006d32", "#26a641", "#39d353"]
QUERY = ('query{user(login:"%s"){contributionsCollection{contributionCalendar{totalContributions '
         'weeks{contributionDays{date contributionCount}}}}}}' % USER)


def fetch(token):
    req = urllib.request.Request("https://api.github.com/graphql", data=json.dumps({"query": QUERY}).encode(),
                                 headers={"Authorization": f"bearer {token}", "User-Agent": "profile-cards"})
    out = json.load(urllib.request.urlopen(req, timeout=30))
    if "errors" in out:
        raise RuntimeError(out["errors"])
    return out["data"]["user"]["contributionsCollection"]["contributionCalendar"]


def nice(date):
    d = dt.date.fromisoformat(date)
    return f"{d.day} {d:%b}"


def draw(cal):
    weeks = [[(d["date"], d["contributionCount"]) for d in w["contributionDays"]] for w in cal["weeks"]][-WEEKS:]
    days = [d for w in weeks for d in w]
    shown, peak = sum(n for _, n in days), max(days, key=lambda d: d[1])
    busy = sorted(n for _, n in days if n)
    cuts = [busy[int(len(busy) * q)] for q in (.25, .5, .75)] if busy else [1, 2, 3]
    W, H, x0, y0, step, size = 880, 336, 78, 118, 29.6, 24
    title = f'{cal["totalContributions"]:,} contributions in the last year. {shown:,} of them in the last 6 months.'
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" role="img" aria-label="{title}"><title>{title}</title>',
         '<style>text{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif;fill:#9198a1;font-size:15px}.h{fill:#f0f6fc;font-size:22px;font-weight:600}</style>',
         f'<rect x=".5" y=".5" width="{W - 1}" height="{H - 1}" rx="12" fill="#0d1117" stroke="#30363d"/>',
         f'<text class="h" x="28" y="46">{cal["totalContributions"]:,} contributions in the last year</text>',
         f'<text x="{W - 28}" y="45" text-anchor="end">Best day: {peak[1]:,} on {nice(peak[0])}</text>',
         f'<text x="28" y="72">The last 6 months, day by day: {shown:,}</text>']
    for r, name in ((1, "Mon"), (3, "Wed"), (5, "Fri")):
        o.append(f'<text x="28" y="{y0 + r * step * .86 + 16:.1f}">{name}</text>')
    month, last_x = None, -99
    for i, week in enumerate(weeks):
        x = x0 + i * step
        first = dt.date.fromisoformat(week[0][0])
        if first.month != month:
            if month is not None or first.day <= 14:
                if x - last_x > 50:
                    o.append(f'<text x="{x:.1f}" y="{y0 - 10}">{first:%b}</text>')
                    last_x = x
            month = first.month
        for date, n in week:
            r = (dt.date.fromisoformat(date).weekday() + 1) % 7
            c = COLORS[0] if not n else COLORS[1 + sum(n > q for q in cuts)]
            o.append(f'<rect x="{x:.1f}" y="{y0 + r * step * .86:.1f}" width="{size}" height="{size * .86:.1f}" rx="4" fill="{c}"><title>{date}: {n}</title></rect>')
    foot = H - 18
    o.append(f'<text x="28" y="{foot}">Real numbers from GitHub, redrawn every night</text><text x="{W - 218}" y="{foot}" text-anchor="end">Less</text>')
    for k, c in enumerate(COLORS):
        o.append(f'<rect x="{W - 208 + k * 26}" y="{foot - 14}" width="20" height="17" rx="4" fill="{c}"/>')
    o.append(f'<text x="{W - 28}" y="{foot}" text-anchor="end">More</text></svg>')
    OUT.write_text("".join(o), encoding="utf-8")


if __name__ == "__main__":
    token = os.environ.get("GH_TOKEN")
    if not token:
        sys.exit("Set GH_TOKEN")
    try:
        draw(fetch(token))
    except Exception as e:
        print("kept the old card:", e, file=sys.stderr)
