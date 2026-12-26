# Leonida 100%

Mapa interativo de Leonida feito por fã, em português. Mostra o que falta para a platina e para os 100%.

- Abre no PC, Android e iPhone. No celular dá para colocar na tela inicial.
- Cada pessoa entra com e-mail e senha, e o progresso é o mesmo em todos os aparelhos.
- Funciona sem internet depois da primeira vez. O que for marcado sobe quando a conexão voltar.

## Como ligar
1. Rode `banco/esquema.sql` num projeto do Supabase.
2. Em Authentication, Sign In / Providers, Email: desligue “Confirm email”. O envio de e-mail do plano grátis não chega em quem é de fora do projeto.
3. Coloque em `config.js` o endereço do projeto e a chave **pública** (publishable). A chave secreta nunca vem para cá.
4. Em Settings, Pages: publique a partir do ramo `main`, pasta raiz.

Os arquivos daqui são montados por `monta_site.py`. Ele refaz `sw.js`, que diz aos aparelhos que há versão nova.

## Créditos
Projeto de fã, sem ligação com a Rockstar Games ou a Take-Two. Grand Theft Auto e os nomes do jogo pertencem a elas.

- Pontos e textos: [Open GTA 6 Map, de fbritoferreira](https://github.com/fbritoferreira/gta6) (CC BY 4.0), [GTA6Help](https://gta6help.com/map/data/) (CC BY 4.0), [GTAVIMap, de jeanropke](https://jeanropke.github.io/GTAVIMap/)
- Fotos e mapa: [GTADB.org](https://map.gtadb.org) (CC BY 4.0), reduzidas
- Ícones: [Font Awesome Free](https://fontawesome.com/license/free) (CC BY 4.0). Letras: Barlow (OFL 1.1). Login: supabase/auth-js (MIT)
