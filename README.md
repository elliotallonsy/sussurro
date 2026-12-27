# Sussurro

Sandbox de navegador para jogar entre amigos: uma plataforma acima das nuvens, física de verdade e um menu cheio de coisas para criar, soldar, pintar, dirigir e explodir.

Jogar: https://elliotallonsy.github.io/sussurro/

## Multijogador

Um cria a sala e passa o código de 4 letras; os outros digitam o código e entram. São até 8 pessoas. A ligação é direta entre os navegadores (WebRTC); o servidor público do PeerJS só apresenta um ao outro. O jogador mais antigo com a aba aberta simula a física; se ele sair, outro assume.

## Mexer no código

- `src/head.html`: página, estilos e menus
- `src/models.js`: modelos 3D
- `src/base.js`: cena, física, céu e ciclo de luz
- `src/plataforma.js`: o mapa
- `sons/`: gravações usadas no jogo
- `src/coisas.js`: catálogo de objetos do menu
- `src/game.js`: jogador, armas, vigias, sandbox, interface e multijogador
- `src/p2p.js`: conexão entre os jogadores
- `index.html`: gerado, não edite à mão

`npm install && npm run build` gera o `index.html`. O GitHub Pages publica o que estiver na `main`.

`testes/multijogador.mjs` abre quatro navegadores e testa a sincronia.
