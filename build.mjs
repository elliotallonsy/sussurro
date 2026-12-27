// Junta src/ e sons/ num único index.html, com three.js, Rapier e PeerJS embutidos.
import fs from 'node:fs'; import { build } from 'esbuild';
const le = f => fs.readFileSync(f, 'utf8'), s = le('src/head.html') + ['models', 'novos', 'skins', 'pecas', 'blindagem', 'elenco', 'ancora', 'requiem', 'vagalume', 'anubis', 'gravidade', 'relojoeiro', 'corvo', 'duble', 'roupas', 'vestes1', 'vestes2', 'vestes3', 'vestes4', 'base', 'plataforma', 'coisas', 'garagem', 'armas', 'poderes', 'emotes', 'bichos', 'foto', 'game'].map(f => le(`src/${f}.js`)).join('') + '</script>\n</body>\n</html>\n';
const T = '<script type="module">\n', i = s.indexOf(T), j = s.lastIndexOf('</script>'), js = s.slice(i + T.length, j);
const r = await build({ stdin: { contents: js, resolveDir: '.' }, bundle: true, minify: true, format: 'esm', charset: 'utf8', write: false });
const esc = t => t.replace(/<\/(script)/gi, '<\\/$1'), peer = le('node_modules/peerjs/dist/peerjs.min.js').replace(/\/\/# sourceMappingURL.*/, '');
const sons = Object.fromEntries(fs.readdirSync('sons').filter(f => f.endsWith('.mp3')).map(f => [f.slice(0, -4), fs.readFileSync('sons/' + f).toString('base64')]));
const fotos = Object.fromEntries((fs.existsSync('retratos') ? fs.readdirSync('retratos') : []).filter(f => f.endsWith('.webp')).map(f => ['retrato_' + f.slice(0, -5), fs.readFileSync('retratos/' + f).toString('base64')]));
fs.writeFileSync('index.html', s.slice(0, i) + `<script>window.__sons=${JSON.stringify(sons)};window.__fotos=${JSON.stringify(fotos)}</script>\n<script>${esc(peer)}</script>\n<script>${esc(le('src/p2p.js'))}</script>\n<script type="module">${esc(r.outputFiles[0].text)}` + s.slice(j)); console.log('index.html pronto,', fs.statSync('index.html').size >> 10, 'KB');
