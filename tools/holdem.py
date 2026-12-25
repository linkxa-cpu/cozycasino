# The poker table runs in two places: on the server for people, and on the phone
# for one person and the dealer. This wraps holdem.js so the server can load it.
#   python3 tools/holdem.py          write live/holdem.js
#   python3 tools/holdem.py check    fail if it is out of date
import re, sys
s = open('holdem.js').read().replace('"use strict";\n', '')
names = re.findall(r'^(?:const|function) ((?:hd|HD_)\w+)', s, re.M)
src = '// MADE BY tools/holdem.py FROM holdem.js. DO NOT EDIT.\n' + s + 'export { ' + ', '.join(names) + ', HD_SEATS };\n' if 'HD_SEATS' not in names else ''
if len(sys.argv) > 1:
    ok = open('live/holdem.js').read() == src
    print('live/holdem.js is ' + ('up to date' if ok else 'OUT OF DATE: run python3 tools/holdem.py')); sys.exit(0 if ok else 1)
open('live/holdem.js', 'w').write(src); print('live/holdem.js', len(src))
