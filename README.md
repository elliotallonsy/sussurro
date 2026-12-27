# Sussurro

FPS furtivo de navegador, feito para jogar entre amigos.

Jogar: https://elliotallonsy.github.io/sussurro/

## Multijogador

Um cria a sala e passa o código de 4 letras; os outros digitam o código e entram. São até 8 pessoas, nos modos Juntos e Duelo. A ligação é direta entre os navegadores (WebRTC); o servidor público do PeerJS só apresenta um ao outro.

## Mexer no código

- `src/head.html`: página, estilos e menus
- `src/models.js`: modelos 3D
- `src/game.js`: jogo, som, vigias e multijogador
- `src/p2p.js`: conexão entre os jogadores
- `index.html`: gerado, não edite à mão

`npm install && npm run build` gera o `index.html`. O GitHub Pages publica o que estiver na `main`.
