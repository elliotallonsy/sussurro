// Os quatro truques do Loki vistos pelos outros jogadores. Precisa de: npm i --no-save playwright peer.
import {chromium} from 'playwright'; import {PeerServer} from 'peer';
const srv=PeerServer({port:9124,path:'/',host:'127.0.0.1'});
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-features=WebRtcHideLocalIpsWithMdns']});
const w=ms=>new Promise(r=>setTimeout(r,ms)),U=new URL('../index.html',import.meta.url).href;let falhas=0;const ok=(n,c,x='')=>{if(!c)falhas++;console.log(c?'ok   ':'FALHA',n,x===''?'':JSON.stringify(x));};
const mk=async n=>{const c=await b.newContext({viewport:{width:900,height:520}});await c.route(/^https?:\/\/(?!127.0.0.1)/,r=>r.abort());await c.addInitScript(()=>{window.__peerOps={host:'127.0.0.1',port:9124,path:'/',config:{iceServers:[]}}});const p=await c.newPage();p.on('pageerror',e=>console.log(n,'ERR',e.message,(e.stack||'').split('\n')[1]));p.on('console',m=>['error','warning'].includes(m.type())&&!/GPU stall|ERR_FAILED/.test(m.text())&&console.log(n,m.text().slice(0,300)));await p.goto(U);await p.waitForFunction(()=>window.sussurro,null,{timeout:90000});await p.evaluate(()=>{sussurro.G.test=1;window.st=(n,d=1/60)=>{for(let i=0;i<n;i++)sussurro.update(d)}});await p.click('#mul');await p.fill('#mNick',n);return p;};
const A=await mk('Dean'),B=await mk('Sam'),C=await mk('Cas'),D=await mk('Bobby'),vivos=[A,B,C,D];const all=async n=>{for(let i=0;i<n;i++){for(const p of vivos)await p.evaluate(()=>st(2));await w(12);}};
const foto=async(p,f)=>{await p.evaluate(()=>sussurro.draw());await p.screenshot({path:(process.env.SAIDA||'.')+'/'+f+'.jpg',type:'jpeg'});};
await A.click('#mCriar');await A.waitForSelector('#mDentro:not([hidden])');const cod=await A.innerText('#mCod');
for(const p of [B,C,D]){await p.fill('#mCodIn',cod.toLowerCase());await p.click('#mEnt');await p.waitForSelector('#mDentro:not([hidden])',{timeout:20000});}
await all(12);for(const p of vivos)await p.click('#mIr');await all(40);
// Sam é o Loki; os outros ficam em volta olhando para ele
const LOKI=await B.evaluate(()=>sussurro.HEROIS.findIndex(h=>h.id==='loki'));ok('Loki está no elenco',LOKI===5,LOKI);
const poe=(p,x,z,alvo,h)=>p.evaluate(([x,z,a,h])=>{const g=sussurro,P=g.P;if(h!==undefined)g.pickHero(h);P.voo=false;P.carro=null;P.dead=false;P.hp=100;P.p.set(x,6.05,z);P.pp.copy(P.p);P.v.set(0,0,0);P.yaw=Math.atan2(x-a[0],z-a[1]);P.pitch=0;for(const k in g.keys)g.keys[k]=false;st(4)},[x,z,alvo,h]);
await poe(A,-100,14,[-100,8],0);await poe(B,-100,8,[-100,14],LOKI);await poe(C,-97,14,[-100,8],2);await poe(D,-103,14,[-100,8],3);await all(40);
const vis=p=>p.evaluate(()=>{const r=[...sussurro.N.rem.values()].find(r=>r.nome==='Sam');return{lk:r.lk?.[0]||null,isca:!!r.iscaR?.on,heroi:r.hero.root.visible,obj:!!r.lkO?.g.parent,x:r.P.p.x,ix:r.iscaR?.P.p.z}});
const todos=()=>Promise.all([A,C,D].map(vis));
let v=await todos();ok('sem truque, todos veem o Loki',v.every(q=>q.heroi&&!q.lk&&!q.isca));await foto(A,'t0');
await B.evaluate(()=>{sussurro.LK.cd.fill(0);sussurro.usaTruque(3)});await all(12);v=await todos();ok('cara emprestada: todos veem Dean',v.every(q=>q.lk?.[0]==='c'&&q.lk[2]==='Dean'&&!q.heroi&&q.obj),v[1].lk);await foto(C,'t1');
await C.evaluate(()=>{const g=sussurro,r=[...g.N.rem.values()].find(r=>r.nome==='Sam'),P=g.P,e=g.cam.position;P.yaw=Math.atan2(P.p.x-r.P.p.x,P.p.z-r.P.p.z);P.pitch=Math.atan2(r.P.p.y+1.1-(P.p.y+1.66),Math.hypot(P.p.x-r.P.p.x,P.p.z-r.P.p.z));st(3);g.fire?g.fire():0;st(2)});
let modo=await C.evaluate(()=>typeof sussurro.fire);if(modo!=='function'){await C.evaluate(()=>{sussurro.mouse.l=sussurro.mouse.down=true;st(4);sussurro.mouse.l=sussurro.mouse.down=false})}
await all(14);v=await todos();ok('tiro desfaz a cara (dano entre amigos desligado)',v.every(q=>!q.lk&&q.heroi),[modo,v[0],await B.evaluate(()=>sussurro.P.hp)]);
const cx=await A.evaluate(()=>{sussurro.pede({a:'cria',t:'cubo',p:[-100,6.7,11],q:[0,0,0,1]});return 1});await all(25);
await B.evaluate(()=>{const g=sussurro;g.LK.cd.fill(0);g.P.third=false;g.P.pitch=-.32;st(3);g.usaTruque(1)});await all(12);v=await todos();ok('disfarce: todos veem o cubo',v.every(q=>q.lk?.[0]==='d'&&q.lk[1]==='cubo'&&!q.heroi&&q.obj),v[0].lk);await poe(D,-104,10,[-100,9]);await all(6);await foto(D,'t2');
ok('vigias não reconhecem objeto parado',await A.evaluate(()=>{const g=sussurro;return g.alvos?g.alvos().some(q=>q.igual&&!q.me):'sem acesso'}));
await B.evaluate(()=>{sussurro.usaTruque(1)});await all(10);v=await todos();ok('usar de novo desfaz o disfarce',v.every(q=>!q.lk&&q.heroi));
await B.evaluate(()=>{const g=sussurro;g.P.yaw+=1.9;g.LK.cd.fill(0);g.usaTruque(0)});await all(14);v=await todos();ok('cópia corre na tela de todos',v.every(q=>q.isca&&q.heroi),v.map(q=>q.ix));await foto(A,'t3');
await all(170);v=await todos();ok('cópia some sozinha',v.every(q=>!q.isca));
const p0=await B.evaluate(()=>{const g=sussurro;g.LK.cd.fill(0);g.usaTruque(2);return[g.P.p.x,g.P.p.z]});await B.evaluate(()=>{const P=sussurro.P;P.p.x+=9;P.pp.copy(P.p)});await all(10);await B.evaluate(()=>sussurro.usaTruque(2));await all(16);v=await todos();ok('promessa volta na tela de todos',v.every(q=>Math.abs(q.x-p0[0])<.4),[p0,v.map(q=>q.x)]);
await B.evaluate(()=>{const g=sussurro;g.LK.cd.fill(0);g.P.yaw=Math.PI;st(2);g.usaTruque(1)});await all(8);await B.evaluate(()=>sussurro.pickHero(0));await all(12);v=await todos();ok('trocar de personagem limpa o disfarce',v.every(q=>!q.lk&&q.heroi),await B.evaluate(()=>!sussurro.LK.disf));
// skin livre: quem veste, todos veem; só a aparência muda
{const cas=p=>p.evaluate(()=>{const r=[...sussurro.N.rem.values()].find(r=>r.nome==='Cas');return r.hero.V.mod||r.hero.V.id});
await C.evaluate(()=>{sussurro.pickHero(0);document.getElementById('sk1').click();document.getElementById('insp').hidden=true});await all(14);ok('todos veem a maid no Cas',(await Promise.all([A,B,D].map(cas))).every(m=>m==='maid'));
await poe(A,-100,14,[-97,14],0);ok('a Névoa dos outros é a original',await A.evaluate(()=>!sussurro.hero.V.mod));await poe(C,-97,14,[-97,8]);await poe(B,-97,8,[-97,14],LOKI);await all(12);await foto(B,'t4');await B.evaluate(()=>{const g=sussurro;g.LK.cd.fill(0);g.usaTruque(3)});await all(12);
ok('Loki copia o Cas com a skin',await A.evaluate(()=>{const r=[...sussurro.N.rem.values()].find(r=>r.nome==='Sam');return r.lkO?.x?.hero.V.mod==='maid'}));await B.evaluate(()=>sussurro.usaTruque(3));
ok('vida e velocidade iguais',await C.evaluate(()=>{const a=sussurro.hero.V,b=sussurro.HEROIS[0];return a.hp===b.hp&&a.vel===b.vel&&a.hab===b.hab}));
await D.evaluate(()=>{sussurro.pickHero(1);document.getElementById('sk1').click();document.getElementById('insp').hidden=true});await all(14);ok('todos veem o Bobby de anão',(await Promise.all([A,B,C].map(p=>p.evaluate(()=>[...sussurro.N.rem.values()].find(r=>r.nome==='Bobby').hero.V.mod)))).every(m=>m==='anao'));
await C.evaluate(()=>document.getElementById('sk0').click());await all(14);ok('voltar ao original aparece para todos',(await Promise.all([A,B,D].map(cas))).every(m=>m==='nevoa'));}
await B.evaluate(l=>{const g=sussurro;g.pickHero(l);g.LK.cd.fill(0);g.usaTruque(1)},LOKI);await all(12);const n0=await A.evaluate(()=>sussurro.scene.children.length);await B.context().close();vivos.splice(1,1);for(let i=0;i<60&&await A.evaluate(()=>sussurro.N.rem.size)>2;i++)await all(20);ok('Loki disfarçado que sai não deixa rastro',await A.evaluate(()=>sussurro.N.rem.size)===2&&await A.evaluate(()=>sussurro.scene.children.length)<n0,[n0,await A.evaluate(()=>sussurro.scene.children.length)]);
console.log(falhas?falhas+' FALHAS':'tudo certo');await b.close();process.exit(falhas?1:0);
