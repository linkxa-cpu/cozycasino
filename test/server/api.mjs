import { webcrypto as c } from 'crypto';
const U='http://127.0.0.1:8799'; let fails=0,n=0; const t=(w,a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b)){fails++;console.log('FAIL',w,'got',JSON.stringify(a),'want',JSON.stringify(b))}};
const pw=s=>[...new Uint8Array(32)].map((_,i)=>((s.charCodeAt(i%s.length)*7+i*13)%256).toString(16).padStart(2,'0')).join('');
class P{constructor(){this.ck=''} async go(m,p,b,h={}){const r=await fetch(U+'/api/'+p,{method:m,headers:{...(b?{'content-type':'application/json'}:{}),...(this.ck?{cookie:this.ck}:{}),...h},body:b?JSON.stringify(b):undefined});const s=r.headers.get('set-cookie');if(s)this.ck=s.split(';')[0];return{s:r.status,b:await r.json(),raw:s}}}
const sv=(w,e=w)=>({'slotmatch.save.v4':JSON.stringify({wallet:w,earned:e})});
const a=new P,b=new P; let r;
r=await a.go('GET','me');t('signed out',r.s,401);
for(const x of ['ab','x'.repeat(15),'<b>hi','Host','AD MIN',' ',"a'b"])t('bad name '+x,(await a.go('POST','join',{name:x,auth:pw('a')})).s,400);
r=await a.go('POST','join',{name:'Jess  Ica',auth:pw('one'),icon:{kind:'person'}});t('join',[r.s,r.b.name,/^\w{4}(-\w{4}){3}$/.test(r.b.code)],[200,'Jess Ica',true]);const code=r.b.code;t('cookie locked',/HttpOnly; Secure; SameSite=Lax/.test(r.raw),true);
t('taken, any case',(await b.go('POST','join',{name:'JESS ica',auth:pw('x')})).s,409);
t('wrong password',(await b.go('POST','in',{name:'jess ica',auth:pw('two')})).b.say,(await b.go('POST','in',{name:'nobody',auth:pw('two')})).b.say);
t('save',(await a.go('POST','save',{rev:0,data:sv(100)})).b.rev,1);t('save again',(await a.go('POST','save',{rev:1,data:sv(200)})).b.rev,2);
r=await b.go('POST','in',{name:'jess ica',auth:pw('one')});t('second device',[r.s,r.b.rev],[200,2]);
r=await b.go('GET','save');t('has it',JSON.parse(r.b.data['slotmatch.save.v4']).wallet,200);
t('b saves',(await b.go('POST','save',{rev:2,data:sv(250)})).b.rev,3);r=await a.go('POST','save',{rev:2,data:sv(210)});t('a is told',[r.s,r.b.theirs.rev,JSON.parse(r.b.theirs.data['slotmatch.save.v4']).wallet],[409,3,250]);
t('a insists',(await a.go('POST','save',{rev:3,data:sv(210),instead:true})).b.rev,4);
for(const d of [null,[],{x:'1'},{'slotmatch.save.v4':'{"wallet":-1,"earned":1}'},{...sv(1),'slotmatch.z':'x'.repeat(5e5)}])t('bad save',[400,413].includes((await a.go('POST','save',{rev:4,data:d})).s),true);
t('from another site',(await a.go('POST','save',{rev:4,data:sv(1)},{origin:'https://evil.example'})).s,403);
// scores
const {play,dayNo}=await import('../../server/rules.js'),{score}=await import('../../server/rules2.js'); const D=dayNo(new Date()),F=20813;
const find=(day,len=60,state=null)=>{let m='',s=state,r;while(m.length<len){let ok=false;for(let i=0;i<256;i++){const x=((i*37+m.length*11)%256).toString(16).padStart(2,'0');r=play(day,s,x);if(r){m+=x;s=r.state;ok=true;break}}if(!ok)throw 1}return{m,pts:r.pts,state:s}};
const send=async(p,day,g,end=true)=>{let r,n=0;const all=g.m.length/2;while(n<all){r=await p.go('POST','score',{day,v:3,from:n,m:g.m.slice(n*2,n*2+80),end:end&&n+40>=all});if(r.s!==200)return r;n=Math.min(all,n+40)}return r};
const m1=find(D,200),m2=find(D,40);
r=await a.go('GET',`board?kind=day&day=${D}&now=${D}`);t('others wait for yours',[r.b.wait,r.b.rows.length],[true,0]);
let t0=performance.now();r=await send(a,D,m1);t('scored',[r.s,r.b.pts,r.b.done],[200,m1.pts,true]);
t('first counts',(await a.go('POST','score',{day:D,v:3,from:0,m:m2.m,end:true})).b,{pts:m1.pts,done:true,first:false});
for(const x of [{day:D+3},{day:D-9},{m:'0'},{m:m1.m},{day:'x'},{v:4},{from:-1},{day:F-1}])t('no '+JSON.stringify(x).slice(0,30),(await b.go('POST','score',{day:D,v:3,from:0,m:m2.m,end:true,...x})).s,400);
// a board left out: it waits where it was, a second device is told where, and the clock closes it
const c1=new P;await c1.go('POST','join',{name:'Aunt Bee',auth:pw('bee')});t('no such swap',(await c1.go('POST','score',{day:D,v:3,from:0,m:'fdfd'})).s,400);await send(c1,D,m2,false);
t('told where it is',(await c1.go('POST','score',{day:D,v:3,from:0,m:m2.m})).b,{n:20});t('still not seen',(await c1.go('GET',`board?kind=day&day=${D}&now=${D}`)).b.wait,true);
{const g=find(D,60);t('begun again',(await c1.go('POST','score',{day:D,v:3,from:0,m:g.m,anew:true})).b,{n:30});const h=find(D,20,g.state);r=await c1.go('POST','score',{day:D,v:3,from:30,m:h.m,end:true});t('carried on',r.b,{pts:h.pts,done:true,first:true});m2.pts=h.pts}
if(D-1>=F){const y=find(D-1,40);await send(c1,D-1,y,false);r=await a.go('GET',`board?kind=day&day=${D-1}&now=${D}`);t('closed by the clock',r.b.rows.map(x=>x.pts),[y.pts]);const z=find(D-1,10,y.state);r=await c1.go('POST','score',{day:D-1,v:3,from:20,m:z.m,end:true});t('and caught up',r.b.pts,z.pts)}
else{let o='';while(o.length<20)for(let i=0;i<256;i++){const x=o+((i*37+o.length*11)%256).toString(16).padStart(2,'0');if(score(F-1,x)!==null){o=x;break}}t('an old board still scores',(await c1.go('POST','score',{day:F-1,m:o})).b.pts,score(F-1,o))}
r=await a.go('GET',`board?kind=day&day=${D}&now=${D}`);t('today',r.b.rows.map(x=>[x.name,x.pts,x.me]).sort(),[['Jess Ica',m1.pts,true],['Aunt Bee',m2.pts,false]].sort());t('in order',r.b.rows[0].pts>=r.b.rows[1].pts,true);
r=await a.go('GET',`board?kind=month&day=${D}&now=${D}`);t('month adds up',r.b.rows.find(x=>x.name==='Aunt Bee').days,new Date(D*864e5).getUTCDate()>1?2:1);
t('no peeking ahead',(await a.go('GET',`board?kind=day&day=${D+1}&now=${D}`)).s,400);
// recovery, sign out, password
r=await b.go('POST','recover',{name:'jess ica',code:code.toLowerCase().replace(/-/g,' '),auth:pw('three')});t('recover',[r.s,r.b.code!==code],[200,true]);t('others signed out',(await a.go('GET','me')).s,401);t('old code dead',(await a.go('POST','recover',{name:'jess ica',code,auth:pw('q')})).s,401);t('old password dead',(await a.go('POST','in',{name:'jess ica',auth:pw('one')})).s,401);t('new password',(await a.go('POST','in',{name:'jess ica',auth:pw('three')})).s,200);
t('change password',[(await a.go('POST','password',{old:pw('no'),auth:pw('four')})).s,(await a.go('POST','password',{old:pw('three'),auth:pw('four')})).s,(await b.go('GET','me')).s],[401,200,401]);
await a.go('POST','out',{});t('out',(await a.go('GET','me')).s,401);
// host
const H=x=>b.go('POST','host',{key:'correct horse battery',...x});t('host needs the key',(await b.go('POST','host',{key:'nope'})).s,401);r=await H({});t('host sees two',[r.b.players,r.b.list.length],[2,2]);t('nothing secret listed',Object.keys(r.b.list[0]).sort(),['at','blocked','days','id','made','name']);
const bee=r.b.list.find(x=>x.name==='Aunt Bee');await H({act:'block',id:bee.id});t('blocked at once',(await c1.go('GET','me')).s,401);t('cannot come back',(await c1.go('POST','in',{name:'aunt bee',auth:pw('bee')})).s,403);
await a.go('POST','in',{name:'jess ica',auth:pw('four')});t('gone from the board',(await a.go('GET',`board?kind=day&day=${D}&now=${D}`)).b.rows.length,1);await H({act:'unblock',id:bee.id});t('back',(await c1.go('POST','in',{name:'aunt bee',auth:pw('bee')})).s,200);
r=await H({act:'reset',id:bee.id});t('reset code works',(await c1.go('POST','recover',{name:'aunt bee',code:r.b.code,auth:pw('new')})).s,200);
r=await H({act:'rename',id:bee.id,name:'Queen Bee'});t('renamed',(await c1.go('POST','recover',{name:'queen bee',code:r.b.code,auth:pw('new2')})).b.name,'Queen Bee');
t('delete needs password',(await c1.go('POST','delete',{auth:pw('zz')})).s,401);t('delete',(await c1.go('POST','delete',{auth:pw('new2')})).s,200);t('gone',(await H({find:'queen'})).b.list.length,0);
let last;for(let i=0;i<13;i++)last=(await b.go('POST','in',{name:'guess me',auth:pw('g'+i)})).s;t('guessing is stopped',last,429);
console.log(n+' checks, '+fails+' failed');
