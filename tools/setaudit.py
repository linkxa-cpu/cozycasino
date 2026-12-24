# Is a symbol set wired into ALL of its places?
#
# A set is not one object. It is an entry in SYMBOLSETS (with names and a
# dice skin), six painters, a palette of the SAME NAME, a price in
# THEME_PRICE for both halves, and a SPECIALMAT so BAR, 7 and the bomb know
# what they are made of in it. Miss one and the failure is quiet: the set
# shows in the shop and costs nothing, or it draws with another set's
# specials, or the shop's "made for each other" pairing silently skips it.
#
# That last one actually happened: Rainbow shipped with its palette named
# Newsprint and went unpaired until the art sheet drew every theme in a row.
from playwright.sync_api import sync_playwright
import pathlib, sys
U='file://'+str(pathlib.Path('index.html').resolve())
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':390,'height':844})
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(U); pg.wait_for_timeout(900)
    r = pg.evaluate("""() => {
      const S = Object.keys(SYMBOLSETS), P = Object.keys(PALETTES);
      return {
        sets: S.length, pals: P.length,
        noPrice: S.filter(k => THEME_PRICE.symbols[k] === undefined)
                  .concat(P.filter(k => THEME_PRICE.palette[k] === undefined)),
        noMat:   S.filter(k => !SPECIALMAT[k]),
        noFont:  S.filter(k => SPECIALMAT[k] && !SPECIALMAT[k].font),
        noDice:  S.filter(k => !SYMBOLSETS[k].dice),
        noCoins: S.filter(k => !PCOINS[k]),
        noNames: S.filter(k => !SYMBOLSETS[k].names || SYMBOLSETS[k].names.length !== 6),
        notSix:  S.filter(k => Object.keys(SYMBOLSETS[k].paint).length !== 6),
        unpaired: S.filter(k => !P.some(q => PALETTES[q].name === SYMBOLSETS[k].name)),
        palOrphan: P.filter(q => !S.some(k => SYMBOLSETS[k].name === PALETTES[q].name))
      };
    }""")
    b.close()
print('\n%d symbol sets, %d palettes\n' % (r['sets'], r['pals']))
rows = [('no price in THEME_PRICE', r['noPrice']), ('no SPECIALMAT', r['noMat']),
        ('SPECIALMAT with no font', r['noFont']), ('no dice skin', r['noDice']),
        ('no pusher coins', r['noCoins']),
        ('names missing or not six', r['noNames']), ('not six painters', r['notSix']),
        ('no palette of the same name', r['unpaired'])]
bad = 0
for label, who in rows:
    print('  %-30s %s' % (label, ', '.join(who) if who else 'none'))
    bad += len(who)
print('  %-30s %s' % ('palettes pairing no set', ', '.join(r['palOrphan']) or 'none'))
if errs: print('\n  page errors:', errs)
print('\n%s\n' % ('all sets fully wired' if not bad and not errs else 'INCOMPLETE -- see above'))
sys.exit(1 if (bad or errs) else 0)
