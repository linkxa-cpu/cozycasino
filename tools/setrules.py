# Holds a symbol set to the rules in SETS.md that a machine can measure.
#
#   python3 tools/setrules.py quilt       one set, in full
#   python3 tools/setrules.py             every set, only what needs a look
#
# Three things are measured at the size of a board cell on a phone:
#   COLOUR  what the symbol is mostly painted, by the plain name a person would
#           use, and how much of that paint any two symbols share
#   SHAPE   how far any two outlines overlap (the same figure as setshapes.py)
#   ROOM    how much of its square a symbol fills
# A pair is only a real problem when shape AND colour agree, so the two are
# multiplied. The rules are soft: it flags, and a person decides. J's notes on 65 sets were the test
# of it: see SETS.md for how well it agreed with her.
from playwright.sync_api import sync_playwright
import pathlib, itertools, sys, colorsys
from collections import Counter
MIX, SHAPE, ROOM = .50, .78, .74
args = [a for a in sys.argv[1:] if not a.startswith('--')]
page = next((a[7:] for a in sys.argv if a.startswith('--page=')), str(pathlib.Path('index.html').resolve()))

def named(r, g, b):
    h, l, s = colorsys.rgb_to_hls(r/255, g/255, b/255); h *= 360
    c = max(r, g, b) - min(r, g, b)
    if max(r, g, b) < 92: return None                 # outline
    if c < 38 or (l > .86 and c < 60): return 'white' if l > .74 else 'gray'
    if h < 14 or h >= 346: return 'pink' if l > .68 else 'red'
    if h < 40: return ('brown' if l < .42 or s < .45 else 'cream' if l > .80 else 'orange')
    if h < 66: return 'cream' if l > .84 else 'brown' if l < .30 else 'yellow'
    if h < 160: return 'green'
    if h < 192: return 'teal'
    if h < 248: return 'blue'
    if h < 292: return 'purple'
    return 'pink'

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 400, 'height': 300})
    pg.goto('file://' + page); pg.wait_for_timeout(700)
    sets = args or pg.evaluate('LOOK_GROUPS.flatMap(g => g[1])')
    data = pg.evaluate("""sets => sets.map(set => {
      theme.symbols = set; const halo = SYMBOLSETS[set].halo; delete SYMBOLSETS[set].halo; const S = 44, out = [];
      for (let i = 0; i < 6; i++) { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
        drawSymbol(g, i, S/2, S/2, S*.92); out.push(Array.from(g.getImageData(0, 0, S, S).data)); }
      if (halo) SYMBOLSETS[set].halo = halo;
      return { set, name: SYMBOLSETS[set].name, names: SYMBOLSETS[set].names, px: out }; })""", sets)
    b.close()

bad = 0
for d in data:
    masks, cols = [], []
    for px in d['px']:
        n = len(px)//4; masks.append({k for k in range(n) if px[k*4+3] > 60})
        c = Counter(named(*px[k*4:k*4+3]) for k in range(n) if px[k*4+3] > 200); c.pop(None, None)
        t = sum(c.values()) or 1; cols.append({k: v/t for k, v in c.items()})
    N, notes = d['names'], []
    pairs = []
    for i, j in itertools.combinations(range(6), 2):
        sh = len(masks[i] & masks[j]) / len(masks[i] | masks[j])
        co = sum(min(cols[i].get(k, 0), cols[j].get(k, 0)) for k in cols[i])
        pairs.append((sh*co, sh, co, i, j))
    pairs.sort(reverse=True)
    for m, sh, co, i, j in pairs:
        if m >= MIX: notes.append(f'easy to mix up: {N[i]} / {N[j]}  (outline {sh:.0%}, color {co:.0%})')
        elif sh > SHAPE: notes.append(f'outlines too alike: {N[i]} / {N[j]}  ({sh:.0%})')
    main = [max(c, key=c.get) if c else '-' for c in cols]
    for k, v in Counter(main).items():
        if v >= 3: notes.append(f'{v} symbols are mostly {k}: ' + ', '.join(N[i] for i in range(6) if main[i] == k))
    room = [len(m)/(44*.92)**2 for m in masks]
    full = [N[i] for i in range(6) if room[i] > ROOM]
    if len(full) >= 3: notes.append('little open space around: ' + ', '.join(full))
    if args:
        print(f"\n{d['name']}")
        for i in range(6): print(f"  {N[i]:<20} fills {room[i]:4.0%}   " + ', '.join(f'{k} {v:.0%}' for k, v in sorted(cols[i].items(), key=lambda q: -q[1])[:3]))
        print('  closest: ' + '; '.join(f'{N[i]} / {N[j]} {m:.0%}' for m, _, _, i, j in pairs[:3]))
    if notes:
        bad += 1; print(('' if args else f"\n{d['name']} ({d['set']})\n") + '\n'.join('  ! ' + n for n in notes))
print(f'\n{len(data)} set(s), {bad} with something to look at')
