{
const $ = s => document.querySelector(s), D = window.DADOS, IC = window.ICONES;
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const ic = n => { const i = IC[n] || IC['location-dot']; return `<svg class="ic" viewBox="0 0 ${i[0]} ${i[1]}" aria-hidden="true">${i[2].split('|').map(d => `<path d="${d}"/>`).join('')}</svg>`; };
const selo = (k, cor, f, g = 'gl') => `<span class="${g} s-${f || 'o'}" style="--c:${cor}">${ic(k)}</span>`, seloCat = (c, g) => selo(c[2], c[3], c[4], g), seloP = (p, g) => selo(p.c.ic, p.c.cor, p.c.f, g); // o mesmo desenho do mapa, nas listas
const num = n => Math.round(n).toLocaleString('pt-BR'), semAc = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const app = $('#app'), telaP = matchMedia('(max-width:899px)'), celular = () => telaP.matches;
const linha = Object.fromEntries(D.linhas.map(l => [l.id, l]));

// ---------- o que fica salvo (guarda.js cuida de não perder nada)
const KEY = 'leonida100-v1', KPREF = 'leonida100-prefs';
let docs, pronto = false;
const pref = { cats: D.inicial, filtro: 'falta', reg: -1, spoil: false, tf: 'falta', ceu: 'noite', junta: true, lado: true, dir: null, modo: 'plat', comOk: true, segredo: true, rev: {}, vidro: 45, fechados: [], sub: 'agora', onde: '' };
let tinhaPref = false; try { const j = JSON.parse(localStorage.getItem(KPREF) || 'null'); if (j) { tinhaPref = true; Object.assign(pref, j); } } catch {}
const G = new window.Guarda(KEY, { mudou: () => chegou(), estado: e => dizSinc(e), resumo: () => ({ itens: pinos.filter(p => p.ok).length, trof: Object.values(tf).filter(Boolean).length, cem: Math.floor(total * 10) / 10 }) }); docs = G.docs; if (window.__teste) window.__G = G;
if (!['falta', 'plat', 'facil', 'top', 'seq'].includes(pref.filtro)) { pref.comOk = pref.filtro === 'todos'; pref.filtro = 'falta'; }
if (!pref.v3) { pref.v3 = 1; if (!Object.keys(docs).length) { pref.cats = D.predefinidos[0][1]; pref.filtro = 'plat'; } else pref.modo = ''; }
if (!pref.v22) { pref.v22 = 1; pref.comOk = true; } // o que já foi feito fica no mapa, apagado
const LEVA = ['onde', 'ceu', 'modo', 'filtro', 'comOk', 'junta', 'sub', 'cats', 'v22']; let prefT;
const salvaPref = () => { try { localStorage.setItem(KPREF, JSON.stringify(pref)); } catch {} clearTimeout(prefT); if (pronto) prefT = setTimeout(() => grava('cfg', { v: Object.fromEntries(LEVA.map(k => [k, pref[k]])) }), 1500); };
const mapaDe = id => docs[id]?.v || {};
const grava = (id, corpo) => G.grava(id, corpo);
const muda = (id, k, v) => { const m = { ...mapaDe(id) }; if (v == null || v === '') delete m[k]; else m[k] = v; grava(id, { v: m }); };
function chegou() { // mudança vinda da conta, de outra aba ou da segunda cópia
  if (!pinos.length) return; reaplica(); const a = atual; aplicaFiltro(); progresso();
  if (a) { atual = (a.meu ? meusPinos : porCat[a.cat] || []).find(p => p.id === a.id) || null; if (!document.activeElement?.closest?.('#ficha')) ficha(atual); }
  if (!document.activeElement?.closest?.('#painel input,#painel textarea,#filtros input')) redesenha();
}

const achados = {}; // categoria -> Set de ids
let apel = {}, gemeos = {}, tirados = {}; // repetidos juntados, mesma coisa em dois tipos, pontos retirados pelo dono
const setDe = c => achados[c] || (achados[c] = new Set((docs['f_' + c]?.ids || []).map(i => apel[c + '.' + i] || i)));
function marca(lista, sim) {
  const cs = new Set();
  for (const p of new Set(lista.flatMap(p => p.grupo || [p]))) { const s = setDe(p.cat); if (sim) s.add(p.id); else s.delete(p.id); p.ok = sim; cs.add(p.cat); }
  for (const c of cs) grava('f_' + c, { ids: [...setDe(c)] });
  progresso();
}

// ---------- pontos
let pinos = [], porCat = {}, visiveis = [], mapa, meusPinos = [], rota = null, trilha = null, perto = null; const R = window.ROTA;
const visto = new Set(pref.cats);
const misterio = t => !!t.seg || t.id === 'murais', AZUL = '<span class="selo seq">★</span>';
function montaPinos(linhas) {
  pinos = linhas.map(r => { const c = D.cats[r[0]]; return { cat: r[0], id: r[1], nome: r[2], x: r[3], y: r[4], lugar: r[5] || '', reg: r[6], nota: r[7] || '', foto: r[8] || '', c: { ic: c[2], cor: c[3], f: c[4] }, ok: false, d: '', f: '', pl: false, facil: false, sobra: false, ef: D.esforco?.[r[0]]?.[r[1]]?.[0] ?? 5 }; });
  porCat = {}; porId.clear(); for (const p of pinos) { (porCat[p.cat] ||= []).push(p); porId.set(p.cat + '.' + p.id, p); }
  for (const [k, l] of Object.entries(D.daoras || {})) for (const i of l) { const p = acha([k, i]); if (p) p.top = true; }
  for (const [a, b] of Object.entries(gemeos)) { const p = porId.get(a), q = porId.get(b); if (p && q) { p.pri = q; (q.grupo ||= [q]).push(p); p.grupo = q.grupo; if (p.top || q.top) p.top = q.top = true; } } // marcar um marca os dois
  for (const t of D.trilhas) if (misterio(t)) for (const k of [...t.passos.map(q => q.p && q.p.join('.')), ...Object.keys(t.tb || {})]) { const i = k ? k.indexOf('.') : 0, p = k && acha([k.slice(0, i), k.slice(i + 1)]); if (p) for (const q of p.grupo || [p]) q.seq = true; } // estrela azul: easter egg ou mistério com ordem
  reaplica();
}
const porId = new Map(), acha = a => porId.get(a[0] + '.' + a[1]) || porId.get(a[0] + '.' + apel[a[0] + '.' + a[1]]);
function montaTextos(l) { for (const [c, i, d, f, z, en] of l) { const p = acha([c, i]); if (p) { p.d = d || ''; p.f = f || ''; p.en = en || ''; if (z) p.zonas = z; p.b = null; } } malhaF = null; for (const r of D.regras) if (r.so) { r.ps?.forEach(p => { p.r = null; p.pl = p.facil = false; }); r.ps = null; } progresso(); preparaBusca(); if (atual && !atual.meu) ficha(atual); if (aba !== 'mapa' || listaCat) redesenha(); }
// Segredos: o cartão mostra só nome, lugar e foto até a pessoa tocar em revelar. O que já foi feito abre revelado.
const segredo = p => !p.meu && !!(p.top || p.cat === 'easter-eggs' || p.cat === 'messages-in-bottles' || trilhasDe(p).some(([t]) => t.seg));
const revelado = (k, ok) => ok || !pref.segredo || !!pref.rev?.[k], revela = k => { pref.rev = { ...pref.rev, [k]: 1 }; salvaPref(); };
const passoRev = (t, i) => !t.seg || revelado(t.id + '#' + i, passoOk(t, i)) || !!pref.rev?.[t.id + '#'], nomePasso = (t, i) => { const q = t.passos[i]; return passoRev(t, i) ? q.t : (q.p && acha(q.p)?.nome) || 'Parte ' + (i + 1); };
const bonusDe = (p, t) => (D.bonus || []).find(b => p && b.p?.includes(p.cat + '.' + p.id)) || (D.bonus || []).find(b => p && b.c?.includes(p.cat) || b.tr?.some(id => t ? t.id === id : trilhasDe(p).some(([x]) => x.id === id)));
const QUEM = { um: 'Bônus para um só', dois: 'Bônus para os dois', jason: 'Bônus só para o Jason', lucia: 'Bônus só para a Lucia' };
const linhaBonus = (b, tudo) => b ? `<p class="et on bonus">${ic('users')}<span><b>${QUEM[b.q]}.</b> ${esc(b.t)}${tudo ? ` <b>Rende:</b> ${esc(b.r)}.` : ''}</span></p>` : '';
// Bloco da sequência no cartão: vai para a parte 1, continua de onde parou e mostra onde fica cada parte
function blocoSeq(p, t, i, rev) {
  const n = t.passos.length, px = proxDe(t), f = feitosDe(t);
  return `<div class="seq"><p class="m">${misterio(t) ? AZUL + ' ' : ''}${rev || !t.seg ? `<b>${esc(t.nome)}.</b> ` : ''}Este ponto é a parte ${i + 1} de ${n}, em ordem.</p>
  <div class="acoes"><button class="bt p ${px > 0 ? '' : 'lg'}" data-tr="${t.id}" data-i="0">${ic('play')}${i ? 'Ir para a parte 1' : 'Começar daqui'}</button>${px > 0 ? `<button class="bt" data-tr="${t.id}" data-i="${px}">Continuar na ${px + 1}</button>` : ''}</div>
  <details class="mais-f onde"><summary>Onde fica cada parte${f ? ` (${f} de ${n} feitas)` : ''}<span class="seta">${ic('chevron-right')}</span></summary><div>${t.passos.map((q, j) => { const o = q.p && acha(q.p); return `<button class="li" data-tr="${t.id}" data-i="${j}"><span class="marca num" aria-checked="${passoOk(t, j)}">${passoOk(t, j) ? ic('check') : j + 1}</span><span><b>${esc(nomePasso(t, j))}</b><span class="m">${esc(o ? onde(o) : 'Sem lugar fixo')}${j === i && mesmo(q.p, [p.cat, p.id]) ? ' · este ponto' : ''}</span></span></button>`; }).join('')}</div></details></div>`;
}
const sobreDe = p => D.sobre[p.cat] || [];
const dentro = !!(window.claude || window.NUVEM); // NUVEM: o site próprio, com conta no Supabase.
const semConta = () => !!window.NUVEM?.ligado && !NUVEM.pessoa; // // dentro do Claude não entra imagem de outro site
const foto = p => p.f ? 'https://gta6.fbritoferreira.com/screenshots/' + encodeURIComponent(p.f) : p.foto ? `https://gta6help.com/images/map/places/${encodeURIComponent(p.foto)}.webp` : '';
// Fotos de um ponto: a do lugar exato (do pacote guardado no aparelho, ou do site de origem fora do Claude) e as em alta dos prédios ao lado, que já vêm com o mapa.
let alta = null; // fotos.json: nomes, ids e quais fotos ficam perto de cada ponto
const CEL = 12, bloco = n => window.EMBUTIDO ? `https://raw.githubusercontent.com/rolux/gtadb.org/main/map/photos/6/${encodeURIComponent(alta.id[n] + ',ig.jpg')}` : `fotos/${Math.floor(n / CEL)}.webp`;
// Ponto sem descrição: diz o marco com nome mais perto
let marcos = null;
function referencia(p) {
  if (!marcos) { const g = new Set(window.GENERICO); marcos = pinos.filter(q => (q.cat.startsWith('landmark') || q.cat === 'sights') && !g.has(q.nome) && /[A-ZÀ-Ú0-9]/.test(q.nome.slice(1))); }
  let m = null, d = 150; for (const q of marcos) { const e = Math.hypot(q.x - p.x, q.y - p.y); if (e < d && q !== p && q.nome !== p.nome && !p.grupo?.includes(q)) { d = e; m = q; } }
  return m ? `Referência: ${m.nome}, ${d < 12 ? 'bem ao lado' : `a ${Math.round(d)} m`}.` : '';
}
const temF = f => f && (!dentro || !!window.FOTOS?.nomes?.has(f)); // no Claude, só entra foto que está mesmo guardada no aparelho
let malhaF = null; // fotos do lugar exato dos pontos vizinhos, por quadrado de 45 m
function vizinhas(p, raio) {
  if (!malhaF) { malhaF = new Map(); for (const q of pinos) if (temF(q.f)) { const k = Math.floor(q.x / 45) + ',' + Math.floor(q.y / 45); malhaF.has(k) ? malhaF.get(k).push(q) : malhaF.set(k, [q]); } }
  const l = [], X = Math.floor(p.x / 45), Y = Math.floor(p.y / 45);
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of malhaF.get((X + i) + ',' + (Y + j)) || []) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (q !== p && q.f !== p.f && d <= raio) l.push([d, q]); }
  return l.sort((a, b) => a[0] - b[0]);
}
const exata = (f, leg) => dentro ? { f, leg } : { u: foto({ f }), leg };
function fotosDe(p) { // exata, em alta, dos vizinhos e, por último, a vista de cima, que existe para todo ponto
  const l = []; if (!p) return l;
  if (!p.meu) {
    if (temF(p.f)) l.push(exata(p.f, 'Lugar exato')); for (const f of alta?.x?.[p.cat + '.' + p.id] || []) if (temF(f)) l.push(exata(f, 'Lugar exato, outra foto'));
    if (p.foto && !dentro) l.push({ u: foto({ foto: p.foto }), leg: 'Lugar exato' });
    const v = alta?.p[p.cat]?.[p.id] || []; for (let i = 0; i < v.length; i += 2) l.push({ n: v[i], d: v[i + 1], leg: ((n, d) => !d ? n || p.nome : n ? `${d > 25 ? 'Perto' : 'Ao lado'}: ${n}, a ${d} m` : `Prédio a ${d} m daqui`)(alta.n[v[i]].replace(/^[\W_]+/, ''), v[i + 1]) }); // [foto, metros, foto, metros…]
  }
  const viz = vizinhas(p, l.length < 2 ? 45 : 20), ja = new Set(); for (const [d, q] of viz) { if (ja.size > 2) break; if (ja.has(q.nome)) continue; ja.add(q.nome); l.push({ ...exata(q.f, `${d > 25 ? 'Perto' : 'Ao lado'}: ${q.nome}, a ${Math.max(1, Math.round(d))} m`), d }); }
  const ex = l.filter(x => !x.d), re = l.filter(x => x.d).sort((a, b) => a.d - b.d); l.length = 0; l.push(...ex, ...re);
  const c = vistaCima(p); if (c) l[!l.length || l[0].d > 25 ? 'unshift' : 'push']({ c, p, leg: 'Visto de cima' }); return l; // sem foto do lugar, a vista de cima abre a fila
}
// Vista de cima: folhas de 2048 px (1 px = 1 m) com 160 m de sobra em cada lado; mostra 320 m em volta do ponto
function vistaCima(p) {
  if (window.EMBUTIDO || !alta?.c) return ''; const X = p.x + 16384, Y = 16384 - p.y, i = Math.floor(X / 1728), j = Math.floor(Y / 1728); if (!alta.c.includes(i + '-' + j)) return '';
  return `background-image:url(cima/${i}-${j}.webp);background-position:${((X - i * 1728) / 17.28).toFixed(3)}% ${((Y - j * 1728) / 17.28).toFixed(3)}%`;
}
const cena = (x, i, zoom) => x.c ? `<div class="cima" role="img" aria-label="${esc(x.p.nome)} visto de cima"><div class="bl" data-cm="${x.c}"${i ? '' : ` style="${x.c}"`}></div>${seloP(x.p, 'pt')}</div>` : x.n != null && !window.EMBUTIDO ? `<div class="bl" role="img" aria-label="${esc(x.leg)}" data-bl="${x.n}"${i ? '' : ` style="${fundoBl(x.n)}"`}></div>` : `<img ${x.f ? `data-f="${esc(x.f)}"` : x.n != null ? `src="${esc(bloco(x.n))}"` : `src="${esc(x.u)}"`} alt="${esc(x.leg)}" ${i ? 'loading="lazy"' : ''} onerror="this.closest('figure').classList.add('sem')">`;
const fundoBl = n => { const c = n % CEL; return `background-image:url(${bloco(n)});background-position:${(c % 4) * 100 / 3}% ${Math.floor(c / 4) * 50}%`; };
const galeria = (p, cls = '') => { const l = fotosDe(p); return l.length ? `<div class="capa gal ${cls}" data-gal="${esc(p.cat + '.' + p.id)}"><div class="tira" tabindex="0" aria-label="Fotos do lugar">${l.map((x, i) => `<figure data-i="${i}">${cena(x, i)}<figcaption>${esc(x.leg)}</figcaption></figure>`).join('')}</div>${l.length > 1 ? `<button class="g-s" data-g="-1" aria-label="Foto anterior" hidden>${ic('chevron-left')}</button><button class="g-s d" data-g="1" aria-label="Próxima foto">${ic('chevron-right')}</button><span class="g-n">1/${l.length}</span>` : ''}</div>` : ''; };
// Gira as fotos, carrega as próximas só quando precisa e abre em tela cheia
document.addEventListener('scroll', e => { const t = e.target; if (t.classList?.contains('tira')) giraGal(t); }, true);
function giraGal(t) { const g = t.closest('.gal'), n = t.children.length, i = Math.round(t.scrollLeft / t.clientWidth); t.querySelectorAll('.bl:not([style])').forEach(b => { if (Math.abs([...t.children].indexOf(b.closest('figure')) - i) < 2) b.style.cssText = b.dataset.cm || fundoBl(+b.dataset.bl); }); const s = g.querySelectorAll('.g-s'); if (s.length) { s[0].hidden = i <= 0; s[1].hidden = i >= n - 1; g.querySelector('.g-n').textContent = `${i + 1}/${n}`; } return i; }
document.addEventListener('click', e => {
  const g = e.target.closest('.gal'); if (!g) return; const t = g.querySelector('.tira'), b = e.target.closest('[data-g]'); if (b) { e.stopPropagation(); return t.scrollTo({ left: t.clientWidth * (Math.round(t.scrollLeft / t.clientWidth) + +b.dataset.g), behavior: 'smooth' }); }
  const x = e.target.closest('figure:not(.sem)'); if (x && !g.classList.contains('cheia')) { const [c, ...i] = g.dataset.gal.split('.'); telaCheia(atual?.meu && atual.cat + '.' + atual.id === g.dataset.gal ? atual : acha([c, i.join('.')]), +x.dataset.i); }
}, true);
document.addEventListener('pointerover', e => { const t = e.target.closest?.('.gal')?.querySelector('.tira'); if (t) giraGal(t); });
function telaCheia(p, i) {
  const v = $('#tela'); v.innerHTML = `${galeria(p, 'cheia')}<p>${esc(p.nome)}. Fotos em alta e vista de cima: <a href="https://map.gtadb.org" target="_blank" rel="noopener">GTADB.org</a> (CC BY 4.0).</p><button class="x" aria-label="Fechar foto">${ic('xmark')}</button>`; v.hidden = false; const t = v.querySelector('.tira'); t.scrollLeft = t.clientWidth * i; giraGal(t); t.focus();
  const fecha = () => { v.hidden = true; v.innerHTML = ''; }; v.querySelector('.x').onclick = fecha; v.onclick = e => { if (e.target === v) fecha(); }; v.onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); fecha(); } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); t.scrollBy({ left: t.clientWidth * (e.key === 'ArrowRight' ? 1 : -1), behavior: 'smooth' }); } };
}
// Miniatura das listas: só a do lugar exato, que é leve
const imgFoto = (p, cls = '', erro = 'this.parentNode.remove()') => { const u = p && foto(p); return !u ? '' : !dentro ? `<img class="${cls}" src="${esc(u)}" alt="Foto do lugar: ${esc(p.nome)}" loading="lazy" onerror="${erro}">` : temF(p.f) ? `<img class="${cls}" data-f="${esc(p.f)}" alt="Foto do lugar: ${esc(p.nome)}" onerror="${erro}">` : ''; };
const desenho = c => window.DESENHOS?.[c] || (c.startsWith('cards-') ? window.DESENHOS?.['cards-x'] : '');
function reaplica() { for (const c in porCat) { delete achados[c]; const s = setDe(c); for (const p of porCat[c]) p.ok = s.has(p.id); } for (const p of pinos) if (p.grupo && !p.ok && p.grupo.some(q => q.ok)) p.ok = true; const oc = mapaDe('ocultos'); for (const p of pinos) { const k = p.cat + '.' + p.id; p.fora = !!(oc[k] || tirados[k]); } meusPinos = (docs.meus?.lista || []).map(m => ({ ...m, cat: 'meu', meu: true, lugar: '', reg: -1, nota: '', foto: '', c: { ic: 'star', cor: m.cor || '#e8475a' }, ok: !!m.ok })); }
const cabe = p => !p.fora && (p.ok ? pref.comOk && (!['top', 'seq'].includes(pref.filtro) || p[pref.filtro]) : pref.filtro === 'plat' ? p.pl : pref.filtro === 'facil' ? p.facil : ['top', 'seq'].includes(pref.filtro) ? p[pref.filtro] : true);
function aplicaFiltro() {
  const r = pref.reg;
  const tem = c => visto.has(c), topos = ['top', 'seq'].includes(pref.filtro);
  visiveis = pinos.filter(p => (tem(p.cat) || topos && p[pref.filtro]) && (r < 0 || p.reg === r) && cabe(p) && !(p.pri && tem(p.pri.cat) && cabe(p.pri)));
  let m = meusPinos.filter(p => !p.ok || pref.comOk);
  if (perto) { const c = new Set(perto.c), v = p => !c.has(p) && longe(p) <= perto.r; if (perto.eggs) { const j = new Set(visiveis); for (const p of pinos) if (ehEgg(p) && !j.has(p) && !p.pri && !p.fora && (!p.ok || pref.comOk)) visiveis.push(p); } visiveis = [...perto.c, ...visiveis.filter(v)]; m = m.filter(v); }
  if (mapa) { mapa.juntar = pref.junta && !(topos && !perto && visiveis.length <= 90); mapa.pinos = rota ? [] : [...visiveis, ...m]; mapa.circ = perto && !rota ? perto.c.map(p => [p.x, p.y, perto.r]) : null; mapa.pede(); }
  dModo();
}

