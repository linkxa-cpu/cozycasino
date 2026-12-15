// Every valid strip layout the builder will accept, and what each really returns.
const fs=require('fs'); require('./_stubs.js');
const FILES=fs.readFileSync('index.html','utf8').match(/<script src="([^"]+)"><\/script>/g).map(x=>x.match(/"([^"]+)"/)[1]);
eval(FILES.map(f=>fs.readFileSync(f,'utf8')).join('\n;\n')+
  ';global.G={SLOT_KEYS,SLOT_MAXD,SLOT_STOPS,slotDensValid,slotApplyDens,CFG};');
const G=global.G, K=G.SLOT_KEYS, STOPS=G.SLOT_STOPS;
// the real path the builder uses: it recomputes the pays, the strip and the
// return together, and stores the result in SLOT_RTP_NOW
const rtpOf = dens => { G.slotApplyDens(dens); return G.CFG.SLOT_RTP_NOW; };
const shipped = {}; for (const x of G.CFG.SLOT_STRIP) shipped[x] = (shipped[x] || 0) + 1;

const dens = {}, out = [];
(function walk(i, left) {
  if (i === K.length) {
    if (left !== 0) return;
    if (!G.slotDensValid(dens)) return;
    out.push(rtpOf(Object.assign({}, dens)));
    return;
  }
  const max = Math.min(left, G.SLOT_MAXD[K[i]] || 0);
  for (let d = 0; d <= max; d++) { dens[K[i]] = d; walk(i+1, left-d); }
  delete dens[K[i]];
})(0, STOPS);
G.slotApplyDens(shipped);      // put the machine back
out.sort((a,b)=>a-b);
const base = G.CFG.SLOT_RTP;
const off = t => out.filter(x => Math.abs(x - base) > t).length;
console.log(`${out.length} valid layouts`);
console.log(`range ${out[0].toFixed(2)}% to ${out[out.length-1].toFixed(2)}%  (shipped strip ${base}%)`);
console.log(`median ${out[out.length>>1].toFixed(2)}%   mean ${(out.reduce((a,b)=>a+b,0)/out.length).toFixed(2)}%`);
for (const t of [0.2, 0.5, 1, 2])
  console.log(`  more than ${t} point${t===1?'':'s'} from ${base}%: ${off(t)} (${(off(t)/out.length*100).toFixed(0)}%)`);
console.log(`at or above 100%: ${out.filter(x=>x>=100).length}`);
