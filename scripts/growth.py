"""Draws assets/cards/growth.svg: real contributions month by month, a running total and a one-year heatmap.
Runs every night in .github/workflows/cards.yml with GitHub's own numbers."""
import datetime as dt, json, os, sys, urllib.request
from collections import OrderedDict
from pathlib import Path

OUT = Path(__file__).parent.parent / "assets" / "cards" / "growth.svg"
Q = 'query{user(login:"peterafolabi-dev"){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}'


def fetch(token):
    r = urllib.request.Request("https://api.github.com/graphql", data=json.dumps({"query": Q}).encode(), headers={"Authorization": f"bearer {token}"})
    return json.load(urllib.request.urlopen(r, timeout=30))["data"]["user"]["contributionsCollection"]["contributionCalendar"]


def draw(cal):
    weeks = [[(d["date"], d["contributionCount"]) for d in w["contributionDays"]] for w in cal["weeks"]]
    days = [d for w in weeks for d in w]
    months = OrderedDict()
    for date, n in days:
        months[date[:7]] = months.get(date[:7], 0) + n
    keys = list(months)[-12:]
    vals = [months[k] for k in keys]
    top = max(vals + [1])
    last, prev = sum(vals[-3:]), sum(vals[-6:-3])
    W, H = 880, 520
    x0, base, bh, step = 40, 306, 150, 800 / 12
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" role="img" aria-label="{cal["totalContributions"]:,} contributions in the last year, month by month">',
         '<defs><linearGradient id="b" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff4a1c"/><stop offset="1" stop-color="#ffb347"/></linearGradient>'
         '<radialGradient id="g" cx=".8" cy=".35" r=".7"><stop offset="0" stop-color="#ff6e32" stop-opacity=".26"/><stop offset="1" stop-color="#ff6e32" stop-opacity="0"/></radialGradient></defs>',
         '<style>text{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif;fill:#f4f1ec}'
         '.b{transform-box:fill-box;transform-origin:bottom;animation:r 1s cubic-bezier(.2,.8,.2,1) both}@keyframes r{from{transform:scaleY(0)}}'
         '.f{animation:f .7s ease both}@keyframes f{from{opacity:0}}@media(prefers-reduced-motion:reduce){.b,.f{animation:none}}</style>',
         f'<rect width="{W}" height="{H}" rx="20" fill="#09090b"/><rect width="{W}" height="{H}" rx="20" fill="url(#g)"/>',
         f'<text x="40" y="78" font-size="50" font-weight="700" letter-spacing="-1.5">{cal["totalContributions"]:,}</text><text x="40" y="106" font-size="17" opacity=".85">contributions in the last year</text>']
    if last > prev > 0:
        o.append(f'<text x="840" y="70" font-size="34" font-weight="700" text-anchor="end" style="fill:#3de0c5">{last / prev:.1f}x</text><text x="840" y="96" font-size="15" text-anchor="end" opacity=".85">last 3 months against the 3 before: {last:,} and {prev:,}</text>')
    elif last:
        o.append(f'<text x="840" y="70" font-size="34" font-weight="700" text-anchor="end" style="fill:#3de0c5">{last:,}</text><text x="840" y="96" font-size="15" text-anchor="end" opacity=".85">in the last 3 months</text>')
    for i, (k, v) in enumerate(zip(keys, vals)):
        h = max(3, v / top * bh)
        x = x0 + i * step
        t = .1 + i * .12
        o.append(f'<rect class="b" style="animation-delay:{t:.2f}s" x="{x + 8:.1f}" y="{base - h:.1f}" width="{step - 16:.1f}" height="{h:.1f}" rx="6" fill="url(#b)"/>')
        o.append(f'<text class="f" style="animation-delay:{t + .6:.2f}s" x="{x + step / 2:.1f}" y="{base - h - 9:.1f}" font-size="14" font-weight="600" text-anchor="middle">{v}</text>')
        o.append(f'<text x="{x + step / 2:.1f}" y="{base + 24}" font-size="14" text-anchor="middle" opacity=".75">{dt.date(int(k[:4]), int(k[5:]), 1).strftime("%b")}</text>')
    o.append(f'<line x1="40" y1="{base + .5}" x2="840" y2="{base + .5}" stroke="#fff" stroke-opacity=".2"/>')
    ws = weeks[-53:]
    c = 800 / 53
    nz = sorted(n for _, n in days if n)
    cut = [nz[int(len(nz) * q)] for q in (.25, .5, .75)] if nz else [1, 2, 3]
    col = ["#8a2f17", "#c93f1b", "#ff5a24", "#ffb347"]
    for i, w in enumerate(ws):
        for date, n in w:
            r = (dt.date.fromisoformat(date).weekday() + 1) % 7
            fill = "#1d1c1f" if not n else col[sum(n > q for q in cut)]
            o.append(f'<rect class="f" style="animation-delay:{1.2 + i * .025:.2f}s" x="{40 + i * c:.1f}" y="{360 + r * c:.1f}" width="{c - 3:.1f}" height="{c - 3:.1f}" rx="3" fill="{fill}"><title>{date}: {n}</title></rect>')
    o.append('<text x="40" y="494" font-size="14" opacity=".75">Every square is one day. Brighter means more work.</text><text x="840" y="494" font-size="14" text-anchor="end" opacity=".75">Updated every night by GitHub Actions</text></svg>')
    OUT.write_text("".join(o))


if __name__ == "__main__":
    token = os.environ.get("GH_TOKEN")
    if not token:
        sys.exit("Set GH_TOKEN")
    draw(fetch(token))
