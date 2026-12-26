// Guarda do progresso. Regra única: nada que a pessoa marcou pode sumir.
// - Cada item tem a hora da sua última mudança (h). Dois aparelhos se juntam item a item; ninguém apaga o do outro.
// - Fica em três lugares: localStorage (na hora), IndexedDB (segunda cópia do aparelho) e a conta, quando o mapa abre dentro do Claude.
// - Antes da primeira mudança do dia e antes de qualquer troca grande, guarda uma cópia inteira para voltar atrás.
{
const seg = () => Math.floor(Date.now() / 1000), base = c => Math.floor((c?.t || 0) / 1000), txt = x => JSON.stringify(x);
// Para comparar: a conta devolve os campos em outra ordem, e ordem diferente não é mudança
const igual = x => JSON.stringify(x, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(q => [q, v[q]])) : v);
const chave = x => String(x.id ?? x.n), tipo = c => Array.isArray(c?.ids) ? 'ids' : Array.isArray(c?.lista) ? 'lista' : 'v';
const itens = c => new Map(!c ? [] : tipo(c) === 'ids' ? c.ids.map(i => [i, 1]) : tipo(c) === 'lista' ? c.lista.map(x => [chave(x), x]) : Object.entries(c.v || {}));
const hora = (c, k, tem) => c.h?.[k] ?? (tem ? base(c) : -1);
const corpo = (tp, m, h, t) => tp === 'ids' ? { ids: [...m.keys()], h, t } : tp === 'lista' ? { lista: [...m.values()], h, t } : { v: Object.fromEntries(m), h, t };
function junta(a, b) {
  if (!a || !b) return a || b; const A = itens(a), B = itens(b), m = new Map(), h = {};
  for (const k of new Set([...A.keys(), ...B.keys(), ...Object.keys(a.h || {}), ...Object.keys(b.h || {})])) {
    const x = A.has(k), y = B.has(k), ta = hora(a, k, x), tb = hora(b, k, y);
    const da = ta !== tb ? ta > tb : x !== y ? x : !x || igual(A.get(k)) >= igual(B.get(k)); // empate: fica quem tem o item
    if (da ? x : y) m.set(k, (da ? A : B).get(k)); const t = Math.max(ta, tb); if (t > 0) h[k] = t;
  }
  return corpo(itens(a).size ? tipo(a) : tipo(b), m, h, Math.max(a.t || 0, b.t || 0));
}
const mesmo = (a, b) => { if (!a || !b) return a === b; const A = itens(a), B = itens(b), x = a.h || {}, y = b.h || {}, kx = Object.keys(x); return A.size === B.size && kx.length === Object.keys(y).length && kx.every(k => x[k] === y[k]) && [...A].every(([k, v]) => B.has(k) && igual(v) === igual(B.get(k))); };
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const passa = async (u, F) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(F)).arrayBuffer());
const aperta = async o => b64(await passa(new TextEncoder().encode(txt(o)), new CompressionStream('deflate-raw'))), solta = async s => JSON.parse(new TextDecoder().decode(await passa(Uint8Array.from(atob(s), c => c.charCodeAt(0)), new DecompressionStream('deflate-raw'))));

// segunda cópia do aparelho
let bd; const abre = () => bd ||= new Promise((ok, no) => { const r = indexedDB.open('leonida100-progresso', 1); r.onupgradeneeded = () => { r.result.createObjectStore('p'); r.result.createObjectStore('copias'); }; r.onsuccess = () => ok(r.result); r.onerror = () => { bd = null; no(r.error); }; });
const pede = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }), loja = async (n, m) => (await abre()).transaction(n, m).objectStore(n);

