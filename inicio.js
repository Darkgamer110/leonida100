// Liga o modo sem internet e avisa quando sai versão nova.
if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === '127.0.0.1') addEventListener('load', async () => {
  try {
    const tinha = !!navigator.serviceWorker.controller, r = await navigator.serviceWorker.register('sw.js'); let foi = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinha && !foi) { foi = true; location.reload(); } });
    const diz = w => { if (w && navigator.serviceWorker.controller) window.avisoMapa?.('Tem versão nova do mapa.', 'Atualizar', () => w.postMessage('troca')); };
    if (r.waiting) setTimeout(() => diz(r.waiting), 3000);
    r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') diz(w); }); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
  } catch {}
});
