// Fotos dentro da ficha, sem link: a pessoa baixa o pacote público de fotos uma vez e o mapa guarda no aparelho dela (IndexedDB).
// Nada é enviado nem fica junto com o mapa. Lê o .zip aos pedaços, sem abrir o arquivo inteiro na memória.
{
const BANCO = 'leonida100-fotos', PACOTE = 'https://github.com/fbritoferreira/gta6/archive/refs/heads/main.zip';
let bd = null; const abre = () => bd ||= new Promise((ok, no) => { const r = indexedDB.open(BANCO, 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => { bd = null; no(r.error); }; });
const fim = t => new Promise((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error); }), pede = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const urls = new Map();
let importar = null;
const F = window.FOTOS = {
  abre: f => importar?.(f),
  n: 0, nomes: new Set(),
  async conta() { try { F.nomes = new Set(await pede((await abre()).transaction('f').objectStore('f').getAllKeys())); F.n = F.nomes.size; } catch { F.n = 0; F.nomes = new Set(); } return F.n; },
  async url(nome) {
    if (urls.has(nome)) { const u = urls.get(nome); urls.delete(nome); urls.set(nome, u); return u; }
    const b = await pede((await abre()).transaction('f').objectStore('f').get(nome)); if (!b) return null;
    const u = URL.createObjectURL(new Blob([b], { type: 'image/webp' })); urls.set(nome, u);
    if (urls.size > 300) for (const [k, v] of urls) { if (document.querySelector(`img[src="${v}"]`)) continue; URL.revokeObjectURL(v); urls.delete(k); break; }
    return u;
  },
  async apaga() { const t = (await abre()).transaction('f', 'readwrite'); t.objectStore('f').clear(); await fim(t); F.n = 0; F.nomes = new Set(); for (const u of urls.values()) URL.revokeObjectURL(u); urls.clear(); },
  async importa(arq, quero, anda) {
    const le = async (a, z) => new DataView(await arq.slice(a, z).arrayBuffer()), cauda = await le(Math.max(0, arq.size - 66000), arq.size); let e = -1;
    for (let i = cauda.byteLength - 22; i >= 0; i--) if (cauda.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw { message: 'Este arquivo não é o pacote de fotos, ou o download não terminou. Baixe de novo e escolha o .zip.' };
    const tam = cauda.getUint32(e + 12, true), ini = cauda.getUint32(e + 16, true), dir = await le(ini, ini + tam), txt = new TextDecoder(), lista = [];
    for (let o = 0; o + 46 <= dir.byteLength && dir.getUint32(o, true) === 0x02014b50;) {
      const nn = dir.getUint16(o + 28, true), nome = txt.decode(new Uint8Array(dir.buffer, o + 46, nn)), m = nome.match(/(?:^|\/)screenshots\/([^/]+\.webp)$/);
      if (m && quero.has(m[1])) lista.push([m[1], dir.getUint16(o + 10, true), dir.getUint32(o + 20, true), dir.getUint32(o + 42, true)]); o += 46 + nn + dir.getUint16(o + 30, true) + dir.getUint16(o + 32, true);
    }
    if (!lista.length) throw { message: 'Não achei as fotos neste .zip. Use o pacote do botão “Baixar”.' };
    const banco = await abre(); try { await navigator.storage?.persist?.(); } catch {}
    for (let i = 0; i < lista.length; i += 96) {
      const parte = await Promise.all(lista.slice(i, i + 96).map(async ([nome, met, t, off]) => {
        const c = await le(off, off + 30), d = off + 30 + c.getUint16(26, true) + c.getUint16(28, true), b = arq.slice(d, d + t);
        const r = met === 0 ? await b.arrayBuffer() : met === 8 ? await new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer() : null;
        return r && r.byteLength > 12 && new DataView(r).getUint32(0) === 0x52494646 && new DataView(r).getUint32(8) === 0x57454250 ? [nome, r] : null; // só entra imagem WebP de verdade
      }));
      const t = banco.transaction('f', 'readwrite'), s = t.objectStore('f'); for (const p of parte) if (p) s.put(p[1], p[0]); await fim(t); anda(Math.min(1, (i + 96) / lista.length));
    }
    return F.conta();
  },
};
// Toda <img data-f="arquivo"> que aparecer na tela busca a foto guardada.
const olho = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { olho.unobserve(e.target); F.url(e.target.dataset.f).then(u => { if (u) e.target.src = u; else e.target.dispatchEvent(new Event('error')); }).catch(() => e.target.dispatchEvent(new Event('error'))); } }, { rootMargin: '200px' });
new MutationObserver(l => { for (const m of l) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches?.('img[data-f]')) olho.observe(n); n.querySelectorAll?.('img[data-f]').forEach(i => olho.observe(i)); } }).observe(document.documentElement, { childList: true, subtree: true });

