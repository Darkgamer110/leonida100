// Módulo: leitor (só leitura) do save de história do GTA VI já descriptografado, que começa com "JSAV".
// O arquivo é lido no aparelho e não sai dele. Nada é alterado nem gravado de volta no save.
// Implementação própria; a descrição do formato vem das notas públicas do Save Garage (NotHGM) e do Save Lab (htsecurity).
{
const joaat = s => { let h = 0; for (const c of new TextEncoder().encode(s)) { h = h + c >>> 0; h = h + (h << 10) >>> 0; h = (h ^ h >>> 6) >>> 0; } h = h + (h << 3) >>> 0; h = (h ^ h >>> 11) >>> 0; return h + (h << 15) >>> 0; };
const hash = x => typeof x === 'number' ? x >>> 0 : x ? joaat(x) : 0;
const key = x => '$0x' + hash(x).toString(16).padStart(8, '0');
const arr = v => v == null ? [] : Array.isArray(v) ? v : v.$data || [];
const erro = (code, msg) => Object.assign(new Error(msg), { code });
const CODE = '$0x7a47cb05', STATS = 0x0635cbd9, COLET = 0xe4fcc5fa, DISC = 0x940e954d, FEITAS = 0x5299e475, MOCHILA = 0xd3f59a5e, S = 'story000';
const pad = n => String(n).padStart(3, '0');

// requisito do 100% -> [contador, qualificador, dono, qualificador da porcentagem]
const LINHAS = {
  story: [0, 0, S, 'story'], optional: ['sidetaskscompleted', 0, S, 'optionaltasks'], gangs: ['ganglocationscleared', 'allgangs', S, 'allgangs'],
  banks: [0x85209c63, 'bankrobbery', S, 'bankrobbery'], payday: [0x85209c63, 'paydayloanrobbery', S, 'paydayloanrobbery'], smash: [0x85209c63, 'smashngrabsrobbery', S, 'smashngrabsrobbery'], stickups: [0x85209c63, 'holdupsrobbery', S, 'holdupsrobbery'],
  narcotics: ['lifetimemoneyearned', 'solddrugs', S, 'solddrugs'], jewelry: ['lifetimemoneyearned', 'soldjewelry', S, 'soldjewelry'], bills: ['lifetimemoneyearned', 'soldcash', S, 'soldcash'], vehfenced: ['lifetimemoneyearned', 'soldvehicles', S, 'soldvehicles'],
  vaults: ['robbedvaultsunique', 0, S, 'bankvaultrobbed'], kenton: ['numcollected', 'collectiblesetscompleted', S, 'soldkentontreasures'], cards: [0, 0, S, 'soldsportscards'], waink: [0, 0, S, 'wainklocations'], underwater: [0, 0, S, 0x3c1ff692], magazines: [0, 0, S, 'booksandmagazines'],
  meditation: ['uniquemeditations', 0, S, 'uniquemeditations'], styles: [0, 0, S, 'styles'], races: ['uniqueraceswon', 0, S, 'uniqueraceswon'], racegold: ['numgoldmedals', 'racechallenges', S, 'racechallenges'], shooting: ['shootingrangegoldmedals', 0, S, 'shootingrangegoldmedals'],
  arcade: [0x40af8eca, 0, 'arcadegameany', 'arcadegameany'], pool: ['opponentsdefeated', 'pool', S, 'pool'], minigolf: ['golfcoursescompleted', 0, S, 'golfcoursescompleted'], hoops: ['hoopscored', 'basketballhoopalllocations', S, 'basketballhoopalllocations'], drones: ['droneracesroutescompleted', 0, S, 'droneracesroutescompleted'],
  stunts: ['uniquestuntscompleted', 'totalstunts', S, 'totalstunts'], challenges: ['challengescompleted', 0, S, 'challengescompleted'], bret: [0xa49f352b, 'cs_bret_vogel', S, 0xa49f352b],
  vehicles: ['studied', 0x2b12592f, S, 'vehiclesdiscovered'], weapons: ['studied', 0x8dc8c123, S, 'weaponsdiscovered'], animals: ['studied', 'animals', S, 'animalsdiscovered'],
};

function secoes(b) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), n = dv.getUint32(8, true) + dv.getUint32(12, true), m = new Map();
  if (n < 1 || n > 4096 || 16 + n * 20 > b.length) throw erro('formato', 'Este arquivo começa como um save, mas está incompleto.');
  for (let i = 0; i < n; i++) { const o = 16 + i * 20, ini = dv.getUint32(o + 12, true), tam = dv.getUint32(o + 16, true); if (ini + tam <= b.length) m.set(dv.getUint32(o, true), [ini, tam]); }
  return h => { // seção do jogo, ou bloco de script (uma casca a mais)
    const s = m.get(h); if (!s) return null; let j; try { j = JSON.parse(new TextDecoder().decode(b.subarray(s[0], s[0] + s[1]))); } catch (e) { if (h === STATS) throw e; return null; }
    return (j[CODE] || {})[key(h)] || (j['$0x24d043f2'] || {})[key(h)]?.['$0x45a134ec'] || null;
  };
}

