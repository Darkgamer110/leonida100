// Conta e sincronização do site. Faz para o mapa o mesmo papel que o Claude faz lá dentro: window.NUVEM.use('db' | 'user' | 'downloads').
// Banco: Supabase (config.js). Cada linha é um documento do progresso; as regras do banco só deixam cada pessoa ver e gravar o que é dela.
{
const C = window.SITE || {}, DONO = 'leonida100-dono', TROCA = 'leonida100-de-', PROG = 'leonida100-v1', PREFS = 'leonida100-prefs';
const ligado = /^https?:\/\//.test(C.url || '') && !!C.key, ls = { le: k => { try { return localStorage.getItem(k); } catch { return null; } }, poe: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} } };
const base = (C.url || '').replace(/\/+$/, '');
const auth = ligado ? new window.ContaLib.AuthClient({ url: base + '/auth/v1', headers: { apikey: C.key }, storageKey: 'leonida100-conta', autoRefreshToken: true, persistSession: true, detectSessionInUrl: false, flowType: 'implicit' }) : null;
let pessoa = null, saiu = false; const ouvintes = new Set(), avisa = () => ouvintes.forEach(f => f());
const erro = (code, message) => ({ code, message });

const abriu = !auth ? Promise.resolve() : (async () => {
  const { data, error } = await auth.getSession().catch(e => ({ data: {}, error: e }));
  if (data?.session) pessoa = { id: data.session.user.id, email: data.session.user.email };
  else if (ls.le(DONO)) { const [id, email] = ls.le(DONO).split('|'); if (error && semRede(error)) pessoa = { id, email }; else saiu = true; } // sem internet na abertura: segue como a mesma pessoa e tenta de novo depois
})();
const semRede = e => e?.name === 'AuthRetryableFetchError' || e?.status === 0 || e instanceof TypeError || e?.status >= 500;
auth?.onAuthStateChange((ev, s) => { if (ev === 'SIGNED_OUT' && pessoa && !NUVEM.saindo) { saiu = true; pessoa = null; avisa(); } if (s?.user && pessoa && pessoa.id === s.user.id) pessoa.email = s.user.email; });

async function chama(caminho, op = {}) {
  let s; try { s = await auth.getSession(); } catch { throw erro('unavailable'); } if (!s.data?.session) throw erro('unavailable', 'sem sessão');
  let r; try { r = await fetch(base + '/rest/v1/' + caminho, { ...op, cache: 'no-store', headers: { apikey: C.key, authorization: 'Bearer ' + s.data.session.access_token, 'content-type': 'application/json', ...op.headers } }); } catch { throw erro('unavailable'); }
  if (r.ok) return r.status === 204 ? null : r.json();
  let j = {}; try { j = await r.json(); } catch {} if (j.code === '23514' || j.code === 'P0001') throw erro('quota_exceeded', j.message); throw erro('unavailable', j.message || String(r.status));
}

// Uma coleção: 'p' é o progresso, 'c' são as cópias dos dias anteriores
function colecao(col) {
  const tem = new Map(), fs = new Set(); let hora = '', t = null, erros = 0, vez = 0;
  const foto = () => ({ docs: [...tem].filter(([, x]) => x.d).map(([id, x]) => ({ id, exists: true, data: () => x.d, metadata: { fromCache: false, hasPendingWrites: false } })), metadata: { fromCache: false } });
  const poe = l => { let m = false; for (const x of l) { if (x.mudou > hora) hora = x.mudou; const a = tem.get(x.id); if (!a || x.v > a.v) { tem.set(x.id, { d: x.d, v: x.v }); m = true; } } return m; };
  async function busca() { // só o que mudou desde a última vez, com 15 s de folga
    const de = hora ? '&mudou=gte.' + encodeURIComponent(new Date(new Date(hora) - 15000).toISOString()) : '';
    return poe(await chama(`progresso?select=id,d,v,mudou&col=eq.${col}${de}&order=id`));
  }
  async function ronda() { clearTimeout(t); if (!fs.size) return; const eu = ++vez; if (!document.hidden) try { if (await busca()) fs.forEach(f => f[0](foto())); erros = 0; } catch { erros++; } if (eu === vez) t = setTimeout(ronda, Math.min(300000, 20000 * 2 ** Math.min(4, erros))); }
  const volta = () => { if (!document.hidden && fs.size) ronda(); };
  for (const e of ['online', 'focus', 'pageshow']) addEventListener(e, volta); document.addEventListener('visibilitychange', volta);
  return {
    async get() { await busca(); return foto(); },
    onSnapshot(f, falha) { const p = [f, falha]; fs.add(p); busca().then(() => { if (fs.has(p)) { f(foto()); clearTimeout(t); t = setTimeout(ronda, 20000); } }, e => { fs.delete(p); falha?.(e); }); return () => fs.delete(p); },
    doc: id => ({
      // Grava só se ninguém gravou antes. Se outro aparelho gravou no meio, junta os dois item a item e tenta de novo: nada se perde
      async set(d) {
        for (let i = 0; i < 6; i++) {
          const [r] = await chama('rpc/grava', { method: 'POST', body: JSON.stringify({ p_col: col, p_id: id, p_d: d, p_v: tem.get(id)?.v || 0 }) });
          tem.set(id, { d: r.ok ? d : r.d, v: r.v }); if (r.ok) { if (i) fs.forEach(f => f[0](foto())); return; }
          if (col === 'p') d = window.Guarda.junta(r.d, d);
        }
        throw erro('unavailable');
      },
      async delete() { await chama(`progresso?col=eq.${col}&id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' }); tem.delete(id); },
    }),
  };
}
let cols = {};
const db = { collection: p => { const k = /\/copias\/dias$/.test(p) ? 'c' : 'p'; return cols[k] ||= colecao(k); } };
const zera = () => new Promise(ok => { const r = indexedDB.deleteDatabase('leonida100-progresso'); r.onsuccess = r.onerror = r.onblocked = () => ok(); setTimeout(ok, 1500); });

const NUVEM = window.NUVEM = {
  ligado, get pessoa() { return pessoa; }, get saiu() { return saiu; }, mudou: f => ouvintes.add(f),
  async use(n) {
    if (n === 'downloads') return { async save({ filename, data }) { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.href = u; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); } };
    if (n !== 'db' && n !== 'user') return null; await abriu; if (!pessoa) return null;
    return n === 'db' ? db : { id: async () => pessoa?.id || null, isOwner: async () => true, can: async () => true };
  },
  // modo: 'entrar' ou 'criar'. Devolve o que deu errado, ou vazio
  async entra(modo, email, senha, G) {
    const { data, error } = await (modo === 'criar' ? auth.signUp({ email, password: senha }) : auth.signInWithPassword({ email, password: senha })).catch(e => ({ data: {}, error: e }));
    if (error) return NUVEM.diz(error); if (!data.session) return 'Esta conta já existe ou falta confirmar o e-mail. Tente em “Entrar”.';
    const id = data.session.user.id, antes = ls.le(DONO)?.split('|')[0];
    if (antes && antes !== id) { ls.poe(TROCA + antes, JSON.stringify(G.docs)); G.docs = {}; G.sujo.clear(); } // o que estava aqui é de outra pessoa: guarda à parte, não mistura
    pessoa = { id, email: data.session.user.email }; saiu = false; cols = {}; ls.poe(DONO, id + '|' + pessoa.email);
    const meu = ls.le(TROCA + id); if (meu) { try { G.recebe(JSON.parse(meu)); } catch {} ls.poe(TROCA + id, null); }
    G.local(); G.mudou(); G.ouve = false; G.col = null; G.env = {}; await G.conecta(); avisa(); return '';
  },
  async sai(G) {
    if (G.sujo.size) await G.envia(); const falta = G.sujo.size > 0; if (falta && pessoa) ls.poe(TROCA + pessoa.id, JSON.stringify(G.docs)); // sem internet: fica guardado para quando a pessoa entrar de novo aqui
    NUVEM.saindo = true; G.fim = true; await auth.signOut({ scope: 'local' }).catch(() => {}); for (const k of [DONO, PROG, PREFS]) ls.poe(k, null); (await G.fecha?.()); await zera(); location.reload();
  },
  async senha(nova) { const { error } = await auth.updateUser({ password: nova }).catch(e => ({ error: e })); return error ? NUVEM.diz(error) : ''; },
  async apaga(G) { try { await chama('rpc/apaga_conta', { method: 'POST', body: '{}' }); } catch { return 'Não deu para apagar agora. Tente de novo com internet.'; } G.sujo.clear(); await NUVEM.sai(G); return ''; },
  diz(e) {
    const c = e?.code || '', m = e?.message || ''; if (c === 'invalid_credentials' || /invalid login/i.test(m)) return 'E-mail ou senha errados. Se ainda não tem conta, toque em “Criar conta”.';
    if (c === 'user_already_exists' || c === 'email_exists') return 'Este e-mail já tem conta. Toque em “Entrar”.'; if (c === 'weak_password') return 'Senha fraca. Use pelo menos 8 letras e números.'; if (c === 'same_password') return 'Esta já é a sua senha.';
    if (c === 'email_not_confirmed') return 'Falta confirmar o e-mail desta conta.'; if (c === 'email_address_invalid' || c === 'validation_failed') return 'Confira o e-mail.'; if (/rate_limit/.test(c) || e?.status === 429) return 'Muitas tentativas seguidas. Espere alguns minutos.';
    return semRede(e) ? 'Sem conexão agora. Seu progresso continua salvo neste aparelho.' : 'Não deu certo. Tente de novo daqui a pouco.';
  },
};
}
