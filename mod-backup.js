// Módulo: onde o progresso está guardado, cópias automáticas para voltar atrás e código para levar a outro lugar.
(window.MODULOS ||= []).push((() => {
  let baixar = null, copias = null;
  const dia = t => new Date(t).toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return {
    id: 'backup', conectar: 1,
    inicia(c) { (window.claude || window.NUVEM)?.use?.('downloads').then(d => { baixar = d; if (d) c.redesenhaSe('dados'); }).catch(() => {}); },
    html(c) {
      const s = c.sinc();
      return `<div class="passo"><h3>Seu progresso está guardado?</h3><p class="deu">${c.ic(s[2])}<span id="sinc">${c.esc(s[1])}</span></p>
      <p class="m">Tudo que você marca é salvo na hora. O que vier do save ou dos prints também fica: só precisa conectar de novo quando quiser atualizar.</p>
      <details class="socorro" id="bk-v"><summary>Voltar a um dia anterior</summary><div class="mod">${copias ? copias.length ? copias.map((x, i) => `<div class="prox"><p><b>${dia(x.t)}</b><br><span class="m">${c.esc(x.motivo)}. ${c.num(x.itens)} itens, ${x.trof} troféus, ${String(x.cem).replace('.', ',')}%</span></p><button class="bt" data-volta="${i}">Voltar</button></div>`).join('') : '<p class="m">Ainda não há cópia. A primeira é feita sozinha no próximo dia em que você marcar algo.</p>' : '<p class="m">Procurando…</p>'}</div></details>
      <details class="socorro"><summary>Levar para outro lugar ou juntar outra cópia</summary><div class="mod"><p class="m">Marcou coisas no arquivo do PC, em outro navegador ou em outra conta? Copie lá e cole aqui. Os dois se juntam, sem apagar nada.</p>
        <div class="fila"><button class="bt" id="bk-c">${c.ic('copy')}Copiar meu progresso</button>${!window.claude && location.protocol.startsWith('http') ? `<button class="bt p" id="bk-l">Copiar link com meu progresso</button>` : ''}${baixar ? `<button class="bt" id="bk-d">${c.ic('download')}Baixar arquivo</button>` : ''}</div>
        <textarea id="bk-t" rows="3" placeholder="Cole aqui o progresso copiado" aria-label="Progresso copiado"></textarea><div class="fila"><button class="bt p" id="bk-r">Juntar com o daqui</button><label class="bt">${c.ic('file-import')}Abrir arquivo<input type="file" id="bk-f" accept=".json,.txt,application/json,text/plain"></label></div>
        <button class="ver" id="zera" style="justify-self:start;color:var(--ruim)">${c.ic('trash')}Apagar todo o progresso</button></div></details></div>`;
    },
    liga(c, el) {
      const q = s => el.querySelector(s), cod = () => JSON.stringify({ app: c.KEY, docs: c.docs() });
      q('#bk-v').ontoggle = async e => { if (!e.target.open || copias) return; copias = await c.G.copias(); c.redesenha(); const v = document.querySelector('#bk-v'); if (v) v.open = true; };
      el.querySelectorAll('[data-volta]').forEach(b => b.onclick = async () => { const antes = c.foto(); try { const d = await c.G.abreCopia(copias[b.dataset.volta]); c.trocaTudo(d, 'Antes de voltar a uma cópia'); copias = null; c.redesenha(); c.aviso('Progresso daquele dia de volta.', 'Desfazer', () => c.trocaTudo(antes)); } catch { c.aviso('Não consegui abrir esta cópia.'); } });
      q('#bk-c').onclick = async () => { try { await navigator.clipboard.writeText(cod()); c.aviso('Progresso copiado.'); } catch { q('#bk-t').value = cod(); q('#bk-t').select(); c.aviso('Selecione e copie o texto da caixa.'); } };
      if (q('#bk-l')) q('#bk-l').onclick = async () => { const b = new Uint8Array(await new Response(new Blob([cod()]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); let t = ''; for (const x of b) t += String.fromCharCode(x); const l = location.origin + location.pathname + '#p=' + btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); try { await navigator.clipboard.writeText(l); c.aviso('Link copiado. Abra no outro aparelho.'); } catch { q('#bk-t').value = l; q('#bk-t').select(); } };
      if (q('#bk-d')) q('#bk-d').onclick = async () => { try { await baixar.save({ filename: 'leonida-100-backup.json', data: cod() }); } catch { c.aviso('O arquivo não foi salvo.'); } };
      q('#bk-r').onclick = () => c.restaura(q('#bk-t').value);
      q('#bk-f').onchange = async e => { const f = e.target.files[0]; if (f) c.restaura(await f.text()); };
      q('#zera').onclick = () => { const z = q('#zera'); if (z.dataset.c) { const a = c.foto(); c.trocaTudo({}, 'Antes de apagar tudo'); copias = null; return c.aviso('Progresso apagado. A cópia de antes fica em “Voltar a um dia anterior”.', 'Desfazer', () => c.trocaTudo(a)); } z.dataset.c = 1; z.lastChild.textContent = 'Toque de novo para apagar tudo'; };
    },
  };
})());
