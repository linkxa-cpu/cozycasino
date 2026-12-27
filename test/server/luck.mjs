// one draw for everybody: does each game pay what its cabinet says, and only for bets that make sense?
import { roulette as R, race as C, keno as K, RACE_PAYS, KENO, STAKES } from '../../live/luck.js';
import fs from 'fs';
let n = 0, bad = 0; const t = (w, a, b) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('FAIL', w, 'got', JSON.stringify(a), 'want', JSON.stringify(b)); } };
const CFG = eval(fs.readFileSync(new URL('../../cfg.js', import.meta.url), 'utf8').replace('"use strict";', '') + ';CFG');
t('the prizes are the cabinets\u2019', [RACE_PAYS, KENO, STAKES], [CFG.RACE_PAYS, CFG.KENO_PAYS, CFG.SLOT_STAKES]);
t('bets that are not bets', [R.buy(50, [{ n: [1, 2, 3, 4, 5], a: 50 }]), R.buy(50, [{ n: [37], a: 50 }]), R.buy(50, [{ n: [1, 1], a: 50 }]), R.buy(100, [{ n: [1], a: 50 }]), R.buy(-10, [{ n: [1], a: -10 }]), R.buy(5, [{ n: [1], a: 5 }]), R.buy(0, []), C.buy(50, { p: 6 }), C.buy(51, { p: 1 }), C.buy(50, null), K.buy(50, { p: [1, 2] }), K.buy(50, { p: [1, 2, 2] }), K.buy(50, { p: [0, 1, 2] })], Array(13).fill(null));
const exact = k => { let s = 0; const c = R.buy(10, [{ n: Array.from({ length: k }, (_, i) => i + 1), a: 10 }]); for (let p = 0; p < 37; p++) for (let q = 0; q < 37; q++) s += R.win(c, { out: { pocket: p, gold: q } }); return s; }; t('every roulette bet gives back 13,680 of 13,690', [1, 2, 3, 4, 6, 12, 18].map(exact), Array(7).fill(13680));
let got = 0, N = 400000; const S = { round: 0 }; for (let i = 0; i < N; i++) { C.fresh(S); C.begin(S); got += C.win(C.buy(10, { p: i % 6 }), S); } const r = got / N * 10; t('the races give back ' + r.toFixed(1) + '%', Math.abs(r - CFG.RACE_RETURN) < 1.2, true);
for (const k of [3, 4, 5, 6]) { got = 0; N = 300000; for (let i = 0; i < N; i++) { K.begin(S); got += K.win(K.buy(10, { p: Array.from({ length: k }, (_, q) => q + 1) }), S); } const x = got / N * 10; t('keno on ' + k + ' gives back ' + x.toFixed(1) + '%', x > 88 && x < 110, true); }
console.log(n + ' checks, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
