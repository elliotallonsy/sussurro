// Precisa de: npm i --no-save playwright peer. Abre 4 navegadores e joga uma partida entre eles.
import {chromium} from 'playwright'; import {PeerServer} from 'peer';
const srv=PeerServer({port:9123,path:'/',host:'127.0.0.1'});
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-features=WebRtcHideLocalIpsWithMdns']});
const w=ms=>new Promise(r=>setTimeout(r,ms));
const mk=async n=>{const c=await b.newContext({viewport:{width:1000,height:580}});await c.route(/^https?:\/\/(?!127.0.0.1)/,r=>r.abort());await c.addInitScript(()=>{window.__peerOps={host:'127.0.0.1',port:9123,path:'/',config:{iceServers:[]}}});const p=await c.newPage();p.on('pageerror',e=>console.log(n,'ERR',e.message));await p.goto(new URL('../index.html', import.meta.url).href);await p.waitForFunction(()=>window.sussurro,null,{timeout:60000});await p.evaluate(()=>{sussurro.G.test=1;window.st=(n,d=1/30)=>{for(let i=0;i<n;i++)sussurro.update(d)}});await p.click('#mul');await p.fill('#mNick',n);return p;};
const A=await mk('Dean'),B=await mk('Sam'),C=await mk('Cas');let vivos=[A,B,C];const all=async n=>{for(let i=0;i<n;i++){for(const p of vivos)await p.evaluate(()=>st(2));await w(25);}};
const shot=async(p,f)=>{await p.evaluate(()=>sussurro.draw());await p.screenshot({path:f+'.jpg',type:'jpeg'});};
await B.fill('#mCodIn','ZZZZ');await B.click('#mEnt');await w(8000);console.log('codigo errado:',await B.innerText('#mNota'));
await A.click('#mCriar');await A.waitForSelector('#mDentro:not([hidden])');const cod=await A.innerText('#mCod');console.log('sala',cod);
for(const p of [B,C]){await p.fill('#mCodIn',cod.toLowerCase());await p.click('#mEnt');await p.waitForSelector('#mDentro:not([hidden])',{timeout:20000}).catch(async()=>console.log('nao entrou',await p.innerText('#mNota')));}
await all(10);await shot(A,'pr0');console.log('gente em A',(await A.innerText('#mGente')).replace(/\n/g,' | '),'// em C',(await C.innerText('#mGente')).replace(/\n/g,' | '));
await A.click('#mIr');await all(15);for(const p of [B,C])if(await p.evaluate(()=>sussurro.G.state!=='play'))await p.click('#mIr');await all(20);
const est=()=>Promise.all(vivos.map(p=>p.evaluate(()=>[sussurro.G.state,sussurro.N.host,sussurro.N.rem.size,sussurro.foes.filter(f=>!f.dead).length,sussurro.G.kills])));
console.log('estado',JSON.stringify(await est()));
await C.evaluate(()=>{sussurro.P.p.set(-9,0,0)});await B.evaluate(()=>{sussurro.P.p.set(-7,0,-1)});await A.evaluate(()=>{sussurro.P.p.set(-8,0,4);sussurro.P.yaw=0});await all(20);console.log('B ve C em',await B.evaluate(()=>[...sussurro.N.rem.values()].map(r=>[r.nome,r.P.p.x.toFixed(1),r.P.p.z.toFixed(1)].join(' '))));await shot(A,'pr1');
await C.evaluate(()=>sussurro.foes[0].damage(150,{x:0,y:0,z:-1},'head'));await all(15);console.log('C matou 1',JSON.stringify(await est()));
await A.context().close();vivos=[B,C];const t=Date.now();let k=0,ok=0;
while(Date.now()-t<45000){k++;await B.evaluate(k=>sussurro.P.p.set(-5+(k%2)*3,0,3),k);await C.evaluate(k=>sussurro.P.p.set(-9+(k%2)*3,0,-3),k);await all(14);const v=await Promise.all([[C,-5+(k%2)*3],[B,-9+(k%2)*3]].map(([p,x])=>p.evaluate(x=>{const r=[...sussurro.N.rem.values()][0];return r&&Math.abs(r.P.p.x-x)<.3},x)));if(v[0]&&v[1]){ok=Date.now()-t;break}}
console.log('A fechou; B e C se veem de novo apos',ok,'ms',JSON.stringify(await est()));
const D=await mk('Bobby');await D.fill('#mCodIn',cod);await D.click('#mEnt');await D.waitForSelector('#mDentro:not([hidden])',{timeout:20000}).catch(async()=>console.log('D nao entrou',await D.innerText('#mNota')));vivos=[B,C,D];await all(20);console.log('novo entra depois:',await D.innerText('#mIr'),(await D.innerText('#mGente')).replace(/\n/g,' | '));
await b.close();process.exit(0);
