const fs=require('fs'); require('./_stubs.js');
const FILES=fs.readFileSync('index.html','utf8').match(/<script src="([^"]+)"><\/script>/g).map(x=>x.match(/"([^"]+)"/)[1]);
eval(FILES.map(f=>fs.readFileSync(f,'utf8')).join('\n;\n')+
  ';global.G={sevenLine,COLS,ROWS,idx,newRun,counts,CFG,endChain,get board(){return board},get levelReq(){return levelReq},'+
  'get score(){return score},get pot(){return pot},get rescues(){return rescues},set rescues(v){rescues=v},'+
  'get gameOver(){return gameOver},set gameOver(v){gameOver=v},get phase(){return phase}};');
const G=global.G;
const put=(cells)=>{for(let i=0;i<G.board.length;i++)G.board[i]={kind:'sym',sym:i%G.CFG.SYMS};
  for(const i of cells)G.board[i]={kind:'seven'};};
const show=r=>r?r.join(','):'none';
G.newRun(); G.gameOver=false;
console.log('empty board            ', show(G.sevenLine()));
put([G.idx(2,3),G.idx(3,3),G.idx(4,3)]);
console.log('three across row 3     ', show(G.sevenLine()));
put([G.idx(5,1),G.idx(5,2),G.idx(5,3),G.idx(5,4)]);
console.log('four down column 5     ', show(G.sevenLine()));
put([G.idx(1,1),G.idx(2,1)]);
console.log('only two across        ', show(G.sevenLine()));
put([G.idx(0,0),G.idx(2,0),G.idx(4,0)]);
console.log('three spread out       ', show(G.sevenLine()));
put([G.idx(7,5),G.idx(7,6),G.idx(7,7)]);
console.log('three at the far corner', show(G.sevenLine()));
// does it actually pay and give the rescue back?
put([G.idx(2,3),G.idx(3,3),G.idx(4,3)]);
G.rescues=1; const s0=G.score, p0=G.pot;
G.endChain();
console.log('\nfired: score +'+(G.score-s0)+', pot +'+(G.pot-p0)+', rescues '+G.rescues+
  ', counted '+G.counts.sevenRow+', 7s left '+G.board.filter(x=>x&&x.kind==='seven').length+
  ', phase '+G.phase);
console.log('expected score +'+(G.CFG.BONUS.triple7*3+G.levelReq)+' (3 jackpots + the level target)');
