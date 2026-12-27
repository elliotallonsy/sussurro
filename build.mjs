// Junta src/ num único index.html, com three.js e PeerJS embutidos.
import fs from 'node:fs'; import { build } from 'esbuild';
const le = f => fs.readFileSync(f, 'utf8'); let s = le('src/head.html') + le('src/models.js') + le('src/game.js') + '</script>\n</body>\n</html>\n';
const troca = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`esperava 1 trecho, achei ${n}: ${a.slice(0, 80)}`); s = s.replace(a, () => b); };
s = s.replace(/<meta name="claude:search"[^>]*>\n/, ''); troca('<title>Sussurro</title>', '<title>Sussurro</title>\n<meta name="robots" content="noindex,nofollow">');
troca("join('sussurro-' + cod.toLowerCase())", 'join(cod.toLowerCase(), !!modo)');
troca("nota('Não consegui entrar nessa sala. Tente de novo em alguns segundos.')", "nota(e.texto || 'Não consegui entrar nessa sala. Tente de novo em alguns segundos.')");
troca('<h3>Salas abertas</h3><div id="mSalas"></div>', '<div id="mSalas" hidden></div>');
troca("nota('A conexão caiu. Feche e abra o jogo para tentar de novo.')", "nota('A conexão caiu.')");
troca('lerPar(p); }, () => sair());', "lerPar(p); }, () => { sair(); show('multi'); N.painel = true; nota('A sala caiu. Crie outra ou entre de novo pelo código.'); });");
const T = '<script type="module">\n', i = s.indexOf(T), j = s.lastIndexOf('</script>'), js = s.slice(i + T.length, j).replace('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js', 'three');
const r = await build({ stdin: { contents: js, resolveDir: '.' }, bundle: true, minify: true, format: 'esm', charset: 'utf8', write: false });
const esc = t => t.replace(/<\/(script)/gi, '<\\/$1'), peer = le('node_modules/peerjs/dist/peerjs.min.js').replace(/\/\/# sourceMappingURL.*/, '');
fs.writeFileSync('index.html', s.slice(0, i) + `<script>${esc(peer)}</script>\n<script>${esc(le('src/p2p.js'))}</script>\n<script type="module">${esc(r.outputFiles[0].text)}` + s.slice(j)); console.log('index.html pronto,', fs.statSync('index.html').size >> 10, 'KB');
