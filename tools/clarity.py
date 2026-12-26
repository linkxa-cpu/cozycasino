# How well each look's symbols stand off its own board.
#
#   python3 tools/clarity.py          every look, worst first
#   python3 tools/clarity.py lab      one look, symbol by symbol
#
# A symbol is drawn on its own table color, at the top of the board and at the
# bottom, the size it is on a phone. LOST is how much of its paint is so close to
# the table that it sinks in (CIELAB, under 22). The dark outline always sinks into
# a dark table and that is fine, so it is left out of the count. LIFT is how far the
# whole symbol stands off, on average. It flags, and a person looks.
import base64, sys, pathlib, numpy as np
from playwright.sync_api import sync_playwright
LOST, LIFT = .16, 44
args = sys.argv[1:]
def lab(c):
    c = np.asarray(c, float) / 255; c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    x = c @ np.array([[.4124, .2126, .0193], [.3576, .7152, .1192], [.1805, .0722, .9505]]) / np.array([.9505, 1, 1.089])
    f = np.where(x > .008856, np.cbrt(x), 7.787 * x + 16 / 116); return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
def rgb(h): return [int(h[i:i + 2], 16) for i in (1, 3, 5)]
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); g.goto('file://' + str(pathlib.Path('index.html').resolve())); g.wait_for_timeout(1500)
    data = g.evaluate("""ks => (ks.length ? ks : LOOK_ORDER).map(k => { const S = 88, P = PALETTES[pairedPalette(k)], px = [];
      for (let i = 0; i < 6; i++) { const c = document.createElement('canvas'); c.width = c.height = S; const q = c.getContext('2d'); q.translate(44, 44); q.lineJoin = q.lineCap = 'round'; SYMBOLSETS[k].paint[i](q, S * .92); let t = ''; for (const v of q.getImageData(0, 0, S, S).data) t += String.fromCharCode(v); px.push(btoa(t)); }
      return { k, name: SYMBOLSETS[k].name, names: SYMBOLSETS[k].names, table: P.table, table2: P.table2, px }; })""", args)
    b.close()
out = []
for d in data:
    T = [lab(rgb(d[t])) for t in ('table', 'table2')]; rows = []
    for n, px in zip(d['names'], d['px']):
        a = np.frombuffer(base64.b64decode(px), np.uint8).astype(float).reshape(-1, 4); a = a[a[:, 3] > 200][:, :3]; keep = a[a.max(1) > 96]
        if len(keep) < .2 * len(a): keep = a                                  # a thing that is really black
        L = lab(keep); e = [np.sqrt(((L - t) ** 2).sum(1)) for t in T]
        rows.append((max((x < 22).mean() for x in e), min(x.mean() for x in e), n))
    out.append((max(r[0] for r in rows), min(r[1] for r in rows), d, rows))
out.sort(key=lambda o: -(o[0] - o[1] / 200))
for lost, lift, d, rows in out:
    bad = [f"{r[2]} (lost {r[0]:.0%}, lift {r[1]:.0f})" for r in rows if args or r[0] > LOST or r[1] < LIFT]
    print(f"{d['name']:20s} {d['k']:9s} {d['table']} {d['table2']}  lost {lost:4.0%}  lift {lift:3.0f}  " + ('; '.join(bad)))