// O que já foi feito, item por item. Devolve {chave: true/false}; o que o save não diz fica de fora.
// As chaves são as mesmas do arquivo "Exportar progresso"; coletável é c:<chave>, missão é m:<título>.
const id8 = h => (h >>> 0).toString(16).padStart(8, '0'), num8 = k => /^[0-9a-f]{8}$/.test(k) ? parseInt(k, 16) : joaat(k);
const nome8 = v => (v && typeof v === 'object' ? parseInt(v.$data, 16) : v) >>> 0;
const SERIES = { vcgroup: 9, thrillbillymudclubgroup: 8, gellhornracewaygroup: 11, hamletboonespeedwaygroup: 2, ambrosiagroup: 2, lcgroup: 8 };
function itemPorItem(sec, get, dono0, achado, est) {
  const SG = window.DADOS.sg, f = {}, chaves = c => Object.keys(SG.um[c]?.[1] || {});
  const lista = (c, vale) => { const L = chaves(c).map(k => [k, vale(k)]); if (L.some(x => x[1] != null)) for (const [k, v] of L) f[c + ':' + k] = !!v; }; // família que o save não tem fica de fora
  for (const c of ['stunt-jumps', 'base-jumps', 'under-bridges', 'knife-flights']) lista(c, k => get('completionstate', num8(k), dono0));
  lista('hoops', k => get('hoopscored', k)); lista('gang-operations', k => get('ganglocationcleared', 0, num8(k))); lista('mini-golf', k => get('coursecompleted', 0, k));
  lista('race-challenges', k => { const v = get('highestmedal', num8(k)); return v == null ? v : v >= 4; });
  lista('pool', k => { const q = num8(k), v = [get('gameswon', q), get(0x68ea5b9f, q), get('tablecompleted', q)].filter(x => x != null); return v.length ? v.some(Boolean) : null; });
  for (const [ks] of SG.grupos) for (const k of ks) if (k.startsWith('meditations:')) { const v = get(0xa74bee3d, num8(k.slice(12))); if (v != null) f[k] = !!v; }
  for (const [g, n] of Object.entries(SERIES)) { const v = get('uniqueraceswon', g); if (v != null) f['race-groups:' + g] = v >= n; }
  for (const k of SG.grupos.flatMap(g => g[0])) if (k.startsWith('drone-routes:')) { const [v, r] = k.slice(13).split('/'), x = get('completionstate', r, v); if (x != null) f[k] = !!x; }
  for (const [r, t, m] of est) f[`shooting-ranges:${r}/${t}`] = m >= 4;
  // coletáveis
  for (const [h, v] of achado) f['c:' + id8(h)] = v; lista('doubloons', k => achado.get(joaat(k)));
  // assaltos: 0x80 é o lugar limpo por inteiro
  const fs = sec(DISC)?.[key('FlagState')], M = new Map(); for (const e of arr(fs)) M.set(nome8(e[key('Name')]), e[key('StateFlags')]); if (M.size) lista('robberies', k => !!(M.get(num8(k)) & 0x80));
  // academias: o cartão de sócio fica nos documentos da Lucia ou do Jason
  const inv = arr(sec(MOCHILA)?.[key('Inventories')]).slice(0, 2).map(i => new Set(arr(i?.['$0xfc8f2620']?.['$0xbe8e255c']).map(x => x >>> 0))); if (inv.some(x => x.size)) lista('gyms', k => inv.some(x => x.has(joaat('document_membership_gym_' + k))));
  // missões: feita quando está na lista de concluídas ou já tem medalha; não feita quando a medalha está zerada
  const feitas = new Set(arr(sec(FEITAS)?.['$0x7ed0c5af']).map(e => nome8(e['$0xea0ddfb4']))), T = {};
  if (feitas.size) for (const [h, t] of Object.entries(SG.miss)) { const q = parseInt(h, 16), m = get('highestmedal', 0, q); if (feitas.has(q) || m > 0) T[t] = true; else if (m != null) T[t] ??= false; }
  for (const t in T) f['m:' + t] = T[t];
  try { extras(sec, f, feitas); } catch (e) { if (window.__teste) throw e; }
  return f;
}
// O que o jogo só diz quando aconteceu (ausente não quer dizer "não feito"): encontros de rua, catálogo, tarefas e contêineres.
// Guarda tudo o que achar, mesmo sem ponto no mapa: assim uma ligação nova não precisa do arquivo de novo.
const RUAS = 0x749dffa7, CATALOGO = 0xdbf71c51, AMBIENTE = 0x86572177, OBJETOS = 0x5399d3f4;
function extras(sec, f, feitas) {
  const r = sec(RUAS), c = r?.[key('FamilyCooldowns')], g = r?.[key('FamilyEngagement')], N = new Map(), vence = arr(c?.[key('ExpireTimes')]);
  arr(c?.[key('FamilyNames')]).forEach((h, i) => { const q = N.get(h >>> 0) || [0, 0]; q[0]++; if (vence[i] >>> 0 === 0xffffffff) q[1]++; N.set(h >>> 0, q); });
  for (const [h, [n, z]] of N) if (n === z) f['ev!:' + id8(h)] = f['ev:' + id8(h)] = true; // não volta mais
  const entrou = arr(g?.[key('EngageCounts')]), acabou = arr(g?.[key('ExhaustCounts')]); arr(g?.[key('FamilyNames')]).forEach((h, i) => { if (entrou[i] && acabou[i]) f['ev:' + id8(h)] = true; }); // participou até o fim
  for (const t of arr(sec(CATALOGO)?.[key('DiscoverableMemoryData')])) if ([1, 3, 5].includes(t?.[key('DiscoverableType')])) for (const h of arr(t[key('NameHashes')])) f['v:' + id8(h)] = true; // animais, veículos e armas descobertos
  for (const h of feitas) f['ob:' + id8(h)] = true; for (const o of arr(sec(AMBIENTE)?.['$0xaf556d70'])) if (o?.['$0x53261866'] === 3) f['ob:' + id8(nome8(o['$0xe30a73b2']))] = true;
  // contêineres: a porta ou a tampa ficou aberta
  const o = sec(OBJETOS), caixas = arr(o?.[key('ContainerData')]), ossos = arr(o?.[key('BoneData')]), ABRE = new Set([0x442eaf97, 0x72a40c6d, 0x2454c1f5]);
  for (const e of arr(o?.[key('GuidData')])) { const q = caixas[e?.[key('ContainerIndex')]]; if (!q) continue; for (let i = e[key('BoneIndex')], n = 0; ossos[i] && n < 64; i = ossos[i]['$0xc79e0379'], n++) if (ABRE.has(nome8(ossos[i][key('BoneId')])) && ossos[i][key('Ratio')] > 0) { f['cx:' + id8(nome8(q[key('Layout')]))] = true; break; } }
}

