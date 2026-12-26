# Como atualizar o site
- O mapa (`app.js`, `pins.json`, `textos.json`…) é o mesmo do artifact “Leonida 100%”. O que é só do site: `config.js`, `nuvem.js`, `mod-conta.js`, `inicio.js`, `sw.js`, `conta-lib.js`, `banco/`, ícones e `letras/`.
- No código comum, `window.NUVEM` existe só no site e faz o papel do `window.claude`.
- Depois de mudar qualquer arquivo, rode `monta_site.py <pasta do mapa> <pasta do que é só do site> <node_modules com @fontsource/barlow e barlow-condensed> <saída>` e envie para `main`. O `sw.js` precisa ser refeito, senão os aparelhos ficam na versão antiga.
- `grava()` no banco só aceita se a versão for a última; se não for, o mapa junta as duas (`Guarda.junta`) e tenta de novo.