let msg = '', parte = -1;
(window.MODULOS ||= []).push({
  id: 'fotos', conectar: 1,
  html(c) {
    if (!window.claude && !window.NUVEM) return ''; // fora do Claude a foto já carrega sozinha
    return `<div class="passo"><h3>3. Foto do lugar exato (opcional)</h3>${parte >= 0 ? `<p>Guardando as fotos neste aparelho. Deixe esta aba aberta.</p><div class="barra"><i id="ft-b" style="width:${parte * 100}%"></i></div>` : F.n ? `<p><b>${c.num(F.n)} fotos guardadas neste aparelho.</b> Elas aparecem na ficha, nas listas e nos troféus.</p><div class="fila"><label class="bt">${c.ic('rotate')}Atualizar com outro pacote<input type="file" id="ft-f" accept=".zip,application/zip"></label><button class="bt" id="ft-x">${c.ic('trash')}Apagar</button></div>`
      : `<p>As fotos em alta dos prédios já aparecem sozinhas. Este pacote soma a foto do lugar exato de mais de 8 mil pontos. Elas são pequenas (320 × 180), porque é assim que existem na origem. Faz uma vez em cada aparelho.</p><ol class="como-p"><li><span>Baixe o pacote de fotos. São 234 MB: use o Wi-Fi.<br><a class="bt" style="margin-top:8px" href="${PACOTE}" target="_blank" rel="noopener">${c.ic('download')}Baixar pacote</a></span></li><li><span>Quando terminar, escolha o arquivo baixado (gta6-main.zip). Não precisa descompactar.<br><label class="bt p" style="margin-top:8px">${c.ic('image')}Escolher o arquivo<input type="file" id="ft-f" accept=".zip,application/zip"></label></span></li></ol>`}
      ${msg ? `<p class="erro">${c.esc(msg)}</p>` : ''}</div>`;
  },
  inicia(c) { F.conta().then(n => { if (n) { c.redesenha(); c.refaz(); } }); },
  liga(c, el) {
    const f = el?.querySelector('#ft-f'), x = el?.querySelector('#ft-x');
    if (f) f.onchange = e => e.target.files[0] && importar(e.target.files[0]);
    importar = async a => {
      if (parte >= 0) return; msg = ''; parte = 0; c.redesenha();
      try { const n = await F.importa(a, c.arquivos(), p => { parte = p; const b = document.querySelector('#ft-b'); if (b) b.style.width = p * 100 + '%'; }); parte = -1; c.aviso(`${c.num(n)} fotos guardadas.`); } catch (x) { parte = -1; msg = x?.name === 'QuotaExceededError' ? 'Falta espaço neste aparelho para guardar as fotos.' : x?.message && !x.name ? x.message : 'Este navegador não deixou guardar as fotos. Tente pelo Chrome do PC.'; }
      c.redesenha(); c.refaz();
    };
    if (x) x.onclick = async () => { await F.apaga(); c.redesenha(); c.refaz(); c.aviso('Fotos apagadas deste aparelho.'); };
  },
});
}
