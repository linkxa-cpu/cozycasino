// Unit tests against the SHIPPED modules, concatenated in the order index.html
// loads them. The old harness read a single pre-split file that no longer
// exists, so every one of these had been silently testing nothing.
const fs = require('fs');
// The list comes FROM index.html. This file and its twin each used to carry a
// copy and check it, which meant adding a module broke nine harnesses.
global.MODULES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(s => s.match(/"([^"]+)"/)[1]);

/* ---- the least DOM a browser-shaped program will start on ---- */
const noop = () => {};
const ctxStub = new Proxy({}, { get: (t, k) => {
  if (k === 'canvas') return { width: 0, height: 0 };
  if (/^create(Linear|Radial)Gradient$|^createPattern$/.test(k)) return () => ({ addColorStop: noop });
  if (k === 'measureText') return () => ({ width: 10 });
  if (k === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
  return noop;
}});
const styleStub = () => new Proxy({}, {
  get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => { t[k] = v; return true; } });
const elStub = () => new Proxy({ style: styleStub(), dataset: {}, clientWidth: 400, clientHeight: 400,
  classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
  getContext: () => ctxStub, getBoundingClientRect: () => ({ left: 0, top: 0, width: 50, height: 50 }),
  addEventListener: noop, appendChild: noop, remove: noop, focus: noop,
  setAttribute: noop, querySelectorAll: () => [], querySelector: () => elStub(),
  textContent: '', innerHTML: '', value: 0, childElementCount: 0, disabled: false, children: [] }, {
    get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => { t[k] = v; return true; } });
global.document = { getElementById: elStub, createElement: elStub, body: elStub(),
  documentElement: elStub(), querySelector: elStub, querySelectorAll: () => [], addEventListener: noop };
const store = {};
global.Path2D = function () { return new Proxy({}, { get: () => noop }); };
global.DOMMatrix = function () { return new Proxy({}, { get: () => noop }); };
global.localStorage = { getItem: k => (k in store ? store[k] : null),
                        setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
global.location = { search: '', hash: '', href: 'file:///index.html', pathname: '/index.html' };
global.window = { devicePixelRatio: 1, addEventListener: noop,
                  matchMedia: () => ({ matches: false, addEventListener: noop }), localStorage };
global.performance = { now: () => Date.now() };
global.requestAnimationFrame = noop;
global.setInterval = noop;                       // or a finished tool would never end
global.AudioContext = function () { throw new Error('no audio'); };