function lerJSAV(b, pede) {
  const sec = secoes(b), st = sec(STATS);
  if (!st) throw erro('sem_stats', 'Não encontrei as estatísticas neste save. Use um save manual da história.');
  const base = arr(st[key(0x50983a95)]), qual = arr(st[key(0x592f1d24)]), dono = arr(st[key(0xe93457ea)]), val = new Map();
  for (const g of Object.values(st)) {
    if (!g || typeof g !== 'object' || !(key(0x92f37a48) in g)) continue;
    const a = arr(g[key(0x92f37a48)]), q = arr(g[key(0x4d20ff5b)]), o = arr(g[key(0x46be9d78)]), v = arr(g[key(0x450ce2f0)]);
    for (let i = 0; i < v.length; i++) val.set((base[a[i]] >>> 0) + ',' + (qual[q[i]] >>> 0) + ',' + (dono[o[i]] >>> 0), v[i]);
  }
  const get = (a, q, o = S) => val.get(hash(a) + ',' + hash(q) + ',' + hash(o)), pct = q => get('totalprogressmade', q);
  const out = { linhas: {}, total: pct(0) ?? null, familias: {}, estandes: null, itens: null };
  for (const [id, [b0, q0, o0, p0]] of Object.entries(LINHAS)) {
    let v = b0 ? get(b0, q0, o0) : undefined;
    if (v == null) { const p = pct(p0); if (p != null) v = id === 'story' ? Math.round(p * 10) / 10 : Math.round(p * pede[id] / 100); }
    if (v != null && isFinite(v)) out.linhas[id] = Number(v);
  }
  // itens achados, por família
  const col = sec(COLET), achado = new Map();
  if (col) for (const nome of ['UniqueCollectibles', 'InfiniteCollectibles']) {
    const t = col[key(nome)]; if (!t) continue;
    const k = arr(t[key('keys')]), f = arr(t[key('stateFlags')]);
    k.forEach((h, i) => achado.set(h >>> 0, achado.get(h >>> 0) || !!f[i]));
  }
  if (achado.size) {
    const fam = (cat, nomes) => { let n = 0, tot = 0; for (const s of nomes) { const h = joaat(s); if (achado.has(h)) { tot++; if (achado.get(h)) n++; } } if (tot) out.familias[cat] = [n, tot]; };
    const seq = (p, a, z) => Array.from({ length: z - a + 1 }, (_, i) => p + pad(a + i));
    fam('cocaine-flamingos', seq('pinkflamingoslocation', 1, 120).flatMap(s => ['a', 'b', 'c', 'd', 'e'].map(x => s + x)));
    fam('ahol-street-art', seq('streetartaholtrashloc', 1, 112));
    fam('doubloons', seq('golddoubloonlocation', 1, 99));
    fam('luxury-watches', ['blancgiroux', 'crowex', 'novak'].flatMap(x => seq('watch' + x, 1, 20)));
    fam('tattoo-magazines', seq('uniquelooktattoo', 1, 17));
    fam('style-magazines', ['makeup', 'hairstylefemale', 'hairstylemale'].flatMap(x => seq('uniquelook' + x, 1, 20)));
    fam('book-swaps', seq('collectiblelibrarybook', 1, 7));
  }
  const fl = out.familias['cocaine-flamingos'], p1 = pct(0x66d7b9dd), p2 = pct(0x69ed6abb); // um é flamingos, o outro playlists
  if (fl) out.linhas.flamingos = fl[0];
  if (fl && p1 != null && p2 != null) { const esp = Math.min(100, fl[0]); out.linhas.playlists = Math.round((Math.abs(p1 - esp) <= Math.abs(p2 - esp) ? p2 : p1) * 2 / 100); }
  let c = 0, ct = 0; for (let i = 0; i < 100; i++) { const v = get('hoopscored', 'basketballhoop' + i); if (v != null) { ct++; if (v) c++; } }
  if (ct) out.familias.basketball = [c, ct];
  const est = [], cru = [], N = [['beginner', 'iniciante'], ['intermediate', 'intermediário'], ['advanced', 'avançado'], ['master', 'mestre']];
  for (const [r, nome, g] of [
    ['griffin3pointrange', 'Griffin: 3-Point', 0], ['griffinhookrange', 'Griffin: Hook', 0], ['griffinlooprange', 'Griffin: Loop', 0], ['griffincompoundrange', 'Griffin: Compound', 1], ['griffinmazerange', 'Griffin: Maze', 1], ['griffinvillarange', 'Griffin: Villa', 1],
    ['rodgersalienrange', 'Rodgers: Alien', 2], ['rodgerscopsandrobbersrange', 'Rodgers: Cops & Robbers', 2], ['rodgershuntingrange', 'Rodgers: Hunting', 2], ['rodgersmarketrange', 'Rodgers: Market', 2], ['rodgerssaloonrange', 'Rodgers: Saloon', 2], ['rodgersundeadrange', 'Rodgers: Undead', 2]])
    for (const [k, pt] of g === 0 ? N.slice(0, 3) : g === 1 ? N.slice(1) : N) { const v = get('highestmedal', k, r); if (v != null) { est.push([nome, pt, v]); cru.push([r, k, v]); } }
  if (est.length) out.estandes = est;
  try { out.itens = itemPorItem(sec, get, dono[0] >>> 0 || S, achado, cru); } catch (e) { if (window.__teste) throw e; } // sem isto ainda valem os números
  if (!Object.keys(out.linhas).length) throw erro('sem_dados', 'O save abriu, mas não achei nenhum contador conhecido. Pode ser uma versão nova do jogo.');
  return out;
}

