# Rio em Chamas 3D

Jogo de avião em 3D sobre um rio, feito em HTML + JavaScript (Three.js r149 embutido). Roda direto no navegador do celular ou do computador, sem instalar nada.

## Como jogar
- Abra o `index.html` (ou o link do GitHub Pages).
- O caça segue o rio sozinho. Use o **botão redondo** à esquerda para desviar e segure o botão vermelho **FOGO** à direita para atirar (teclado: setas e Espaço).
- Passe **por cima** dos tanques listrados (luz verde) para abastecer.
- Derrube todas as pontes da fase: o avião pousa sozinho na base aérea.
- Botão **CABINE** alterna para a visão de dentro do avião.

## Fases
25 fases com 2 a 12 pontes cada, ficando mais difíceis: rio mais estreito, mais inimigos, menos combustível, ilhas com dois caminhos, canhões nas margens e helicópteros armados.

## Estrutura
- `index.html` — o jogo completo (arquivo único, funciona offline).
- `fonte/game.js` — código do jogo.
- `fonte/shell.html` — página, menus e HUD.
- `fonte/build.py` — junta tudo no `index.html`.
