from playwright.sync_api import sync_playwright
import pathlib, json
U='file://'+str(pathlib.Path('index.html').resolve())

JS = """(pal) => {
  theme.palette = pal;
  theme.owned.palette = ['classic','midnight','sunset','cardroom'];
  applyPalette();
  const lum = c => {
    const v = c.map(x => { x/=255; return x<=.03928 ? x/12.92 : Math.pow((x+.055)/1.055, 2.4); });
    return .2126*v[0] + .7152*v[1] + .0722*v[2];
  };
  const parse = s => { const m = s.match(/[\\d.]+/g); return m ? m.slice(0,3).map(Number) : null; };
  // walk up for the first non-transparent background
  const bgOf = el => {
    let n = el;
    while (n && n !== document.documentElement) {
      const cs = getComputedStyle(n), c = cs.backgroundColor;
      const m = c.match(/[\\d.]+/g);
      if (m && (m.length < 4 || Number(m[3]) > .55)) return [+m[0], +m[1], +m[2]];
      n = n.parentElement;
    }
    const m = getComputedStyle(document.body).backgroundColor.match(/[\\d.]+/g);
    return m ? [+m[0],+m[1],+m[2]] : [0,0,0];
  };
  const ratio = (a,b) => { const l1=lum(a), l2=lum(b); const hi=Math.max(l1,l2), lo=Math.min(l1,l2);
                           return (hi+.05)/(lo+.05); };
  const text = [], targets = [];
  const vis = el => { const r = el.getBoundingClientRect();
                      return r.width>0 && r.height>0 && getComputedStyle(el).visibility !== 'hidden'; };
  document.querySelectorAll('button, span, p, h1, h2, h3, label, div, td, th').forEach(el => {
    if (!vis(el)) return;
    const own = [...el.childNodes].some(n => n.nodeType===3 && n.textContent.trim());
    if (!own) return;
    const cs = getComputedStyle(el);
    const fg = parse(cs.color); if (!fg) return;
    const px = parseFloat(cs.fontSize);
    const bold = (parseInt(cs.fontWeight)||400) >= 700;
    const large = px >= 24 || (px >= 18.66 && bold);
    const r = ratio(fg, bgOf(el));
    text.push({ tag: el.tagName.toLowerCase(), id: el.id||'', px: +px.toFixed(1), large,
                dev: !!el.closest('#dbg'),
                need: large ? 3 : 4.5, ratio: +r.toFixed(2),
                pass: r >= (large ? 3 : 4.5),
                txt: (el.textContent||'').trim().slice(0,34) });
  });
  document.querySelectorAll('button, input, [role=button], a[href]').forEach(el => {
    if (!vis(el)) return;
    const r = el.getBoundingClientRect();
    targets.push({ id: el.id||'', w: Math.round(r.width), h: Math.round(r.height),
                   pass: r.width >= 44 && r.height >= 44,
                   txt: (el.textContent||'').trim().slice(0,22) });
  });
  return { text, targets };
}"""

with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':440,'height':860})
    pg.goto(U); pg.wait_for_timeout(900)
    if pg.evaluate("helloOn"): pg.click("#hellono")
    pg.evaluate("() => { BANK.wallet = 400000; syncBar(); diceNew(); diceRoll(); bingoNew();"
                " for (let k=0;k<20;k++) bingoStep(CFG.BINGO_BALL_MS+1); bingoRender(); diceRender(); }")
    # derived, not listed: this is the third harness in this project found
    # measuring a stale set of screens because a new one was added and the
    # literal list was not
    screens = pg.evaluate('() => Object.keys(SCREENS)')
    allfail_t, allfail_g, small = {}, {}, {}
    seen_t, seen_g = 0, 0
    for pal in ['classic','midnight','sunset','cardroom']:
        for sc in screens:
            pg.evaluate("s => showScreen(s)", sc)
            pg.wait_for_timeout(250)
            r = pg.evaluate(JS, pal)
            for t in r['text']:
                seen_t += 1
                # The doc has claimed an 18px floor all along and this suite
                # never once measured it: shop blurbs sat at 16, dice hints at
                # 15 and the tools row at 11. Measured now.
                if t['px'] < 18 and not t['dev']:
                    small[(sc, t['id'] or t['txt'])] = t['px']
                if not t['pass']:
                    k = (pal, sc, t['id'] or t['txt'], t['px'])
                    allfail_t[k] = min(allfail_t.get(k, 99), t['ratio'])
            for g in r['targets']:
                seen_g += 1
                if not g['pass']:
                    allfail_g[(sc, g['id'] or g['txt'])] = (g['w'], g['h'])
    b.close()

print('text nodes measured: %d   contrast failures: %d' % (seen_t, len(allfail_t)))
for (pal, sc, who, px), r in sorted(allfail_t.items(), key=lambda kv: kv[1]):
    print('   %-9s %-5s %-30s %5.1fpx  ratio %.2f' % (pal, sc, who[:30], px, r))
print()
print('tap targets measured: %d   under 44x44: %d' % (seen_g, len(allfail_g)))
for (sc, who), (w,h) in sorted(allfail_g.items()):
    print('   %-5s %-26s %dx%d' % (sc, who[:26], w, h))
print()
print('text under 18px (the floor the doc claims): %d' % len(small))
for (sc, who), px in sorted(small.items(), key=lambda kv: kv[1]):
    print('   %-5s %-30s %.1fpx' % (sc, who[:30], px))
