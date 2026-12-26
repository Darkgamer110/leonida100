// O que conta para a platina. A platina exige o troféu dos 100%, então a meta é sempre a dos 100%, que é maior ou igual à do troféu.
// modo: soma = qualquer um serve até bater a meta; todos = precisa de todos; titulo, cartas e kenton = conta por título ou conjunto.
{
const G = window.DADOS, C = Object.keys(G.cats).filter(c => c.startsWith('cards-') && c !== 'cards-extra');
const r = (l, cats, modo = 'soma', x = {}) => ({ l, cats, modo, ...x });
G.regras = [
  r('flamingos', ['cocaine-flamingos']), r('waink', ['waink-scans']), r('cards', C, 'cartas', { un: 'conjuntos' }), r('stunts', ['stunt-jumps', 'base-jumps', 'under-the-bridge', 'knife-flights']),
  r('hoops', ['basketball']), r('styles', ['style-magazines', 'tattoo-magazines', 'luxury-watches']), r('magazines', ['reading', 'book-swaps'], 'titulo', { un: 'títulos' }),
  r('kenton', ['kenton-treasures', 'kenton-relics'], 'kenton', { un: 'conjuntos' }), r('underwater', ['underwater'], 'todos'), r('meditation', ['meditations'], 'todos', { alvo: 18, obs: 'Troféu “Pensamentos positivos” pede as 18, então faça todas, com o Jason e com a Lucia.' }), r('playlists', ['playlists'], 'todos'),
  r('races', ['races'], 'soma', { livre: 1 }), r('racegold', ['race-challenges'], 'soma', { livre: 1 }), r('drones', ['drone-races'], 'todos'), r('shooting', ['shooting-ranges'], 'todos'), r('minigolf', ['mini-golf'], 'soma', { livre: 1 }), r('bret', ['bret-decks'], 'todos'),
  r('stickups', ['convenience-stores', 'liquor-stores', 'fast-food']), r('smash', ['jewelry-stores', 'pawn-shops']), r('banks', ['banks'], 'todos'), r('payday', ['payday-loans'], 'todos'), r('gangs', ['illegal-operations', 'criminal-compounds'], 'todos'),
  { t: 32, nome: 'Laboratórios de bala-gato', cats: ['kitty-litter-labs'], modo: 'todos' }, { t: 31, nome: 'Carros da lista do Randy', cats: ['contact-cars'], modo: 'todos', so: /Randy/ }, { t: 19, nome: 'Garagens à venda', cats: ['garages'], modo: 'todos', so: /Preço: US/, total: 8 },
];
// Pontos isolados que valem um troféu.
G.pontosTrofeu = { 42: ['side-missions', 'side-mission-043'], 36: ['bars-clubs', '9591d309'], 38: ['illegal-operations', '49a74196'] };
// Tipos que só ajudam: qualquer outro caminho também serve.
G.ajuda = { 'arcade': 'Basta jogar um de cada um dos 4 fliperamas, em qualquer lugar.', 'pool': 'A platina pede 5 dos 7 rivais de sinuca. Eles aparecem em mesas diferentes.', 'gyms': 'Qualquer academia serve para o troféu de Força.', 'fishing': 'Para o troféu basta vencer o Cal uma vez.', 'standout-vehicles': 'São versões especiais: não entram na conta dos 200 veículos.', 'vehicle-spawns': 'Escanear ajuda a chegar a 200 dos 277 veículos.', 'gun-stores': 'O jeito mais fácil de segurar 50 das 66 armas: pegue cada uma na loja.', 'weapon-pickups': 'Ajuda a segurar 50 das 66 armas.', 'hunting': 'Ajuda a estudar 100 dos 255 animais.', 'rare-animals': 'Ajuda a estudar 100 dos 255 animais.', 'side-missions': 'Pode contar para as 100 tarefas opcionais.', 'contacts': 'Abre tarefas e tramas que contam para a platina.' };
// Trabalho que cada troféu dá (estimativa nossa).
G.nivel = {}; for (const [k, l] of Object.entries({ hist: [44, 46, 45, 47, 49, 48, 50, 51, 52, 54, 53, 55], facil: [21, 22, 12, 24, 38, 37, 34, 36, 42, 43, 41, 20, 11], medio: [33, 23, 29, 30, 28, 31, 32, 25, 15, 5, 26, 35, 9, 17, 10, 19, 18, 40, 14], longo: [6, 16, 4, 3, 8, 7, 13, 27, 39, 2, 1] })) for (const n of l) G.nivel[n] = k;
G.nomeNivel = { hist: 'Vem com a história', facil: 'Fácil', medio: 'Médio', longo: 'Demorado' };
G.motivos = ['perto da rua', 'longe da rua', 'na água', 'no alto', 'lugar trancado', 'depende da história', 'longe dos outros', 'só à noite', 'com guardas ou segurança', 'precisa mergulhar'];
// Cores por grupo: pôr do sol de Vice.
G.cor = { col: '#ff6fae', cartas: '#ffc552', seg: '#bf95ff', acro: '#ff9563', ativ: '#5fd6c6', crime: '#ff7a78', carro: '#78b6ff', loja: '#f0a6dd', comida: '#ffb894', lugar: '#bdb5e0' };
for (const c of Object.values(G.cats)) if (!c[4]) c[3] = G.cor[c[1]] || c[3]; // a cor de cada tipo vem de dados.js
G.predefinidos[2][1] = ['easter-eggs', 'kirk-effigies', 'messages-in-bottles', 'murals', 'rare-animals'];
G.predefinidos[0][1] = [...new Set(G.regras.flatMap(x => x.cats))];
}