// ---------- o que conta para a platina, o que sobra e o que é mais fácil
const regraDe = {}, soma = (a, f) => a.reduce((x, y) => x + f(y), 0);
for (const r of D.regras) { r.nome ||= D.linhas.find(l => l.id === r.l).nome; for (const c of r.cats) regraDe[c] = r; }
const conjKenton = p => p.cat === 'kenton-relics' ? (p.nota.match(/conjunto (.*?)\./) || [])[1] : p.nome;
function marcaPlatina() {
  if (!pinos.length) return;
  for (const r of D.regras) {
    const ps = r.ps ||= r.cats.flatMap(c => porCat[c] || []).filter(p => (!r.so || r.so.test(p.nome + ' ' + p.d)) && !naoConta.has(p.cat + '.' + p.id)), l = r.l && linha[r.l];
    r.meta = r.alvo ? r.alvo : l ? l.pede : r.total || ps.length; r.jogo = l ? l.total : r.meta; r.tem = Math.min(r.meta, l ? Math.max(vl[r.l], r.modo === 'soma' ? soma(r.cats, c => contagem(c)[0]) : 0) : ps.filter(p => p.ok).length); r.pula = [];
    const livres = ps.filter(p => !p.ok && !p.fora), falta = Math.max(0, r.meta - r.tem); let rec = new Set();
    if (!falta) ; else if (r.modo === 'todos' || r.livre) rec = new Set(livres);
    else if (r.modo === 'soma') rec = new Set([...livres].sort((a, b) => a.ef - b.ef).slice(0, falta));
    else { // por conjunto ou título
      const g = new Map(); for (const p of ps) { const k = r.modo === 'cartas' ? p.cat : r.modo === 'kenton' ? conjKenton(p) : p.cat === 'reading' ? titulo(p.nome) : p.id; g.has(k) ? g.get(k).push(p) : g.set(k, [p]); }
      const l = []; for (const [k, v] of g) {
        if (r.modo === 'titulo') { if (v.some(p => p.ok) || !k || /^(livro de registro|expositor|revistas)/i.test(v[0].nome)) continue; const m = v.reduce((a, b) => a.ef <= b.ef ? a : b); l.push([m.ef, [m], k]); }
        else { const n = new Map(); for (const p of v) { const q = n.get(p.nome); if (!q || p.ok || (!q.ok && p.ef < q.ef)) n.set(p.nome, p); } const f = [...n.values()].filter(p => !p.ok); if (f.length) l.push([soma(f, p => p.ef + 1), f, k]); }
      }
      l.sort((a, b) => a[0] - b[0]); r.ordem = l.map(x => x[2]); l.slice(0, falta).forEach(x => x[1].forEach(p => rec.add(p))); if (r.modo !== 'titulo') r.pula = l.slice(falta).slice(-(r.jogo - r.meta)).map(x => x[2]);
    }
    const ef = [...rec].map(p => p.ef).sort((a, b) => a - b), corte = Math.min(1.3, ef[Math.floor(ef.length * .35)] ?? 0);
    for (const p of ps) { p.pl = rec.has(p); p.facil = p.pl && !r.livre && p.ef <= corte; p.sobra = !p.ok && !p.pl; p.r = r; }
  }
  for (const [n, a] of Object.entries(D.pontosTrofeu)) { const p = acha(a); if (p) { p.t = +n; if (!p.ok && !tf[n] && !fs[n]) p.pl = p.facil = true; else if (!p.r) p.pl = p.facil = false; } }
}
const fazDe = r => r.modo !== 'todos' && r.jogo > r.meta ? `pode pular ${num(r.jogo - r.meta)}` : 'não dá para pular nada';
function etiqueta(p) { // [selo, frase]
  const r = p.r, t = p.t && D.trofeus.find(x => x.n === p.t);
  if (t && !tf[p.t] && !fs[p.t]) return ['Platina', `Vale o troféu “${t.pt}”.`];
  if (!r) return D.ajuda[p.cat] ? ['Ajuda', D.ajuda[p.cat]] : ['col', 'seg', 'acro', 'ativ', 'cartas'].includes(D.cats[p.cat]?.[1]) ? ['Extra', 'A platina não pede este tipo.'] : null;
  const n = `${r.nome}: ${num(r.tem)} de ${num(r.meta)}${r.un ? ' ' + r.un : ''}`;
  if (p.ok) return ['Platina', n + '.']; if (r.tem >= r.meta) return ['Extra', `${n}. Meta batida, este pode ficar.`];
  if (p.pl) return ['Platina', `${n}. ${r.livre && r.jogo > r.meta ? `Qualquer um serve: ${fazDe(r)}.` : r.modo === 'todos' ? r.obs || 'Não dá para pular nenhum.' : r.modo === 'soma' ? `São ${num(r.jogo)} no jogo, ${fazDe(r)}. Este está entre os mais práticos.` : r.modo === 'titulo' ? 'Basta um exemplar de cada título; este é o mais prático dos que faltam.' : `Está num dos conjuntos mais práticos; ${fazDe(r)}.`}`];
  return ['Pode pular', r.modo === 'titulo' ? `${n}. Você já tem este título ou há um exemplar mais prático.` : r.so && !r.so.test(p.nome + ' ' + p.d) ? 'Este não entra na conta do troféu.' : `${n}, e há opções mais fáceis.`];
}
const porque = p => { const b = D.esforco?.[p.cat]?.[p.id]?.[1] || 0; return D.motivos.filter((_, i) => b >> i & 1).join(', '); };

