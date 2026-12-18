// Does the engine the player will actually use reproduce the number the
// cabinet publishes? The C simulator and the JS engine are separate
// implementations of the same rules; if they agree, both are probably right,
// and if they do not, one of them is lying to the player.
require('./_stubs.js');
const fs = require('fs');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
let CLOCK = 0;
global.performance = { now: () => CLOCK };
eval(FILES.map(f => fs.readFileSync(f, 'utf8')).join('\n;\n') + `
;global.__g = { bjDeal, bjHit, bjStand, bjDouble, bjSplit, bjAdvice, bjCanSplit,
  bjCanDouble, bjTotal, BANK, CFG, BJ_RETURN,
  get bjHands(){return bjHands}, get bjPhase(){return bjPhase},
  set bjPhase(v){bjPhase=v}, get bjStake(){return bjStake}, set bjStake(v){bjStake=v},
  get bjShoe(){return bjShoe}, set bjShoe(v){bjShoe=v},
  get bjPos(){return bjPos}, set bjPos(v){bjPos=v} };`);
const G = global.__g;

const N = +process.argv[2] || 400000;
const STAKE = 100;
G.bjStake = STAKE;
G.bjShoe = []; G.bjPos = 0; G.bjPhase = 'idle';

function playRound(marked) {
  const start = G.BANK.wallet;
  G.bjDeal();
  let guard = 0;
  while (G.bjPhase === 'play' && guard++ < 16) {
    const h = G.bjHands.find(x => !x.done) || G.bjHands[0];
    let a = marked ? G.bjAdvice() : (G.bjTotal(h.cards).total >= 17 ? 'S' : 'H');
    if (a === 'P' && G.bjCanSplit(h)) G.bjSplit();
    else if (a === 'D' && G.bjCanDouble(h)) G.bjDouble();
    else if (a === 'H') G.bjHit();
    else G.bjStand();
  }
  return G.BANK.wallet - start;          // net; staked is tracked separately
}

for (const marked of [true, false]) {
  G.BANK.wallet = 1e12; G.BANK.earned = 0; G.bjPhase = 'idle';
  G.bjShoe = []; G.bjPos = 0;
  let net = 0, staked = 0;
  for (let i = 0; i < N; i++) {
    const before = G.BANK.wallet;
    const h0 = G.bjHands;
    G.bjDeal();
    let bets = G.bjHands.reduce((s, h) => s + h.bet, 0);
    let guard = 0;
    while (G.bjPhase === 'play' && guard++ < 16) {
      const h = G.bjHands.find(x => !x.done) || G.bjHands[0];
      const a = marked ? G.bjAdvice() : (G.bjTotal(h.cards).total >= 17 ? 'S' : 'H');
      if (a === 'P' && G.bjCanSplit(h)) G.bjSplit();
      else if (a === 'D' && G.bjCanDouble(h)) G.bjDouble();
      else if (a === 'H') G.bjHit();
      else G.bjStand();
    }
    staked += G.bjHands.reduce((s, h) => s + h.bet, 0);
    net += G.BANK.wallet - before;
  }
  const ret = 100 * (staked + net) / staked;
  const want = marked ? G.BJ_RETURN.marked : G.BJ_RETURN.feel;
  console.log('  %s  %s%%   published %s%%   off by %s',
    (marked ? 'marked play ' : 'by feel     '),
    ret.toFixed(3).padStart(7), want.toFixed(3), (ret - want).toFixed(3).padStart(6));
}
console.log('\n  (the C simulator and this engine are separate implementations of the same');
console.log('   rules; agreeing to a few hundredths is the check that matters)');