window.Guarda = class {
  constructor(chaveLocal, { mudou, estado, resumo }) {
    Object.assign(this, { K: chaveLocal, mudou, avisa: estado, resumo, docs: {}, env: {}, sujo: new Set(), col: null, erros: 0, est: 'abrindo', ultimo: 0 }); this.pronto = new Promise(r => this.ok = r);
    try { const j = JSON.parse(localStorage.getItem(this.K) || '{}'); this.docs = j.docs || {}; this.sujo = new Set(j.sujo || []); this.dia = j.dia; } catch {}
    this.disco(); addEventListener('storage', e => { if (e.key === this.K && e.newValue) try { this.recebe(JSON.parse(e.newValue).docs); } catch {} }); // outra aba aberta
    const fecha = () => { this.local(); this.disco2(); this.envia(); }; addEventListener('pagehide', fecha); document.addEventListener('visibilitychange', () => document.hidden ? fecha() : this.religa()); addEventListener('online', () => this.religa());
  }
  // ---- escrever
  grava(id, novo) {
    const a = this.docs[id], A = itens(a), B = itens(novo), h = { ...(a?.h || {}) }, n = seg(); if (a && !a.h) for (const k of A.keys()) h[k] = base(a);
    let mexeu = false; for (const k of new Set([...A.keys(), ...B.keys()])) if (A.has(k) !== B.has(k) || igual(A.get(k)) !== igual(B.get(k))) { h[k] = Math.max(n, (h[k] || 0) + 1); mexeu = true; }
    if (!mexeu && a) return; if (id !== 'cfg') this.copiaDoDia(); this.docs[id] = { ...corpo(tipo(novo), B, h, Date.now()) }; this.sujo.add(id); this.local(); this.disco2(); this.poe(this.col ? 'indo' : this.est); clearTimeout(this.et); this.et = setTimeout(() => this.envia(), 700);
  }
  fecha() { clearTimeout(this.et); clearTimeout(this.dt); return abre().then(b => b.close()).catch(() => {}); } // ao sair da conta: nada mais é gravado (this.fim)
  local() { if (this.fim) return; try { localStorage.setItem(this.K, txt({ docs: this.docs, sujo: [...this.sujo], dia: this.dia })); this.falhou = false; } catch { this.falhou = true; } }
  disco2() { if (this.fim) return; clearTimeout(this.dt); this.dt = setTimeout(async () => { try { (await loja('p', 'readwrite')).put(txt(this.docs), 'docs'); } catch {} }, 60); }
  async disco() { try { const s = await pede((await loja('p')).get('docs')); if (s) this.recebe(JSON.parse(s)); navigator.storage?.persist?.().catch(() => {}); } catch {} }
  recebe(outros) { let m = false; for (const [k, d] of Object.entries(outros || {})) { const j = junta(this.docs[k], d); if (!mesmo(j, this.docs[k])) { this.docs[k] = j; this.sujo.add(k); m = true; } } if (m) { this.local(); this.mudou(); clearTimeout(this.et); this.et = setTimeout(() => this.envia(), 700); } }
  // ---- conta
  poe(e) { if (e === 'salvo') this.ultimo = Date.now(); if (e !== this.est || e === 'salvo') { this.est = e; this.avisa(e); } }
  async conecta() {
    const N = window.claude || window.NUVEM; if (!N?.use) { this.poe('local'); return this.ok(); } const rel = setTimeout(() => { if (!this.col) { this.poe('espera'); this.ok(); } }, 8000);
    const [db, user] = await Promise.all([N.use('db').catch(() => null), N.use('user').catch(() => null)]); let id = null; try { id = db && user ? await user.id() : null; } catch {}
    // visitante de fora: a conta dele não grava aqui. Fica no aparelho, sem prometer "Salvo na conta"
    let nao = false; try { nao = !!id && !await user.isOwner() && await Promise.race([user.can('data.write'), new Promise(r => setTimeout(r, 4000))]) === false; } catch {}
    if (!id || nao) { clearTimeout(rel); this.poe('local'); return this.ok(); } this.db = db; this.uid = id; this.rel = rel; this.escuta();
  }
  escuta() {
    if (this.ouve || !this.db) return; this.ouve = true; const c = this.db.collection('data/users/' + this.uid); let pronto = false;
    c.onSnapshot(s => {
      let m = false; const la = {};
      for (const d of s.docs) { la[d.id] = 1; if (d.metadata.hasPendingWrites) continue; const r = d.data(), l = this.docs[d.id], j = junta(l, JSON.parse(txt(r))); if (!mesmo(j, l)) { this.docs[d.id] = j; m = true; } if (!s.metadata.fromCache) mesmo(j, r) || this.repetido(d.id, j) ? this.sujo.delete(d.id) : this.sujo.add(d.id); }
      if (!s.metadata.fromCache && !pronto) { pronto = true; clearTimeout(this.rel); this.col = c; for (const k in this.docs) if (!la[k]) this.sujo.add(k); this.ok(); }
      if (m) { this.local(); this.disco2(); this.mudou(); } if (this.col) { if (this.sujo.size) this.envia(); else this.poe('salvo'); }
    }, e => { clearTimeout(this.rel); this.ouve = false; this.col = null; this.poe(e?.code === 'invalid_argument' ? 'local' : 'espera'); this.ok(); if (e?.code !== 'invalid_argument') setTimeout(() => this.religa(), 15000 + Math.random() * 10000); });
  }
  repetido(id, d) { const e = this.env[id]; return !!e && e[1] > 3 && Date.now() - e[2] < 60000 && e[0] === igual(d); } // a mesma coisa já foi 4 vezes neste minuto: para
  religa() { if (this.db && !this.ouve) this.escuta(); else if (this.col && this.sujo.size) { this.erros = 0; this.envia(); } }
  async envia() {
    if (!this.col || this.indo || !this.sujo.size) return; this.indo = true; this.poe('indo'); clearTimeout(this.et);
    try { for (const id of [...this.sujo]) { const d = this.docs[id]; await this.col.doc(id).set(JSON.parse(txt(d))); const q = igual(d), e = this.env[id]; this.env[id] = e && e[0] === q && Date.now() - e[2] < 60000 ? [q, e[1] + 1, e[2]] : [q, 1, Date.now()]; if (this.docs[id] === d) this.sujo.delete(id); } this.erros = 0; }
    catch (e) { this.erros++; if (e?.code === 'invalid_argument') { this.col = null; this.indo = false; this.local(); return this.poe('local'); } this.poe(e?.code === 'quota_exceeded' ? 'cheio' : 'espera'); this.et = setTimeout(() => this.envia(), Math.min(60000, 3000 * 2 ** Math.min(5, this.erros)) + Math.random() * 1500); }
    this.indo = false; this.local(); if (!this.erros) this.sujo.size ? this.envia() : this.poe('salvo');
  }
  // ---- cópias para voltar atrás
  copiaDoDia() { const d = new Date().toLocaleDateString('sv'); if (this.dia === d) return; const primeira = !this.dia; this.dia = d; if (!primeira || Object.keys(this.docs).some(k => k !== 'cfg' && k !== 'perfil')) this.copia('Antes de começar o dia'); }
  async copia(motivo) {
    const docs = JSON.parse(txt(this.docs)); if (!Object.keys(docs).some(k => k !== 'cfg' && k !== 'perfil')) return; const r = this.resumo(), id = 'c' + Date.now() + (this.nc = (this.nc || 0) + 1); this.dia = new Date().toLocaleDateString('sv');
    try { const c = { t: Date.now(), motivo, ...r, z: await aperta(docs) }; const l = await loja('copias', 'readwrite'); l.put(c, id); const ks = await pede(l.getAllKeys()); ks.slice(0, Math.max(0, ks.length - 25)).forEach(k => l.delete(k)); if (this.db && c.z.length < 240000) { const n = this.db.collection('data/users/' + this.uid + '/copias/dias'); await n.doc(id).set(c); const v = await n.get(); for (const x of v.docs.slice(0, Math.max(0, v.docs.length - 15))) await n.doc(x.id).delete(); } } catch (e) { if (window.__teste) console.error('copia', e); }
  }
  async copias() { const m = new Map(); try { const l = await loja('copias'), [k, v] = await Promise.all([pede(l.getAllKeys()), pede(l.getAll())]); k.forEach((x, i) => m.set(x, v[i])); } catch {} try { if (this.db) for (const d of (await this.db.collection('data/users/' + this.uid + '/copias/dias').get()).docs) m.set(d.id, d.data()); } catch {} return [...m.values()].sort((a, b) => b.t - a.t); }
  abreCopia(c) { return solta(c.z); }
  juntaDocs(outros) { const r = {}; for (const k of new Set([...Object.keys(this.docs), ...Object.keys(outros)])) { const o = outros[k], j = junta(this.docs[k], o && { ...o, t: o.t || 0 }); r[k] = tipo(j) === 'ids' ? { ids: j.ids } : tipo(j) === 'lista' ? { lista: j.lista } : { v: j.v }; } return r; }
};
window.Guarda.junta = junta; window.Guarda.mesmo = mesmo;
}
