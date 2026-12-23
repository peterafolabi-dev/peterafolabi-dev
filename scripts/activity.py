"""Copies the nightly numbers from heatmap.svg and stats.svg into v5-activity.svg."""
import pathlib, re
C = pathlib.Path(__file__).resolve().parent.parent/'assets/cards'
days = [int(v) for v in re.findall(r'>(\d+)<', (C/'heatmap.svg').read_text())][1:]
st = re.findall(r'>([^<>]+)</text>', (C/'stats.svg').read_text())
val = lambda label: next(st[i-1] for i, s in enumerate(st) if s.startswith(label))
card = (C/'v5-activity.svg').read_text()
head = card[card.index('<!--A-->'):card.index('<rect x="440"')]
texts = re.findall(r'>([^<>]+)</text>', head)
head = head.replace(f'>{texts[1]}<', f'>{val("contributions in the last year")}<').replace(f'>{texts[3]}<', f'>{val("longest streak")}<')
peak = max(days) or 1
cells = ''
for i, v in enumerate(days):
    w, d = divmod(i, 7)
    o = 1 if not v else .3 + .7 * min(1, v / (peak * .5))
    cells += f'<rect x="{440+w*31}" y="{46+d*25}" width="25" height="20" rx="5" fill="{"#ff5a3c" if v else "#f6ddd2"}" fill-opacity="{o:.2f}"/>'
tail = re.search(r'<text x="440" y="30".*?</text>', card).group(0)
(C/'v5-activity.svg').write_text(card[:card.index('<!--A-->')] + head + cells + tail + '<!--Z--></svg>')