const inflar = async b => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
async function lerZip(b) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength); let e = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65600); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw erro('zip', 'Não consegui abrir este .zip.');
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const out = [];
  for (let i = 0; i < n && p + 46 <= b.length; i++) {
    const met = dv.getUint16(p + 10, true), tam = dv.getUint32(p + 20, true), real = dv.getUint32(p + 24, true), ln = dv.getUint16(p + 28, true), lx = dv.getUint16(p + 30, true), lc = dv.getUint16(p + 32, true), loc = dv.getUint32(p + 42, true);
    const nome = new TextDecoder().decode(b.subarray(p + 46, p + 46 + ln)); p += 46 + ln + lx + lc;
    if (nome.endsWith('/') || real < 64 || real > 64e6 || (met !== 0 && met !== 8)) continue;
    const ini = loc + 30 + dv.getUint16(loc + 26, true) + dv.getUint16(loc + 28, true), dados = b.subarray(ini, ini + tam);
    out.push([nome, met ? await inflar(dados) : dados]);
  }
  return out;
}
const magia = b => String.fromCharCode(...b.subarray(0, 4));

// buf: ArrayBuffer; pede: {requisito: quanto pede}. Devolve um item por slot legível: {nome, dados}
window.lerSave = async (buf, nome, pede) => {
  const b = new Uint8Array(buf), m = magia(b);
  if (m === 'JSAV') return [{ nome, dados: lerJSAV(b, pede) }];
  if (m === 'PK\x03\x04') {
    const slots = []; let ult = null;
    for (const [n, d] of await lerZip(b)) if (magia(d) === 'JSAV') try { slots.push({ nome: n, dados: lerJSAV(d, pede) }); } catch (e) { ult = e; }
    if (slots.length) return slots.sort((x, y) => (y.dados.total || 0) - (x.dados.total || 0));
    throw ult || erro('zip_sem_save', 'O .zip abriu, mas não tem um save descriptografado dentro. Exporte de novo já descriptografado.');
  }
  if (m === 'ASAV') throw erro('autosave', 'Este save ainda está fechado (é assim que ele sai do Xbox e do salvamento automático). No Save Garage, etapa Baixar, clique em “Tentar descriptografar de novo”, espere terminar e solte a pasta consoles aqui.');
  throw erro('criptografado', /^(SARC\d{4}|memory\.dat|sdimg_)/.test(String(nome).split('/').pop()) || b.length > 2e6 ? 'Este save ainda está fechado pelo PS5. No Save Garage, etapa Editar, clique nele e espere aparecer o nome da missão. Depois arraste a pasta consoles para cá.' : 'Este arquivo não é um save. Arraste para cá a pasta consoles, que fica dentro da pasta do Save Garage.');
};
}
