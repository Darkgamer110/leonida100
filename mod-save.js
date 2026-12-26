// Módulo 2 de "Conectar": o save completo, passo a passo. O save sai do console pelo Save Garage e é só lido aqui, no aparelho da pessoa.
(window.MODULOS ||= []).push((() => {
  let slots = null, qual = null, espia = null, soltos = null, msg = '', lendo = false, aberto = null;
  const FAM = { cartas: 'Cartas', meteorites: 'Meteoritos', 'waink-scans': 'Leituras do WAiNK', underwater: 'Descobertas no fundo do mar', reading: 'Revistas e livros', 'kenton-relics': 'Peças do Kenton', murals: 'Murais', 'cocaine-flamingos': 'Flamingos', 'ahol-street-art': 'Arte de rua Ahol', doubloons: 'Dobrões', 'luxury-watches': 'Relógios', 'tattoo-magazines': 'Revistas de tatuagem', 'style-magazines': 'Revistas de estilo', 'book-swaps': 'Trocas de livros', basketball: 'Cestas de basquete' };
  const mudancas = (c, d) => Object.entries(d.linhas).filter(([k, n]) => c.linha[k] && n !== c.vl()[k]);
  const PASTA = '%LOCALAPPDATA%\\SaveGarage', toque = () => matchMedia('(pointer:coarse)').matches;
  const pedes = c => Object.fromEntries(c.D.linhas.map(l => [l.id, l.pede]));
  // Pasta do Save Garage. Cada download fica em consoles/<PS5>/sessions/<data>: em lib, TODOS os slots como vieram do PS5 (fechados);
  // em dec, só os que a pessoa já abriu no programa (ele abre um ou dois sozinho). Por isso a lista junta os dois lados.
  const INTERNO = n => n === 'sdimg_sce_sdmemory' ? 'memory.dat' : n.replace('sdimg_SAVEDATA', '');
  const EPOCA = t => t > 1577836800 && t < 4102444800 ? t * 1000 : 0;
  async function ficha(f) { // param.sfo: nome da missão e hora do save
    const d = new DataView(await f.arrayBuffer()), kt = d.getUint32(8, true), dt = d.getUint32(12, true), n = d.getUint32(16, true), u = new Uint8Array(d.buffer), out = {}, lê = (a, z) => new TextDecoder().decode(u.subarray(a, z)).split('\0')[0];
    for (let i = 0; i < n && i < 64; i++) { const o = 20 + i * 16, k = lê(kt + d.getUint16(o, true), kt + d.getUint16(o, true) + 40), ini = dt + d.getUint32(o + 12, true), tam = d.getUint32(o + 4, true); if (k === 'SUBTITLE') out.titulo = lê(ini, ini + tam).replace(/^\(Autosave\)\s*/, '').trim(); if (k === 'PARAMS' && tam >= 112) out.hora = EPOCA(Number(d.getBigUint64(ini + 0x68, true))); }
    return out;
  }
  function horas(txt) { // manifest.json: hora de cada slot, mesmo dos fechados
    const h = {}; for (const e of Object.values(JSON.parse(txt))) for (const r of e?.files || []) if (/^sdimg_/.test(r?.file) && /^[0-9a-f]{500,}$/i.test(r.header || '')) { const b = Uint8Array.from(r.header.slice(0xD0 * 2, 0xD0 * 2 + 16).match(/../g), x => parseInt(x, 16)), t = EPOCA(Number(new DataView(b.buffer).getBigUint64(0, true))); if (t) h[INTERNO(r.file)] = t; } return h;
  }
  async function lerPasta(arqs, c) { // [[caminho, arquivo]] -> todos os slots do download mais novo
    const G = new Map(), g = k => G.get(k) || G.set(k, { k, dec: {}, sfo: {}, img: new Set(), man: [], t: 0 }).get(k); let m;
    for (const [p, f] of arqs) {
      if (/(?:^|\/)(?:mod|encrypted|orig|edited|upload|before-recovery)\//.test(p)) continue;
      if (m = p.match(/^(.*?)(?:^|\/)dec\/(sdimg_[^/]+)\/(SARC\d{4}|memory\.dat)$/)) { const x = g(m[1]); x.dec[INTERNO(m[2])] = f; x.t = Math.max(x.t, f.lastModified); }
      else if (m = p.match(/^(.*?)(?:^|\/)dec\/(sdimg_[^/]+)\/sce_sys\/param\.sfo$/)) g(m[1]).sfo[INTERNO(m[2])] = f;
      else if (m = p.match(/^(.*?)(?:^|\/)lib\/(?:.*\/)?(sdimg_(?:SAVEDATASARC\d{4}|sce_sdmemory))$/)) g(m[1]).img.add(INTERNO(m[2]));
      else if (m = p.match(/^(.*?)(?:^|\/)lib\/(?:.*\/)?manifest\.json$/)) g(m[1]).man.push(f);
      else if (m = p.match(/^(.*?)(?:sdimg_[^/]+\/)?(SARC\d{4}|memory\.dat)$/)) { const x = g(m[1]); x.dec[m[2]] = f; x.t = Math.max(x.t, f.lastModified); }
    }
    const data = x => (x.k.match(/(\d{8}-\d{6})(?!.*\d{8}-\d{6})/) || [])[1] || new Date(x.t || 0).toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
    const L = [...G.values()].filter(x => Object.keys(x.dec).length || x.img.size).sort((a, b) => data(b).localeCompare(data(a)));
    if (!L.length) throw { message: 'Não achei save nesta pasta. Ela precisa ser a pasta SaveGarage ou a pasta consoles, que fica dentro dela.' };
    const novo = L.find(x => x.img.size) || L[0], nomes = new Set([...novo.img, ...Object.keys(novo.dec)]); if (!novo.img.size) for (const x of L) Object.keys(x.dec).forEach(n => nomes.add(n));
    let hs = {}; for (const f of novo.man) try { Object.assign(hs, horas(await f.text())); } catch {}
    const out = [];
    for (const n of nomes) { // o slot pode ter sido aberto num download anterior: serve também, com a data dele
      const s = { nome: n, hora: hs[n] || 0, titulo: '', dados: null, erro: '' };
      for (const x of [novo, ...L.filter(x => x !== novo)]) { const f = x.dec[n]; if (!f || f.size > 120e6) continue; let i = {}; if (x.sfo[n]) try { i = await ficha(x.sfo[n]); } catch {} try { s.dados = (await lerSave(await f.arrayBuffer(), n, pedes(c)))[0].dados; s.titulo = i.titulo || ''; const h = i.hora || (x === novo ? hs[n] : 0) || f.lastModified; s.velho = x !== novo && hs[n] && Math.abs(hs[n] - h) > 2000 ? h : 0; s.hora = s.velho ? hs[n] : h; break; } catch (e) { s.erro = e?.code || 'erro'; } }
      out.push(s);
    }
    return out.sort((a, b) => (a.nome === 'memory.dat' ? -1 : b.nome === 'memory.dat' ? 1 : a.nome.localeCompare(b.nome)));
  }
  // ---- arquivo de "Exportar progresso" do Save Garage: um save só, com cada item feito ou não
  const LINHA = { optionaltasks: 'optional', bankjobs: 'banks', paydayloans: 'payday', smashngrabs: 'smash', markedbills: 'bills', vehiclesfenced: 'vehfenced', cardsets: 'cards', racechallenges: 'racegold', shootingranges: 'shooting', videogames: 'arcade' };
  const CONTA = { bookswaps: 'book-swaps', watches: 'luxury-watches', underwater: 'underwater', playlists: 'playlists', 'street-art': 'ahol-street-art', meteorites: 'meteorites', cards: '', magazines: '' };
  const LISTA = { 'stunt-jumps': 'stunt-jumps', 'base-jumps': 'base-jumps', 'under-bridges': 'under-the-bridge', 'knife-flights': 'knife-flights', hoops: 'basketball', doubloons: 'doubloons' };
  const POR_TITULO = { skunkapeology101: ['side-missions.side-mission-040', 'side-missions.side-mission-050', 'side-missions.side-mission-051', 'side-missions.side-mission-052'], thefinalflush: ['side-missions.side-mission-046', 'side-missions.side-mission-047'], sistersofthesea: ['side-missions.strangers-011'] };
  const chapa = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '').replace(/^maritimedisputes$/, 'maritimedispute');
  let porTit; const missoes = c => { if (!porTit) { porTit = {}; let n = 0; const poe = (t, k) => { const [pt, en] = t.split('|'); (porTit[chapa(en || pt)] ||= []).push(k); }; c.D.capitulos.forEach(([, l]) => l.forEach(t => poe(t, 'm' + ++n))); c.D.tramas.forEach(q => q[5].forEach((t, i) => poe(t, q[0] + i))); } return porTit; };
  // {item do save: feito ou não} -> pontos do mapa (sim, nao) e missões (msim, mnao)
  function liga(feito, out, c) {
    const SG = c.D.sg, põe = (a, sim) => (sim ? out.sim : out.nao).push(a); Object.assign(out, { sim: [], nao: [], msim: [], mnao: [] });
    for (const [cat, [nosso, m]] of Object.entries(SG.um)) for (const [k, id] of Object.entries(m)) { const f = feito.get(cat + ':' + k); if (f !== undefined) põe(nosso ? nosso + '.' + id : id, f); }
    for (const [cat, m] of Object.entries(SG.col)) for (const [h, ids] of Object.entries(m)) { const f = feito.get('c:' + h); if (f !== undefined) for (const id of ids.split(' ')) põe(cat + '.' + id, f); }
    for (const [ks, ps] of SG.grupos) { let n = 0, s = 0; const conta = v => { n++; if (v) s++; }; for (const k of ks) if (feito.has(k)) conta(feito.get(k)); if (n && s === n) ps.forEach(p => põe(p, true)); else if (n && !s) ps.forEach(p => põe(p, false)); }
    const ja = new Set(out.sim); for (const [ks, ps] of SG.mais || []) if (ks.split(' ').some(k => feito.get(k))) for (const p of ps.split(' ')) if (!ja.has(p)) { ja.add(p); out.sim.push(p); } // basta uma das chaves; o que falta não vira "não feito"
    const T = missoes(c); for (const [k, f] of feito) if (k.startsWith('m:')) { const t = k.slice(2); (T[t] || []).forEach(q => (f ? out.msim : out.mnao).push(q)); (POR_TITULO[t] || []).forEach(p => põe(p, f)); }
    return out;
  }
  const ligado = (d, c) => { if (d.itens && !d.sim) liga(new Map(Object.entries(d.itens)), d, c); return d; }; // save do jogo: liga na primeira vez que precisar
  function lerProgresso(j, c) {
    if (j?.format !== 'save-garage-progress' || !Array.isArray(j.items)) throw { code: 'outro_json', message: j?.app === c.KEY ? 'Este arquivo é um backup do mapa, não um save. Abra ele em “Backup”, mais abaixo.' : 'Este não é o arquivo do save. O certo se chama save-garage-progress e vem do botão “Baixar JSON”, em “Exportar progresso”.' };
    const out = { linhas: {}, total: j.overall?.percent ?? null, familias: {}, estandes: null, sim: [], nao: [], msim: [], mnao: [], exportado: Date.parse(j.exportedAt) || 0 }, feito = new Map(), fam = {}, SG = c.D.sg;
    for (const l of j.checklist || []) { const k = LINHA[l.id] || l.id, v = l.id === 'story' ? Math.round((l.percent ?? 0) * 10) / 10 : l.value; if (c.linha[k] && v != null && isFinite(v)) out.linhas[k] = Number(v); }
    for (const i of j.items) { feito.set(i.id, !!i.done); const f = fam[i.category] ||= [0, 0]; f[1]++; if (i.done) f[0]++; }
    const cor = j.items.filter(i => i.category === 'races'); if (cor.length && cor.every(i => i.done)) for (const [ks] of SG.grupos) if (ks[0].startsWith('race-groups:')) feito.set(ks[0], true);
    for (const i of j.items) if (i.category === 'story-missions' || i.category === 'side-missions') { const t = 'm:' + chapa(i.name); feito.set(t, feito.get(t) || !!i.done); }
    liga(feito, out, c);
    for (const [k, n] of Object.entries(LISTA)) if (fam[k]) out.familias[n] = fam[k];
    for (const x of j.categories || []) if (!x.listed && CONTA[x.id] && x.total) out.familias[CONTA[x.id]] = [x.done, x.total];
    if (out.familias['under-the-bridge']) { const t = ['stunt-jumps', 'base-jumps', 'under-the-bridge', 'knife-flights'].reduce((a, k) => a + (out.familias[k]?.[0] || 0), 0); if (t) out.linhas.stunts = Math.max(out.linhas.stunts || 0, t); } // a tela do jogo para em 300
    // dois requisitos vêm juntos, só em porcentagem: um é flamingos, o outro playlists (0, 50 ou 100)
    const p = (j.checklist || []).filter(l => /^flamingos_or_playlists/.test(l.id)).map(l => Math.round(l.percent ?? 0)), meio = v => v === 0 || v === 50 || v === 100;
    if (p.length === 2) { const a = meio(p[0]) ? meio(p[1]) ? p[0] === p[1] ? p[0] : null : p[1] : p[0]; if (a !== null) { out.linhas.flamingos = a; out.linhas.playlists = Math.round((a === p[0] ? p[1] : p[0]) * 2 / 100); } }
    if (!Object.keys(out.linhas).length && !feito.size) throw { code: 'vazio', message: 'O arquivo veio vazio. No Save Garage, espere o save terminar de abrir e baixe o JSON de novo.' };
    return out;
  }
  // Anota na conta o que aconteceu na última leitura, para dar para descobrir a causa quando algo falha
  const limpo = p => String(p).replace(/\b[0-9A-F]{12}\b/gi, 'PS5').slice(-90);
  function anota(c, tipo, ok, nomes, erro) { try { c.muda('diag', 'leitura', { t: Date.now(), tipo, ok, n: nomes.length, nomes: nomes.slice(0, 25).map(limpo), erro: erro ? String(erro.code || '') + ' ' + String(erro.message || erro).slice(0, 200) : '', nav: navigator.userAgent.slice(0, 120) }); } catch {} }
  const nomeSave = n => { const b = n.split('/').pop(), m = b.match(/^SARC(\d{4})$/); return b === 'memory.dat' || b === 'SARC0015' ? 'Save automático' : m ? 'Save manual ' + (+m[1] + 1) : b; };
  // Com um save só, já escolhe. Com vários, quem escolhe é a pessoa; se ela já escolheu um antes, ele volta marcado.
  function escolhe(c) { const u = c.mapaDe('save').qual, i = slots.findIndex(s => s.nome === u && s.dados); qual = slots.length === 1 && slots[0].dados ? 0 : i >= 0 ? i : null; espia = null; }
  async function abre(c, faz, tipo, nomes) { slots = null; qual = null; msg = ''; feito = null; lendo = true; c.redesenha(); let er = null; try { slots = await faz(); if (slots) escolhe(c); } catch (x) { er = x; msg = x?.message || 'Não consegui ler este arquivo.'; } lendo = false; anota(c, tipo, !er, nomes?.() || [], er); c.redesenha(); c.vaiMod('save'); }
  async function umArquivo(c, f) {
    let txt = ''; try { txt = new TextDecoder().decode(await f.slice(0, 400).arrayBuffer()).replace(/^\uFEFF/, '').trimStart(); } catch {}
    if (/^category,category_name/.test(txt)) { msg = 'Esse é o CSV. No mesmo lugar, clique no botão ao lado, “Baixar JSON”, e abra esse outro arquivo.'; feito = null; anota(c, 'csv', false, [f.name], msg); c.redesenha(); return c.vaiMod('save'); }
    if (txt[0] === '{') { // o arquivo já é de um save só: entra direto, com Desfazer
      slots = null; qual = null; msg = ''; feito = null; lendo = true; c.redesenha(); let d = null, er = null;
      try { let j; try { j = JSON.parse((await f.text()).replace(/^\uFEFF/, '')); } catch { throw { code: 'cortado', message: 'O arquivo veio incompleto. Baixe o JSON de novo no Save Garage.' }; } d = lerProgresso(j, c); } catch (x) { er = x; msg = x?.message || 'Não consegui ler este arquivo.'; }
      lendo = false; if (d) aplica(c, { nome: 'json', dados: d }); anota(c, 'json', !er, [f.name], er); c.redesenha(); return c.vaiMod('save');
    }
    return abre(c, async () => { if (f.size > 120e6) throw { message: 'Arquivo grande demais para ser um save.' }; soltos = null; return (await lerSave(await f.arrayBuffer(), f.name, pedes(c))).map(s => ({ ...s, titulo: '', hora: f.lastModified })); }, 'arquivo', () => [f.name + ' ' + f.size]);
  }
  // Põe um save no mapa. O que o save anterior marcou sozinho sai antes; o que a pessoa marcou à mão fica.
  let feito = null;
  const antigo = c => { const f = c.mapaDe('save').feitos; return !!f && !f.v && !f.ev; }; // save lido antes de o mapa saber ler eventos, carros e armas
  const NOVOS = ['random-events', 'standout-vehicles', 'unique-weapons', 'rare-animals', 'hunting', 'fishing', 'contact-cars', 'scoop-containers'];
  const novos = (d, c) => { const n = {}; for (const k of d.sim || []) { const q = k.slice(0, k.indexOf('.')); if (NOVOS.includes(q)) n[q] = (n[q] || 0) + 1; } return NOVOS.filter(k => n[k]).map(k => `${c.esc(c.D.cats[k][0][0].toLowerCase() + c.D.cats[k][0].slice(1))} (${n[k]})`).join(', '); };
  function aplica(c, s) {
    const d = ligado(s.dados, c), antes = c.foto(), velho = c.mapaDe('save'); c.G.copia('Antes de usar um save'); const v = { ...c.mapaDe('cont') }, nums = mudancas(c, d).length; for (const [k, n] of Object.entries(d.linhas)) if (c.linha[k]) v[k] = n;
    for (const [k, ids] of Object.entries(velho.auto || {})) { const t = new Set(ids), ps = (c.porCat()[k] || []).filter(p => p.ok && t.has(p.id)); if (ps.length) c.marca(ps, false); }
    const m = { ...c.mapaDe('miss') }; for (const k of velho.autoM || []) delete m[k];
    c.grava('cont', { v }); const fez = {}, põe = ps => { const f = [...new Set(ps)].filter(p => p && !p.ok); for (const p of f) (fez[p.cat] ||= []).push(p.id); if (f.length) c.marca(f, true); return f.length; };
    let n = põe((d.sim || []).map(c.acha)), ch = 0; for (const [k, [a, t]] of Object.entries(d.familias)) if (a === t && c.porCat()[k]) { const q = põe(c.porCat()[k]); n += q; if (q) ch++; } ch += c.completos(ps => { n += põe(ps); });
    const nm = (d.msim || []).filter(k => !m[k]); nm.forEach(k => m[k] = 1); if (d.msim) c.grava('miss', { v: m });
    const it = {}; for (const [k, v] of Object.entries(d.itens || {})) if (v) { const i = k.indexOf(':'); (it[k.slice(0, i)] ||= []).push(k.slice(i + 1)); }
    c.grava('save', { v: { fam: d.familias, total: d.total, estandes: d.estandes, quando: Date.now(), qual: s.nome, auto: fez, autoM: nm, ...(d.itens ? { feitos: Object.fromEntries(Object.entries(it).map(([k, l]) => [k, l.join(' ')])), lig: c.D.sg.v } : {}) } });
    const sp = (d.nao || []).map(c.acha).filter(p => p?.ok), sm = (d.mnao || []).filter(k => m[k]), nome = s.nome === 'json' ? `Save com ${pc(d.total ?? 0)}` : nomeSave(s.nome);
    feito = { nome, total: d.total, pontos: (d.sim || []).length || n, miss: (d.msim || []).length, nums, sp, sm, antes, exato: !!d.sim, novos: novos(d, c) }; slots = null; qual = null; c.redesenha();
    c.aviso(`${nome} em uso.${d.sim ? '' : ch ? ` ${ch} ${ch === 1 ? 'coleção completa foi marcada' : 'coleções completas foram marcadas'}.` : ''}`, 'Desfazer', () => { c.trocaTudo(antes); feito = null; c.redesenha(); });
  }
  // O mapa ganhou pontos ou ligações novas: usa o que ficou guardado do save, sem pedir o arquivo de novo. O que a pessoa já mexeu à mão fica como está.
  function religaSave(c) {
    const sv = { ...c.mapaDe('save') }; if (!sv.feitos || sv.lig === c.D.sg.v || !c.D.sg.v) return; const m = new Map(); for (const [k, l] of Object.entries(sv.feitos)) for (const x of l.split(' ')) if (x) m.set(k + ':' + x, true);
    const VAR = 'meditations:8335543e', ja = (sv.feitos.meditations || '').split(' ').filter(Boolean).length; if (!m.has(VAR) && c.mapaDe('cont').meditation === ja + 1) { m.set(VAR, true); sv.feitos = { ...sv.feitos, meditations: ((sv.feitos.meditations || '') + ' 8335543e').trim() }; }
    for (const [ks] of c.D.sg.grupos) for (const k of ks) if (!m.has(k)) m.set(k, false);
    const d = liga(m, {}, c), auto = { ...sv.auto }, f = d.sim.map(c.acha).filter(p => p && !p.ok && c.G.docs['f_' + p.cat]?.h?.[p.id] === undefined); for (const p of f) auto[p.cat] = [...(auto[p.cat] || []), p.id];
    c.grava('save', { v: { ...sv, auto, lig: c.D.sg.v } }); if (f.length) c.marca(f, true); if (antigo(c)) c.aviso('O save agora marca eventos aleatórios, carros e armas. Solte a pasta mais uma vez.', 'Abrir', () => c.vaiMod('save')); else if (f.length) c.aviso(`${f.length === 1 ? 'Mais 1 ponto do seu save foi marcado' : `Mais ${f.length} pontos do seu save foram marcados`}.`);
  }
  const nomes = (F, c) => { const M = {}; for (const [t, l] of Object.entries(missoes(c))) for (const k of l) M[k] = nomeMissao(k, c) || t; const l = [...F.sp.map(p => `${p.nome}${p.lugar ? ` (${p.lugar})` : ''}`), ...F.sm.map(k => 'missão ' + (M[k] || k))]; return l.slice(0, 6).join('; ') + (l.length > 6 ? ` e mais ${l.length - 6}` : ''); };
  const nomeMissao = (k, c) => { let n = 0, r; c.D.capitulos.forEach(([, l]) => l.forEach(t => { if (k === 'm' + ++n) r = t; })); c.D.tramas.forEach(q => q[5].forEach((t, i) => { if (k === q[0] + i) r = t; })); return r && r.split('|')[0]; };
  const pc = t => t.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%', pl = (n, a, b) => `<b>${n.toLocaleString('pt-BR')}</b> ${n === 1 ? a : b}`;
  // Arrastar a pasta (ou o arquivo) para qualquer lugar do mapa
  async function soltou(c, itens) {
    const solto = itens[0]?.getAsFile?.(), ents = itens.map(i => i.webkitGetAsEntry?.()).filter(Boolean), out = []; if (!ents.length) return solto && umArquivo(c, solto);
    if (ents.length === 1 && ents[0].isFile) { const f = await new Promise((r, n) => ents[0].file(r, n)); if (/\.zip$/i.test(f.name) && f.size > 60e6) return c.vaiMod('fotos'), window.FOTOS?.abre?.(f); return umArquivo(c, f); }
    soltos = ents; relê(c);
  }
  // Lê (ou lê de novo) as pastas soltas no mapa. Dos arquivos grandes de lib só interessa o nome.
  function relê(c) {
    const vi = []; abre(c, async () => {
      const out = []; let n = 0; const arq = e => new Promise((r, x) => e.file(r, x));
      const anda = async (e, p) => { if (n++ > 60000) return; if (e.isFile) { if (/^save-garage-progress.*\.json$/.test(e.name)) (soltos.json ||= []).push(await arq(e)); else if (/^(SARC\d{4}|memory\.dat|param\.sfo|manifest\.json)$/.test(e.name)) out.push([p + e.name, await arq(e)]); else if (/^sdimg_/.test(e.name)) out.push([p + e.name, null]); return; } if (/^(mod|update|platform|cache|encrypted|orig|edited|upload)$/.test(e.name)) return; const l = e.createReader(); for (;;) { const v = await new Promise((r, x) => l.readEntries(r, x)); if (!v.length) break; for (const q of v) await anda(q, p + e.name + '/'); } };
      soltos.json = null; for (const e of soltos) await anda(e, ''); if (!out.length && soltos.json) { const f = soltos.json.sort((a, b) => b.lastModified - a.lastModified)[0]; setTimeout(() => umArquivo(c, f), 0); return null; } vi.push(...out.map(x => x[0])); if (!vi.length) vi.push(...soltos.map(e => e.name + '/')); return lerPasta(out, c);
    }, 'pasta', () => vi);
  }
  async function espera(c, n) { for (let i = 0; i < 200 && lendo; i++) await new Promise(r => setTimeout(r, 100)); const i = slots?.findIndex(s => s.nome === n); if (i >= 0) { if (slots[i].dados) qual = i; else { espia = i; c.aviso('Este save ainda está fechado no Save Garage.'); } c.redesenha(); } }
  const B = t => `<b>${t}</b>`, SG = 'https://github.com/NotHGM/save-garage/releases/latest';
  // Cada passo: título, o que fazer, o que aparece quando deu certo, e o que fazer se der errado
  const PASSOS = {
    ps5: [
      ['Instalar o Save Garage no PC', [`Abra a <a href="${SG}" target="_blank" rel="noopener">página de download</a>. Em “Assets”, baixe o arquivo que termina em ${B('windows-x64-setup.exe')} e abra.`, `Se aparecer “O Windows protegeu o computador”, clique em ${B('Mais informações')} e depois em ${B('Executar assim mesmo')}.`, `Se o Firewall perguntar, marque ${B('Redes privadas')} e permita. Sem isso o PS5 não acha o PC.`], 'O Save Garage abre com as etapas Conectar, Entrar, Parear, Baixar e Editar no alto.', [['Está em inglês', 'Troque o idioma no próprio programa. Os nomes daqui são os da versão em português.'], ['Tenho Mac', 'Baixe o arquivo que termina em macos.dmg. Os outros passos são iguais.']]],
      ['Achar o PS5 e entrar no GarlicSaves', [`Deixe o PS5 ligado, na mesma internet do PC. Clique em ${B('Encontrar meu PS5')} e depois em ${B('Usar este PS5')}.`, `Clique em ${B('Entrar no GarlicSaves')}. Aparece um código. Abra o site que ele mostra, crie uma conta grátis, digite o código e aprove.`], 'O Save Garage passa sozinho para a etapa Parear. Esse login é só uma vez.', [['Não acha o PS5', 'Desligue a VPN e confira se os dois estão no mesmo Wi-Fi ou roteador. Dá também para digitar o endereço IP do PS5, que aparece nas Configurações dele, em Rede.'], ['O código expirou', 'Clique em Entrar no GarlicSaves de novo para receber outro.'], ['Pede a senha da PSN?', 'Não. Nem o Save Garage nem este mapa pedem a senha da PlayStation. Nunca digite ela em outro site.']]],
      ['Parear o PS5 (só na primeira vez)', [`No PC, clique em ${B('Iniciar pareamento')}. Você tem 5 minutos.`, `No PS5: ${B('Configurações')}, ${B('Sistema')}, ${B('Software do sistema')}, ${B('Transferência de dados')}.`, `Na lista, escolha ${B('Save Garage Pairing')}.`], 'O PS5 diz que não dá para transferir os dados. É assim mesmo: o pareamento já aconteceu.', [['“Save Garage Pairing” não aparece', 'Clique em Iniciar pareamento primeiro e só depois abra a tela no PS5. Se continuar, no PC use o botão Permitir o Save Garage no Firewall do Windows.'], ['Erro CE-112025-1', 'O PS5 não alcançou o PC. Saia da tela, clique em Iniciar pareamento de novo e entre outra vez. Wi-Fi de visitante e VPN atrapalham.']]],
      ['Baixar o save do PS5 para o PC', [`No jogo, salve num espaço ${B('manual')}, feche o jogo e volte para a tela inicial do PS5.`, `No PC, clique em ${B('Baixar save')}.`, `Quando ele pedir, aperte o ${B('botão de ligar do console')} (não o do controle) por 1 segundo e solte. Ele apita. Se segurar mais, desliga.`, 'O PS5 reinicia sozinho. Espere sem mexer até o PC mostrar a lista dos seus saves.'], 'O Save Garage abre a etapa Editar com a lista dos seus saves. Daqui em diante, siga o passo a passo acima.', [['O botão não fez nada', 'O PS5 precisa estar na tela inicial, com o jogo fechado. Cancele, reinicie o PS5 pelo menu Energia e baixe de novo.'], ['“Esperando na fila do GarlicSaves”', 'É normal, o serviço é grátis e fica cheio. Deixe aberto: ele espera a vez sozinho, até 30 minutos.'], ['“Ainda não descriptografado”', 'Clique em Tentar descriptografar de novo e espere terminar.']]],
    ],
    xbox: [
      ['Instalar no PC', [`Num computador com Windows, baixe o Save Garage na <a href="${SG}" target="_blank" rel="noopener">página de download</a> (arquivo que termina em ${B('windows-x64-setup.exe')}).`, `Instale também o ${B('app Xbox')} e entre com a conta em que você joga.`], 'Os dois abrem normalmente.', [['“O Windows protegeu o computador”', 'Clique em Mais informações e em Executar assim mesmo.']]],
      ['Mandar o save para a nuvem', [`No Xbox, salve num espaço ${B('manual')}, feche o GTA e volte para o início.`, 'Espere um minuto para a nuvem sincronizar.'], 'Nada aparece na tela. É só esperar.', []],
      ['Baixar e abrir o save', [`No Save Garage, escolha ${B('Xbox Series X|S')}, clique em ${B('Verificar conta Xbox')} e, se for a sua, em ${B('Usar esta conta')}.`, `Clique em ${B('Baixar salvamentos')}. Se ele pedir o arquivo de chaves, clique em ${B('Baixar o arquivo de chaves')}.`, 'Abra o save mais novo da lista. É isso que tira a proteção dele.'], 'O save abre no editor. Não precisa editar nada.', [['“No GTA VI cloud storage metadata was found”', 'O app Xbox está com outra conta. Entre com a conta em que você joga GTA.']]],
    ],
  };
  const ERROS = [
    ['O save que eu quero está com cadeado', 'Falta abrir ele uma vez no Save Garage. Na etapa Editar, clique nele e espere aparecer o nome da missão. O serviço que abre os saves é grátis e tem fila: pode levar alguns minutos. Depois arraste a pasta de novo.'],
    ['O Save Garage diz “Ainda não descriptografado”', 'Clique em Tentar descriptografar de novo e espere terminar.'],
    ['A pasta não abre ou está vazia', 'Baixe o save pelo Save Garage primeiro. A pasta consoles só aparece depois do primeiro download.'],
    ['Não estou no PC agora', 'Tudo o que o save marcar no PC aparece também no celular, na mesma conta.'],
    ['Marcou uma coisa que eu não fiz, ou faltou uma', 'Toque no ponto e mude à mão. Alguns pontos o save não registra, como cofres, pacotes escondidos e easter eggs.'],
  ];
  const PASSOS_PASTA = (c, on) => `<ol class="como-p"><li><span>No Save Garage, na etapa ${B('Editar')}, clique no save que você quer e espere aparecer o nome da missão. Se ele já abriu alguma vez, pule este passo.</span></li>
    <li><span>No teclado, aperte ${B('Windows + R')}, cole este endereço e dê Enter.<span class="dupla" style="grid-template-columns:1fr auto;gap:8px;margin-top:8px"><input id="sv-e" readonly value="${PASTA}" aria-label="Endereço da pasta"><button class="bt" id="sv-c">Copiar</button></span></span></li>
    <li><span>Arraste a pasta ${B(on === 'xbox' ? 'decrypted-edits' : 'consoles')} para cima do mapa, ou <label class="lk">escolha a pasta<input type="file" id="sv-p" webkitdirectory></label>.</span></li><li><span>Escolha o save na lista e clique em ${B('Usar este save')}.</span></li></ol>`;
  const PASSOS_JSON = `<p class="m">Marca menos: não diz quais flamingos, cartas, revistas e relógios você já pegou, só quantos.</p><ol class="como-p"><li><span>No Save Garage, na etapa ${B('Editar')}, clique no save que você quer. Espere aparecer o nome da missão.</span></li><li><span>Clique em ${B('100% e troféus')}.</span></li><li><span>Desça até o fim, em “Mais coisas que você pode fazer”. Abra ${B('Exportar progresso')} e clique em ${B('Baixar JSON')}.</span></li><li><span>Volte aqui e abra o arquivo. Ele fica em ${B('Downloads')} e o nome começa com ${B('save-garage-progress')}.</span></li></ol>`;
  return {
    id: 'save', conectar: 1,
    inicia(c) {
      const alvo = document.querySelector('#app'); let t; const com = e => [...(e.dataTransfer?.types || [])].includes('Files');
      addEventListener('dragover', e => { if (!com(e)) return; e.preventDefault(); alvo.dataset.solta = 1; clearTimeout(t); t = setTimeout(() => delete alvo.dataset.solta, 250); });
      addEventListener('paste', e => { const t = e.clipboardData?.getData('text/plain') || ''; if (t.includes('"app":"' + c.KEY) && !/^(INPUT|TEXTAREA)$/.test(e.target?.tagName)) { e.preventDefault(); return c.restaura(t); } const f = [...(e.clipboardData?.files || [])].find(f => /\.json$/i.test(f.name) || /^(SARC\d{4}|memory\.dat)$/.test(f.name)); if (f) { e.preventDefault(); umArquivo(c, f); } });
      c.G.pronto.then(() => setTimeout(() => { try { religaSave(c); } catch (e) { if (window.__teste) throw e; } }, 900));
      addEventListener('drop', e => { if (!com(e)) return; e.preventDefault(); delete alvo.dataset.solta; soltou(c, [...e.dataTransfer.items].filter(i => i.kind === 'file')); });
    },
    html(c) {
      const on = c.onde(); if (on === 'pc') return '';
      const L = PASSOS[on], pf = c.mapaDe('perfil'), passo = Math.min(L.length - 1, pf.passoSave || 0);
      const at = qual == null ? null : slots?.[qual], d = at?.dados, m = d && mudancas(c, d), fam = d ? Object.entries(d.familias) : [], falta = d?.estandes?.filter(e => e[2] < 4) || [], quandoS = t => t ? new Date(t).toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
      const usar = d ? `${slots.length > 1 ? '' : `<h3>${d.total != null ? 'Save com ' + pc(d.total) + ' de conclusão' : 'Save aberto'}</h3>`}
        <p>${m.length ? `<b>${m.length} ${m.length === 1 ? 'número muda' : 'números mudam'} no mapa.</b> Fica salvo: só repita quando quiser atualizar.` : 'O mapa já está igual a este save.'}</p>
        ${(ligado(d, c).sim || []).length ? `<p>Ele diz item por item: ${[pl(d.sim.length, 'ponto feito', 'pontos feitos'), d.msim.length ? pl(d.msim.length, 'missão feita', 'missões feitas') : ''].filter(Boolean).join(' e ')}. Todos ficam marcados no mapa.</p>` : ''}
        <button class="bt p" id="sv-a">Usar este save</button>
        <details><summary class="mais">Ver o que muda</summary><p class="m">${m.map(([k, n]) => `${c.esc(c.linha[k].nome)}: ${c.fmt(c.linha[k], n)}`).join('; ')}.</p>${fam.length ? `<p class="m" style="margin-top:8px">Itens achados: ${fam.map(([k, [a, b]]) => `${FAM[k] || c.esc(c.D.cats[k]?.[0] || k)} ${a}/${b}`).join(', ')}.</p>` : ''}${falta.length ? `<p class="m" style="margin-top:8px">Estandes sem ouro: ${falta.map(e => c.esc(e[0] + ', ' + e[1])).join('; ')}.</p>` : ''}</details>` : '';
      const lista = slots && slots.length > 1 ? `<h3>Achei ${slots.length} saves. Qual você quer usar?</h3><div class="slots" role="radiogroup" aria-label="Qual save usar">${slots.map((s, i) => `<button class="slot" role="radio" aria-checked="${i === qual}" data-sl="${i}"><span class="sl-i">${s.dados ? '' : c.ic('lock')}</span><span><b>${c.esc(nomeSave(s.nome))}</b>${s.titulo ? ` <span>${c.esc(s.titulo)}</span>` : ''}<span class="m"><br>${s.hora ? quandoS(s.hora) : 'Sem data'}${s.dados ? s.velho ? `. Aberto só na versão de ${quandoS(s.velho)}` : '' : '. Ainda fechado'}</span></span><span class="sl-p">${s.dados?.total != null ? pc(s.dados.total) : ''}</span></button>${i === qual ? `<div class="sl-a">${usar}</div>` : ''}${i === espia && !s.dados ? `<div class="sl-a"><p>Este slot veio do PS5, mas falta abrir. No Save Garage:</p><ol class="passos"><li>Vá na etapa ${B('Editar')} e clique em ${B(c.esc(nomeSave(s.nome)))}.</li><li>Espere “Descriptografando este save…” virar o nome da missão. Pode levar alguns minutos.</li><li>Volte aqui e ${soltos ? 'clique no botão abaixo' : 'escolha a pasta de novo'}.</li></ol>${soltos ? `<button class="bt p" data-re="1">${c.ic('rotate')}Já abri, procurar de novo</button>` : ''}</div>` : ''}`).join('')}</div>${slots.some(s => !s.dados) ? `<p class="m">Os que têm cadeado ainda não foram abertos no Save Garage. Toque num deles para ver como.</p>` : ''}` : '';
      const res = slots ? `<div class="resumo">${lista}${d && !lista ? usar : lista ? '' : '<p>Este save ainda está fechado. Abra ele no Save Garage primeiro.</p>'}</div>` : '';
      const F = feito, sob = F ? F.sp.length + F.sm.length : 0, sv = c.mapaDe('save');
      const pronto = F ? `<div class="resumo feito"><h3>${c.ic('check')}Seu save está no mapa</h3>${F.total != null ? `<p class="n">${pc(F.total)}</p>` : ''}<p>${[F.pontos ? pl(F.pontos, 'ponto feito', 'pontos feitos') : '', F.miss ? pl(F.miss, 'missão feita', 'missões feitas') : '', F.nums ? pl(F.nums, 'número atualizado', 'números atualizados') : ''].filter(Boolean).join(', ')}. Já ficou salvo. No mapa, o que está feito aparece apagado.</p>${F.novos ? `<p>Entre eles: ${F.novos}.</p>` : ''}
        ${sob ? `<p>${pl(sob, 'item que você marcou à mão ainda não está feito', 'itens que você marcou à mão ainda não estão feitos')} neste save: ${c.esc(nomes(F, c))}.</p>` : ''}<div class="fila">${sob ? '<button class="bt p" id="sv-ig">Deixar igual ao save</button>' : ''}<button class="bt" id="sv-de">Desfazer</button></div></div>` : '';
      return `<div class="passo"><h3>2. Pelo PC, com o save</h3><p>Escolha um save e o mapa marca o que você já fez, item por item, mais os 35 números dos 100%.</p>
      ${antigo(c) && !F && !slots ? `<div class="resumo"><h3>O save agora marca mais coisas</h3><p>Eventos aleatórios, carros de destaque, armas únicas, animais, carros do Randy e do Moses e contêineres SCOOP. Solte a pasta mais uma vez para marcar. Depois fica guardado.</p></div>` : ''}
      ${sv.quando && !F ? `<p class="m">Em uso: ${sv.qual === 'json' ? `save com ${pc(sv.total ?? 0)}` : sv.qual ? c.esc(nomeSave(sv.qual)) : 'save lido'}, aberto em ${quandoS(sv.quando)}. Para atualizar ou trocar de save, abra outro arquivo.</p>` : ''}
      ${msg ? `<p class="erro" role="alert">${c.esc(msg)}</p>` : ''}${pronto}${res}
      <div class="solte" id="sv-d">${lendo ? '<b>Lendo o save…</b>' : toque() ? `<button class="bt p" data-abre="1">${c.ic('file-import')}Abrir o arquivo do save</button><span class="m">Um save já aberto (SARC0000) ou o JSON</span>` : `<label class="bt p">${c.ic('file-import')}Escolher a pasta dos saves<input type="file" data-pasta webkitdirectory hidden></label><span class="m">ou arraste a pasta ${on === 'xbox' ? 'decrypted-edits' : 'consoles'} para cima do mapa</span>`}<input type="file" id="sv-f" hidden></div>
      <h4>${toque() ? 'Como pegar esse arquivo' : 'Como achar a pasta'}</h4>
      ${toque() ? PASSOS_JSON : PASSOS_PASTA(c, on) + `<details class="outro"><summary class="mais">Outro jeito: um arquivo só</summary><div class="colar">${PASSOS_JSON}<button class="bt" data-abre="1">Abrir o arquivo</button></div></details>`}
      <details class="socorro"><summary>Algo diferente aconteceu?</summary><dl>${ERROS.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></details>
      <details class="outro" ${aberto !== null ? 'open' : ''}><summary class="mais">Ainda não uso o Save Garage</summary><div class="guia">${L.map(([t, faz, ok, erros], i) => `<details class="g-p" name="guia" data-gp="${i}" ${i === (aberto ?? passo) ? 'open' : ''}><summary><span class="g-i ${i < passo ? 'ok' : ''}">${i < passo ? c.ic('check') : i + 1}</span>${t}</summary><div>
        <ol class="passos">${faz.map(x => `<li>${x}</li>`).join('')}</ol><p class="deu">${c.ic('check')}<span><b>Deu certo quando:</b> ${ok}</span></p>
        ${erros.length ? `<details class="socorro"><summary>Algo diferente aconteceu?</summary><dl>${erros.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></details>` : ''}
        ${i < L.length - 1 ? `<button class="bt p" data-gn="${i + 1}">Feito, próximo passo</button>` : ''}</div></details>`).join('')}</div></details>
      <p class="m">O Save Garage é um programa grátis de fãs, sem apoio da Sony, da Microsoft ou da Rockstar.${on === 'ps5' ? ' Para abrir o save, ele envia uma cópia ao GarlicSaves.' : ''} Não use a etapa Enviar de volta: o mapa só precisa ler.</p></div>`;
    },
    liga(c, el) {
      const q = s => el.querySelector(s); if (!q('#sv-f')) return;
      el.querySelectorAll('[data-gn]').forEach(b => b.onclick = () => { aberto = +b.dataset.gn; c.muda('perfil', 'passoSave', +b.dataset.gn); c.redesenha(); c.vaiMod('save'); });
      el.querySelectorAll('.g-p').forEach(d => d.ontoggle = () => { if (d.open) aberto = +d.dataset.gp; });
      q('#sv-f').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) umArquivo(c, f); };
      el.querySelectorAll('#sv-p,[data-pasta]').forEach(i => i.onchange = e => { const l = [...e.target.files].map(f => [f.webkitRelativePath || f.name, f]); if (l.length) abre(c, () => lerPasta(l, c), 'pasta', () => l.map(x => x[0])); });
      if (q('#sv-c')) q('#sv-c').onclick = async () => { const i = q('#sv-e'); i.select(); try { await navigator.clipboard.writeText(PASTA); c.aviso('Endereço copiado.'); } catch { c.aviso(document.execCommand?.('copy') ? 'Endereço copiado.' : 'Endereço selecionado. Aperte Ctrl+C.'); } };
      el.querySelectorAll('[data-sl]').forEach(b => b.onclick = () => { const i = +b.dataset.sl; if (slots[i].dados) { qual = i; espia = null; } else espia = espia === i ? null : i; c.redesenha(); });
      el.querySelectorAll('[data-re]').forEach(b => b.onclick = () => { const n = slots[espia]?.nome; Promise.resolve(relê(c)).catch(() => {}); espera(c, n); });
      if (q('#sv-a')) q('#sv-a').onclick = () => aplica(c, slots[qual]);
      if (q('#sv-ig')) q('#sv-ig').onclick = () => { const f = feito; c.G.copia('Antes de deixar igual ao save'); const m = { ...c.mapaDe('miss') }; for (const k of f.sm) delete m[k]; if (f.sm.length) c.grava('miss', { v: m }); if (f.sp.length) c.marca(f.sp, false); const n = f.sp.length + f.sm.length; feito = { ...f, sp: [], sm: [] }; c.redesenha(); c.aviso(`${n === 1 ? 'Desmarquei 1 item' : 'Desmarquei ' + n + ' itens'}. O mapa está igual ao save.`, 'Desfazer', () => { c.trocaTudo(f.antes); feito = null; c.redesenha(); }); };
      if (q('#sv-de')) q('#sv-de').onclick = () => { c.trocaTudo(feito.antes); feito = null; c.redesenha(); c.aviso('Voltou como estava antes.'); };
      el.querySelectorAll('[data-abre]').forEach(b => b.onclick = () => q('#sv-f').click());
    },
  };
})());