// ---------- contas do progresso
const titulo = n => semAc(n).replace(/^(livro|revista)s?:? /, '').split(/[:#(]/)[0].replace(/[^a-z0-9]/g, '').slice(0, 12);
const base = n => n.split(' (')[0].trim();
const autoLinha = l => {
  if (l.auto === 'soma') return Math.min(soma(l.cats, c => contagem(c)[0]), l.total || Infinity);
  if (l.auto === 'missoes') return Math.floor(Object.keys(mapaDe('miss')).filter(k => /^m\d/.test(k)).length / 91 * 1000) / 10;
  if (l.auto === 'titulos') return Math.min(l.total, contagem('reading')[0] + contagem('book-swaps')[0]);
  if (l.auto === 'cartas') return D.cartas.filter(conjuntoOk).length;
  if (l.auto === 'conjuntos') { const g = {}; for (const p of porCat['kenton-relics'] || []) { const k = (p.nota.match(/conjunto (.*?)\./) || [])[1]; if (k) (g[k] ||= []).push(p.ok); } return Object.values(g).filter(a => a.every(Boolean)).length; }
  return 0;
};
const conjuntoOk = c => { const t = {}; for (const p of porCat[c] || []) t[p.nome] = t[p.nome] || p.ok; const v = Object.values(t); return v.length > 0 && v.every(Boolean); };
// tf: troféus que a pessoa confirmou. fs: o save ou os prints dizem que já foi, falta ela confirmar. cumpre: o pedido do troféu já está feito
let vl = {}, tf = {}, fs = {}, cumpre = {}, total = 0, conts = {}; const pct1 = () => (total >= 100 ? 100 : Math.min(99.9, Math.round(total * 10) / 10)).toLocaleString('pt-BR');
const tramaOk = q => { const t = D.tramas.find(x => x[0] === q), m = mapaDe('miss'); return t[5].every((_, i) => m[q + i]); };
function progTrofeu(t) { // -> [valor, alvo]
  if (t.l) return [vl[t.l], t.alvo];
  if (t.conta) return [mapaDe('cont')['x_' + t.conta] || 0, t.alvo];
  if (t.m) return [mapaDe('miss')[t.m] ? 1 : 0, 1];
  if (t.q) { const q = D.tramas.find(x => x[0] === t.q), m = mapaDe('miss'); return [q[5].filter((_, i) => m[t.q + i]).length, q[5].length]; }
  if (t.tramas) return [D.tramas.filter(x => x[3] && tramaOk(x[0])).length, t.tramas];
  if (t.cem) return [Math.floor(total), 100];
  if (t.platina) return [D.trofeus.filter(x => !x.platina && tf[x.n]).length, 54];
  return [0, 1];
}
function progresso() {
  const man = mapaDe('cont'), ok = mapaDe('trof');
  total = 0; vl = {}; conts = {};
  for (const l of D.linhas) { vl[l.id] = Math.max(Number(man[l.id]) || 0, autoLinha(l)); total += l.peso * Math.min(1, vl[l.id] / l.pede); }
  if (total > 99.95 && D.linhas.some(l => vl[l.id] < l.pede)) total = 99.9;
  tf = {}; fs = {}; cumpre = {}; for (const t of [...D.trofeus].sort((a, b) => !!a.platina - !!b.platina)) { const [v, a] = progTrofeu(t), o = ok[t.n], c = cumpre[t.n] = v >= a; tf[t.n] = o === 1 || !!t.platina && c && o !== 0; fs[t.n] = !tf[t.n] && !t.platina && o !== 0 && (o === 2 || c); }
  $('#e-cem').textContent = total >= 10 ? Math.floor(total) : (Math.floor(total * 10) / 10).toLocaleString('pt-BR');
  $('#e-trof').textContent = Object.values(tf).filter(Boolean).length; $('.topo').style.setProperty('--pn', total / 100);
  marcaPlatina(); aplicaFiltro();
}

// ---------- avisos
window.avisoMapa = (...a) => aviso(...a);
let avT; function aviso(txt, bot, fn) {
  const a = $('#aviso'); a.innerHTML = `<span>${esc(txt)}</span>${bot ? `<button>${esc(bot)}</button>` : '<i></i>'}`; a.hidden = false; clearTimeout(avT); avT = setTimeout(() => a.hidden = true, 5200);
  if (bot) a.querySelector('button').onclick = () => { a.hidden = true; fn(); };
}

// ---------- abas
const ABAS = [['mapa', 'Mapa', 'map'], ['agora', 'Platina', 'trophy'], ['dados', 'Conectar', 'plug']], SUBS = [['agora', 'Agora'], ['platina', 'Troféus'], ['cem', '100%'], ['missoes', 'Missões']], TELAS = ['agora', 'platina', 'cem', 'missoes', 'dados'], ehSub = k => SUBS.some(a => a[0] === k);
let aba = 'mapa', listaCat = null;
$('#abas').innerHTML = ABAS.map(([k, n, i]) => `<button role="tab" id="aba-${k}" data-aba="${k}" aria-controls="p-${k}">${ic(i)}<span>${n}</span></button>`).join('');
$('#abas').onclick = e => { const b = e.target.closest('button'); if (!b) return; trofSel = null; if (b.dataset.aba === 'mapa') { folha(false); listaCat = null; } abre(b.dataset.aba === 'agora' ? (ehSub(aba) ? 'agora' : pref.sub) : b.dataset.aba); };
$('#t-trof').insertAdjacentHTML('afterbegin', ic('trophy')); $('#t-trof').onclick = () => abre('platina'); $('#e-cem').closest('.conta').onclick = () => abre('cem');
$('#subs').innerHTML = [...SUBS, ['dados', 'Conectar']].map(([k, n]) => `<button role="tab" id="sub-${k}" data-sub="${k}" aria-controls="p-${k}">${n}</button>`).join('');
$('#subs').onclick = e => { const b = e.target.closest('button'); if (b) { trofSel = null; abre(b.dataset.sub); } };
function abre(k, quieto) {
  if (k === 'mapa' && !celular()) { if (aba === 'mapa') abre(TELAS.includes(pref.sub) ? pref.sub : 'agora', true); return dMapa(); }
  aba = k; app.dataset.aba = k; if (k !== 'mapa') { folha(false); if (!quieto && !celular()) lados({ dir: true }); } bordas();
  for (const n of TELAS) { $('#p-' + n).hidden = n !== k; $('#sub-' + n).setAttribute('aria-selected', n === k); } for (const [n] of ABAS) $('#aba-' + n).setAttribute('aria-selected', n === k || n === 'agora' && ehSub(k));
  app.classList.toggle('com-subs', ehSub(k)); if (ehSub(k)) { pref.sub = k; salvaPref(); }
  if (k !== 'mapa') TELA[k](); if (k === 'mapa' || !celular() && !$('#p-mapa').firstChild) dMapa(); $('#painel').scrollTop = 0; try { if (celular() ? location.hash !== '#' + k && k !== 'mapa' || location.hash : false) history.replaceState(null, '', '#' + k); } catch {}
}
function folha(s) { if (s) app.dataset.sheet = 1; else delete app.dataset.sheet; $('#b-camadas').innerHTML = ic(s ? 'xmark' : 'layer-group'); $('#b-camadas').setAttribute('aria-label', s ? 'Fechar filtros' : 'Filtros do mapa'); bordas(); }
const TELA = { agora: () => dAgora(), platina: () => dPlatina(), cem: () => dCem(), missoes: () => dMissoes(), dados: () => dDados() };
const desenha = () => { if (aba === 'mapa' || !celular()) listaCat || !$('#p-mapa .grupos') ? dMapa() : contas(); if (aba !== 'mapa') TELA[aba](); };
const irMapa = () => { folha(false); if (celular() && aba !== 'mapa') abre('mapa'); };
const vidro = () => { document.documentElement.style.setProperty('--tr', (pref.vidro ?? 45) + '%'); pref.vidro === 0 ? app.dataset.solido = 1 : delete app.dataset.solido; bordas(); }; // em 0 o mapa volta a ocupar só o meio, que é o mais leve
function lados(v) { // painéis do PC: esquerda (filtros) e direita (progresso)
  Object.assign(pref, v); salvaPref(); const e = pref.lado, d = pref.dir ?? innerWidth >= 1500; e ? delete app.dataset.fechado : app.dataset.fechado = 1; d ? app.dataset.dir = 1 : delete app.dataset.dir;
  const b = $('#b-lado'), c = $('#b-dir'); b.innerHTML = ic(e ? 'chevron-left' : 'chevron-right'); b.setAttribute('aria-label', e ? 'Recolher filtros' : 'Abrir filtros'); c.innerHTML = d ? ic('chevron-right') : `${ic('trophy')}<span>Progresso</span>`; c.setAttribute('aria-label', d ? 'Recolher progresso' : 'Abrir progresso'); bordas(); if (mapa?.on.tamanho) mapa.on.tamanho();
}
const bordas = () => { if (mapa) mapa.bordas(celular() || 'solido' in app.dataset || !pref.lado ? 0 : $('#lado').offsetWidth, celular() || 'solido' in app.dataset || !('dir' in app.dataset) ? 0 : $('#dir').offsetWidth); const nu = celular() && (aba !== 'mapa' || 'sheet' in app.dataset); if (mapa && mapa.nu !== nu) { mapa.nu = nu; mapa.pede(); } }; // nu: painel cobrindo o mapa todo no celular

// ---------- busca
const busca = p => p.b ||= semAc(p.nome + ' ' + (p.en || '') + ' ' + p.lugar + ' ' + p.lugar.split(', ').map(x => window.LUGAR_EN?.[x] || '').join(' ') + ' ' + (D.cats[p.cat]?.[0] || 'meu ponto') + ' ' + p.nota + ' ' + (p.d || ''));
function preparaBusca() { let i = 0; const L = pinos, f = t => { for (let n = 0; i < L.length && (n++ < 150 || t.timeRemaining() > 4); ) busca(L[i++]); if (i < L.length) folga(f); }; folga(f); } // nas folgas, para a primeira busca já sair na hora
const folga = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 3000 }) : f => setTimeout(() => f({ timeRemaining: () => 3 }), 40);
// Easter eggs e segredos: palavras parecidas, para achar mesmo sem saber o nome certo
const EG = new Set(['easter-eggs', 'kirk-effigies', 'messages-in-bottles', 'murals', 'rare-animals']), ehEgg = p => p.top || EG.has(p.cat);
const PARECE = [ // [o que a pessoa digita, o que procurar nos segredos]
  ['ovni ovnis ufo ufos alien aliens et extraterrestre alienigena nave disco abducao', 'ovni extraterrestre alien alienigena nave_espacial abducao abduzid'], ['pe_grande pe-grande bigfoot yeti skunk skunk_ape', 'skunk_ape pe_grande'],
  ['fantasma fantasmas ghost assombracao assombrado paranormal espirito', 'fantasma assombrad paranormal ghost possuida'], ['assassino serial_killer assassinato', 'assassino_em_serie sala_de_matanca dexter'], ['demonio diabo sata satanas inferno seita ritual macabro', 'satan inferno seita ritual pentagrama'],
  ['tommy vercetti tommy_vercetti portal vice_city_antiga 2002', 'tommy_vercetti portal_de_vice_city subestacao_lpl tony_montana'], ['red_dead rdr rdr2 arthur', 'red_dead arthur_morgan undead_nightmare braithwaite'], ['gta_antigo gta_v gta_5 gta_iv gta_4 san_andreas referencia referencias', 'tommy_vercetti michael_de_santa grove_street platypus san_andreas gta_iv gta_v gta_iii universo_3d'],
  ['cao caes dog dogs cachorro cachorros', 'cachorro cool_dog dog_town chihuahua'], ['gatos cat cats gato', 'gato gatos'], ['monstro monstros criatura criaturas bicho', 'leviathan kraken caranguejo_gigante mutante monstro skunk_ape'], ['filme filmes serie series cinema', 'dexter breaking_bad scarface jurassic caca-fantasmas ghostbusters easter_egg_de_saw sexta-feira_13 the_office tartarugas_ninja'],
  ['terror susto sustos assustador medo horror', 'assombrad possuida perseguidor vila_dos_manequins easter_egg_de_saw fantasma sala_de_tortura'], ['bunker bunkers codigo codigos', 'bunker codigo_da_porta codigo_do'], ['vida saude folego estamina', 'saude_maxima vida_maxima fonte_da_juventude'], ['musica musicas piano som', 'piano sintetizador demos_do_teclado estrada_musical'], ['arma armas_secretas arma_secreta', 'little_friend crabshack faca_amaldicoada'],
].map(l => l.map(t => t.split(' ').map(w => w.replace(/_/g, ' '))));
const TIPO_EGG = /^(easter|ester|eastereggs?|estereggs?|eggs?|egos?|segredos?|secretos?|misterios?|imperdive(l|is)|daoras?)$/;
const quase = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, e = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; } } return e + (a.length - i) + (b.length - j) <= 1; };
function procura(txt) { // -> { pts, eggs, q }
  const q = semAc(txt.trim()).replace(/\s+/g, ' '), pal = q.split(' ').filter(Boolean), resto = pal.filter(w => !TIPO_EGG.test(w)).map(w => w.length > 4 ? w.replace(/s$/, '') : w), eggs = resto.length < pal.length, qr = resto.join(' ');
  const base = [...(eggs ? [] : meusPinos), ...pinos].filter(p => !p.pri && !p.fora && (!eggs || ehEgg(p))); base.forEach(busca);
  if (!qr) return { pts: eggs ? [...base].sort((a, b) => !!b.top - !!a.top) : [], eggs, q };
  const fim = /\s$/.test(txt), casa = p => resto.every((w, i) => w.length > 3 ? p.b.includes(w) : (p.b2 ||= ' ' + p.b.replace(/[^a-z0-9]+/g, ' ') + ' ').includes(' ' + w + (w.length > 1 && i === resto.length - 1 && !fim ? '' : ' '))); let c = base.filter(casa), via = '';
  const alvo = PARECE.filter(g => g[0].includes(qr) || g[0].includes(qr + 's')).flatMap(g => g[1]), ja = new Set(c), mais = alvo.length ? base.filter(p => ehEgg(p) && !ja.has(p) && alvo.some(w => (' ' + p.b).includes(' ' + w))).sort((a, b) => !!b.top - !!a.top) : []; // segredos do mesmo assunto
  if (!c.length && !mais.length && pal.length) { c = base.filter(p => { const t = p.bw ||= p.b.split(/[^a-z0-9]+/); return resto.every(w => w.length > 3 ? t.some(x => quase(w, x) || x.length > w.length && quase(w, x.slice(0, w.length))) : p.b.includes(w)); }); via = 'quase'; }
  const peso = p => (semAc(p.nome).startsWith(qr) ? 0 : semAc(p.nome).includes(qr) ? 1 : 2) + (p.cat.startsWith('landmark') ? 1.5 : 0) + (ehEgg(p) ? -.4 : visto.has(p.cat) ? 0 : .3) - (p.top ? .2 : 0);
  const w = new Map(c.map(p => [p, peso(p)])); c.sort((a, b) => w.get(a) - w.get(b)); return { pts: c, mais, eggs, q, qr, via };
}
function caixaBusca(el, id) {
  el.innerHTML = `${ic('magnifying-glass')}<input id="${id}" type="search" placeholder="Buscar item, lugar ou easter egg" autocomplete="off" aria-label="Buscar no mapa"><div id="achados" hidden></div>`;
  const inp = el.querySelector('input'), cx = el.querySelector('#achados'); let res = [], so = '', cand = [];
  cx.removeAttribute('id'); cx.id = id + '-r'; cx.className = 'achados';
  const roda = () => {
    const q = semAc(inp.value.trim()); if (q.length < 2) { cx.hidden = true; so = ''; return; }
    const pal = q.split(/\s+/), raiz = pal.map(w => w.length > 4 ? w.replace(/s$/, '') : w), pr = procura(inp.value); res = [];
    if (!so && !pr.eggs) for (const [k, c] of Object.entries(D.cats)) if (raiz.every(w => semAc(c[0]).includes(w))) res.push({ tipo: 'cat', k });
    if (!so && pr.eggs && !pr.qr) res.push({ tipo: 'cat', k: 'easter-eggs' });
    if (!so && !pr.eggs) for (const l of window.LUGARES) if (res.length < 12 && pal.every(w => semAc(l[0]).includes(w))) res.push({ tipo: 'lugar', l });
    cand = pr.pts.length ? pr.pts : pr.mais || []; let rel = pr.pts.length && !so ? (pr.mais || []).slice(0, 12) : []; const nc = {}; for (const p of cand) if (!p.meu) nc[p.cat] = (nc[p.cat] || 0) + 1;
    if (so && !nc[so]) { so = ''; return roda(); }
    const tipos = Object.keys(nc).sort((a, b) => (b === 'easter-eggs') - (a === 'easter-eggs') || a.startsWith('landmark') - b.startsWith('landmark') || nc[b] - nc[a]).slice(0, 7); if (so) cand = cand.filter(p => p.cat === so);
    res.push(...cand.slice(0, 40).map(p => ({ tipo: 'p', p }))); const n = Math.min(cand.length, 60);
    cx.innerHTML = res.length ? (pr.via && cand.length ? '<p class="bt-t">Parecidos com o que você digitou</p>' : '') + (tipos.length > 1 ? `<div class="rola filtro-b" role="group" aria-label="Filtrar por tipo"><button class="chip" data-so="" aria-pressed="${!so}">Tudo</button>${tipos.map(k => `<button class="chip" data-so="${k}" aria-pressed="${so === k}">${esc(D.cats[k][0].replace(' e mistérios', ''))} <span>${num(nc[k])}</span></button>`).join('')}</div>` : '') + (n ? `<button class="ver-perto" data-perto="1">${ic('location-dot')}<span><b>${n === 1 ? 'Ver no mapa o que tem perto' : cand.length > 60 ? 'Ver os 60 primeiros e o que tem perto' : `Ver os ${num(n)} e o que tem perto`}</b></span></button>` : '') + res.map((r, i) => r.tipo === 'cat' ? `<button data-i="${i}">${seloCat(D.cats[r.k], 'pt')}<span><b>${esc(D.cats[r.k][0])}</b><span class="m">Mostrar os ${num((porCat[r.k] || []).length)} pontos</span></span></button>` : r.tipo === 'lugar' ? `<button data-i="${i}">${selo('location-dot', '#93dcff', 'f', 'pt')}<span><b>${esc(r.l[0])}</b><span class="m">Lugar</span></span></button>` : linhaPino(r.p, `data-i="${i}"`, 1)).join('') + (rel.length ? '<p class="bt-t">Do mesmo assunto</p>' + rel.map(p => linhaPino(p, `data-i="${res.push({ tipo: 'p', p }) - 1}"`, 1)).join('') : '') : '<p class="m" style="padding:12px">Nada com esse nome. Tente outra palavra ou o nome do lugar.</p>';
    cx.hidden = false;
  };
  let esp; inp.oninput = () => { clearTimeout(esp); esp = setTimeout(roda, 110); }; inp.onfocus = roda;
  cx.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('so' in b.dataset) { e.stopPropagation(); so = b.dataset.so; const x = b.parentNode.scrollLeft; roda(); cx.querySelector('.filtro-b').scrollLeft = x; return; }
    cx.hidden = true; inp.blur(); if (b.dataset.perto) return abrePerto(cand.slice(0, 60), inp.value.trim()); const r = res[b.dataset.i]; if (perto || rota) { fechaRota(); fechaPerto(); } if (r.tipo === 'cat') { visto.add(r.k); salvaCats(); irMapa(); mapa.tudo(); listaCat = null; if (aba === 'mapa' || !celular()) dMapa(); } else if (r.tipo === 'lugar') { irMapa(); mapa.vai(r.l[1], r.l[2], .35); } else foca(r.p); };
  document.addEventListener('pointerdown', e => { if (!el.contains(e.target)) cx.hidden = true; });
  inp.onkeydown = e => { if (e.key === 'Escape') { cx.hidden = true; inp.blur(); } if (e.key === 'Enter' && res.length) cx.querySelector('[data-i]')?.click(); };
}
const onde = p => [p.lugar, D.regioes[p.reg]].filter(Boolean).join(', ');
const linhaPino = (p, at, tipo) => `<button class="li" ${at}>${seloP(p, 'pt')}<span><b>${esc(p.nome)}</b>${p.seq ? ' ' + AZUL : ''}${p.top ? ' <span class="selo top">★</span>' : ''}<span class="m">${tipo && !p.meu ? esc(D.cats[p.cat][0]) + ' · ' : ''}${esc(onde(p) || 'Meu ponto')}</span></span>${p.ok ? `<span style="color:var(--ok)">${ic('check')}</span>` : ''}</button>`;
const centra = (p, s) => mapa.leva(p.x, p.y - (celular() ? mapa.H * .24 / s : -mapa.H * .18 / s), s); // no celular a ficha cobre a parte de baixo
function foca(p) { irMapa(); centra(p, Math.max(mapa.s, .45)); ficha(p); }

