// Rotas que fazem sentido: só entra na mesma rota o que se faz do mesmo jeito, numa sequência de pontos próximos.
// Para mudar de lado um tipo, mexa em JEITO. Usado por app.js (criaRota e abrePerto).
{
const D = window.DADOS;
const JEITOS = { rua: ['De carro', 'car-side'], agua: ['Na água', 'ship'], ar: ['Voando', 'plane'], salto: ['Paraquedas', 'parachute-box'], crime: ['Assaltos', 'vault'], ativ: ['Atividades', 'flag-checkered'], evento: ['Eventos', 'bolt'], loja: ['Lojas', 'store'] };
const JEITO = {
  ar: ['under-the-bridge', 'knife-flights'], salto: ['base-jumps', 'parachutes'], agua: ['underwater', 'kenton-treasures', 'kenton-relics', 'marinas'], evento: ['random-events'],
  rua: ['stunt-jumps', 'basketball', 'vehicle-spawns', 'sights'], ativ: ['contacts'], crime: ['criminal-compounds', 'illegal-operations'],
  fora: ['contact-cars', 'landmark-named', 'landmark-real', 'bus-stops'], // carro da lista: cada um tem que ser entregue antes do próximo
};
const GRUPO = { col: 'rua', cartas: 'rua', seg: 'rua', acro: 'ativ', ativ: 'ativ', crime: 'crime', carro: 'loja', loja: 'loja', comida: 'loja', lugar: 'loja' };
const DE = {}; for (const [j, l] of Object.entries(JEITO)) for (const c of l) DE[c] = j;
const AGUA = /mergulh|submers|debaixo d.água|embaixo d.água|subaqu|fundo do (mar|lago|rio|canal)|no fundo d/i;
const bits = p => D.esforco?.[p.cat]?.[p.id]?.[1] || 0;
function jeito(p) { // -> chave de JEITOS, ou 'fora'
  if (p.meu) return 'rua'; const b = bits(p), j = DE[p.cat]; if (j === 'ar' || j === 'salto' || j === 'fora') return j;
  if (b & 516 || AGUA.test(p.d || '')) return 'agua'; // na água ou precisa mergulhar
  if (b & 256 || p.r?.l === 'stickups') return 'crime'; // com guardas, ou loja que conta como assalto
  return j || GRUPO[D.cats[p.cat]?.[1]] || 'fora';
}
const espera = (p, historia) => !!(bits(p) & 128) || !historia && !!(bits(p) & 32); // só à noite, ou depende da história
const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// Sequência: parte de um ponto e segue sempre para o vizinho mais próximo, parando quando o próximo já fica longe demais.
const MIN = 15; // pedido do dono do mapa: pelo menos 15 paradas
function monta(ps, ini, max = 25) {
  const viz = ps.map(p => { let m = Infinity; for (const q of ps) if (q !== p) m = Math.min(m, d(p, q)); return m; }).sort((a, b) => a - b), lim = Math.max(450, (viz[viz.length >> 1] || 0) * 3.5);
  const anda = lim => { const r = [ini], resto = new Set(ps); resto.delete(ini); while (resto.size && r.length < max) { const u = r.at(-1); let m, e = Infinity; for (const p of resto) { const k = d(u, p); if (k < e) { e = k; m = p; } } if (e > lim) break; r.push(m); resto.delete(m); } return r; };
  let l = lim, r = anda(l); while (r.length < Math.min(MIN, ps.length)) r = anda(l *= 1.5); // poucos pontos por perto: aceita ir mais longe até juntar 15
  for (let mel = true, v = 0; mel && v < 40; v++) { mel = false; for (let i = 1; i < r.length - 1; i++) for (let j = i + 1; j < r.length; j++) { const a = d(r[i - 1], r[i]) + (r[j + 1] ? d(r[j], r[j + 1]) : 0), b = d(r[i - 1], r[j]) + (r[j + 1] ? d(r[i], r[j + 1]) : 0); if (b < a - .5) { r = [...r.slice(0, i), ...r.slice(i, j + 1).reverse(), ...r.slice(j + 1)]; mel = true; } } }
  return r;
}
window.ROTA = { MIN, JEITOS, jeito, espera, monta, d };
}
