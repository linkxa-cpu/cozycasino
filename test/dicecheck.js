// the SHIPPED tables, measured through the shipped scoring and payout
const fs=require('fs'); require('./_stubs.js');
const FILES=fs.readFileSync('index.html','utf8').match(/<script src="([^"]+)"><\/script>/g).map(x=>x.match(/"([^"]+)"/)[1]);
eval(FILES.map(f=>fs.readFileSync(f,'utf8')).join('\n;\n')+';global.G={diceScore,DICE_CATS,CFG};');
const G=global.G, CATS=G.DICE_CATS.map(c=>c.k);
let s=0x9e3779b9; const rnd=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const r6=()=>1+(rnd()*6|0), cnt=d=>{const c=[0,0,0,0,0,0,0];for(const x of d)c[x]++;return c;};
const PAR={ones:2,twos:4,threes:8,fours:11,fives:14,sixes:18,three:22,four:13,full:15,small:22,large:11,five:9,chance:22};
function keep(d,open){const c=cnt(d);let bf=1;for(let f=2;f<=6;f++)if(c[f]>c[bf]||(c[f]===c[bf]&&f>bf))bf=f;
  if(c[bf]<=2&&(open.has('small')||open.has('large')))for(const st of [1,2,3]){let h=0;for(let f=st;f<st+4;f++)if(c[f])h++;
    if(h===4){const o=[],u=new Set();for(const x of d)if(x>=st&&x<st+4&&!u.has(x)){o.push(x);u.add(x);}return o;}}
  return d.filter(x=>x===bf);}
function game(rolls,smart){const open=new Set(CATS);let up=0,tot=0;
  for(let rd=0;rd<13;rd++){let d=[0,0,0,0,0].map(r6);
    for(let i=0;i<rolls-1;i++){const k=keep(d,open);d=k.concat(Array(5-k.length).fill(0).map(r6));}
    let b=null,bv=-1e9;
    for(const c of open){const v=G.diceScore(c,d);let s2=smart?v-PAR[c]:v;
      if(smart){const i=CATS.indexOf(c);if(i<6&&v>=(i+1)*3)s2+=4;} if(s2>bv){bv=s2;b=c;}}
    const got=G.diceScore(b,d);open.delete(b);tot+=got;if(CATS.indexOf(b)<6)up+=got;}
  return tot+(up>=63?35:0);}
const N=150000;
for(const rolls of [3,4]){const M=G.CFG.DICE_MODES[rolls];
  for(const [label,smart] of [['plain',false],['well ',true]]){
    let pay=0,sum=0,nothing=0;
    for(let i=0;i<N;i++){const sc=game(rolls,smart);sum+=sc;let m=0;for(const [a,x] of M.table)if(sc>=a){m=x;break;}
      if(!m)nothing++; pay+=m;}
    console.log(`${rolls} rolls, ${label}: mean score ${(sum/N).toFixed(0)}, return ${(pay/N*100).toFixed(1)}%, ` +
      `no return on ${(nothing/N*100).toFixed(1)}% of cards   [panel says ${label.trim()==='plain'?M.plain:M.well}%]`);
  }}