// ---------- painel do mapa
const salvaCats = () => { pref.cats = [...visto]; salvaPref(); aplicaFiltro(); if (perto && !rota) dRota(); };
// Atalhos: o que a pessoa quer ver, num toque
const MODOS = [['plat', 'Platina', 'trophy', 0, 'plat'], ['facil', 'Mais fáceis', 'star', 0, 'facil'], ['eggs', 'Easter eggs', 'ghost', 2, 'falta'], ['eventos', 'Eventos', 'bolt', 3, 'falta'], ['colec', 'Colecionáveis', 'gem', 1, 'falta'], ['grana', 'Dinheiro', 'vault', 4, 'falta']];
const usaModo = k => { const m = MODOS.find(x => x[0] === k); pref.modo = k; pref.filtro = m[4]; visto.clear(); D.predefinidos[m[3]][1].forEach(c => visto.add(c)); salvaCats(); };
const livre = () => { pref.modo = ''; if (pref.filtro !== 'falta') pref.filtro = 'falta'; };
function dModo() { const b = $('#modo'), m = MODOS.find(x => x[0] === pref.modo); if (b) b.innerHTML = `${ic(m ? m[2] : 'layer-group')}<b>${m ? m[1] : visto.size === 1 ? esc(D.cats[[...visto][0]][0]) : visto.size + ' tipos'}</b><span>${num(visiveis.length)}</span>`; }
// Uma linha por tipo: tocar no nome liga ou desliga, tocar no número abre a lista. Em rosa, quanto falta para a platina
// Quantos deste tipo a pessoa já tem. Repetidos (a mesma revista, carta ou relógio em outro lugar) contam uma vez, como no jogo
const NO_JOGO = { 'luxury-watches': 34, reading: 27 }, chaveDe = {}, naoConta = new Set(D.sg.fora);
for (const [c, m] of Object.entries(D.sg.col)) for (const [h, l] of Object.entries(m)) for (const i of l.split(' ')) chaveDe[c + '.' + i] = h;
function contagem(k) {
  if (conts[k]) return conts[k]; const a = porCat[k] || [], u = D.sg.col[k]; let t = 0, n = 0;
  if (u) { const m = new Map(); for (const p of a) { if (p.fora && !p.ok || naoConta.has(k + '.' + p.id)) continue; const h = p.chv ||= chaveDe[k + '.' + p.id] || p.id; if (p.ok || !m.has(h)) m.set(h, p.ok); } for (const v of m.values()) if (v) t++; n = NO_JOGO[k] || m.size; }
  else for (const p of a) if ((!p.fora || p.ok) && !(k === 'pawn-shops' && naoConta.has(k + '.' + p.id))) { n++; if (p.ok) t++; }
  return conts[k] = [Math.min(t, n), n];
}
// Meta só deste tipo: o número da platina. Meta dividida entre vários tipos (cartas, acrobacias): cada linha mostra o seu, e a soma fica em cima do grupo
const juntas = r => r.cats.length > 1;
const contaCat = k => { const r = regraDe[k], [t, n] = contagem(k); return r && r.tem >= r.meta || n && t >= n ? ic('check') : r && !juntas(r) ? num(r.tem) + '/' + num(r.meta) : r || t ? num(t) + '/' + num(n) : num(n); };
function metaGrupo(g) {
  return D.regras.filter(r => juntas(r) && r.cats.every(c => D.cats[c]?.[1] === g)).map(r => { if (r.l !== 'cards') return `${esc(r.nome)}: <b>${num(r.tem)} de ${num(r.meta)}</b>`; const c = r.cats.map(contagem); return `Conjuntos completos: <b>${num(r.tem)} de ${num(r.meta)}</b>. Você tem <b>${num(soma(c, x => x[0]))}</b> das ${num(soma(c, x => x[1]))} cartas`; }).join(' · ');
}
const linhaCat = k => { const c = D.cats[k], r = regraDe[k]; return `<div class="cat"><button class="liga" data-c="${k}" aria-pressed="${visto.has(k)}">${seloCat(c)}<b>${esc(c[0])}</b></button><button class="abre${r ? ' pla' : ''}" data-l="${k}" title="${r ? 'Conta para a platina. Abrir a lista' : 'Abrir a lista'}" aria-label="Lista de ${esc(c[0])}, ${(([t, n]) => `${num(t)} de ${num(n)}`)(r && !juntas(r) ? [r.tem, r.meta] : contagem(k))}">${contaCat(k)}</button></div>`; };
const catsDe = g => Object.keys(D.cats).filter(k => D.cats[k][1] === g), algum = g => catsDe(g).some(k => visto.has(k));
const corpoGrupo = g => `<p class="metag" data-meta="${g}">${metaGrupo(g)}</p><div class="cats">${catsDe(g).map(linhaCat).join('')}</div>`;
const olhoGrupo = (g, n) => `<button class="olho" data-g-${algum(g) ? 'off' : 'on'}="${g}" aria-label="${algum(g) ? 'Esconder' : 'Mostrar'} ${esc(n)}">${ic(algum(g) ? 'eye' : 'eye-slash')}</button>`;
// Atualiza só o que mudou na lista de tipos, sem refazer tudo
function contas() {
  const el = $('#p-mapa'); el.querySelectorAll('[data-c]').forEach(b => { const v = String(visto.has(b.dataset.c)); if (b.getAttribute('aria-pressed') !== v) b.setAttribute('aria-pressed', v); }); el.querySelectorAll('.abre').forEach(b => { const n = contaCat(b.dataset.l); if (b.dataset.v !== n) { b.dataset.v = n; b.innerHTML = n; } }); el.querySelectorAll('[data-meta]').forEach(b => { const n = metaGrupo(b.dataset.meta); if (b.dataset.v !== n) { b.dataset.v = n; b.innerHTML = n; } });
  el.querySelectorAll('[data-modo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.modo === pref.modo)); $('#com-ok')?.setAttribute('aria-checked', pref.comOk); for (const k of ['top', 'seq']) if ($('#so-' + k)) { $('#so-' + k).hidden = pref.modo !== 'eggs'; $('#so-' + k).setAttribute('aria-checked', pref.filtro === k); }
  el.querySelectorAll('.grupo[data-g]').forEach(d => { const o = d.querySelector('.olho'), g = d.dataset.g; if (o && ('gOff' in o.dataset) !== algum(g)) o.outerHTML = olhoGrupo(g, D.grupos.find(x => x[0] === g)[1]); });
}
function dMapa() {
  const el = $('#p-mapa'); if (listaCat) return dLista(el);
  const abertos = { has: g => g === 'mais' ? pref.mais : !pref.fechados.includes(g) };
  const sel = docs.presets?.lista || [], escondidos = Object.keys(mapaDe('ocultos')).length;
  el.innerHTML = `<div class="busca" id="busca-d"></div>
  <div class="todos"><button data-todos="1">Mostrar tudo</button><button data-todos="0">Esconder tudo</button></div>
  <div class="modos" role="group" aria-label="O que mostrar no mapa">${MODOS.map(([k, n, i]) => `<button data-modo="${k}" aria-pressed="${pref.modo === k}">${ic(i)}${n}</button>`).join('')}</div>
  <button id="so-top" role="switch" class="troca" aria-checked="${pref.filtro === 'top'}" ${pref.modo === 'eggs' ? '' : 'hidden'}><span>Só os imperdíveis <span class="selo top">★</span></span><i></i></button>
  <button id="so-seq" role="switch" class="troca" aria-checked="${pref.filtro === 'seq'}" ${pref.modo === 'eggs' ? '' : 'hidden'}><span>Só os que têm sequência ${AZUL}</span><i></i></button>
  <button id="com-ok" role="switch" class="troca" aria-checked="${pref.comOk}"><span>Mostrar os que já peguei</span><i></i></button>
  <div class="grupos">${D.grupos.map(([g, n]) => `<details class="grupo" data-g="${g}" ${abertos.has(g) ? 'open' : ''}><summary><span>${esc(n)}</span>${olhoGrupo(g, n)}<span class="seta">${ic('chevron-right')}</span></summary><div class="corpo">${abertos.has(g) ? corpoGrupo(g) : ''}</div></details>`).join('')}
  <details class="grupo" data-g="mais" ${abertos.has('mais') ? 'open' : ''}><summary><span>Mais opções</span><span class="seta">${ic('chevron-right')}</span></summary><div class="corpo" style="display:grid;gap:12px">
    <div class="leg"><span><i class="l1"></i>falta para a platina</span><span><i class="l2"></i>pode pular</span><span><i class="l3">★</i>fácil</span><span><i class="l3 v">★</i>imperdível</span><span><i class="l3 a">★</i>tem sequência</span></div>
    <button class="troca" id="c-ceu" role="switch" aria-checked="${pref.ceu === 'noite'}"><span>Mapa escuro</span><i></i></button>
    <select id="reg" aria-label="Região"><option value="-1">Leonida toda</option>${D.regioes.map((r, i) => `<option value="${i}" ${pref.reg === i ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select>
    <label class="desliza"><span>Transparência dos menus</span><input type="range" id="c-vid" min="0" max="70" step="5" value="${pref.vidro}"></label>
    <button class="troca" id="c-seg" role="switch" aria-checked="${pref.segredo}"><span>Esconder o que são os segredos</span><i></i></button>
    <button class="troca" id="junta" role="switch" aria-checked="${pref.junta}"><span>Juntar pontos próximos num número</span><i></i></button>
    ${sel.length ? `<div class="fila">${sel.map((p, i) => `<button class="chip" data-meu="${i}">${esc(p.n)}</button><button class="ver" data-del="${i}" aria-label="Apagar ${esc(p.n)}">${ic('trash')}</button>`).join('')}</div>` : ''}
    <form id="f-pre" class="dupla" style="grid-template-columns:1fr auto;gap:8px"><input id="pre-nome" maxlength="24" placeholder="Nome para esta seleção" aria-label="Nome para esta seleção"><button class="bt">Salvar</button></form>
    ${escondidos ? `<button class="ver" id="volta-oc" style="justify-self:start">${ic('rotate')}Trazer de volta ${escondidos === 1 ? 'o ponto que tirei' : 'os ' + escondidos + ' pontos que tirei'}</button>` : ''}
    <p class="m">Para criar um ponto seu, segure o dedo no mapa ou clique com o botão direito.</p></div></details></div>`;
  $('#c-vid').oninput = e => { pref.vidro = +e.target.value; vidro(); salvaPref(); };
  $('#c-seg').onclick = e => { e.stopPropagation(); pref.segredo = !pref.segredo; if (pref.segredo) pref.rev = {}; salvaPref(); $('#c-seg').setAttribute('aria-checked', pref.segredo); if (trilha) dRota(); };
  $('#c-ceu').onclick = e => { e.stopPropagation(); pref.ceu = pref.ceu === 'noite' ? 'dia' : 'noite'; salvaPref(); ceu(pref.ceu); $('#c-ceu').setAttribute('aria-checked', pref.ceu === 'noite'); };
  caixaBusca($('#busca-d'), 'q-d');
  $('#reg').onchange = e => { pref.reg = +e.target.value; salvaPref(); aplicaFiltro(); }; for (const k of ['top', 'seq']) $('#so-' + k).onclick = e => { e.stopPropagation(); pref.filtro = pref.filtro === k ? 'falta' : k; for (const x of ['top', 'seq']) $('#so-' + x).setAttribute('aria-checked', pref.filtro === x); salvaPref(); aplicaFiltro(); }; const liga = (id, k) => { $(id).onclick = e => { e.stopPropagation(); pref[k] = !pref[k]; $(id).setAttribute('aria-checked', pref[k]); salvaPref(); aplicaFiltro(); }; }; liga('#junta', 'junta'); liga('#com-ok', 'comOk');
  if ($('#volta-oc')) $('#volta-oc').onclick = e => { e.stopPropagation(); grava('ocultos', { v: {} }); reaplica(); progresso(); dMapa(); };
  $('#f-pre').onsubmit = e => { e.preventDefault(); const n = $('#pre-nome').value.trim(); if (!n) return $('#pre-nome').focus(); grava('presets', { lista: [...sel.filter(p => p.n !== n), { n, c: [...visto] }] }); dMapa(); aviso('Seleção salva.'); };
}
$('#p-agora').addEventListener('toggle', e => { if (e.target.dataset?.maisM != null) { pref.maisM = e.target.open; salvaPref(); } }, true);
$('#p-mapa').addEventListener('toggle', e => { const d = e.target, g = d.dataset.g, c = d.querySelector?.('.corpo'); if (!g) return; if (d.open && c && !c.firstChild && D.cor[g]) c.innerHTML = corpoGrupo(g); if (g === 'mais') pref.mais = d.open; else { pref.fechados = pref.fechados.filter(x => x !== g); if (!d.open) pref.fechados.push(g); } salvaPref(); }, true);
$('#p-mapa').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; if (b.closest('summary')) e.preventDefault(); const d = b.dataset, troca = l => { visto.clear(); l.forEach(k => visto.add(k)); };
  if (d.modo) { usaModo(d.modo); if (celular()) irMapa(); mapa.tudo(); return contas(); }
  if (d.c) { // só este item muda: não refaz a lista inteira
    livre(); visto.has(d.c) ? visto.delete(d.c) : visto.add(d.c); contas(); return salvaCats();
  }
  if (d.meu) { livre(); troca(docs.presets.lista[d.meu].c); }
  else if (d.todos) { livre(); troca(d.todos === '1' ? Object.keys(D.cats) : []); }
  else if (d.gOn || d.gOff) Object.keys(D.cats).filter(k => D.cats[k][1] === (d.gOn || d.gOff)).forEach(k => { livre(); d.gOn ? visto.add(k) : visto.delete(k); });
  else if (d.l) { listaCat = { c: d.l, y: $('#filtros').scrollTop }; dMapa(); return void ($('#filtros').scrollTop = 0); }
  else if (d.del) { grava('presets', { lista: docs.presets.lista.filter((_, i) => i != d.del) }); }
  else return; salvaCats(); d.del != null ? dMapa() : contas();
});
let listaN = 120;
function dLista(el) {
  const { c } = listaCat, C = D.cats[c], fam = D.sg.col[c] ? null : mapaDe('save').fam?.[c], [tem, deles] = contagem(c), sb = D.sobre[c] || [], todos = porCat[c] || [], rg = regraDe[c], az = new Intl.Collator('pt', { numeric: true }), ps = todos.filter(p => !p.fora && (!p.ok || pref.comOk)).sort((a, b) => a.ok - b.ok || (rg && !rg.livre ? b.pl - a.pl || a.ef - b.ef : 0) || !!b.top - !!a.top || az.compare(a.nome, b.nome) || az.compare(a.lugar, b.lugar));
  el.innerHTML = `<button class="ver" id="volta">${ic('chevron-left')}Todos os tipos</button>
  <div class="resumo"><h2>${esc(C[0])}</h2><div class="barra"><i style="width:${tem / deles * 100}%"></i></div><p class="m">${num(tem)} de ${num(deles)} marcados${todos.length > deles ? '. Repetidos contam uma vez' : ''}${fam ? `. No último save: ${num(fam[0])} de ${num(fam[1])}` : ''}</p>${rg ? `<p><b>Platina: ${num(rg.tem)} de ${num(rg.meta)}${rg.un ? ' ' + rg.un : ''}</b>, ${fazDe(rg)}.${rg.livre ? '' : ' A lista começa pelos mais fáceis.'}${rg.l && !linha[rg.l].auto ? ' Este número você ajusta na aba 100% ou pelo save.' : ''}</p>` : D.ajuda[c] ? `<p>${esc(D.ajuda[c])}</p>` : ''}${sb[0] ? `<p>${esc(sb[0])} ${esc(sb[1] || '')}</p>` : ''}
  <div class="fila"><button class="bt p" id="so">Ver só estes no mapa</button><button class="bt" id="tudo-ok">${setDe(c).size === todos.length ? 'Desmarcar todos' : 'Marcar todos'}</button></div></div>
  <button class="troca" id="com-ok" role="switch" aria-checked="${pref.comOk}"><span>Mostrar os que já peguei</span><i></i></button>
  <div>${ps.slice(0, listaN).map((p, i) => `<div style="display:grid;grid-template-columns:44px 1fr;align-items:center"><button class="marca" role="checkbox" aria-checked="${p.ok}" aria-label="Marcar ${esc(p.nome)}" data-m="${i}">${ic('check')}</button><button class="li" data-v="${i}" style="grid-template-columns:${imgFoto(p) ? '84px 1fr' : '1fr'}">${imgFoto(p, 'mini', "this.style.visibility='hidden'")}<span><b>${esc(p.nome)}</b> ${p.facil ? '<span class="selo">★ Fácil</span>' : p.sobra && rg ? '<span class="selo fraco">Pode pular</span>' : ''}${topo(p)}<span class="m">${esc(onde(p))}${p.nota.startsWith('Código') ? ' · ' + esc(p.nota) : ''}${p.d ? '<br>' + esc(p.d.length > 120 ? p.d.slice(0, 118) + '…' : p.d) : ''}</span></span></button></div>`).join('') || '<p class="m">Nada nesta visão.</p>'}</div>
  ${ps.length > listaN ? `<button class="bt" id="mais">Mostrar mais ${num(Math.min(200, ps.length - listaN))}</button>` : ''}`;
  $('#volta').onclick = e => { e.stopPropagation(); const y = listaCat.y; listaCat = null; listaN = 120; dMapa(); $('#filtros').scrollTop = y; };
  $('#com-ok').onclick = e => { e.stopPropagation(); pref.comOk = !pref.comOk; salvaPref(); aplicaFiltro(); dMapa(); };
  $('#so').onclick = e => { e.stopPropagation(); livre(); visto.clear(); visto.add(c); salvaCats(); irMapa(); mapa.tudo(); };
  $('#tudo-ok').onclick = e => { e.stopPropagation(); const sim = setDe(c).size !== todos.length, antes = todos.filter(p => p.ok); G.copia(sim ? 'Antes de marcar todos' : 'Antes de desmarcar todos'); marca(todos, sim); dMapa(); aviso(sim ? 'Todos marcados.' : 'Todos desmarcados.', 'Desfazer', () => { marca(todos, false); marca(antes, true); desenha(); }); };
  if ($('#mais')) $('#mais').onclick = e => { e.stopPropagation(); listaN += 200; const y = $('#filtros').scrollTop; dMapa(); $('#filtros').scrollTop = y; };
  el.querySelectorAll('[data-m]').forEach(b => b.onclick = e => { e.stopPropagation(); const p = ps[b.dataset.m]; marca([p], !p.ok); b.setAttribute('aria-checked', p.ok); });
  el.querySelectorAll('[data-v]').forEach(b => b.onclick = e => { e.stopPropagation(); const p = ps[b.dataset.v]; if (!visto.has(p.cat)) { visto.add(p.cat); salvaCats(); } foca(p); });
}

// ---------- ficha do ponto
let atual = null, rascunho = null;
function vaiMod(id) { ficha(null); abre('dados'); const pn = $('#painel'), m = $('#mod-' + id); if (!m) return; const d = m.closest('details'); if (d) d.open = true; pn.scrollTop += m.getBoundingClientRect().top - pn.getBoundingClientRect().top - 40; }
const abreFotos = () => vaiMod('fotos');
// No PC a ficha fica presa ao pino e anda junto com o mapa; no celular ela sobe de baixo
let ancora = null, fw = 0, fh = 0, acima = true;
function poeFicha() { if (!ancora || telaP.matches) return; const [X, Y] = mapa.px(ancora.x, ancora.y); $('#ficha').style.transform = `translate(${Math.round(X - fw / 2)}px,${Math.round(acima ? Y - fh - 24 : Y + 24)}px)`; }
function prende(o, encaixa) {
  ancora = o; const f = $('#ficha'); f.classList.toggle('solta', !o); if (telaP.matches || !o) { f.style.transform = ''; return; } f.style.maxHeight = Math.min(620, mapa.H - 70) + 'px'; fw = f.offsetWidth; fh = f.offsetHeight; const c = mapa.destino(), X = (o.x - c.x) * c.s + mapa.W / 2, Y = (c.y - o.y) * c.s + mapa.H / 2;
  if (encaixa !== false) acima = Y - fh - 34 > 0 || Y > mapa.H * .42; f.dataset.lado = acima ? 'cima' : 'baixo';
  if (encaixa !== false) { const nx = Math.max(mapa.mE + fw / 2 + 30, Math.min(mapa.W - mapa.mD - fw / 2 - 64, X)), ny = acima ? Math.max(fh + 38, Math.min(mapa.H - 24, Y)) : Math.min(mapa.H - fh - 38, Math.max(24, Y)); if (Math.abs(nx - X) > 1 || Math.abs(ny - Y) > 1) mapa.vai(c.x - (nx - X) / c.s, c.y + (ny - Y) / c.s, c.s); else if (c !== mapa) ; }
  poeFicha();
}
function ficha(p, fica) {
  salvaNota(); const mesma = atual && p && atual.id === p.id && atual.cat === p.cat; atual = p; const f = $('#ficha'); mapa.sel = p; mapa.pede();
  if (!p) { f.hidden = true; ancora = null; delete app.dataset.ficha; return; }
  const C = D.cats[p.cat], k = p.cat + '.' + p.id, nota = mapaDe('notas')[k] || mapaDe('notas')[p.cat + '.' + Object.keys(apel).find(a => a.startsWith(p.cat + '.') && apel[a] === p.id)?.slice(p.cat.length + 1)] || '', orig = /^[0-9a-f]{8}$/.test(p.id) && !p.meu;
  const sb = p.meu ? [] : sobreDe(p), des = p.meu ? '' : desenho(p.cat), im = foto(p), tr = p.meu ? [] : trilhasDe(p), et = p.meu ? null : etiqueta(p), pq = p.r ? porque(p) : '', esconde = segredo(p) && !revelado(k, p.ok), bn = p.meu ? null : bonusDe(p);
  const fotos = galeria(p), capa = fotos || (im && dentro ? `<div class="capa vaga">${des ? `<svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Como é: ${esc(C[0])}">${des}</svg>` : `${seloP(p, 'grande')}`}</div>` : ''), falta = p.f && dentro && !window.FOTOS?.n;
  const sobre = sb[0] ? `${esc(sb[0])}${sb[1] ? ' <b>' + esc(sb[1]) + '</b>' : ''}` : '', curto = !p.d && !p.nota;
  f.innerHTML = `${capa}<div class="cab"><div><h2>${esc(p.nome)}</h2>${p.top && !esconde ? '<p class="etop">★ <b>Imperdível</b>, um dos segredos mais daoras do jogo</p>' : ''}<p class="m">${seloP(p)}${esc(p.meu ? 'Meu ponto' : C[0])}${onde(p) ? ` · ${esc(onde(p))}` : ''}</p></div><button class="x" id="fx" aria-label="Fechar">${ic('xmark')}</button></div>
  ${esconde ? `<button class="bt lg" id="frev">${ic('eye')}Revelar o que é e o que fazer</button>` : `${p.nota ? `<p class="nota">${esc(p.nota)}</p>` : ''}${p.d ? `<p>${esc(p.d)}</p>` : ''}${curto && sobre ? `<p>${sobre}</p>` : ''}${curto && !p.meu ? (r => r ? `<p class="m">${esc(r)}</p>` : '')(referencia(p)) : ''}`}
  ${linhaBonus(bn, !esconde)}
  ${et && !esconde ? `<p class="et ${et[0] === 'Platina' ? 'on' : ''}">${ic(et[0] === 'Platina' ? 'trophy' : 'circle-info')}<span>${et[0] === 'Platina' ? '' : `<b>${et[0]}.</b> `}${esc(et[1])}${pq && !p.ok ? ` ${esc(pq[0].toUpperCase() + pq.slice(1))}.` : ''}${p.facil ? ' <span class="selo">★ Fácil</span>' : ''}</span></p>` : ''}
  ${tr.map(([t, i]) => blocoSeq(p, t, i, !esconde)).join('')}
  ${perto?.c.length === 1 && perto.c[0] === p || rota ? '' : `<button class="passo-tr" id="fpe">${ic('location-dot')}<span>O que tem perto</span>${ic('chevron-right')}</button>`}
  <details class="mais-f" ${pref.maisF || nota ? 'open' : ''}><summary>Mais sobre este ponto<span class="seta">${ic('chevron-right')}</span></summary><div>
  ${!curto && sobre && !esconde ? `<div class="como">${des && fotos ? `<svg viewBox="0 0 160 96" role="img" aria-label="Como é: ${esc(C[0])}">${des}</svg>` : ''}<p class="m">${sobre}</p></div>` : ''}
  <textarea id="fn" rows="1" maxlength="600" placeholder="Sua anotação" aria-label="Sua anotação">${esc(nota)}</textarea>
  ${p.meu ? '' : `<div class="elos">${falta ? `<button class="ver" id="fmo">${ic('image')}Foto do lugar exato</button>` : im && !fotosDe(p).some(x => x.leg === 'Lugar exato') ? `<a href="${esc(im)}" target="_blank" rel="noopener">Abrir foto ${ic('arrow-up-right-from-square')}</a>` : ''}<a href="https://www.youtube.com/results?search_query=${encodeURIComponent('GTA 6 ' + (p.en ? p.en : C[0] + ' ' + p.nome + ' ' + p.lugar))}" target="_blank" rel="noopener">Vídeos ${ic('arrow-up-right-from-square')}</a>${orig ? `<a href="https://gta6help.com/map/?place=${encodeURIComponent('game:' + p.cat + '-' + p.id)}" target="_blank" rel="noopener">Guia ${ic('arrow-up-right-from-square')}</a>` : ''}<button class="ver" id="ft">${ic('eye-slash')}Tirar do mapa</button></div>`}</div></details>
  <div class="pe"><button class="peguei" id="fm" role="checkbox" aria-checked="${p.ok}"><span class="marca" aria-checked="${p.ok}">${ic('check')}</span>${p.ok ? 'Já peguei' : 'Marcar como feito'}</button>${p.meu ? `<button class="bt" id="fd">${ic('trash')}Apagar</button>` : `<button class="bt" id="fp">Próximo${ic('arrow-right')}</button>`}</div>`;
  if ($('#frev')) $('#frev').onclick = () => { revela(k); ficha(p, true); }; f.querySelectorAll('.onde').forEach(d => d.ontoggle = () => { prende(p); if (d.open) f.scrollTop += d.getBoundingClientRect().top - f.getBoundingClientRect().top - 12; });
  f.querySelector('.mais-f:not(.onde)').ontoggle = e => { if (e.target.open !== !!pref.maisF && !nota) { pref.maisF = e.target.open; salvaPref(); } prende(p); };
  f.hidden = false; f.scrollTop = 0; app.dataset.ficha = 1; rascunho = null; prende(p, mesma || fica ? false : true);
  $('#fx').onclick = () => ficha(null); if ($('#fpe')) $('#fpe').onclick = () => abrePerto([p], p.nome);
  if ($('#fmo')) $('#fmo').onclick = abreFotos; $('#fm').onclick = () => alterna(p); if ($('#ft')) $('#ft').onclick = () => tira(p);
  f.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => abreTrilha(b.dataset.tr, +b.dataset.i));
  $('#fn').oninput = e => { rascunho = [k, e.target.value]; }; $('#fn').onchange = salvaNota;
  if (p.meu) $('#fd').onclick = () => { const l = docs.meus.lista; grava('meus', { lista: l.filter(m => m.id !== p.id) }); reaplica(); aplicaFiltro(); ficha(null); aviso('Ponto apagado.', 'Desfazer', () => { grava('meus', { lista: l }); reaplica(); aplicaFiltro(); }); };
  else $('#fp').onclick = () => proximo(p);
}
// Ponto errado ou repetido: some do mapa. Se quem tira é o dono do mapa, some para todo mundo.
async function tira(p) {
  const k = p.cat + '.' + p.id; muda('ocultos', k, 1); reaplica(); progresso(); ficha(null); redesenha(); let todos = false;
  if (ajustes) { const antes = { ...tirados }; try { await ajustes.doc('dono').set({ tira: { ...antes, [k]: 1 } }); tirados = { ...antes, [k]: 1 }; todos = true; } catch { /* quem não é dono tira só do seu */ } }
  aviso(todos ? 'Tirado do mapa para todos.' : 'Tirado do seu mapa.', 'Desfazer', async () => { muda('ocultos', k, null); if (todos) { const t = { ...tirados }; delete t[k]; tirados = t; try { await ajustes.doc('dono').set({ tira: t }); } catch {} } reaplica(); progresso(); redesenha(); });
}
let ajustes = null;
function salvaNota() { if (!rascunho) return; const [k, v] = rascunho; rascunho = null; muda('notas', k, v.trim()); }
function alterna(p, volta) {
  const sim = !p.ok;
  if (p.meu) { grava('meus', { lista: docs.meus.lista.map(m => m.id === p.id ? { ...m, ok: sim } : m) }); p.ok = sim; reaplica(); aplicaFiltro(); } else marca([p], sim);
  if (rota && sim && rota.ps[rota.i] === p) { passoRota(1); } else if (atual === p) ficha(p);
  if (aba !== 'mapa' || !celular()) { const y = $('#painel').scrollTop; desenha(); $('#painel').scrollTop = y; }
  const seg = sim && !volta && !p.meu && !trilha && trilhasDe(p)[0];
  if (seg && seg[1] < seg[0].passos.length - 1) return aviso(`Feito. Falta a parte ${seg[1] + 2} de ${seg[0].passos.length}.`, 'Ir para ela', () => abreTrilha(seg[0].id, seg[1] + 1));
  if (!volta) aviso(sim ? `Feito: ${p.nome}` : 'Desmarcado.', 'Desfazer', () => alterna(p, 1));
}
function proximo(p) {
  let m = null, d = Infinity; const so = p.r && p.r.tem < p.r.meta; for (const q of porCat[p.cat]) if (!q.ok && q !== p && (!so || q.pl)) { const e = Math.hypot(q.x - p.x, q.y - p.y); if (e < d) { d = e; m = q; } }
  if (!m) return aviso('Não falta nenhum deste tipo.'); centra(m, mapa.s); ficha(m); aviso(`A ${d < 1000 ? num(d) + ' m' : (d / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' km'} em linha reta.`);
}
function escolhe(ps) {
  dica(null); ps = ps.slice(0, 80);
  if (!ps.length) return ficha(null); if (ps.length === 1) { if (celular() && mapa.px(ps[0].x, ps[0].y)[1] > mapa.H * .36) centra(ps[0], mapa.s); return ficha(ps[0]); }
  ficha(null); const f = $('#ficha'); f.innerHTML = `<div class="cab"><h2>${ps.length} pontos aqui</h2><button class="x" aria-label="Fechar">${ic('xmark')}</button></div><div>${ps.map((p, i) => linhaPino(p, `data-i="${i}"`)).join('')}</div>`;
  f.hidden = false; app.dataset.ficha = 1; prende(ps[0]); f.querySelector('.x').onclick = () => ficha(null); f.querySelectorAll('.li').forEach(b => b.onclick = () => ficha(ps[b.dataset.i]));
}
function novoPonto(x, y) {
  ficha(null); const f = $('#ficha'); let cor = '#e8475a';
  mapa.sel = { x, y, c: { ic: 'star', cor }, ok: false }; mapa.pede();
  f.innerHTML = `<div class="cab" style="grid-template-columns:1fr auto"><h2>Novo ponto</h2><button class="x" aria-label="Fechar">${ic('xmark')}</button></div><form style="display:grid;gap:12px"><input id="np" maxlength="60" placeholder="Nome do ponto" aria-label="Nome do ponto" required><div class="fila">${['#e8475a', '#2f6fd0', '#2f8f4e', '#c98500', '#8a4fbf'].map((c, i) => `<button type="button" class="pt s-o" data-cor="${c}" aria-label="Cor ${i + 1}" aria-pressed="${!i}" style="--c:${c};width:44px;height:44px">${ic('star')}</button>`).join('')}</div><button class="bt p">Salvar ponto</button></form>`;
  f.hidden = false; app.dataset.ficha = 1; prende({ x, y }); f.querySelector('.x').onclick = () => ficha(null);
  f.querySelectorAll('[data-cor]').forEach(b => b.onclick = () => { cor = b.dataset.cor; mapa.sel = { x, y, c: { ic: 'star', cor }, ok: false }; mapa.pede(); });
  f.querySelector('form').onsubmit = e => { e.preventDefault(); const n = $('#np').value.trim(); if (!n) return; const m = { id: 'u' + Date.now().toString(36), nome: n, x: Math.round(x), y: Math.round(y), cor }; grava('meus', { lista: [...(docs.meus?.lista || []), m] }); reaplica(); aplicaFiltro(); ficha(meusPinos.find(p => p.id === m.id)); };
  if (!celular()) $('#np').focus();
}

// ---------- rota pelos pontos que faltam

const mesmo = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];
const unico = (t, i) => t.passos.filter(q => mesmo(q.p, t.passos[i].p)).length === 1;
const passoOk = (t, i) => { const q = t.passos[i]; return !!mapaDe('passos')[t.id + '.' + i] || !!(q.p && q.p[0] !== 'contacts' && unico(t, i) && acha(q.p)?.ok) || !!t.tb && Object.keys(t.tb).some(k => t.tb[k] === i && acha(k)?.ok); };
const feitosDe = t => t.passos.filter((_, i) => passoOk(t, i)).length, proxDe = t => t.passos.findIndex((_, i) => !passoOk(t, i));
const trilhasDe = p => D.trilhas.map(t => { let i = t.passos.findIndex((q, j) => q.p && q.p[0] === p.cat && q.p[1] === p.id && !passoOk(t, j)); if (i < 0) i = t.passos.findIndex(q => q.p && q.p[0] === p.cat && q.p[1] === p.id); if (i < 0) i = t.tb?.[p.cat + '.' + p.id] ?? -1; return [t, i]; }).filter(x => x[1] >= 0);
function marcaPasso(t, i, sim) {
  const q = t.passos[i], p = q.p && acha(q.p); muda('passos', t.id + '.' + i, sim ? 1 : null);
  if (p && p.cat !== 'contacts' && p.ok !== sim && (!sim || t.passos.every((x, j) => !mesmo(x.p, q.p) || passoOk(t, j)))) marca([p], sim);
}
function abreTrilha(id, i) {
  fechaRota(); ficha(null); const t = D.trilhas.find(x => x.id === id); if (i == null) i = Math.max(0, proxDe(t)); const ps = [], ns = [];
  t.passos.forEach((q, j) => { const p = q.p && acha(q.p); if (p && ps.at(-1) !== p) { ps.push(p); ns.push(j + 1); } });
  trilha = { t, i }; mapa.rota = ps; mapa.rotaN = ns; irMapa(); vaiPasso();
}
function vaiPasso() { const { t, i } = trilha, q = t.passos[i], p = q.p && acha(q.p); dRota(); mapa.sel = p || null; if (p) celular() ? centra(p, Math.max(mapa.s, .35)) : mapa.leva(p.x, p.y, Math.max(mapa.s, .35)); mapa.pede(); }
function dTrilha(b) {
  const { t, i } = trilha, q = t.passos[i], p = q.p && acha(q.p), ok = passoOk(t, i), fim = i === t.passos.length - 1, rev = passoRev(t, i);
  b.innerHTML = `<div style="display:flex;gap:10px;align-items:start"><div style="flex:1"><p class="m">${esc(t.nome)}</p><h3>Parte ${i + 1} de ${t.passos.length}: ${esc(nomePasso(t, i))}</h3></div><button class="x" style="margin:-6px -6px 0 0" aria-label="Fechar trilha">${ic('xmark')}</button></div>${c3(feitosDe(t), t.passos.length)}
  ${p ? galeria(p, 'solta') : ''}${p ? `<p class="m">${esc(onde(p))}</p>` : ''}${rev ? `<p>${esc(q.d || p?.d || '')}</p>` : `<button class="bt" id="rrev">${ic('eye')}Revelar o que fazer</button>`}${i === 0 || fim ? linhaBonus(bonusDe(null, t), rev && fim) : ''}
  <div class="acoes"><button class="bt" id="ra" ${i ? '' : 'disabled'}>Anterior</button><button class="bt p" id="rp">${ok ? (fim ? 'Concluir' : 'Próxima parte') : fim ? 'Feito, concluir' : 'Feito, próxima'}</button></div>`;
  b.querySelector('.x').onclick = () => { fechaRota(); if (aba !== 'mapa') redesenha(); }; $('#ra').onclick = () => { trilha.i--; vaiPasso(); }; if ($('#rrev')) $('#rrev').onclick = () => { revela(t.id + '#' + i); dTrilha(b); };
  $('#rp').onclick = () => { if (!ok) marcaPasso(t, i, true); progresso(); if (aba !== 'mapa' || !celular()) redesenha(); if (fim) { const f = feitosDe(t) === t.passos.length; fechaRota(); return aviso(f ? `Trilha completa: ${t.nome}` : 'Ainda há partes por fazer nesta trilha.'); } trilha.i++; vaiPasso(); };
}
const c3 = (a, b) => `<div class="barra ${a >= b ? 'ok' : ''}"><i style="width:${a / b * 100}%"></i></div>`;
// Só junta o que se faz do mesmo jeito (rota.js). Os outros jeitos ficam a um toque, no cartão da rota.
function criaRota(j, de) {
  if (!j && (rota || trilha)) return fechaRota();
  const [x0, y1] = mapa.mundo(mapa.mE, 0), [x1, y0] = mapa.mundo(mapa.W - mapa.mD, mapa.H), hist = (vl.story || 0) >= 100, tela = p => perto || p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1;
  const base = de ? pinos.filter(p => visto.has(p.cat) && cabe(p)) : rota?.base || [...visiveis, ...meusPinos].filter(tela), todos = rota?.todos || [...visiveis, ...meusPinos], g = {}; let ficou = 0;
  for (const p of base) { if (p.ok || p.fora || p.sobra && p.r) continue; const k = R.jeito(p); if (k === 'fora') continue; if (R.espera(p, hist) && p !== atual) { ficou++; continue; } (g[k] ||= []).push(p); }
  const sobra = () => { for (const p of todos) { if (p.ok || p.fora || p.sobra && p.r || na.has(p)) continue; const k = R.jeito(p); if (k !== 'fora' && !(R.espera(p, hist) && p !== atual)) (mais[k] ||= []).push(p); } }, na = new Set(base), mais = {}; if (!de && !perto) sobra();
  const tem = Object.keys(R.JEITOS).filter(k => g[k]?.length > 1 || g[k]?.length && mais[k]?.length); if (!tem.length) return aviso(base.length < 1 ? 'Deixe ao menos um ponto que falta na tela.' : 'O que falta aqui não dá para fazer em sequência.');
  const doAtual = !j && atual && R.jeito(atual); j = tem.includes(j) ? j : tem.includes(doAtual) ? doAtual : tem.includes(pref.jeito) ? pref.jeito : tem.includes('rua') ? 'rua' : tem.sort((a, b) => g[b].length - g[a].length)[0];
  const o = de || perto?.c[0] || { x: mapa.x + mapa.meio / mapa.s, y: mapa.y }, ini = g[j].includes(atual) ? atual : g[j].reduce((a, b) => R.d(a, o) < R.d(b, o) ? a : b), fila = g[j].length < R.MIN && mais[j] ? [...g[j], ...mais[j].sort((a, b) => R.d(a, ini) - R.d(b, ini)).slice(0, R.MIN - g[j].length)] : g[j], r = R.monta(fila, ini); // faltou ponto na tela: completa com os mais próximos de fora
  if (r.length < 2) return aviso('Não há outro ponto deste jeito por perto.');
  pref.jeito = j; salvaPref(); rota = { ps: r, i: 0, j, base, todos, ficou: de ? 0 : ficou, tem: de ? [] : tem.map(k => [k, g[k].length]), km: r.slice(1).reduce((a, p, i) => a + R.d(r[i], p), 0) / 1000 }; mapa.rota = r; aplicaFiltro(); dRota(); foca(r[0]);
}
function dRota() {
  const b = $('#rota'); b.hidden = !rota && !trilha && !perto; b.classList.toggle('tri', !!trilha); if (trilha) return dTrilha(b); if (!rota) return perto ? dPerto(b) : undefined; const p = rota.ps[rota.i], J = R.JEITOS[rota.j];
  b.innerHTML = `<div style="display:flex;gap:10px;align-items:center"><div style="flex:1"><b>${esc(J[0])}: parada ${rota.i + 1} de ${rota.ps.length}</b><p class="m">${esc(p.nome)} · ${rota.km.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km em linha reta</p></div><button class="x" style="margin:0" aria-label="Encerrar rota">${ic('xmark')}</button></div>${rota.tem.length > 1 ? `<div class="rola jeitos" role="group" aria-label="Como você está indo">${rota.tem.map(([k, n]) => `<button class="chip" data-j="${k}" aria-pressed="${k === rota.j}">${ic(R.JEITOS[k][1])}${esc(R.JEITOS[k][0])} <span>${num(n)}</span></button>`).join('')}</div>` : ''}${rota.ficou && !rota.i ? `<p class="m">${rota.ficou === 1 ? 'Um ponto ficou' : num(rota.ficou) + ' pontos ficaram'} de fora: só à noite ou depois na história.</p>` : ''}<div class="acoes"><button class="bt" id="ra" ${rota.i ? '' : 'disabled'}>Anterior</button><button class="bt p" id="rp">${rota.i < rota.ps.length - 1 ? 'Próxima' : 'Encerrar'}</button></div>`;
  b.querySelector('.x').onclick = fechaRota; $('#ra').onclick = () => passoRota(-1); $('#rp').onclick = () => passoRota(1); b.querySelectorAll('[data-j]').forEach(x => x.onclick = () => { if (x.dataset.j !== rota.j) { atual = null; criaRota(x.dataset.j); } });
}
function passoRota(n) { rota.i += n; if (rota.i >= rota.ps.length) { const u = rota.ps.at(-1), j = rota.j; fechaRota(); ficha(null); return aviso('Rota completa.', 'Continuar daqui', () => criaRota(j, u)); } dRota(); foca(rota.ps[rota.i]); }
function fechaRota() { const tinha = rota; if (trilha) mapa.sel = atual; rota = trilha = null; mapa.rota = mapa.rotaN = null; if (tinha) aplicaFiltro(); mapa.pede(); dRota(); }

// ---------- perto do que foi buscado: mostra só o achado e o que tem em volta
const longe = p => { let m = Infinity; for (const c of perto.c) m = Math.min(m, R.d(c, p)); return m; };
const dist = d => d < 1000 ? num(Math.round(d / 10) * 10) + ' m' : (d / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' km', RAIOS = [250, 500, 1000, 2000];
function abrePerto(c, q) { fechaRota(); perto = { c, q, eggs: c.every(ehEgg), r: RAIOS.includes(pref.raio) ? pref.raio : 500 }; ficha(null); irMapa(); aplicaFiltro(); dRota(); enquadra(); }
function enquadra() {
  let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (const p of perto.c) { a = Math.min(a, p.x); b = Math.max(b, p.x); c = Math.min(c, p.y); d = Math.max(d, p.y); }
  const f = perto.r * 1.12, cel = celular(), baixo = cel ? Math.min(mapa.H * .5, $('#rota').offsetHeight + 20) : 0, topo = cel ? 100 : 20, lado = cel ? 0 : Math.min(430, mapa.vis * .5), s = Math.min((mapa.vis - lado - 40) / (b - a + 2 * f), (mapa.H - baixo - topo) / (d - c + 2 * f), 1.6); mapa.leva((a + b) / 2 - lado / 2 / s, (c + d) / 2 - (baixo - topo) / 2 / s, s); // deixa livre o canto do cartão
}
function fechaPerto() { perto = null; aplicaFiltro(); dRota(); }
function dPerto(b) {
  const n = perto.c.length, em = visiveis.slice(n).map(p => [longe(p), p]).sort((x, y) => x[0] - y[0]), t = n === 1 ? perto.c[0].nome : `“${perto.q}”: ${num(n)} achados`;
  b.innerHTML = `<div style="display:flex;gap:10px;align-items:center"><div style="flex:1"><b>Perto de ${esc(t)}</b><p class="m">${em.length ? `${num(em.length)} ${em.length === 1 ? 'ponto' : 'pontos'} em volta` : 'Nada em volta com os tipos que estão ligados'}</p></div><button class="x" style="margin:0" aria-label="Fechar o que tem perto">${ic('xmark')}</button></div><div class="rola jeitos" role="group" aria-label="Distância">${RAIOS.map(r => `<button class="chip" data-r="${r}" aria-pressed="${r === perto.r}">${dist(r)}</button>`).join('')}</div><div class="em-volta">${em.slice(0, 40).map(([d, p], i) => `<button class="li" data-i="${i}">${seloP(p, 'pt')}<span><b>${esc(p.nome)}</b>${p.top ? ' <span class="selo top">★</span>' : ''}<span class="m">${esc(p.meu ? 'Meu ponto' : D.cats[p.cat][0])}</span></span><span class="m">${dist(d)}</span></button>`).join('')}</div>${em.length ? '<button class="bt p" id="pr">Montar rota por aqui</button>' : `<button class="bt" id="pt">Ligar easter eggs e colecionáveis</button>`}`;
  b.querySelector('.x').onclick = fechaPerto; b.querySelectorAll('[data-r]').forEach(x => x.onclick = () => { perto.r = pref.raio = +x.dataset.r; salvaPref(); aplicaFiltro(); dRota(); enquadra(); }); b.querySelectorAll('[data-i]').forEach(x => x.onclick = () => foca(em[x.dataset.i][1]));
  if ($('#pr')) $('#pr').onclick = () => { atual = perto.c[0]; criaRota(); }; if ($('#pt')) $('#pt').onclick = () => { livre(); [...D.predefinidos[2][1], ...D.predefinidos[1][1]].forEach(c => visto.add(c)); salvaCats(); contas(); dRota(); };
}

// ---------- platina
const NOMEG = { P: 'Platina', O: 'Ouro', S: 'Prata', B: 'Bronze' };
const fmt = (l, v) => l.un === '$' ? 'US$ ' + num(v) : l.un === '%' ? Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%' : num(v);
const barra = (v, a) => `<div class="barra ${v >= a ? 'ok' : ''}"><i style="width:${Math.min(100, v / a * 100)}%"></i></div>`;
const passo = (id, v, a, p, nome) => `<div class="cont"><button data-p="${id}" data-d="${-p}" aria-label="Menos">${ic('minus')}</button><input inputmode="numeric" data-n="${id}" value="${String(v).replace('.', ',')}" aria-label="${esc(nome)}"><button data-p="${id}" data-d="${p}" aria-label="Mais">${ic('plus')}</button></div>`;
// Em que capítulo a pessoa está: vale o maior entre o que ela disse e as missões marcadas.
const fimCap = () => { let n = 0; return D.capitulos.map(([, ms]) => n += ms.length); };
function capAtual() { const m = mapaDe('miss'), f = fimCap(); let c = 1; for (let i = 0; i < f.length; i++) if (m['m' + f[i]]) c = i + 2; return c; }
function dizCap(c) { // marca as missões dos capítulos anteriores; os troféus delas entram na lista de confirmar
  const antes = docs.miss, f = fimCap(), m = { ...mapaDe('miss') }, ate = c > 1 ? f[c - 2] : 0; for (let i = 1; i <= f.at(-1); i++) i <= ate ? m['m' + i] = 1 : delete m['m' + i];
  grava('miss', { v: m }); redesenha(); aviso(c > 1 ? `Marquei a história até o capítulo ${c - 1}.` : 'História desmarcada.', 'Desfazer', () => { grava('miss', { v: antes?.v || {} }); redesenha(); });
}
let trofSel = null, trofY = 0;
const ORDEM = { hist: 0, facil: 1, medio: 2, longo: 3 }, medalha = (t, x = '') => `<span class="med g-${t.grau} ${tf[t.n] ? 'tem' : ''} ${x}">${ic(D.como[t.n].ic)}</span>`;
const trofProg = t => { const [v, a] = progTrofeu(t), us = (t.un || (t.l && linha[t.l].un)) === '$'; return a > 1 && v < a && !tf[t.n] ? [v, a, `${us ? 'US$ ' : ''}${num(v)} de ${num(a)}`] : null; };
const temMapa = t => t.cats || D.pontosTrofeu[t.n] || t.lugar;
function filaTrof() { // a mesma ordem da lista, para os botões de anterior e próximo
  const c = capAtual(), falta = D.trofeus.filter(t => !tf[t.n] && !fs[t.n] && !cumpre[t.n]), hist = t => D.nivel[t.n] === 'hist', cheg = (a, b) => ORDEM[D.nivel[a.n]] - ORDEM[D.nivel[b.n]] || (trofProg(b) ? trofProg(b)[0] / trofProg(b)[1] : 0) - (trofProg(a) ? trofProg(a)[0] / trofProg(a)[1] : 0);
  const ja = falta.filter(t => !hist(t) && D.como[t.n].cap <= c).sort(cheg);
  return [['agora', 'Dá para fazer agora', ja.filter(t => D.nivel[t.n] !== 'longo')], ['longo', 'Vão saindo aos poucos', ja.filter(t => D.nivel[t.n] === 'longo')], ['hist', 'Vêm sozinhos com a história', falta.filter(hist)], ['depois', 'Abrem mais para frente', falta.filter(t => !hist(t) && D.como[t.n].cap > c).sort((a, b) => D.como[a.n].cap - D.como[b.n].cap || cheg(a, b))], ['semt', 'Feitos no jogo, mas o troféu não saiu', D.trofeus.filter(t => !tf[t.n] && !fs[t.n] && cumpre[t.n])], ['conf', 'Falta você confirmar', D.trofeus.filter(t => fs[t.n])], ['tem', 'Conquistados', D.trofeus.filter(t => tf[t.n])]];
}
function linhaTrof(t, g) {
  const p = trofProg(t), esc1 = pref.spoil && t.oculto && !tf[t.n] && !fs[t.n], nv = D.nivel[t.n], c = D.como[t.n].cap;
  const lado = p && p[0] ? `<span class="mini-p">${barra(p[0], p[1])}<small>${p[2]}</small></span>` : g === 'depois' ? `<span class="selo fraco">${c > 5 ? 'Depois da história' : 'Capítulo ' + c}</span>` : '';
  return `<div class="tr"><button class="tr-a" data-trof="${t.n}">${medalha(t)}<span><b>${esc1 ? 'Troféu secreto' : esc(t.pt)}${g === 'agora' && nv === 'facil' ? ' <span class="selo">★ Fácil</span>' : ''}</b><span class="m">${esc1 ? 'Toque para ver' : esc(t.req)}</span>${lado}</span></button><button class="marca" role="checkbox" aria-checked="${!!tf[t.n]}" aria-label="Marcar ${esc(esc1 ? 'troféu secreto' : t.pt)}" data-t="${t.n}">${ic('check')}</button></div>`;
}
// Troféu só conta quando a pessoa confirma: o save e os prints servem de palpite
let confAb = false; const confSel = new Set();
function cartaoConf() {
  const l = D.trofeus.filter(t => fs[t.n]); if (!l.length) { confAb = false; confSel.clear(); return ''; }
  return `<div class="resumo" id="conf"><h3>${l.length === 1 ? 'Você já tem este troféu?' : `Quais destes ${l.length} você já tem?`}</h3><p>O mapa só conta o que você confirmar. ${l.length === 1 ? 'Este' : 'Estes'} já ${l.length === 1 ? 'estaria cumprido' : 'estariam cumpridos'} pelo save, pelas missões ou pelos prints.</p>
  ${confAb ? `<p class="m">Toque nos que aparecem conquistados no seu ${ondeJoga() === 'xbox' ? 'Xbox' : 'PS5'}.</p><div>${l.map(t => `<button class="tr-a cf" role="checkbox" aria-checked="${confSel.has(t.n)}" data-cf="${t.n}">${medalha(t)}<span><b>${esc(t.pt)}</b><span class="m">${esc(t.en !== t.pt ? t.en + '. ' : '')}${esc(t.req)}</span></span><span class="marca" aria-checked="${confSel.has(t.n)}">${ic('check')}</span></button>`).join('')}</div>` : ''}
  <div class="fila">${confAb ? `<button class="bt ${confSel.size ? 'p' : ''}" data-cfok>${confSel.size ? `Tenho só ${confSel.size === 1 ? 'este' : 'estes ' + confSel.size}` : 'Não tenho nenhum'}</button><button class="bt" data-cfab>Depois</button>` : `<button class="bt p" data-cfab>Conferir agora</button>`}</div></div>`;
}
// A história foi marcada como terminada à mão, mas o save lido diz outra coisa
const ultimaDoSave = () => Math.max(0, ...(mapaDe('save').autoM || []).map(k => /^m\d+$/.test(k) ? +k.slice(1) : 0)) || Math.floor(D.capitulos.reduce((n, [, m]) => n + m.length, 0) * (Number(mapaDe('cont').story) || 0) / 100);
const histDif = () => { const s = Number(mapaDe('cont').story), l = linha.story; return !!mapaDe('save').quando && s > 0 && s < 100 && !!l && autoLinha(l) >= 100 && mapaDe('perfil').histOk !== mapaDe('save').quando; };
const cartaoHist = () => histDif() ? `<div class="resumo" id="hist"><h3>Você já terminou a história?</h3><p>Aqui ela está toda marcada, mas o save que você trouxe está em ${String(mapaDe('cont').story).replace('.', ',')}%. Isso muda o capítulo e a porcentagem do jogo.</p><div class="fila"><button class="bt p" data-hist="save">Usar o que o save diz</button><button class="bt" data-hist="fim">Já terminei</button></div></div>` : '';
function dPlatina() {
  const el = $('#p-platina'); if (trofSel) return dTrofeu(el);
  const n = Object.values(tf).filter(Boolean).length, c = capAtual(), ab = el.dataset.pronto ? new Set([...el.querySelectorAll('details[open]')].map(d => d.dataset.k)) : new Set(['agora']); el.dataset.pronto = 1;
  const muro = [...D.trofeus].sort((a, b) => 'PO'.includes(a.grau) - 'PO'.includes(b.grau) || (a.grau === 'S') - (b.grau === 'S') || (b.grau === 'O') - (a.grau === 'O'));
  el.innerHTML = `<div class="resumo muro"><div class="muro-c"><span class="n">${n}<small>/55</small></span><p>${n === 55 ? 'Platina conquistada!' : n === 54 ? 'Falta só um.' : `Faltam ${55 - n} para a platina`}<br><span class="m">${['B', 'S', 'O'].map(g => `<span class="ponto g-${g}"></span>${D.trofeus.filter(t => t.grau === g && tf[t.n]).length}/${D.trofeus.filter(t => t.grau === g).length}`).join('&ensp;')}</span></p></div>
    <div class="grade">${muro.map(t => `<button data-trof="${t.n}" aria-label="${esc(pref.spoil && t.oculto && !tf[t.n] && !fs[t.n] ? 'Troféu secreto' : t.pt)}${tf[t.n] ? ', conquistado' : ''}">${medalha(t, 'pq')}</button>`).join('')}</div></div>
  ${cartaoConf()}${cartaoHist()}
  <div><h3>Em que capítulo você está?</h3><div class="caps" role="radiogroup" aria-label="Capítulo da história">${[1, 2, 3, 4, 5, 6].map(k => `<button role="radio" aria-checked="${c === k}" data-capn="${k}">${k > 5 ? 'Terminei' : k}</button>`).join('')}</div></div>
  <div>${filaTrof().map(([k, nome, l]) => l.length ? `<details class="grupo" data-k="${k}" ${ab.has(k) ? 'open' : ''}><summary>${nome}<span class="m">${l.length}</span><span class="seta">${ic('chevron-right')}</span></summary><div class="corpo">${l.map(t => linhaTrof(t, k)).join('')}</div></details>` : '').join('')}</div>
  <button class="troca" data-spoil role="switch" aria-checked="${pref.spoil}"><span>Esconder os secretos</span><i></i></button>`;
}
function dTrofeu(el) { // um troféu por tela: o que é, como pegar, onde fica
  const t = trofSel, k = D.como[t.n], ok = tf[t.n], p = trofProg(t), ln = t.l && linha[t.l], us = p && p[2].startsWith('US$'), sob = ln && !us && ln.total > t.alvo ? ln.total - t.alvo : 0, tri = k.tri && D.trilhas.find(x => x.id === k.tri);
  const fila = filaTrof().flatMap(g => g[2]), i = fila.indexOf(t), pt = D.pontosTrofeu[t.n] && acha(D.pontosTrofeu[t.n]), im = pt ? galeria(pt) : '', des = desenho(t.cats?.[0] || (pt && pt.cat) || '');
  el.innerHTML = `<button class="ver" id="tv">${ic('chevron-left')}Todos os troféus</button>
  <article class="tdet">${im ? im : des ? `<div class="capa"><svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${des}</svg></div>` : ''}
  <div class="tdet-c">${medalha(t, 'gr')}<div><h2>${esc(t.pt)}</h2><p class="m">${NOMEG[t.grau]}${t.en !== t.pt ? ', ' + esc(t.en) : ''}</p></div></div>
  <p class="req">${esc(t.req)}</p>
  <div class="fila"><span class="selo ${D.nivel[t.n] === 'facil' ? '' : 'fraco'}">${D.nivel[t.n] === 'facil' ? '★ ' : ''}${D.nomeNivel[D.nivel[t.n]]}</span><span class="selo fraco">${k.cap > 5 ? 'Depois da história' : k.cap > 1 ? 'A partir do capítulo ' + k.cap : 'Desde o capítulo 1'}</span></div>
  ${p ? `<div>${barra(p[0], p[1])}<p class="m" style="margin-top:5px">${p[2]}</p></div>` : ''}${t.conta && !ok ? passo('x_' + t.conta, p ? p[0] : 0, t.alvo, t.un === '$' ? 5000 : 1, t.pt) : ''}
  <div><h3>Como pegar</h3><ol class="como-p">${k.p.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>
  ${k.obs ? `<p class="sobra">${esc(k.obs)}</p>` : ''}${sob && !ok ? `<p class="sobra">O jogo tem ${num(ln.total)}, então sobram <b>${num(sob)}</b> para este troféu.</p>` : ''}
  <div class="fila">${tri ? `<button class="bt p" data-tri="${tri.id}">${ic('route')}Seguir passo a passo no mapa</button>` : temMapa(t) && !ok ? `<button class="bt p" data-ver="${t.n}">${ic('map')}Ver no mapa</button>` : k.ir ? `<button class="bt p" data-ir="${k.ir}">${ic('arrow-right')}Abrir a lista</button>` : ''}<a class="bt" href="https://www.youtube.com/results?search_query=${encodeURIComponent('GTA 6 troféu ' + t.pt + ' ' + t.en)}" target="_blank" rel="noopener">${ic('play')}Vídeos</a></div>
  ${fs[t.n] ? `<p class="et on">${ic('circle-info')}<span>${cumpre[t.n] ? 'Pelo save ou pelas missões, isto já está feito.' : 'Veio da leitura dos seus prints, que pode ter errado.'} Falta você confirmar que o troféu saiu.</span></p><button class="bt lg" data-naot="${t.n}">Ainda não tenho</button>` : !ok && cumpre[t.n] ? `<p class="et">${ic('circle-info')}<span>O pedido já está feito no save, mas você disse que o troféu não saiu.${ondeJoga() === 'ps5' ? ' No PS5, abra seu perfil, Troféus, escolha o GTA VI, aperte Options e sincronize.' : ''}</span></p>` : ''}
  <button class="bt lg ${ok ? '' : 'feito'}" data-t="${t.n}">${ic(ok ? 'rotate' : 'check')}${ok ? 'Desmarcar' : 'Já peguei este'}</button></article>
  <div class="dupla" style="gap:8px"><button class="bt" id="ta" ${i > 0 ? '' : 'disabled'}>${ic('chevron-left')}Anterior</button><button class="bt" id="tp" ${i < fila.length - 1 ? '' : 'disabled'}>Próximo${ic('chevron-right')}</button></div>`;
  const vai = q => { trofSel = q; dPlatina(); $('#painel').scrollTop = 0; };
  $('#tv').onclick = e => { e.stopPropagation(); trofSel = null; dPlatina(); $('#painel').scrollTop = trofY; }; $('#ta').onclick = e => { e.stopPropagation(); vai(fila[i - 1]); }; $('#tp').onclick = e => { e.stopPropagation(); vai(fila[i + 1]); };
}
const redesenha = () => { progresso(); const y = $('#painel').scrollTop; desenha(); $('#painel').scrollTop = y; };
function mexe(id, v) { v = Math.max(0, Math.min(99999999, Math.round(v * 10) / 10)); muda('cont', id, v || null); redesenha(); }
$('#painel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.p) { const l = linha[d.p]; return mexe(d.p, (l ? vl[d.p] : mapaDe('cont')[d.p] || 0) + +d.d); }
  if ('cfab' in d) { confAb = !confAb; confSel.clear(); if (aba !== 'platina') { abre('platina'); confAb = true; } redesenha(); return $('#conf')?.scrollIntoView({ block: 'nearest' }); }
  if (d.cf) { const n = +d.cf, on = !confSel.has(n); on ? confSel.add(n) : confSel.delete(n); return redesenha(); }
  if ('cfok' in d) { const antes = docs.trof?.v || {}, v = { ...antes }, q = confSel.size; for (const t of D.trofeus) if (fs[t.n]) v[t.n] = confSel.has(t.n) ? 1 : 0; G.copia('Antes de conferir os troféus'); grava('trof', { v }); confAb = false; confSel.clear(); redesenha(); $('#painel').scrollTop = 0; return aviso(q ? `${q === 1 ? '1 troféu confirmado' : q + ' troféus confirmados'}.` : 'Pronto, nenhum destes conta.', 'Desfazer', () => { grava('trof', { v: antes }); redesenha(); }); }
  if (d.naot) { const antes = mapaDe('trof')[d.naot]; muda('trof', d.naot, 0); redesenha(); return aviso('Certo, este não conta.', 'Desfazer', () => { muda('trof', d.naot, antes); redesenha(); }); }
  if (d.hist === 'fim') { muda('perfil', 'histOk', mapaDe('save').quando); redesenha(); return aviso('Certo, história terminada.'); }
  if (d.hist === 'save') { const antes = docs.miss?.v || {}, u = ultimaDoSave(), m = { ...antes }; for (const k in m) if (/^m\d+$/.test(k) && +k.slice(1) > u) delete m[k]; G.copia('Antes de usar a história do save'); grava('miss', { v: m }); redesenha(); return aviso('A história voltou ao ponto do save.', 'Desfazer', () => { grava('miss', { v: antes }); redesenha(); }); }
  if (d.t) { const t = D.trofeus.find(x => x.n == d.t), antes = mapaDe('trof')[d.t], [v, a] = progTrofeu(t), sim = !tf[d.t]; muda('trof', d.t, sim ? 1 : v >= a ? 0 : null); redesenha(); return aviso(sim ? `Troféu marcado: ${t.pt}` : 'Troféu desmarcado.', 'Desfazer', () => { muda('trof', d.t, antes); redesenha(); }); }
  if (d.trof) { trofY = aba === 'platina' ? $('#painel').scrollTop : 0; trofSel = D.trofeus.find(t => t.n == d.trof); if (aba !== 'platina') abre('platina'); else dPlatina(); $('#painel').scrollTop = 0; return; }
  if (d.capn) return dizCap(+d.capn);
  if (d.rev) { revela(d.rev); return redesenha(); }
  if ('spoil' in d) { pref.spoil = !pref.spoil; salvaPref(); return redesenha(); }
  if (d.ver) { const t = D.trofeus.find(x => x.n == d.ver); const pt = D.pontosTrofeu[t.n]; if (pt) { const p = acha(pt); if (p) { visto.add(p.cat); salvaCats(); return foca(p); } } if (t.lugar) { const l = window.LUGARES.find(l => l[0] === t.lugar); irMapa(); return mapa.leva(l[1], l[2], .25); } return soCats(t.cats); }
  if (d.modo) { usaModo(d.modo); irMapa(); return mapa.tudo(); } if (d.ir) return abre(d.ir);
  if (d.vl) { const r = D.regras.find(r => r.l === d.vl); return soCats(r ? r.cats : linha[d.vl].cats, r && r.tem < r.meta ? 'plat' : 'falta'); }
  if (d.ms) { muda('miss', d.ms, mapaDe('miss')[d.ms] ? null : 1); return redesenha(); }
  if (d.tri) return abreTrilha(d.tri, d.i == null ? null : +d.i);
  if (d.ps) { const k = d.ps.lastIndexOf('.'), t = D.trilhas.find(x => x.id === d.ps.slice(0, k)), i = +d.ps.slice(k + 1); marcaPasso(t, i, !passoOk(t, i)); return redesenha(); }
  if (d.cap) { const [a, z] = d.cap.split('-').map(Number), m = { ...mapaDe('miss') }, todas = Array.from({ length: z - a + 1 }, (_, i) => 'm' + (a + i)), sim = !todas.every(k => m[k]); todas.forEach(k => sim ? m[k] = 1 : delete m[k]); grava('miss', { v: m }); return redesenha(); }
});
$('#painel').addEventListener('change', e => { const n = e.target.dataset?.n; if (n) mexe(n, parseFloat(e.target.value.replace(/\./g, '').replace(',', '.')) || 0); });
function soCats(cs, f = 'falta') { pref.modo = ''; pref.filtro = f; visto.clear(); cs.forEach(c => visto.add(c)); pref.reg = -1; salvaCats(); if (f !== 'falta' && !visiveis.length) { pref.filtro = 'falta'; salvaCats(); } irMapa(); mapa.tudo(); listaCat = null; if (aba === 'mapa' || !celular()) dMapa(); aviso(cs.length > 1 ? 'Mostrando só os pontos deste objetivo.' : `Mostrando: ${D.cats[cs[0]][0]}`); }

// ---------- agora: o próximo passo, sem precisar procurar
function dAgora() {
  const el = $('#p-agora'), m = mapaDe('miss'); let n = 0; const fila = []; D.capitulos.forEach(([c, ms]) => ms.forEach(x => { n++; if (!m['m' + n]) fila.push(['m' + n, x.split('|')[0], c]); })); const prox = fila[0] || null, umaM = q => `<div class="prox"><p><b>${esc(q[1])}</b><br><span class="m">${q[2]}</span></p><button class="bt" data-ms="${q[0]}">${ic('check')}Feita</button></div>`;
  const cap = prox ? D.capitulos.findIndex(x => x[0] === prox[2]) + 1 : 9, trof = Object.values(tf).filter(Boolean).length, pode = t => !tf[t.n] && !fs[t.n] && !cumpre[t.n] && !t.platina && !t.cem;
  const alerta = cap <= 1 ? D.trofeus.filter(t => t.alerta && pode(t)) : [], fac = D.trofeus.filter(t => pode(t) && D.nivel[t.n] === 'facil' && D.como[t.n].cap <= cap).slice(0, 3), and = D.trilhas.filter(t => { const f = feitosDe(t); return f && f < t.passos.length; });
  const col = D.regras.filter(r => r.tem < r.meta && r.l).sort((a, b) => b.tem / b.meta - a.tem / a.meta).slice(0, 4);
  const vazio = !Object.keys(docs).some(k => k !== 'perfil' && k !== 'cfg');
  el.innerHTML = `<div class="dois"><button class="conta2" data-ir="platina"><b>${trof}<small>/55</small></b>troféus${barra(trof, 55)}</button><button class="conta2" data-ir="cem"><b>${pct1()}<small>%</small></b>do jogo${barra(total, 100)}</button></div>
  ${vazio ? `<div class="resumo"><h3>Já começou a jogar?</h3><p>Traga seu progresso do console e o mapa se marca sozinho.</p><button class="bt p" data-ir="dados" style="justify-self:start">${ic('plug')}Conectar</button></div>` : ''}
  ${dentro && G.est === 'local' && !vazio && Date.now() - (pref.guardou || 0) > 6048e5 ? `<div class="resumo" id="so-aqui"><h3>${semConta() ? 'Entre para não perder' : 'Guarde uma cópia'}</h3><p>Seu progresso está só neste navegador. Alguns, como o Safari do iPhone, apagam tudo depois de dias sem abrir o mapa.</p><button class="bt p" id="so-aqui-b" style="justify-self:start">${semConta() ? 'Entrar ou criar conta' : ic('copy') + 'Guardar cópia'}</button></div>` : ''}
  ${mapaDe('save').feitos && !mapaDe('save').feitos.v && !mapaDe('save').feitos.ev ? `<div class="resumo"><h3>O save agora marca mais coisas</h3><p>Eventos aleatórios, carros de destaque, armas únicas, animais e contêineres. Solte a pasta dos saves mais uma vez.</p><button class="bt p" data-ir="dados" style="justify-self:start">${ic('plug')}Abrir o save</button></div>` : ''}
  ${(n => n ? `<div class="resumo"><h3>${n === 1 ? '1 troféu' : n + ' troféus'} para você confirmar</h3><p>O mapa agora só conta os que você tem de verdade.</p><button class="bt p" data-cfab style="justify-self:start">Conferir</button></div>` : '')(D.trofeus.filter(t => fs[t.n]).length)}${cartaoHist()}
  ${alerta.map(t => `<div class="resumo alerta"><h3>Não deixe passar: ${esc(t.pt)}</h3><p>${esc(D.como[t.n].obs)}</p></div>`).join('')}
  <div><h2>Próxima missão</h2>${prox ? umaM(prox) : '<p>História completa.</p>'}${fila.length > 1 ? `<details class="mais-f" ${pref.maisM ? 'open' : ''} data-mais-m><summary>${fila.length > 15 ? 'As 15 próximas' : `As ${fila.length} que faltam`}<span class="seta">${ic('chevron-right')}</span></summary><div style="gap:0">${fila.slice(1, 15).map(umaM).join('')}</div></details>` : ''}
  ${and.map(t => `<div class="prox"><p><b>Parte ${proxDe(t) + 1}: ${esc(nomePasso(t, proxDe(t)))}</b><br><span class="m">${esc(t.nome)}</span></p><button class="bt" data-tri="${t.id}">Ir</button></div>`).join('')}</div>
  ${fac.length ? `<div><h2>Troféus fáceis</h2>${fac.map(t => linhaTrof(t, 'agora')).join('')}</div>` : ''}
  ${col.length ? `<div><h2>Para pegar no mapa</h2>${col.map(r => `<button class="prox" data-vl="${r.l}"><p><b>${esc(r.nome)}</b><br><span class="m">Faltam ${num(r.meta - r.tem)}, ${fazDe(r)}</span></p><span class="bt">${ic('map')}Ver</span></button>`).join('')}<div class="fila" style="margin-top:8px"><button class="bt p" data-modo="facil">★ Mostrar os mais fáceis</button></div></div>` : ''}`;
}

// ---------- 100%
function dCem() {
  const el = $('#p-cem'), feitos = D.linhas.filter(l => vl[l.id] >= l.pede).length, man = mapaDe('cont');
  const ganho = D.linhas.filter(l => l.id !== 'story' && vl[l.id] > 0 && vl[l.id] < l.pede).sort((a, b) => vl[b.id] / b.pede - vl[a.id] / a.pede).slice(0, 3);
  el.innerHTML = `<div class="resumo"><div style="display:flex;align-items:end;gap:10px"><span class="n">${pct1()}%</span><span style="font-weight:700;padding-bottom:2px">conclusão estimada<br>${feitos} de 35 requisitos</span></div>${barra(total, 100)}<p class="m">A história pesa 50%; tarefas opcionais, 6%; o resto, de 1% a 3% cada. No jogo a lista aparece depois dos créditos, em Progresso, Estatísticas.</p></div>
  ${ganho.length ? `<p><b>Quase lá:</b> ${ganho.map(l => `${esc(l.nome.replace(/^./, x => x.toLowerCase()))} (${fmt(l, l.pede - vl[l.id])} ${l.un ? '' : 'a mais'})`.replace(' )', ')')).join(', ')}.</p>` : ''}
  ${D.secoes.map((s, i) => `<div><h2 style="padding-bottom:10px">${s}</h2>${D.linhas.filter(l => l.sec === i).map(l => { const v = vl[l.id], ok = v >= l.pede, a = l.auto ? autoLinha(l) : 0; return `<div class="lin"><div class="a"><b ${ok ? 'style="color:var(--ok)"' : ''}>${ok ? '<span style="display:inline-block;vertical-align:-2px;margin-right:6px">' + ic('check') + '</span>' : ''}${esc(l.nome)}</b><span style="white-space:nowrap;font-weight:700">${l.un === '$' ? 'US$ ' + num(l.pede) : fmt(l, v) + (l.un ? '' : ' / ' + num(l.pede))}</span></div>${barra(v, l.pede)}
  ${l.dica ? `<p class="m">${esc(l.dica)}${l.total > l.pede ? ` Existem ${num(l.total)} no jogo: <b>pode pular ${num(l.total - l.pede)}</b>.` : ''}</p>` : l.total > l.pede ? `<p class="m">Existem ${num(l.total)} no jogo: <b>pode pular ${num(l.total - l.pede)}</b>.</p>` : ''}
  <div class="b">${passo(l.id, v, l.pede, l.un === '$' ? 5000 : 1, l.nome)}${l.cats.length ? `<button class="ver" data-vl="${l.id}">${ic('map')}${(r => r && r.tem < r.meta ? 'Ver os que faltam' : 'Ver no mapa')(D.regras.find(r => r.l === l.id))}</button>` : ''}</div>${(r => r && r.pula?.length && r.pula.length < 5 && r.tem < r.meta ? `<p class="m">Deixe para trás: ${r.pula.map(k => esc(D.cats[k]?.[0] || k)).join(', ')}.</p>` : '')(D.regras.find(r => r.l === l.id))}${a && a > (Number(man[l.id]) || 0) ? '<p class="m">Contando o que você marcou no mapa e nas missões.</p>' : ''}</div>`; }).join('')}</div>`).join('')}`;
}

// ---------- missões e trilhas
function dMissoes() {
  const el = $('#p-missoes'), m = mapaDe('miss'), ab = new Set([...el.querySelectorAll('details[open]')].map(d => d.dataset.k)); let n = 0, prox = null;
  const item = (id, pt, en, pz) => `<button class="miss" role="checkbox" aria-checked="${!!m[id]}" data-ms="${id}"><span class="marca" aria-checked="${!!m[id]}">${ic('check')}</span><span><b>${esc(pt)}</b> ${pz ? '<span class="selo">Próxima</span>' : ''}${en ? `<span class="m"><br>${esc(en)}</span>` : ''}</span></button>`;
  const cab = (k, nome, f, t, dir = '') => `<details class="grupo" data-k="${k}" ${ab.has(k) ? 'open' : ''}><summary><span class="seta">${ic('chevron-right')}</span><span>${nome}</span><span class="m">${f === t ? 'Completo' : dir || f + ' de ' + t}</span></summary>`;
  D.capitulos.forEach(([c, ms]) => ms.forEach(x => { n++; if (!prox && !m['m' + n]) prox = ['m' + n, x.split('|')[0], c]; })); n = 0;
  const cap = D.capitulos.map(([nome, ms], ci) => { const a = n + 1; n += ms.length; const f = ms.filter((_, i) => m['m' + (a + i)]).length; return `${cab('c' + ci, nome, f, ms.length)}<button class="chip" data-cap="${a}-${n}" style="margin:2px 0 8px">${f === ms.length ? 'Desmarcar capítulo' : 'Marcar capítulo inteiro'}</button>${ms.map((s, i) => item('m' + (a + i), ...s.split('|').concat('').slice(0, 2), prox && prox[0] === 'm' + (a + i))).join('')}</details>`; }).join('');
  const tr = ([id, nome, c, , obs, ms, perde]) => { const f = ms.filter((_, i) => m[id + i]).length, px = ms.findIndex((_, i) => !m[id + i]); return `${cab(id, `${esc(nome)} ${perde ? '<span class="selo">Tem prazo</span>' : ''}`, f, ms.length)}<p class="m" style="padding-bottom:6px">${c === 'Qualquer' ? 'Qualquer capítulo.' : `A partir do capítulo ${c}.`} ${esc(obs)}</p>${ms.map((s, i) => item(id + i, ...s.split('|').concat('').slice(0, 2), i === px)).join('')}</details>`; };
  const tl = t => { const f = feitosDe(t), px = proxDe(t); return `${cab('t-' + t.id, (misterio(t) ? AZUL + ' ' : '') + esc(t.nome), f, t.passos.length)}${!t.seg || revelado(t.id + '#', px < 0) ? `<p class="m" style="padding-bottom:8px">${esc(t.cap)}. Rende: ${esc(t.premio.charAt(0).toLowerCase() + t.premio.slice(1))}. ${esc(t.aviso)}</p>` : `<p class="m" style="padding-bottom:8px">${esc(t.cap)}.</p>`}${linhaBonus(bonusDe(null, t))}
    <button class="bt p" data-tri="${t.id}" style="margin-bottom:8px">${ic(f ? 'arrow-right' : 'play')}${px < 0 ? 'Rever no mapa' : f ? `Ir para a parte ${px + 1}` : 'Começar pela parte 1'}</button>${t.seg && !revelado(t.id + '#', px < 0) ? ` <button class="bt" data-rev="${t.id}#" style="margin-bottom:8px">${ic('eye')}Revelar tudo</button>` : ''}
    ${t.passos.map((q, i) => `<div style="display:grid;grid-template-columns:44px 1fr;gap:10px;align-items:start;padding:5px 0"><button class="marca num" role="checkbox" aria-checked="${passoOk(t, i)}" aria-label="Parte ${i + 1}: ${esc(nomePasso(t, i))}" data-ps="${t.id}.${i}">${passoOk(t, i) ? ic('check') : i + 1}</button><button data-tri="${t.id}" data-i="${i}" style="text-align:left;min-height:44px"><b>${esc(nomePasso(t, i))}</b> ${i === px ? '<span class="selo">Próxima</span>' : ''}${passoRev(t, i) ? q.d ? `<span class="m"><br>${esc(q.d)}</span>` : '' : q.p && acha(q.p) ? `<span class="m"><br>${esc(onde(acha(q.p)))}</span>` : ''}</button></div>`).join('')}</details>`; };
  const feitas = Object.keys(m).filter(k => /^m\d/.test(k)).length, and = D.trilhas.filter(t => { const f = feitosDe(t); return f && f < t.passos.length; });
  el.innerHTML = `<div><h2>Trilhas, em ordem</h2><p class="m" style="padding:6px 0 10px">Segredos com parte 1, 2, 3… O mapa leva você de uma para a outra.</p>${D.trilhas.map(tl).join('')}</div>
  <div><h2 style="padding-bottom:10px">História</h2>${cap}</div>
  <div><h2>Contam para “Estranhos e doidos”</h2><p class="m" style="padding:6px 0 10px">Conclua 8. Você tem ${D.tramas.filter(t => t[3] && tramaOk(t[0])).length}. Dentro de cada personagem, a ordem é a da lista.</p>${D.tramas.filter(t => t[3]).map(tr).join('')}</div><div><h2 style="padding-bottom:10px">Outros personagens</h2>${D.tramas.filter(t => !t[3]).map(tr).join('')}</div>`;
}

// Requisito que pede todos os pontos e já bateu a meta: os pontos também aparecem como feitos
function completos(anota) { progresso(); let n = 0; for (const r of D.regras) if (r.l && r.modo === 'todos' && !r.so && r.jogo === r.meta && r.tem >= r.meta) { const f = (r.ps || []).filter(p => !p.ok); if (f.length) { anota ? anota(f) : marca(f, true); n++; } } return n; }
// ---------- progresso: cada bloco é um módulo (mod-*.js) que recebe estas ferramentas
let versao = {}; const VERSAO = document.querySelector('#versao').textContent.replace(/^v/, ''); if (!dentro) document.querySelector('#versao').textContent += ' · arquivo';
const ctx = { arquivos: () => new Set([...pinos.map(p => p.f), ...Object.values(alta?.x || {}).flat()].filter(Boolean)), refaz: () => { malhaF = null; if (atual && !document.activeElement?.closest?.('#ficha textarea')) ficha(atual); if (trilha) dRota(); }, onde: () => ondeJoga(), D, KEY, linha, esc, ic, num, fmt: (l, v) => fmt(l, v), barra: (v, a) => barra(v, a), aviso, mapaDe, grava, muda, marca, restaura: t => restaura(t), trocaTudo: (t, m) => trocaTudo(t, m), redesenha: () => redesenha(), redesenhaSe: a => { if (aba === a) redesenha(); }, vl: () => vl, tf: () => tf, fs: () => fs, total: () => total, docs: () => docs, G, sinc: () => sinc, vaiMod, completos: f => completos(f), acha: a => { const i = a.indexOf('.'); return acha([a.slice(0, i), a.slice(i + 1)]); }, porCat: () => porCat, foto: () => JSON.parse(JSON.stringify(docs)) };
const MODS = window.MODULOS || [], ondeJoga = () => mapaDe('perfil').onde || pref.onde || 'ps5';
const escolheOnde = v => { pref.onde = v; salvaPref(); muda('perfil', 'onde', v); };
const quando = t => new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
function dDados() {
  const el = $('#p-dados'), on = ondeJoga(), pf = mapaDe('perfil'), sv = mapaDe('save'), ab = new Set([...el.querySelectorAll('details.grupo[open]')].map(d => d.dataset.k));
  const dobra = (k, nome, corpo) => `<details class="grupo" data-k="${k}" ${ab.has(k) ? 'open' : ''}><summary>${nome}<span class="m"></span><span class="seta">${ic('chevron-right')}</span></summary><div class="corpo mod" id="mod-${k}">${corpo}</div></details>`;
  const ab2 = new Set([...el.querySelectorAll('.socorro[open]>summary,details:not([class])[open]>summary')].map(x => x.textContent));
  el.innerHTML = `<div><h2>Onde você joga?</h2><div class="seg" role="radiogroup" aria-label="Onde você joga">${[['ps5', 'PS5'], ['xbox', 'Xbox'], ['pc', 'PC']].map(([k, n]) => `<button role="radio" aria-checked="${on === k}" data-onde="${k}">${n}</button>`).join('')}</div></div>
  ${on === 'pc' ? '<div class="resumo"><h3>Ainda não saiu para PC</h3><p>A Rockstar só lançou o GTA 6 para PS5 e Xbox Series. Quando sair, a leitura por print já funciona aqui. Enquanto isso, marque os pontos à mão.</p></div>' : ''}
  ${MODS.filter(m => m.conectar).map(m => `<div id="mod-${m.id}">${m.html(ctx)}</div>`).join('')}
  ${pf.trofQuando || sv.quando ? `<p class="m">Última leitura: ${[pf.trofQuando && 'troféus em ' + quando(pf.trofQuando), sv.quando && 'save em ' + quando(sv.quando)].filter(Boolean).join(', ')}.</p>` : ''}
  <div>${MODS.filter(m => !m.conectar).map(m => dobra(m.id, m.nome, m.html(ctx))).join('')}
  ${dobra('sobre', 'Sobre o mapa', `<p>${versao.quando ? `Versão ${VERSAO}. Mapa atualizado em ${new Date(versao.quando + 'T12:00').toLocaleDateString('pt-BR')}, com ${num(pinos.length)} pontos.` : ''}${window.EMBUTIDO ? ' Esta cópia em arquivo não se atualiza sozinha: use o link do mapa para ter sempre a versão nova.' : ''}</p>
  <p class="m">Projeto de fã, sem ligação com a Rockstar Games ou a Take-Two. Grand Theft Auto e os nomes do jogo pertencem a elas.</p><p class="m">Pontos, textos e fotos: <a href="https://github.com/fbritoferreira/gta6" target="_blank" rel="noopener">Open GTA 6 Map, de fbritoferreira</a> (CC BY 4.0; as fotos são imagens do jogo), <a href="https://gta6help.com/map/data/" target="_blank" rel="noopener">GTA6Help</a> (CC BY 4.0), <a href="https://jeanropke.github.io/GTAVIMap/" target="_blank" rel="noopener">GTAVIMap, de jeanropke</a> (pontos e a chave de cada item no save), e <a href="https://map.gtadb.org" target="_blank" rel="noopener">GTA VI Landmarks Data</a> (CC BY 4.0, de onde vêm também as fotos em alta, reduzidas para caber aqui, e as vistas de cima, dos GTA VI Map Tiles). Nomes dos eventos, veículos e armas dentro do save: <a href="https://github.com/NotHGM/gta6-hash-database" target="_blank" rel="noopener">gta6-hash-database, de NotHGM</a> (MIT), <a href="https://github.com/OnlyMoisties/gta6-native-db" target="_blank" rel="noopener">gta6-native-db</a>, <a href="https://github.com/shyncf-source/gta6-runtime-hashes" target="_blank" rel="noopener">gta6-runtime-hashes</a> (também os nomes em português do jogo) e <a href="https://github.com/ItsMK1/florinida-research-library" target="_blank" rel="noopener">Florinida Research Library</a>. Bônus de cada personagem: gtaplaybook.com, vice.com, sixshore.com e conquestcapped.com. Textos revisados e traduzidos, bases fundidas, repetidos juntados, contorno redesenhado.</p><p class="m">Passo a passo dos troféus: conferido com o <a href="https://www.powerpyx.com/gta-6-grand-theft-auto-vi-trophy-guide-roadmap/" target="_blank" rel="noopener">guia da PowerPyx</a> e escrito de novo. Leitura do save: formato descrito pelo <a href="https://github.com/NotHGM/save-garage" target="_blank" rel="noopener">Save Garage</a> e pelo <a href="https://github.com/htsecurity/GTA-VI-Save-Lab" target="_blank" rel="noopener">Save Lab</a>. Ícones: Font Awesome Free (CC BY 4.0) e desenhos próprios. Muitos pontos vêm de jogadores e podem ter erro.</p>`)}</div>`;
  if (ab2.size) el.querySelectorAll('.socorro>summary,details:not([class])>summary').forEach(x => { if (ab2.has(x.textContent)) x.parentNode.open = true; });
  el.querySelectorAll('[data-onde]').forEach(b => b.onclick = () => { escolheOnde(b.dataset.onde); redesenha(); });
  for (const m of MODS) m.liga?.(ctx, el.querySelector('#mod-' + m.id));
}
function trocaTudo(novo, motivo) { if (motivo) G.copia(motivo); const ids = new Set([...Object.keys(docs), ...Object.keys(novo)]); for (const id of ids) { if (!novo[id] && (id === 'cfg' || id === 'perfil')) continue; const c = novo[id] ? { ...novo[id] } : id.startsWith('f_') ? { ids: [] } : ['meus', 'presets', 'amigos'].includes(id) ? { lista: [] } : { v: {} }; delete c.t; delete c.h; grava(id, c); } reaplica(); aplicaFiltro(); redesenha(); }
function restaura(txt, troca) {
  let j; try { j = JSON.parse(txt); } catch { return aviso('Este código não é um backup válido.'); }
  if (j?.app !== KEY || typeof j.docs !== 'object') return aviso('Este código não é um backup deste mapa.');
  const limpo = {}; for (const [k, d] of Object.entries(j.docs)) if (/^(f_[\w-]+|cont|trof|miss|notas|meus|presets|passos|save|perfil|cfg|amigos|ocultos)$/.test(k) && d && typeof d === 'object') { if (Array.isArray(d.ids)) limpo[k] = { ids: d.ids.filter(x => typeof x === 'string').slice(0, 5000) }; else if (Array.isArray(d.lista)) limpo[k] = k === 'amigos' ? { lista: d.lista.filter(x => x && Array.isArray(x.t)).map(x => ({ n: String(x.n).slice(0, 20), c: +x.c || 0, t: x.t.filter(Number.isInteger) })) } : { lista: d.lista.filter(x => x && typeof x === 'object').map(x => Array.isArray(x.c) ? { n: String(x.n).slice(0, 24), c: x.c.filter(c => D.cats[c]) } : { id: String(x.id), nome: String(x.nome).slice(0, 60), x: +x.x || 0, y: +x.y || 0, cor: /^#[0-9a-f]{6}$/i.test(x.cor) ? x.cor : '#e8475a', ...(x.ok ? { ok: true } : {}) }) }; else if (d.v && typeof d.v === 'object') limpo[k] = { v: d.v }; }
  const antes = JSON.parse(JSON.stringify(docs)); trocaTudo(troca ? limpo : G.juntaDocs(limpo), 'Antes de abrir um backup'); aviso(troca ? 'Backup restaurado.' : 'Progresso juntado com o que já estava aqui.', 'Desfazer', () => trocaTudo(antes));
}
const ESTADO = { abrindo: ['Abrindo…', 'Conferindo o que está salvo na sua conta.', 'cloud-arrow-up'], indo: ['Salvando…', 'Já está salvo neste aparelho. Falta só chegar na sua conta.', 'cloud-arrow-up'], salvo: ['Salvo na conta', 'Tudo salvo na sua conta e neste aparelho. Abra este mapa no PC ou no celular e o progresso aparece.', 'check'], espera: ['Salvo aqui', 'Sem conexão com a sua conta agora. Está salvo neste aparelho e sobe sozinho quando a conexão voltar.', 'cloud-arrow-up'], cheio: ['Salvo aqui', 'O espaço da conta acabou. O progresso continua salvo neste aparelho; baixe um backup.', 'cloud-arrow-up'], local: ['Só aqui', 'O progresso está salvo neste navegador. Abra o mapa sempre por ele. Para levar a outro aparelho, use “Copiar meu progresso” e cole lá.', 'cloud-arrow-up'] };
let sinc = ESTADO.abrindo;
function dizSinc(e) { if (e === 'local' && sinc[0] !== ESTADO.local[0] && aba === 'agora') setTimeout(redesenha); sinc = e === 'local' && semConta() ? ['Só aqui', 'O progresso está salvo só neste aparelho. Entre na sua conta para ele aparecer nos outros.', 'cloud-arrow-up'] : ESTADO[e] || ESTADO.local; const b = $('#nuvem'); b.className = 'nuvem ' + e; b.innerHTML = ic(sinc[2]) + `<span>${sinc[0]}</span>`; b.title = sinc[1]; b.setAttribute('aria-label', sinc[0] + '. ' + sinc[1]); const t = $('#sinc'); if (t) t.textContent = sinc[1] + (G.falhou ? ' Atenção: este navegador está sem espaço para guardar.' : ''); }
async function conecta() {
  $('#nuvem').onclick = () => vaiMod(semConta() ? 'conta' : 'backup'); document.addEventListener('click', e => { if (e.target.closest?.('#so-aqui-b')) { if (semConta()) return vaiMod('conta'); pref.guardou = Date.now(); salvaPref(); vaiMod('backup'); const l = document.querySelector('#mod-backup details:not(#bk-v)'); if (l) l.open = true; } }); if (G.est === 'abrindo') dizSinc('abrindo'); G.conecta(); if (!window.claude?.use) return;
  claude.use('db').then(d => { if (!d) return; ajustes = d.collection('ajustes'); ajustes.onSnapshot(s => { const t = {}; for (const x of s.docs) Object.assign(t, x.data()?.tira || {}); if (JSON.stringify(t) === JSON.stringify(tirados)) return; tirados = t; chegou(); }, () => { ajustes = null; }); }).catch(() => {});
}
// Só pergunta onde a pessoa joga depois de saber se a conta já responde isso
function confereTrof() {
  const pf = mapaDe('perfil'); if (!pf.trofQuando || pf.trofV || window.claude?.use && !G.col) return;
  const q = Math.floor(pf.trofQuando / 1000), h = docs.trof?.h || {}, v = { ...mapaDe('trof') }; let n = 0; for (const k in v) if (v[k] === 1 && (h[k] || 0) >= q - 900 && (h[k] || 0) <= q + 5) { v[k] = 2; n++; }
  if (n) { G.copia('Antes de conferir os troféus'); grava('trof', { v }); } muda('perfil', 'trofV', 1); if (n) redesenha();
}
async function entra(volta) {
  await G.pronto; pronto = true; confereTrof(); const c = mapaDe('cfg'); if (!tinhaPref && Object.keys(c).length) { for (const k of LEVA) if (c[k] !== undefined && (k !== 'comOk' || c.v22)) pref[k] = c[k]; pref.v3 = 1; visto.clear(); pref.cats.forEach(k => visto.add(k)); ceu(pref.ceu); aplicaFiltro(); redesenha(); }
  if (!pref.onde && !mapaDe('perfil').onde && mapaDe('save').quando) pref.onde = 'ps5'; // já tem save no mapa: não pergunta de novo no celular
  salvaPref(); if (!pref.onde && !mapaDe('perfil').onde && !volta) oi();
}

// ---------- início
async function baixa(url, a, z) {
  if (window.EMBUTIDO?.[url]) return window.EMBUTIDO[url];
  const r = await fetch(url); if (!r.ok) throw 0; if (!r.body) return r.json();
  const le = r.body.getReader(), p = []; let n = 0; for (;;) { const { done, value } = await le.read(); if (done) break; p.push(value); n += value.length; $('#carga-i').style.width = a + (z - a) * Math.min(1, n / 1000000) + '%'; }
  return JSON.parse(await new Blob(p).text());
}
const fetchTextos = () => baixa('textos.json', 100, 100).then(montaTextos).catch(() => aviso('As descrições não carregaram. Recarregue a página.'));
const ceu = n => { document.documentElement.dataset.ceu = n; mapa.tema(n); };
const topo = p => (p.seq ? ' <span class="selo seq">★ Sequência</span>' : '') + (p.top ? ' <span class="selo top">★ Imperdível</span>' : '');
function dica(o, X, Y) { // nome ao passar o mouse
  const b = $('#dica'); if (!o) { b.hidden = true; return; } const p = o.p[0]; let t = p.nome + (p.seq ? ' ★ Tem sequência' : p.top ? ' ★ Imperdível' : p.facil ? ' ★' : '');
  if (o.p.length > 1) { const n = {}; for (const q of o.p) n[q.cat] = (n[q.cat] || 0) + 1; const l = Object.entries(n).sort((a, b) => b[1] - a[1]); t = `${num(o.p.length)} pontos: ` + l.slice(0, 3).map(([k, q]) => `${D.cats[k]?.[0] || 'Meus pontos'} ${q}`).join(', ') + (l.length > 3 ? '…' : ''); }
  if (b.textContent !== t) b.textContent = t; b.hidden = false; const dir = X > mapa.W - mapa.mD - 280; b.style.transform = `translate(${Math.round(dir ? X - 16 : X + 16)}px,${Math.round(Y - 16)}px)${dir ? ' translateX(-100%)' : ''}`;
}
function oi() { // primeira vez: uma pergunta só
  const b = $('#oi'); b.hidden = false; b.innerHTML = `<div class="cartao"><h2>Onde você joga?</h2><p>O mapa já abre mostrando só o que falta para a platina.</p><div class="seg">${[['ps5', 'PS5'], ['xbox', 'Xbox'], ['pc', 'PC']].map(([k, n]) => `<button data-o="${k}">${n}</button>`).join('')}</div></div>`;
  b.querySelectorAll('[data-o]').forEach(x => x.onclick = () => { escolheOnde(x.dataset.o); b.innerHTML = `<div class="cartao"><h2>Tudo pronto</h2><p>Toque num ponto para ver onde fica e marcar como feito. O que você marca é só seu: ninguém mais vê.</p>${semConta() ? `<button class="bt p" id="oi-e">Entrar ou criar conta</button><p class="m">Com a conta, o progresso é o mesmo no PC e no celular. Dá para fazer depois.</p>` : `<button class="bt p" id="oi-c">${ic('plug')}Trazer meu progresso</button>`}<button class="bt" id="oi-m">Ir para o mapa</button></div>`; $('#oi-m').onclick = () => { b.hidden = true; }; if ($('#oi-c')) $('#oi-c').onclick = () => { b.hidden = true; abre('dados'); }; if ($('#oi-e')) $('#oi-e').onclick = () => { b.hidden = true; vaiMod('conta'); }; });
}
async function comeca(volta) {
  mapa = new Mapa($('#mapa'), IC, window.LUGARES); mapa.on.toque = escolhe; mapa.on.longo = novoPonto; mapa.on.passa = dica; ceu(pref.ceu); if (window.__teste) window.__mapa = mapa;
  $('#ctl').innerHTML = `<button id="c-mais" aria-label="Aproximar" title="Aproximar">${ic('plus')}</button><button id="c-menos" aria-label="Afastar" title="Afastar">${ic('minus')}</button><button id="c-tudo" aria-label="Ver Leonida inteira" title="Leonida inteira">${ic('expand')}</button><button id="c-rota" aria-label="Montar rota com os pontos que faltam na tela" title="Rota pelos pontos na tela">${ic('route')}</button>`;
  vidro(); ceu(pref.ceu); lados({}); $('#b-lado').onclick = () => lados({ lado: !pref.lado }); $('#b-dir').onclick = () => lados({ dir: !('dir' in app.dataset) }); mapa.on.quadro = poeFicha; mapa.on.tamanho = () => { bordas(); if (!$('#ficha').hidden) prende(ancora, false); };
  telaP.addEventListener('change', () => { lados({}); ficha(null); abre(celular() ? 'mapa' : pref.sub, true); }); if (!volta) mapa.tudo(false);
  $('#c-rota').onclick = () => criaRota(); $('#c-tudo').onclick = () => mapa.tudo(); $('#c-mais').onclick = () => mapa.zoom(1.8, undefined, undefined, true); $('#c-menos').onclick = () => mapa.zoom(1 / 1.8, undefined, undefined, true);
  $('#modo').onclick = () => $('#b-camadas').click(); dModo();
  $('#b-camadas').onclick = () => { const s = !app.dataset.sheet; if (s) { ficha(null); if (aba !== 'mapa') abre('mapa'); dMapa(); } folha(s); }; folha(false);
  caixaBusca($('#busca-m'), 'q-m'); document.fonts?.ready.then(() => { mapa.letras(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && $('#tela').hidden) { if (!$('#ficha').hidden) ficha(null); else if (app.dataset.sheet) folha(false); else if (rota) fechaRota(); else if (perto) fechaPerto(); } });
  if (volta?.v) { mapa.fixo = true; Object.assign(mapa, volta.v); }
  const lp = !window.claude && location.hash.match(/^#p=([\w-]+)$/); if (lp) { history.replaceState(null, '', location.pathname); try { const u = Uint8Array.from(atob(lp[1].replace(/-/g, '+').replace(/_/g, '/')), x => x.charCodeAt(0)); restaura(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()); } catch { aviso('Este link de progresso não é válido.'); } }
  progresso(); const h = location.hash.slice(1); abre(volta?.aba || (TELAS.includes(h) ? h : 'mapa'), !TELAS.includes(h));
  try {
    const [geo, pin, igual, ver] = await Promise.all([baixa('geo.json', 4, 50), baixa('pins.json', 50, 100), baixa('iguais.json', 50, 50).catch(() => ({})), baixa('versao.json', 50, 50).catch(() => ({}))]); apel = igual.apelidos || {}; gemeos = igual.gemeos || {}; versao = ver;
    mapa.carrega(geo); montaPinos(pin); redesenha(); $('#carga').hidden = true; entra(volta); fetchTextos(); baixa('fotos.json', 100, 100).then(j => { alta = j; if (atual && !atual.meu) ficha(atual, true); }).catch(() => {});
    if (volta?.sel) { const p = [...meusPinos, ...(porCat[volta.sel[0]] || [])].find(p => p.id === volta.sel[1]); if (p) { ficha(p); if (volta.nota) { $('#fn').value = volta.nota; $('#fn').oninput({ target: $('#fn') }); } } }
  } catch (e) { $('#carga').innerHTML = 'O mapa não carregou. Verifique a internet e abra de novo.'; throw e; }
  for (const m of MODS) m.inicia?.(ctx);
  conecta();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ aba, v: mapa && { x: mapa.x, y: mapa.y, s: mapa.s }, sel: atual && [atual.cat, atual.id], nota: rascunho?.[1] }));
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TELAS.includes(h) && h !== aba) abre(h); });
if (hot?.ready) hot.ready(comeca); else comeca(hot?.data);
}
