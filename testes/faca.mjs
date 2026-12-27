// Armas de mão com quatro jogadores. Precisa de: npm i --no-save playwright peer.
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
const poe=(p,x,z,alvo,h)=>p.evaluate(([x,z,a,h])=>{const g=sussurro,P=g.P;if(h!==undefined)g.pickHero(h);P.voo=false;P.carro=null;P.dead=false;P.hp=100;P.p.set(x,6.05,z);P.pp.copy(P.p);P.v.set(0,0,0);P.yaw=Math.atan2(x-a[0],z-a[1]);P.pitch=0;for(const k in g.keys)g.keys[k]=false;st(4)},[x,z,alvo,h]);
const quem=(p,n)=>p.evaluate(n=>{const r=[...sussurro.N.rem.values()].find(r=>r.nome===n);return r&&{arma:r.arma,gol:!!r.W.gol,tipo:r.hero.mel?.tipo,faca:!!r.hero.mel?.d.visible,arma0:r.hero.gunBody.visible}},n);
const vida=p=>p.evaluate(()=>[Math.round(sussurro.P.hp),sussurro.P.dead]);const pvp=async v=>{await A.evaluate(v=>sussurro.pede({a:'mundo',k:'pvp',v}),v);await all(12)};
const golpe=async(p,k)=>{await p.evaluate(k=>{const g=sussurro;g.W.gol=g.W.quer=null;g.golpear(k);st(26)},k);await all(10)};
// teclas e roda do mouse
await poe(A,-100,14,[-100,12.4],0);await poe(B,-100,12.4,[-100,14],2);await poe(C,-96,14,[-100,13],1);await poe(D,-104,14,[-100,13],4);await all(30);
await A.keyboard.press('Digit3');await all(25);ok('tecla 3 puxa a faca',await A.evaluate(()=>sussurro.P.arma===3));
let q=await Promise.all([B,C,D].map(p=>quem(p,'Dean')));ok('os outros veem a faca na mão',q.every(r=>r.arma===3&&r.faca&&!r.arma0&&r.tipo==='faca'),q);
await A.evaluate(()=>sussurro.golpear(1));let viu=false;for(let i=0;i<14;i++){await all(1);viu||=(await quem(D,'Dean')).gol;}ok('os outros veem o golpe',viu);await foto(C,'f0');await all(20);
await A.mouse.move(450,260);await A.mouse.wheel(0,100);await all(3);const r1=await A.evaluate(()=>sussurro.P.arma);await all(25);await A.mouse.wheel(0,100);await all(25);const r2=await A.evaluate(()=>sussurro.P.arma);ok('a roda do mouse alterna pistola e faca',r1===0&&r2===3,[r1,r2]);
await A.evaluate(()=>sussurro.empunha(1));await all(25);await A.mouse.wheel(0,100);await all(25);ok('da física, a roda volta para a faca',await A.evaluate(()=>sussurro.P.arma===3));
// dano entre amigos
await poe(A,-100,14,[-100,12.4]);await pvp(0);await B.evaluate(()=>{sussurro.P.hp=sussurro.hero.V.hp});await golpe(A,0);const mx=await B.evaluate(()=>sussurro.hero.V.hp);let h=await vida(B);ok('sem dano entre amigos, não machuca',h[0]===mx,h);
await pvp(1);await golpe(A,0);h=await vida(B);ok('corte tira um terço',Math.abs(h[0]-mx*2/3)<3,[h,mx]);await B.evaluate(()=>{sussurro.P.hp=sussurro.hero.V.hp});await golpe(A,1);h=await vida(B);ok('golpe forte tira dois terços',Math.abs(h[0]-mx/3)<3,[h,mx]);
await B.evaluate(()=>{const P=sussurro.P;P.hp=sussurro.hero.V.hp;P.yaw+=Math.PI});await all(20);await golpe(A,0);h=await vida(B);ok('pelas costas derruba',h[1]===true,h);await all(10);
await poe(B,-100,10.5,[-100,14],2);await all(20);await golpe(A,1);h=await vida(B);ok('fora do alcance não acerta',h[0]===100,h);await pvp(0);
// boneco vigia, de frente e pelas costas
await poe(B,-90,30,[-100,14],2);await poe(A,-100,14,[-100,12],0);await A.evaluate(()=>{sussurro.pede({a:'cria',t:'vigia',p:[-100,6.1,12.4]})});await all(4);
const f=await A.evaluate(()=>{const g=sussurro,f=g.foes[0];if(!f)return null;f.p.set(-100,6.02,12.4);f.yaw=Math.PI*0+Math.atan2(0,-1);f.sync();const P=g.P;P.p.set(-100,6.05,14);P.pp.copy(P.p);P.yaw=0;P.pitch=0;P.v.set(0,0,0);f.st='fight';f.yaw=0;const n=g.foes.length;g.empunha(3);g.W.act=null;g.W.gol=null;g.golpear(0);let i=0;while(g.W.gol&&!g.W.gol.f&&i++<40){f.yaw=0;f.st='fight';g.update(1/60)}return[n,g.foes.length]});ok('vigia pelas costas cai num corte',f&&f[1]===f[0]-1,f);
// caixa empurrada e balão
await A.evaluate(()=>{const g=sussurro;g.esvazia();st(2);g.pede({a:'cria',t:'caixote',p:[-100,6.6,12.4],q:[0,0,0,1]})});await all(20);const c0=await A.evaluate(()=>{const c=[...sussurro.coisas.values()][0];return c&&c.b.translation().z});await A.evaluate(()=>{const P=sussurro.P;P.pitch=-.7;P.yaw=0});await golpe(A,1);await all(10);const c1=await A.evaluate(()=>[...sussurro.coisas.values()][0].b.translation().z);ok('objeto leva o tranco',c0-c1>.02,[c0,c1]);
// skins
for(const [p,h,t,n] of [[C,1,'picareta','Cas'],[D,0,'espanador','Bobby']]){await p.evaluate(h=>{const g=sussurro;g.pickHero(h);g.cfg.vs={...g.cfg.vs,[g.HEROIS[h].id]:1};g.pickHero(h===0?1:0);g.pickHero(h);st(3);g.empunha(3);st(50)},h);await all(30);const r=await quem(A,n);ok(n+' de '+t,r.tipo===t&&r.faca&&await p.evaluate(t=>sussurro.MAO.tipo===t,t),r);}
await poe(C,-102,10.5,[-100,14]);await poe(D,-98,10.5,[-100,14]);await A.evaluate(()=>{const P=sussurro.P;P.pitch=0;P.yaw=0;sussurro.esvazia()});await all(30);await foto(A,'f1');await C.evaluate(()=>sussurro.golpear(1));await D.evaluate(()=>sussurro.golpear(0));await all(5);await foto(A,'f2');
// comer e recarregar com a faca na mão
await A.evaluate(()=>{sussurro.eat('split');st(60)});await all(3);ok('come com a faca guardada',await A.evaluate(()=>sussurro.W.act==='split'));await foto(A,'f3');await A.evaluate(()=>st(300));ok('volta a ter a faca',await A.evaluate(()=>sussurro.MAO.g.visible&&!sussurro.W.act));
await A.evaluate(()=>{sussurro.inspect();st(200);sussurro.empunha(0);st(60)});ok('pistola volta inteira',await A.evaluate(()=>sussurro.gun.root.visible&&sussurro.hands.right.visible&&!sussurro.MAO.g.visible));
console.log(falhas?falhas+' falha(s)':'tudo certo');await b.close();srv._server?.close?.();process.exit(falhas?1:0);
