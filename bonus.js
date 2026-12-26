// Módulo: bônus de personagem. q: quem ganha (um = só quem fizer, dois = dá para os dois, jason ou lucia = só com ele ou ela).
// t: o que fazer, sem contar o segredo; r: o que rende (só aparece depois de revelar); tr: trilhas; p: pontos (tipo.id); c: tipos inteiros.
// Conferido em 26/12/2026 em gtaplaybook.com, vice.com, sixshore.com e conquestcapped.com. Quando os guias discordam, o texto diz.
window.DADOS.bonus = [
  { q: 'dois', t: 'Faça as duas primeiras partes sozinho e leve o parceiro na última, para os dois ganharem. Nem todo guia confirma que o parceiro ganha, então comece com quem você mais quer melhorar.', r: 'aumento permanente de vida, fôlego e Foco', tr: ['ovni'], p: ['easter-eggs.18e5d2cb', 'easter-eggs.dc3f6f73', 'easter-eggs.easter-egg-019', 'random-events.db758bab', 'random-events.random-event-815', 'random-events.random-event-006', 'random-events.random-event-599', 'side-missions.side-mission-043'] },
  { q: 'um', t: 'Você entra sozinho, e só uma vez. Vá com quem você quer que ganhe.', r: 'aumento permanente de vida e a espingarda Hellspawn Comshot 12. A camiseta Círculos do Inferno vai para os dois', tr: ['inferno'], p: ['clothing-pickups.clothing-pickups-048'] },
  { q: 'dois', t: 'Quem entra na câmara ganha. Depois volte ao lugar com o outro personagem e entre com ele também.', r: 'aumento permanente de fôlego para cada um', tr: ['descarga'], p: ['easter-eggs.easter-egg-287', 'easter-eggs.easter-egg-268', 'side-missions.side-mission-046', 'side-missions.side-mission-047'] },
  { q: 'um', t: 'Só quem terminar a última sala ganha, e é uma vez só. Salve antes de sentar na cadeira.', r: 'aumento permanente de Foco e a pistola Brainwasher 1922', tr: ['bunkers'], p: ['unique-weapons.unique-weapon-071'] },
  { q: 'um', t: 'Só quem comer ganha, e é uma vez só. Vá com quem você quer que ganhe.', r: 'aumento permanente de fôlego, se você chegar ao fim do percurso', p: ['random-events.random-event-174'] },
  { q: 'um', t: 'Coma o primeiro morango quando o Kyle oferecer, com quem você quer que ganhe. Recusar pode fazer perder o bônus.', r: 'aumento permanente de fôlego', p: ['side-missions.side-mission-041', 'random-events.4c62c01f', 'easter-eggs.easter-egg-107'] },
  { q: 'um', t: 'Só quem topar a aposta de US$ 250 ganha. Vá sozinho. Um guia diz que o outro personagem também consegue, se o evento aparecer de novo.', r: 'aumento permanente de Foco', p: ['random-events.35c3b969', 'random-events.6d3071c6', 'random-events.random-event-062'] },
  { q: 'um', t: 'Só quem usar ganha. Vá com quem você quer que ganhe.', r: 'aumento permanente de vida', p: ['easter-eggs.easter-egg-230'] },
  { q: 'dois', t: 'Faça cada lugar com o Jason e com a Lucia. O bônus vem quando todos estiverem prontos e vale para os dois.', r: 'aumento permanente de Foco. Um lugar sozinho dá só um efeito passageiro', c: ['meditations'] },
  { q: 'dois', t: 'O bônus vem com ouro em todas as provas de um estande. Os guias discordam se vale para os dois. Para garantir, faça um estande com cada personagem.', r: 'aumento permanente de Foco', c: ['shooting-ranges'] },
  { q: 'jason', t: 'Só o Jason caça, então o bônus é dele.', r: 'aumento permanente de Foco ao entregar a última lista', tr: ['bret'], c: ['bret-decks'] },
  { q: 'jason', t: 'Faça tudo com o Jason, sem trocar de personagem.', r: 'camisa e moto do Tommy Vercetti', tr: ['portal'], p: ['easter-eggs.easter-egg-085'] },
  { q: 'jason', t: 'A recompensa é do Jason: vá com ele.', r: 'uma tatuagem', tr: ['gato'], p: [] },
  { q: 'um', t: 'O efeito é passageiro e só para quem beber.', r: 'vida, resistência e Foco cheios por um tempo', p: ['easter-eggs.hidden-package-129'] },
  { q: 'um', t: 'Jogadores contam que só quem senta ganha. Vá sozinho, com quem você quer que ganhe.', r: 'melhora dos atributos, segundo quem já fez', p: ['easter-eggs.easter-egg-324'] },
];
