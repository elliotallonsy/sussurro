// Junta src/ num único index.html, com three.js, Rapier e PeerJS embutidos.
import fs from 'node:fs'; import { build } from 'esbuild';
const previa = process.argv[2] === 'previa'; // node build.mjs previa: gera previa/index.html com o mapa em teste
const le = f => fs.readFileSync(f, 'utf8'); let s = le('src/head.html') + ['models', 'base', previa ? 'nuvens' : 'campo', 'coisas', 'game'].map(f => le(`src/${f}.js`)).join('') + '</script>\n</body>\n</html>\n';
if (previa) s = s.replace('Um campo aberto, um menu', 'Uma plataforma acima das nuvens, um menu').replace('<title>Sussurro</title>', '<title>Sussurro (prévia do mapa)</title>').replace("localStorage.getItem('sussurro')", "(localStorage.getItem('sussurro-previa') || localStorage.getItem('sussurro'))").replace("localStorage.setItem('sussurro',", "localStorage.setItem('sussurro-previa',"); // a prévia guarda ajustes à parte
const T = '<script type="module">\n', i = s.indexOf(T), j = s.lastIndexOf('</script>'), js = s.slice(i + T.length, j);
const r = await build({ stdin: { contents: js, resolveDir: '.' }, bundle: true, minify: true, format: 'esm', charset: 'utf8', write: false });
const esc = t => t.replace(/<\/(script)/gi, '<\\/$1'), peer = le('node_modules/peerjs/dist/peerjs.min.js').replace(/\/\/# sourceMappingURL.*/, '');
const saida = previa ? 'previa/index.html' : 'index.html'; if (previa) { fs.mkdirSync('previa', { recursive: true }); }
fs.writeFileSync(saida, s.slice(0, i) + `<script>${esc(peer)}</script>\n<script>${esc(le('src/p2p.js').replace('fps-v3-', previa ? 'fps-pv1-' : 'fps-v3-'))}</script>\n<script type="module">${esc(r.outputFiles[0].text)}` + s.slice(j)); console.log(saida, 'pronto,', fs.statSync(saida).size >> 10, 'KB');
