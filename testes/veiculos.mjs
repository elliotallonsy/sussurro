// Veículos com quatro jogadores. Precisa de: npm i --no-save playwright peer.
import {chromium} from 'playwright'; import {PeerServer} from 'peer';
const srv=PeerServer({port:9126,path:'/',host:'127.0.0.1'});
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-features=WebRtcHideLocalIpsWithMdns']});
const w=ms=>new Promise(r=>setTimeout(r,ms)),U=new URL('../index.html',import.meta.url).href;let falhas=0;const ok=(n,c,x='')=>{if(!c)falhas++;console.log(c?'ok   ':'FALHA',n,x===''?'':JSON.stringify(x));};
const mk=async n=>{const c=await b.newContext({viewport:{width:900,height:520}});await c.route(/^https?:\/\/(?!127.0.0.1)/,r=>r.abort());await c.addInitScript(()=>{window.__peerOps={host:'127.0.0.1',port:9126,path:'/',config:{iceServers:[]}}});const p=await c.newPage();p.on('pageerror',e=>console.log(n,'ERR',e.message,(e.stack||'').split('\n')[1]));p.on('console',m=>['error','warning'].includes(m.type())&&!/GPU stall|ERR_FAILED/.test(m.text())&&console.log(n,m.text().slice(0,300)));await p.goto(U);await p.waitForFunction(()=>window.sussurro,null,{timeout:90000});await p.evaluate(()=>{sussurro.G.test=1;window.st=(n,d=1/60)=>{for(let i=0;i<n;i++)sussurro.update(d)}});await p.click('#mul');await p.fill('#mNick',n);return p;};
const A=await mk('Dean'),B=await mk('Sam'),C=await mk('Cas'),D=await mk('Bobby'),vivos=[A,B,C,D];const all=async n=>{for(let i=0;i<n;i++){for(const p of vivos)await p.evaluate(()=>st(2));await w(12);}};
const foto=async(p,f)=>{await p.evaluate(()=>sussurro.draw());await p.screenshot({path:(process.env.SAIDA||'.')+'/'+f+'.jpg',type:'jpeg'});};
await A.click('#mCriar');await A.waitForSelector('#mDentro:not([hidden])');const cod=await A.innerText('#mCod');
for(const p of [B,C,D]){await p.fill('#mCodIn',cod.toLowerCase());await p.click('#mEnt');await p.waitForSelector('#mDentro:not([hidden])',{timeout:20000});}
await all(12);for(const p of vivos)await p.click('#mIr');await all(40);
const poe=(p,x,z,alvo,h)=>p.evaluate(([x,z,a,h])=>{const g=sussurro,P=g.P;if(h!==undefined)g.pickHero(h);P.voo=false;P.carro=null;P.dead=false;P.hp=100;P.p.set(x,6.05,z);P.pp.copy(P.p);P.v.set(0,0,0);P.yaw=Math.atan2(x-a[0],z-a[1]);P.pitch=0;for(const k in g.keys)g.keys[k]=false;st(4)},[x,z,alvo,h]);
const H=await A.evaluate(()=>Object.fromEntries(sussurro.HEROIS.map((h,i)=>[h.id,i])));const usa=p=>p.evaluate(()=>{const g=sussurro;g.P.cd=0;g.habilidade();st(2)});const pos=p=>p.evaluate(()=>{const P=sussurro.P;return[P.p.x,P.p.y,P.p.z].map(v=>+v.toFixed(2))});
const cria=(t,x,y,z)=>A.evaluate(([t,x,y,z])=>{sussurro.esvazia();sussurro.pede({a:'cria',t,p:[x,y,z],q:[0,0,0,1]})},[t,x,y,z]);
let T='';const carro=p=>p.evaluate(T=>{const c=[...sussurro.coisas.values()].find(c=>c.t.id===T);return c?c.vp.toArray().map(v=>+v.toFixed(1)):null},T);
const entra=p=>p.evaluate(()=>{sussurro.usar();st(2);return !!sussurro.P.carro});const tecla=(p,k,v)=>p.evaluate(([k,v])=>{sussurro.keys[k]=v},[k,v]);
await poe(D,-88,40,[-100,60],H.eco);
for(const t of ['moto','furgao','barco','aviao']){T=t;
  await poe(B,-80,64,[-80,0],H.casca);await poe(C,-82,64,[-82,0],H.fio);await cria(t,-100,7.2,60);await all(40);
  await poe(B,-102.6,60,[-100,60]);await all(8);console.log('  ',t,await carro(A));await entra(B);await all(12);console.log('  ',await carro(A));const d=await B.evaluate(()=>sussurro.P.carro?.v);ok(t+': amigo entra no volante',d===0,d);
  if(t!=='aviao'){await poe(C,-102.6,60,[-100,60]);await all(8);await entra(C);await all(12);const v=await C.evaluate(()=>sussurro.P.carro?.v);ok(t+': outro vai de carona',v>0,v);}
  const c0=await carro(D);await tecla(B,'KeyW',1);await all(50);console.log('  ',await carro(A));await foto(D,'v_'+t);if(t==='barco'||t==='aviao'){await tecla(B,'Space',1);await all(50);await tecla(B,'Space',0);}
  await foto(D,'w_'+t);const c1=await Promise.all(vivos.map(carro));await tecla(B,'KeyW',0);ok(t+': anda e todos veem no mesmo lugar',c0[2]-c1[3][2]>5&&c1.every(c=>Math.hypot(c[0]-c1[0][0],c[2]-c1[0][2])<4),c1);if(t==='barco'||t==='aviao')ok(t+': sobe',c1[3][1]>9,c1[3]);
  for(const p of [B,C])await p.evaluate(()=>{if(sussurro.P.carro)sussurro.sairCarro();sussurro.P.voo=true;st(2)});await all(10);
}
console.log(falhas?falhas+' falha(s)':'tudo certo');await b.close();process.exit(falhas?1:0);
