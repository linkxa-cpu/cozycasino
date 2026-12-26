# The server scores a daily board by playing it, with the same code the page
# plays by. This wraps days.js, cfg.js, board.js and daily.js into one module it can load.
#   python3 tools/rules.py          write server/rules.js
#   python3 tools/rules.py check    fail if it is out of date
import sys
HEAD = '''// MADE BY tools/rules.py FROM days.js, cfg.js, board.js AND daily.js. DO NOT EDIT.
/* The match board as the server sees it: the rules, with nothing to draw on,
   nothing to hear, and no wallet. */
const hush = () => {}, quiet = new Proxy({}, { get: () => hush });
const nothing = () => ({ textContent: '', innerHTML: '', className: '', disabled: false, hidden: false, style: {}, dataset: {},
  classList: { add: hush, remove: hush, toggle: hush, contains: () => false }, addEventListener: hush, setAttribute: hush, appendChild: hush });
function rules() {
  const document = { getElementById: nothing, createElement: nothing }, performance = { now: () => 0 }, SFX = quiet, SAVE_KEY = 'server', BANK = { owned: [], loadout: [] };
  let muted = true, armed = null;
  const syncHud = hush, runSnap = hush, bankEarn = hush, syncAbilities = hush, initAudio = hush;
'''
TAIL = '''
  return { play: dayPlay, dayNo, RULES: DAY_RULES, CFG };
}
export const { play, dayNo, RULES, CFG } = rules();
'''
src = HEAD + '\n'.join(open(f).read().replace('"use strict";\n', '') for f in ('days.js', 'cfg.js', 'board.js', 'daily.js')) + TAIL
if len(sys.argv) > 1:
    ok = open('server/rules.js').read() == src
    print('server/rules.js is ' + ('up to date' if ok else 'OUT OF DATE: run python3 tools/rules.py')); sys.exit(0 if ok else 1)
open('server/rules.js', 'w').write(src); print('server/rules.js', len(src))
