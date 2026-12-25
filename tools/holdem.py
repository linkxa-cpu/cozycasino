# Two files run on the phone and on the server alike: the poker table's rules and
# the coin pusher's physics. This wraps each so the server can load it.
#   python3 tools/holdem.py          write live/holdem.js and live/pusher.js
#   python3 tools/holdem.py check    fail if either is out of date
import re, sys
bad = 0
for name, find in (('holdem', r'^(?:const|function) ((?:hd|HD_)\w+)'), ('pusher', r'^(?:const|function) (pusher\w+|PUSHERCFG)')):
    s = open(name + '.js').read().replace('"use strict";\n', '')
    if name == 'pusher': s = s[:s.index("if (typeof module !== 'undefined'")]
    names = re.findall(find, s, re.M) + (['HD_SEATS'] if name == 'holdem' else [])
    src = '// MADE BY tools/holdem.py FROM ' + name + '.js. DO NOT EDIT.\n' + s + 'export { ' + ', '.join(names) + ' };\n'
    if len(sys.argv) > 1:
        ok = open('live/' + name + '.js').read() == src; bad += not ok
        print('live/' + name + '.js is ' + ('up to date' if ok else 'OUT OF DATE: run python3 tools/holdem.py'))
    else: open('live/' + name + '.js', 'w').write(src); print('live/' + name + '.js', len(src))
sys.exit(1 if bad else 0)
