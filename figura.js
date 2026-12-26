// Desenho de um ponto do mapa: ícone com contorno escuro, plaquinha de loja, alvo de assalto ou bolinha (zoom longe).
// c: {ic, cor, f}; r: raio; modo: '', 'pl', 'facil', com '*' no fim quando é segredo imperdível e '#' quando faz parte de uma sequência; d: nitidez da tela.
{
const NOITE = '#130a24', cam = new Map();
const camadas = i => { let v = cam.get(i); if (!v) cam.set(i, v = i[2].split('|').map(d => ({ p: new Path2D(d), t: d.split(/(?=M)/).map(x => new Path2D(x)) }))); return v; };
const ESTRELA = (() => { const p = new Path2D(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .45 : 1; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); return p; })();
const PLACA = { q: (g, x, r) => g.roundRect(x - r, x - r, r * 2, r * 2, r * .42), o: (g, x, r) => g.arc(x, x, r, 0, 7), h: (g, x, r) => { for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3, R = r * 1.1; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * R, x + Math.sin(a) * R); } g.closePath(); } };
window.FIGURA = (IC, c, r, modo, d) => {
  const fim = modo.at(-1), top = fim === '*', seq = fim === '#'; if (top || seq) modo = modo.slice(0, -1); const perto = r > 7, m = perto ? 5 : 2.5, T = (r + m) * 2, X = T / 2, cv = document.createElement('canvas'); cv.width = cv.height = Math.ceil(T * d); cv.t = T;
  const g = cv.getContext('2d'); g.scale(d, d); g.lineJoin = 'round';
  if (!perto) { g.beginPath(); g.arc(X, X, r, 0, 7); g.fillStyle = NOITE; g.fill(); g.beginPath(); g.arc(X, X, r - 1.3, 0, 7); g.fillStyle = c.cor; g.fill(); }
  else {
    const i = IC[c.ic] || IC['location-dot'], placa = PLACA[c.f || 'o']; g.lineWidth = 2;
    const poe = (lado, cor, borda) => { const e = lado / Math.max(i[0], i[1]); g.save(); g.translate(X, X); g.scale(e, e); g.translate(-i[0] / 2, -i[1] / 2); for (const l of camadas(i)) { if (borda) { g.fillStyle = g.strokeStyle = NOITE; g.lineWidth = borda * 2 / e; g.stroke(l.p); for (const t of l.t) g.fill(t); } g.fillStyle = cor; g.fill(l.p); } g.restore(); };
    if (placa) { g.beginPath(); placa(g, X, r * .9 + .9); g.fillStyle = NOITE; g.fill(); g.beginPath(); placa(g, X, r * .9 - .8); g.fillStyle = c.cor; g.fill(); poe(r * (c.f === 'q' ? 1.24 : 1.08), NOITE, 0); }
    else poe(r * 1.84, c.cor, 1.7);
  }
  const selo = (cor, e) => { g.save(); g.translate(X + r * .78, X - r * .78); g.scale(e, e); g.lineWidth = .62; g.strokeStyle = NOITE; g.stroke(ESTRELA); g.fillStyle = cor; g.fill(ESTRELA); g.restore(); };
  if (top || seq) selo(seq ? '#2ab3ff' : '#ff3b45', perto ? 6.4 : 4); else if (modo === 'facil' && r > 11) selo('#ffd052', 5.4);
  return cv;
};
}
