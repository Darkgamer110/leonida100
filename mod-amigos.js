// Módulo: mandar o mapa e comparar o progresso com os amigos, por um código curto.
(window.MODULOS ||= []).push((() => {
  const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const de64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
  const pct = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%';
  const eu = c => ({ n: c.mapaDe('perfil').nome || 'Eu', c: Math.floor(c.total() * 10) / 10, t: c.D.trofeus.filter(t => c.tf()[t.n]).map(t => t.n) });
  const copia = async (c, txt, ok) => { try { await navigator.clipboard.writeText(txt); c.aviso(ok); } catch { const t = document.querySelector('#am-c'); t.value = txt; t.select(); c.aviso('Selecione e copie o texto da caixa.'); } };
  return {
    id: 'amigos', nome: 'Amigos',
    html(c) {
      const l = c.docs().amigos?.lista || [], m = eu(c), todos = [m, ...l].sort((a, b) => b.c - a.c || b.t.length - a.t.length);
      return `<p>Cada um marca o próprio progresso, sem ver nem mexer no do outro. Para comparar, troquem os códigos.</p>
      <button class="bt p" id="am-l" style="justify-self:start">${c.ic('copy')}Copiar link do mapa</button>
      <div class="dupla" style="grid-template-columns:1fr auto;gap:8px"><input id="am-n" maxlength="20" placeholder="Seu apelido" aria-label="Seu apelido" value="${c.esc(c.mapaDe('perfil').nome || '')}"><button class="bt" id="am-m">Copiar meu código</button></div>
      <div class="dupla" style="grid-template-columns:1fr auto;gap:8px"><input id="am-c" placeholder="Cole o código do amigo" aria-label="Código do amigo"><button class="bt p" id="am-a">Adicionar</button></div>
      ${l.length ? `<div>${todos.map(a => { const f = a === m ? [] : a.t.filter(n => !c.tf()[n]).map(n => c.D.trofeus.find(t => t.n === n)?.pt).filter(Boolean); return `<div style="padding:9px 0;border-top:1.5px solid var(--linha);display:grid;gap:5px"><div style="display:flex;justify-content:space-between;gap:10px"><b>${c.esc(a === m ? m.n + ' (você)' : a.n)}</b><span class="m">${pct(a.c)}, ${a.t.length} de 55 troféus</span></div>${c.barra(a.c, 100)}${f.length ? `<p class="m">Tem e você não: ${c.esc(f.slice(0, 4).join(', '))}${f.length > 4 ? ` e mais ${f.length - 4}` : ''}.</p>` : ''}${a === m ? '' : `<button class="ver" data-am="${l.indexOf(a)}" style="justify-self:start">${c.ic('trash')}Remover</button>`}</div>`; }).join('')}</div>` : ''}
      <button class="ver" id="am-w" style="justify-self:start">${c.ic('copy')}Copiar resumo para o grupo</button>`;
    },
    liga(c, el) {
      const q = s => el.querySelector(s); q('#am-n').onchange = e => { c.muda('perfil', 'nome', e.target.value.trim()); };
      q('#am-m').onclick = () => { const n = q('#am-n').value.trim(); if (n !== (c.mapaDe('perfil').nome || '')) c.muda('perfil', 'nome', n); copia(c, 'L6.' + b64(JSON.stringify(eu(c))), 'Código copiado. Mande para o amigo.'); };
      q('#am-a').onclick = () => {
        try { const j = JSON.parse(de64(q('#am-c').value.trim().replace(/^L6\./, ''))); if (typeof j.c !== 'number' || !Array.isArray(j.t)) throw 0; const a = { n: String(j.n || 'Amigo').slice(0, 20), c: Math.max(0, Math.min(100, j.c)), t: [...new Set(j.t.filter(n => Number.isInteger(n) && n > 0 && n < 56))] }, l = (c.docs().amigos?.lista || []).filter(x => x.n !== a.n); c.grava('amigos', { lista: [...l, a].slice(-30) }); c.redesenha(); c.aviso(`${a.n} entrou na comparação.`); } catch { c.aviso('Este código não é válido.'); }
      };
      q('#am-l').onclick = () => copia(c, window.NUVEM ? location.origin + location.pathname : 'https://claude.ai/artifact/4mWffGuuzTMnJVp6YbW6AM', 'Link copiado.');
      q('#am-w').onclick = () => { const m = eu(c); copia(c, `GTA 6: estou com ${pct(m.c)} de conclusão e ${m.t.length} de 55 troféus. E você?`, 'Resumo copiado.'); };
      el.querySelectorAll('[data-am]').forEach(b => b.onclick = () => { c.grava('amigos', { lista: c.docs().amigos.lista.filter((_, i) => i != b.dataset.am) }); c.redesenha(); });
    },
  };
})());
