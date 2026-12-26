// Motor do mapa: base vetorial em blocos (desenhada num processo separado), nomes, grupos e pontos num canvas só. Coordenadas em metros do jogo.
{
// Roda no Worker quando dá; sem Worker, roda aqui mesmo, aos poucos.
const fabricaBase = () => {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', V = new Uint8Array(128), OX = 2892, CEL = 512, CAMADAS = ['land', 'park', 'snd', 'urb', 'rd', 'hwm'];
  for (let i = 0; i < 64; i++) V[A.charCodeAt(i)] = i;
  const caminho = str => {
    const p = new Path2D(); let i = 0, x = 0, y = 0, novo = true; const n = str.length;
    const num = () => { let r = 0, s = 0, v; do { v = V[str.charCodeAt(i++)]; r |= (v & 31) << s; s += 5; } while (v & 32); return r & 1 ? -((r + 1) >> 1) : r >> 1; };
    while (i < n) { if (str[i] === '.') { p.closePath(); i++; x = y = 0; novo = true; continue; } x += num(); y += num(); if (novo) { p.moveTo(x, y); novo = false; } else p.lineTo(x, y); }
    if (n) p.closePath(); return p;
  };
  let lod = null; const cel = new Map();
  const celula = k => { const r = cel.get(k); if (!r) return null; if (!r.c) r.c = r.slice(2).map(p => p ? caminho(p) : null); return r; };
  return {
    carrega(geo) { lod = geo[0].slice(2).map(caminho); for (const r of geo.slice(1)) cel.set(r[0] + ',' + r[1], r.slice()); },
    pinta(g, L, i, j, T, d, t) {
      const sL = 2 ** L, lado = T / sL, X = -16384 + i * lado, Y = 16384 - j * lado, N = Math.ceil(T * d);
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = t.mar; g.fillRect(0, 0, N, N);
      const k2 = 2 * sL * d, px = (X + 16384) / 2 - OX, py = (16384 - Y) / 2 - OX; // canto em unidades de 2 m
      g.setTransform(k2 * 5, 0, 0, k2 * 5, -px * k2, -py * k2); g.lineJoin = 'round';
      if (px * -1 + 0 < 9000 && L < 3) { g.strokeStyle = t.raso; g.globalAlpha = .5; g.lineWidth = 34; g.stroke(lod[0]); g.globalAlpha = 1; g.lineWidth = 14; g.stroke(lod[0]); }
      if (L <= -4) CAMADAS.forEach((n, a) => { g.fillStyle = t[n]; if (n === 'rd') g.globalAlpha = .7; g.fill(lod[a], 'evenodd'); g.globalAlpha = 1; });
      else {
        const w = lado / 2, c0 = Math.floor(px / CEL), c1 = Math.floor((px + w) / CEL), r0 = Math.floor(py / CEL), r1 = Math.floor((py + w) / CEL), cs = [];
        for (let r = r0; r <= r1; r++) for (let q = c0; q <= c1; q++) { const o = celula(q + ',' + r); if (o) cs.push(o); }
        CAMADAS.forEach((n, a) => {
          g.fillStyle = g.strokeStyle = t[n]; g.lineWidth = n === 'rd' ? (L < -1 ? .4 : 1) : 1;
          for (const o of cs) if (o.c[a]) { g.setTransform(k2, 0, 0, k2, (o[0] * CEL + .5 - px) * k2, (o[1] * CEL + .5 - py) * k2); g.fill(o.c[a], 'evenodd'); if (n !== 'park') g.stroke(o.c[a]); }
        });
      }
    },
  };
};
const operario = B => { onmessage = e => { const m = e.data; if (m.geo) return B.carrega(m.geo); const n = Math.ceil(m.T * m.d), c = new OffscreenCanvas(n, n); B.pinta(c.getContext('2d', { alpha: false, willReadFrequently: true }), m.L, m.i, m.j, m.T, m.d, m.t); const b = c.transferToImageBitmap(); postMessage({ k: m.k, b }, [b]); }; };
if (typeof document === 'undefined') operario(fabricaBase()); // este mesmo arquivo aberto como Worker
else {
// Paleta: pôr do sol de Vice. Noite em violeta e índigo; dia em pêssego e água-marinha.
const TEMAS = {
  noite: { mar: '#17133f', raso: '#262065', land: '#352564', park: '#264c62', snd: '#5e3f63', urb: '#3e2c70', rd: '#6353a0', hwm: '#a9627f', txt: '#fff1e4', halo: 'rgba(27,16,62,.9)', agua: '#8f93e8', haloAgua: 'rgba(23,19,63,.8)', fundo: '#251748', num: '#fff1e4', aro: '#8d79c4', cheio: '#fff1e4', rota: '#ffd36b', halo2: '#1b103e' },
  dia: { mar: '#84d5da', raso: '#a6e4df', land: '#f7e2c6', park: '#c3dfad', snd: '#ffd9a0', urb: '#f9ece3', rd: '#ffffff', hwm: '#ffb9a0', txt: '#33174f', halo: 'rgba(255,250,244,.92)', agua: '#24717f', haloAgua: 'rgba(166,228,223,.8)', fundo: '#ffffff', num: '#33174f', aro: '#b08fbe', cheio: '#33174f', rota: '#c22e7f', halo2: '#fffaf4' },
};
const ESCURO = '#1d1238', rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), lum = h => { const [r, g, b] = rgb(h); return (r * .299 + g * .587 + b * .114) / 255; };
const mistura = (a, b, k) => { a = rgb(a); b = rgb(b); return `rgb(${a.map((v, i) => Math.round(v * (1 - k) + b[i] * k)).join(',')})`; };
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ESTRELA = (() => { const p = new Path2D(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .45 : 1; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); return p; })();
// ---------- quem desenha. GL: tudo na placa de vídeo, pontos já guardados lá. Plano: canvas comum, para aparelho sem WebGL.
class PintorGL {
  constructor(cv) {
    if (window.__plano) throw 0; const op = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !window.__gl }, gl = this.gl = cv.getContext('webgl2', op) || cv.getContext('webgl', op); if (!gl) throw 0;
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, c] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, 'precision highp float;' + c); gl.compileShader(h); gl.attachShader(p, h); } ['a', 'b', 'c', 'e'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw 0; const u = {}; for (const n of ['res', 'cam', 'esc', 'liso', 't']) u[n] = gl.getUniformLocation(p, n); return { p, u }; };
    const F = 'varying vec2 v;varying vec4 k;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,v)*k;}';
    // a: posição em pixels, b: textura, c: cor
    this.pl = prog('attribute vec2 a;attribute vec2 b;attribute vec4 c;uniform vec2 res;varying vec2 v;varying vec4 k;void main(){v=b;k=c;vec2 q=a/res*2.-1.;gl_Position=vec4(q.x,-q.y,0.,1.);}', F);
    // a: posição no mundo, b: canto e tamanho em pixels, c: textura, e: transparência
    this.pt = prog('attribute vec2 a;attribute vec4 b;attribute vec2 c;attribute float e;uniform vec2 res;uniform vec2 cam;uniform float esc;uniform float liso;varying vec2 v;varying vec4 k;void main(){v=c;k=vec4(e);vec2 q=(a-cam)*vec2(esc,-esc)+res*.5-b.zw*.5;q=mix(floor(q+.5),q,liso)+b.xy;q=q/res*2.-1.;gl_Position=vec4(q.x,-q.y,0.,1.);}', F);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
    this.buf = new Float32Array(8 * 4 * 512); this.n = 0; this.vb = gl.createBuffer(); const ix = new Uint16Array(6 * 16384); for (let i = 0; i < 16384; i++) ix.set([0, 1, 2, 2, 1, 3].map(v => v + i * 4), i * 6);
    this.ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    this.lado = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE)); this.folhas = {}; this.niveis = new Map();
  }
  tex(w, h, dado) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); dado ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, dado) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); this.atual = null; return { t, W: w, H: h }; }
  bloco(b) { const o = this.tex(b.width, b.height, b); o.x = o.y = 0; o.width = b.width; o.height = b.height; b.close?.(); return o; }
  solta(o) { this.gl.deleteTexture(o.t); }
  // figuras pequenas (pinos, números, nomes) moram juntas numa folha só; quando a folha enche, começa outra vez
  figura(c, qual) {
    let f = this.folhas[qual]; if (!f) { f = this.folhas[qual] = { ...this.tex(this.lado, this.lado), x: 1, y: 1, h: 0 }; }
    const w = c.width, h = c.height, gl = this.gl; if (f.x + w + 1 > this.lado) { f.x = 1; f.y += f.h + 1; f.h = 0; } if (f.y + h + 1 > this.lado) return null;
    this.descarrega(); gl.bindTexture(gl.TEXTURE_2D, f.t); gl.texSubImage2D(gl.TEXTURE_2D, 0, f.x, f.y, gl.RGBA, gl.UNSIGNED_BYTE, c); this.atual = null; const o = { t: f.t, W: f.W, H: f.H, x: f.x, y: f.y, width: w, height: h }; f.x += w + 1; f.h = Math.max(f.h, h); return o;
  }
  limpa(qual) { const f = this.folhas[qual]; if (f) { this.solta(f); delete this.folhas[qual]; } if (qual === 'pinos') { this.esquece(); this.largaVelho(); } }
  esquece() { for (const v of this.niveis.values()) this.gl.deleteBuffer(v.b); this.niveis.clear(); }
  guardaVelho(n) { this.largaVelho(); this.velho = this.niveis.get(n); this.niveis.delete(n); }
  largaVelho() { if (this.velho) this.gl.deleteBuffer(this.velho.b); this.velho = null; }
  comeca(w, h, cor) { const gl = this.gl; this.w = w; this.h = h; gl.viewport(0, 0, w, h); const c = rgb(cor); gl.clearColor(c[0] / 255, c[1] / 255, c[2] / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
  quad(t, p, r, g, b, a) { // p: 4 cantos com textura
    if (t !== this.atual || this.n >= 512) { this.descarrega(); this.atual = t; } const B = this.buf; let i = this.n++ * 32;
    for (let k = 0; k < 16; k += 4) { B[i++] = p[k]; B[i++] = p[k + 1]; B[i++] = p[k + 2]; B[i++] = p[k + 3]; B[i++] = r; B[i++] = g; B[i++] = b; B[i++] = a; }
  }
  img(o, sx, sy, sw, sh, x, y, w, h, a = 1) { const u = (o.x + sx) / o.W, v = (o.y + sy) / o.H, U = (o.x + sx + sw) / o.W, V = (o.y + sy + sh) / o.H; this.quad(o.t, [x, y, u, v, x + w, y, U, v, x, y + h, u, V, x + w, y + h, U, V], a, a, a, a); }
  descarrega() {
    if (!this.n) return; const gl = this.gl, P = this.pl; gl.useProgram(P.p); gl.uniform2f(P.u.res, this.w, this.h); gl.bindTexture(gl.TEXTURE_2D, this.atual); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferData(gl.ARRAY_BUFFER, this.buf.subarray(0, this.n * 32), gl.STREAM_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib);
    gl.disableVertexAttribArray(3); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 32, 8); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16); gl.drawElements(gl.TRIANGLES, this.n * 6, gl.UNSIGNED_SHORT, 0); this.n = 0;
  }
  linha(ps, larg, cor, a = 1) { const c = document.createElement('canvas'); if (!this.ponto) { c.width = c.height = 4; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 4, 4); this.ponto = this.tex(4, 4, c); } const [r, g, b] = rgb(cor).map(v => v / 255 * a), l = larg / 2; for (let i = 1; i < ps.length; i++) { const [x, y] = ps[i - 1], [X, Y] = ps[i], d = Math.hypot(X - x, Y - y) || 1, nx = -(Y - y) / d * l, ny = (X - x) / d * l; this.quad(this.ponto.t, [x + nx, y + ny, .5, .5, X + nx, Y + ny, .5, .5, x - nx, y - ny, .5, .5, X - nx, Y - ny, .5, .5], r, g, b, a); } }
  sobe(k, L) { // manda os pontos de um nível para a placa, uma vez só
    const gl = this.gl, A = new Float32Array(L.length * 36); let i = 0;
    for (const [x, y, o, a] of L) { const w = o.width, h = o.height, u = o.x / o.W, v = o.y / o.H, U = (o.x + w) / o.W, V = (o.y + h) / o.H; for (let c = 0; c < 4; c++) { A[i++] = x; A[i++] = y; A[i++] = c & 1 ? w : 0; A[i++] = c & 2 ? h : 0; A[i++] = w; A[i++] = h; A[i++] = c & 1 ? U : u; A[i++] = c & 2 ? V : v; A[i++] = a; } }
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, A, gl.STATIC_DRAW); this.niveis.set(k, { b, n: L.length });
  }
  pontos(k, x, y, esc, liso) {
    const v = k === 'velho' ? this.velho : this.niveis.get(k), f = this.folhas.pinos; if (!v || !v.n || !f) return; this.descarrega(); const gl = this.gl, P = this.pt; gl.useProgram(P.p); gl.uniform2f(P.u.res, this.w, this.h); gl.uniform2f(P.u.cam, x, y); gl.uniform1f(P.u.esc, esc); gl.uniform1f(P.u.liso, liso ? 1 : 0);
    gl.bindTexture(gl.TEXTURE_2D, f.t); this.atual = null; gl.bindBuffer(gl.ARRAY_BUFFER, v.b); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib); gl.enableVertexAttribArray(3);
    for (let i = 0; i < v.n; i += 16384) { const o = i * 144; gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 36, o); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 36, o + 8); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 36, o + 24); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 36, o + 32); gl.drawElements(gl.TRIANGLES, Math.min(16384, v.n - i) * 6, gl.UNSIGNED_SHORT, 0); }
  }
  recorta(x, w) { const gl = this.gl; this.descarrega(); gl.enable(gl.SCISSOR_TEST); gl.scissor(x, 0, Math.max(0, w), this.h); } // atrás dos painéis só aparece o mapa, sem ícones
  fim() { this.descarrega(); this.gl.disable(this.gl.SCISSOR_TEST); }
}
class PintorPlano {
  constructor(cv) { this.g = cv.getContext('2d', { alpha: false }); this.niveis = new Map(); }
  bloco(b) { return b; } solta(b) { b.close?.(); } figura(c) { return c; } limpa(q) { if (q === 'pinos') { this.niveis.clear(); this.velho = null; } } esquece() { this.niveis.clear(); } guardaVelho(n) { this.velho = this.niveis.get(n); } largaVelho() { this.velho = null; }
  comeca(w, h, cor) { this.w = w; this.h = h; const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = cor; g.fillRect(0, 0, w, h); }
  img(o, sx, sy, sw, sh, x, y, w, h, a = 1) { const g = this.g; if (a < 1) g.globalAlpha = a; g.drawImage(o, sx, sy, sw, sh, x, y, w, h); if (a < 1) g.globalAlpha = 1; }
  linha(ps, larg, cor, a = 1) { const g = this.g; g.globalAlpha = a; g.beginPath(); ps.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.lineJoin = 'round'; g.lineWidth = larg; g.strokeStyle = cor; g.stroke(); g.globalAlpha = 1; }
  sobe(k, L) { this.niveis.set(k, L); }
  pontos(k, cx, cy, esc) { const L = (k === 'velho' ? this.velho : this.niveis.get(k)) || [], g = this.g, W = this.w + 60, H = this.h + 60; for (const [x, y, o, a] of L) { const X = (x - cx) * esc + this.w / 2, Y = (cy - y) * esc + this.h / 2; if (X < -60 || Y < -60 || X > W || Y > H) continue; if (a < 1) g.globalAlpha = a; g.drawImage(o, Math.round(X - o.width / 2), Math.round(Y - o.height / 2)); if (a < 1) g.globalAlpha = 1; } }
  recorta(x, w) { const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.save(); this.rec = true; g.beginPath(); g.rect(x, 0, Math.max(0, w), this.h); g.clip(); }
  fim() { if (this.rec) { this.rec = false; this.g.restore(); } }
}
const predio = p => p.cat === 'landmark-real' || p.cat === 'landmark-named' ? 1 : 0; // prédio comum fica por baixo do resto
const calma = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 1200 }) : f => setTimeout(() => f({ timeRemaining: () => 6 }), 30);
window.Mapa = class {
  constructor(cv, icones, lugares) {
    Object.assign(this, { cv, icones, lugares, x: -2600, y: 300, s: .04, _p: [], grupos: new Map(), juntar: true, blocos: new Map(), pedidos: new Map(), chegou: [], sprites: new Map(), nomes: new Map(), on: {}, rota: null, sel: null, freio: 1 });
    try { this.p = new PintorGL(cv); this.gl = true; } catch { this.p = new PintorPlano(cv); }
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.perdeu = true; }); cv.addEventListener('webglcontextrestored', () => { this.perdeu = false; this.p = new PintorGL(cv); this.blocos.clear(); this.pedidos.clear(); this.sprites.clear(); this.nomes.clear(); this.pede(); });
    try { this.freio = +localStorage.getItem('leonida100-freio') || 1; } catch {}
    this.reduz = matchMedia('(prefers-reduced-motion:reduce)'); this.tema('noite');
    this.obsTam = new ResizeObserver(() => this.tamanho()); this.obsTam.observe(cv.parentElement);
    this.tamanho(); this.gestos();
  }
  esvazia() { for (const b of this.blocos.values()) this.p.solta(b); this.blocos.clear(); this.pedidos.clear(); this.chegou.forEach(c => c[1].close?.()); this.chegou.length = 0; this.letras(); }
  letras() { this.sprites.clear(); this.nomes.clear(); this.p.limpa('pinos'); this.p.limpa('nomes'); this.pede(); this.adianta(); } // refaz figuras e nomes
  tema(n) { this.t = TEMAS[n]; this.nt = n; this.esvazia(); }
  set pinos(v) { this._p = v; this.ord = this.obra = null; const n = this.nv, g = n !== 'velho' && this.grupos.get(n); if (g && this.p.niveis.has(n)) { this.p.guardaVelho(n); this.gvelho = g; } this.grupos.clear(); this.p.esquece(); this.adianta(); }
  get pinos() { return this._p; }
  tamanho() {
    const r = this.cv.parentElement.getBoundingClientRect(); if (!r.width || !r.height) return;
    const d = Math.max(.75, Math.min(devicePixelRatio || 1, 2, Math.sqrt(5.5e6 / (r.width * r.height))) * this.freio), primeiro = !this.W; // limita os pixels: tela 4K não pesa
    if (this.d && this.d !== d) this.esvazia();
    this.W = r.width; this.H = r.height; this.d = d; this.T = d > 1.3 ? 256 : 512; this.cv.width = Math.round(r.width * d); this.cv.height = Math.round(r.height * d);
    this.min = Math.min(this.vis / 17500, this.H / 20500) * .8; if (primeiro && !this.fixo) this.tudo(false);
    this.quadro(performance.now()); this.on.tamanho?.();
  }
  // Os painéis ficam por cima do mapa: bordas() diz quanto eles cobrem de cada lado, e o centro passa a ser o da parte livre
  get vis() { return Math.max(200, (this.W || 0) - (this.mE || 0) - (this.mD || 0)); }
  get meio() { return ((this.mE || 0) - (this.mD || 0)) / 2; }
  bordas(e, d) { if (this.mE === e && this.mD === d) return; this.mE = e; this.mD = d; if (this.W) this.min = Math.min(this.vis / 17500, this.H / 20500) * .8; }
  leva(x, y, s = this.s, anima = true) { this.vai(x - this.meio / s, y, s, anima); }
  tudo(anima = true) { this.leva(-3350, 300, Math.min(this.vis / 14300, this.H / 19200), anima); }
  carrega(geo) {
    const aqui = () => { if (this.motor || this.vivo) return; this.w = null; this.pedidos.clear(); this.motor = fabricaBase(); this.motor.carrega(geo); this.pede(); };
    const vias = [() => new Worker(URL.createObjectURL(new Blob([`const fabricaBase=${fabricaBase};(${operario})(fabricaBase())`], { type: 'text/javascript' })))];
    if (location.protocol !== 'file:' && !window.EMBUTIDO) vias.unshift(() => new Worker('mapa.js'));
    const tenta = () => { // arquivo próprio, depois blob, depois aqui mesmo
      const v = vias.shift(); if (!v) return aqui(); let w, rel, foi = false; const cai = () => { if (foi || this.vivo) return; foi = true; clearTimeout(rel); w?.terminate(); this.pedidos.clear(); this.w = null; tenta(); };
      try { w = v(); } catch { return cai(); }
      this.w = w; w.onerror = e => { e.preventDefault?.(); cai(); }; rel = setTimeout(cai, 4000);
      w.onmessage = e => { clearTimeout(rel); this.vivo = true; const { k, b } = e.data; if (!this.pedidos.delete(k)) { b.close(); return this.pede(); } this.chegou.push([k, b]); this.pede(); };
      w.postMessage({ geo }); this.pede();
    };
    tenta();
    this.temBase = true; this.pede();
  }
  px(x, y) { return [(x - this.x) * this.s + this.W / 2, (this.y - y) * this.s + this.H / 2]; }
  mundo(px, py) { return [(px - this.W / 2) / this.s + this.x, this.y - (py - this.H / 2) / this.s]; }
  pede() { if (!this.raf) this.raf = requestAnimationFrame(t => { this.raf = 0; this.quadro(t); }); }
  limita() { this.s = Math.max(this.min || .01, Math.min(5, this.s)); this.x = Math.max(-13500, Math.min(7500, this.x)); this.y = Math.max(-10800, Math.min(11200, this.y)); }
  vai(x, y, s, anima = true) {
    this.fixo = true; s = s || this.s; this.alvo = this.vel = null;
    if (!anima || this.reduz.matches || document.hidden) { Object.assign(this, { x, y, s, an: null }); this.limita(); return this.pede(); }
    this.an = { x0: this.x, y0: this.y, s0: this.s, x, y, s, t: performance.now(), d: 480 }; this.pede();
  }
  zoom(f, px = this.W / 2 + this.meio, py = this.H / 2, anima = false) {
    if (anima && !this.reduz.matches) { this.an = this.vel = null; this.fixo = true; this.alvo = { s: Math.max(this.min, Math.min(5, (this.alvo?.s || this.s) * f)), px, py }; return this.pede(); }
    const [wx, wy] = this.mundo(px, py), s = Math.max(this.min, Math.min(5, this.s * f));
    this.an = null; Object.assign(this, { x: wx - (px - this.W / 2) / s, y: wy + (py - this.H / 2) / s, s }); this.limita(); this.pede();
  }
  // ---- base
  guarda(k, b) {
    this.blocos.set(k, b);
    const max = this.d > 1.3 ? 150 : 110; if (this.blocos.size > max) for (const q of this.blocos.keys()) { if (q.startsWith('-5,') || q.startsWith('-4,') && this.T > 300) continue; this.p.solta(this.blocos.get(q)); this.blocos.delete(q); break; }
  }
  bloco(L, i, j) { const k = L + ',' + i + ',' + j, b = this.blocos.get(k); if (b) { this.blocos.delete(k); this.blocos.set(k, b); } return b; }
  encomenda(L, i, j) { // pede um bloco ao processo; sem ele, desenha aqui
    const k = L + ',' + i + ',' + j; if (this.pedidos.has(k) || this.blocos.has(k)) return true;
    const { T, d, t } = this, dd = Math.min(d, 2);
    if (this.w) { if (this.pedidos.size > 3) return false; this.pedidos.set(k, 1); this.w.postMessage({ k, L, i, j, T, d: dd, t }); return true; }
    if (!this.motor || performance.now() - this.ini > 9) return false;
    const c = tela(Math.ceil(T * dd), Math.ceil(T * dd)); this.motor.pinta(c.getContext('2d', { alpha: false, willReadFrequently: true }), L, i, j, T, dd, t); this.guarda(k, this.p.bloco(c)); return true;
  }
  nivelBase(s) { return Math.max(-6, Math.min(2, Math.round(Math.log2(s) + .1))); }
  destino() { // onde o movimento vai parar: só se pede bloco de lá, não do caminho
    const a = this.an || this.alvo; if (!a) return this; if (this.an) return { x: a.x, y: a.y, s: a.s }; const [wx, wy] = this.mundo(a.px, a.py); return { x: wx - (a.px - this.W / 2) / a.s, y: wy + (a.py - this.H / 2) / a.s, s: a.s };
  }
  desenhaBase() {
    if (!this.temBase) return; const T = this.T, d = this.d, P = this.p, L = this.nivelBase(this.s), sL = 2 ** L, lado = T / sL, f = this.s / sL * T; this.ini = performance.now();
    const [x0, y0] = this.mundo(0, 0), i0 = Math.floor((x0 + 16384) / lado), j0 = Math.floor((16384 - y0) / lado), [ax, ay] = this.px(-16384 + i0 * lado, 16384 - j0 * lado), nx = Math.ceil((this.W - ax) / f), ny = Math.ceil((this.H - ay) / f);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const X = Math.round((ax + i * f) * d), Y = Math.round((ay + j * f) * d), w = Math.round((ax + (i + 1) * f) * d) - X, h = Math.round((ay + (j + 1) * f) * d) - Y, I = i0 + i, J = j0 + j; // em pixels inteiros: sem emendas
      let b = this.bloco(L, I, J); if (b) { P.img(b, 0, 0, b.width, b.height, X, Y, w, h); continue; }
      for (let u = 1; u < 9 && !b; u++) { const q = 2 ** u; b = this.blocos.get((L - u) + ',' + (I >> u) + ',' + (J >> u)); if (b) { const v = b.width / q; P.img(b, (I - (I >> u << u)) * v, (J - (J >> u << u)) * v, v, v, X, Y, w, h); } }
      for (let q = 0; q < 4; q++) { const c = this.blocos.get((L + 1) + ',' + (I * 2 + (q & 1)) + ',' + (J * 2 + (q >> 1))); if (c) { const mx = Math.round(w / 2), my = Math.round(h / 2); P.img(c, 0, 0, c.width, c.height, X + (q & 1 ? mx : 0), Y + (q >> 1 ? my : 0), q & 1 ? w - mx : mx, q >> 1 ? h - my : my); } }
    }
    this.pedeBlocos();
  }
  pedeBlocos() {
    const T = this.T, { x, y, s } = this.destino(), L = this.nivelBase(s), sL = 2 ** L, lado = T / sL, f = s / sL * T, falta = [];
    if (!this.blocos.size) for (let j = 0; j < 1024 / T; j++) for (let i = 0; i < 1024 / T; i++) this.pedidos.size < 40 && (this.w ? (this.pedidos.has('-5,' + i + ',' + j) || (this.pedidos.set('-5,' + i + ',' + j, 1), this.w.postMessage({ k: '-5,' + i + ',' + j, L: -5, i, j, T, d: Math.min(this.d, 2), t: this.t }))) : this.encomenda(-5, i, j));
    const x0 = x - this.W / 2 / s, y0 = y + this.H / 2 / s, i0 = Math.floor((x0 + 16384) / lado), j0 = Math.floor((16384 - y0) / lado), i1 = Math.floor((x0 + this.W / s + 16384) / lado), j1 = Math.floor((16384 - y0 + this.H / s) / lado), ci = (i0 + i1) / 2, cj = (j0 + j1) / 2;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (!this.blocos.has(L + ',' + i + ',' + j)) falta.push([i, j, Math.hypot(i - ci, j - cj)]);
    falta.sort((a, b) => a[2] - b[2]); for (const [i, j] of falta) if (!this.encomenda(L, i, j)) { if (!this.w) this.pede(); return; }
    if (this.w && !this.an && !this.alvo && !this.vel && !falta.length) for (let j = j0 - 1; j <= j1 + 1; j++) for (let i = i0 - 1; i <= i1 + 1; i++) if ((j < j0 || i < i0 || j > j1 || i > i1) && !this.encomenda(L, i, j)) return; // adianta a borda
  }
  nome(txt, tipo) {
    const k = txt + tipo; let c = this.nomes.get(k); if (c) return c;
    const t = this.t, agua = /ocean|water/.test(tipo), cond = tipo === 'county', mun = tipo === 'municipality', tam = cond || tipo === 'ocean' ? 17 : mun ? 16 : tipo === 'major natural' ? 14.5 : 13.5, d = this.d;
    const fonte = `${agua ? 'italic 500' : cond || mun ? 700 : 600} ${tam}px "Barlow Condensed", "Arial Narrow", sans-serif`, s = cond ? txt.toUpperCase() : txt;
    const reg = this.reg ||= tela(8, 8).getContext('2d'); reg.font = fonte; const w = Math.ceil(reg.measureText(s).width) + 10, h = tam + 10; c = tela(Math.ceil(w * d), Math.ceil(h * d)); c.w = w; c.h = h;
    const g = c.getContext('2d'); g.scale(d, d); g.font = fonte; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 3.5; g.strokeStyle = agua ? t.haloAgua : t.halo; g.strokeText(s, w / 2, h / 2); g.fillStyle = agua ? t.agua : t.txt; g.fillText(s, w / 2, h / 2);
    let o = this.p.figura(c, 'nomes'); if (!o) { this.p.limpa('nomes'); this.nomes.clear(); o = this.p.figura(c, 'nomes'); } o.w = w; o.h = h; this.nomes.set(k, o); return o;
  }
  desenhaNomes(move) {
    const z = 5 + Math.log2(this.s) + .55, ocup = [], d = this.d; let novos = 0;
    for (const [nome, x, y, tipo, mz] of this.lugares) {
      if (z < Math.min(mz, 5.2) || tipo === 'county' && z > 3.4) continue; const X = (x - this.x) * this.s + this.W / 2, Y = (this.y - y) * this.s + this.H / 2;
      if (X < -80 || Y < -20 || X > this.W + 80 || Y > this.H + 20) continue;
      if (!this.nomes.has(nome + tipo) && ++novos > (move ? 2 : 6)) { if (!move) this.pede(); continue; } const c = this.nome(nome, tipo), w = c.w / 2 + 3, r = [X - w, Y - 11, X + w, Y + 11];
      if (ocup.some(o => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1])) continue; ocup.push(r);
      this.p.img(c, 0, 0, c.width, c.height, move ? (X - c.w / 2) * d : Math.round((X - c.w / 2) * d), move ? (Y - c.h / 2) * d : Math.round((Y - c.h / 2) * d), c.width, c.height);
    }
  }
  // ---- pontos. O desenho vem de figura.js: o mesmo ícone, inteiro quando falta e apagado quando já foi feito
  sprite(c, r, modo) { const k = r > 7 ? c.ic + c.cor + (c.f || '') + r + modo : c.cor + r + (modo.match(/[*#]$/)?.[0] || ''), q = this.sprites.get(k); if (q) return q; const cv = window.FIGURA(this.icones, c, r, modo, this.d); return this.guardaFig(k, cv, cv.t); }
  bolha(n, pl) {
    const tx = n > 999 ? (n / 1000).toFixed(1).replace('.', ',') + 'k' : String(n), r = Math.round(9 + Math.min(8, Math.log2(n) * 1.15)), k = 'b' + tx + r + pl; let c = this.sprites.get(k); if (c) return c;
    const T = (r + 3.5) * 2, t = this.t; c = tela(Math.ceil(T * this.d), Math.ceil(T * this.d)); c.t = T; c.r = r; const g = c.getContext('2d'); g.scale(this.d, this.d);
    g.beginPath(); g.arc(T / 2, T / 2 + .6, r + 2, 0, 7); g.fillStyle = 'rgba(15,6,40,.3)'; g.fill(); g.beginPath(); g.arc(T / 2, T / 2, r, 0, 7); g.fillStyle = t.fundo; g.fill(); g.lineWidth = 1.8; g.strokeStyle = pl ? (this.nt === 'dia' ? '#d6438f' : '#ff7fb4') : t.aro; g.stroke();
    g.font = `700 ${r > 14 ? 14 : 13}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = t.num; g.fillText(tx, T / 2, T / 2 + .5);
    return this.guardaFig(k, c, T);
  }
  junto(n, pl, r) { // etiqueta com a quantidade, no canto de baixo do ícone
    const tx = n > 9 ? '9+' : String(n), k = 'j' + tx + pl + r, q = this.sprites.get(k); if (q) return q;
    const w = 9 + tx.length * 5.4, T = (r + 4 + w / 2) * 2, d = this.d, c = tela(Math.ceil(T * d), Math.ceil(T * d)), g = c.getContext('2d'), X = T / 2 + r * .72, Y = T / 2 + r * .72; g.scale(d, d);
    g.beginPath(); g.roundRect(X - w / 2 - 1.4, Y - 7.4, w + 2.8, 14.8, 7.4); g.fillStyle = '#130a24'; g.fill(); g.beginPath(); g.roundRect(X - w / 2, Y - 6, w, 12, 6); g.fillStyle = pl ? '#ff7fb4' : '#cfc4ee'; g.fill();
    g.font = '700 11.5px "Barlow Condensed", "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#130a24'; g.fillText(tx, X, Y + .6); return this.guardaFig(k, c, T);
  }
  guardaFig(k, c, T) { let o = this.p.figura(c, 'pinos'); if (!o) { this.sprites.clear(); this.p.limpa('pinos'); o = this.p.figura(c, 'pinos'); } o.t0 = T; this.sprites.set(k, o); return o; }
  selo(k, faz) { const q = this.sprites.get(k); return q || this.guardaFig(k, ...faz()); }
  aro() { return this.selo('aro', () => { const T = 54, c = tela(Math.ceil(T * this.d), Math.ceil(T * this.d)), g = c.getContext('2d'); g.scale(this.d, this.d); g.beginPath(); g.arc(27, 27, 24, 0, 7); g.fillStyle = 'rgba(255,211,107,.32)'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#ffd36b'; g.stroke(); return [c, T]; }); }
  zona() { return this.selo('zona', () => { const c = tela(256, 256), g = c.getContext('2d'); g.beginPath(); g.arc(128, 128, 125, 0, 7); g.fillStyle = 'rgba(255,95,162,.2)'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#ff5fa2'; g.stroke(); return [c, 256]; }); }
  numero(i) { return this.selo('n' + i, () => { const w = i > 9 ? 22 : 17, c = tela(Math.ceil(w * this.d), Math.ceil(17 * this.d)), g = c.getContext('2d'); g.scale(this.d, this.d); g.fillStyle = '#ffd36b'; g.beginPath(); g.roundRect(0, 0, w, 17, 5); g.fill(); g.font = '700 12.5px "Barlow Condensed", "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ESCURO; g.fillText(i, w / 2, 9); return [c, w]; }); }
  raio(s = this.s) { return s < .035 ? 5 : s < .1 ? 6 : s < .2 ? 10.5 : 12.5; }
  nivel() { return Math.round(Math.log2(this.s) * 2); }
  // Os pontos de cada zoom são juntados e mandados para a placa uma vez. O zoom da vez sai na hora; os outros, nas folgas, para o zoom nunca esperar.
  *monta(n) {
    if (!this.grupos.has(n)) {
      const s = 2 ** (n / 2), R = !this.juntar ? 0 : (s < .06 ? 56 : s < .1 ? 46 : s < .2 ? 38 : s < .45 ? 26 : s < .8 ? 12 : 3) / s, R2 = R * R, lista = [], grade = new Map(); let c = 0;
      const ps = this.ord ||= [...this._p].sort((a, b) => (a.ok - b.ok) || ((b.pl | 0) - (a.pl | 0)) || ((b.top || b.seq | 0) - (a.top || a.seq | 0)) || (predio(a) - predio(b)) || (a.ef - b.ef || 0));
      for (const p of ps) {
        let g = null; if (++c % 400 === 0) yield;
        if (R && !p.meu) { const cx = Math.floor(p.x / R), cy = Math.floor(p.y / R); laco: for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const v = grade.get((cx + i + 32768) * 65536 + cy + j + 32768); if (v) for (const o of v) if ((o.x - p.x) ** 2 + (o.y - p.y) ** 2 < R2 && o.p[0].ok === p.ok) { g = o; break laco; } }
          if (!g) { const k = (cx + 32768) * 65536 + cy + 32768; g = { x: p.x, y: p.y, p: [], pl: 0 }; const v = grade.get(k); v ? v.push(g) : grade.set(k, [g]); lista.push(g); } }
        else { g = { x: p.x, y: p.y, p: [], pl: 0 }; lista.push(g); }
        g.p.push(p); if (p.pl) g.pl++;
      }
      lista.reverse(); if (s >= .1) yield* this.afasta(lista, s); this.grupos.set(n, lista);
    }
    if (!this.p.niveis.has(n)) {
      // vários no mesmo lugar: de perto, o ícone do mais importante e quantos são; de longe, uma bolha
      const L = [], r = this.raio(2 ** (n / 2)), antes = this.sprites.size; let v = antes, c = 0;
      for (const o of this.grupos.get(n)) { const p = o.p[0], v2 = o.p.length > 1 && !p.ok, q = v2 && r < 7 ? this.bolha(o.p.length, o.pl > 0) : this.sprite(p.c, r, this.modo(p)); const X = o.vx ?? o.x, Y = o.vy ?? o.y; L.push([X, Y, q, p.ok ? (r > 7 ? .52 : .35) : 1]); if (v2 && r > 7) L.push([X, Y, this.junto(o.p.length, o.pl > 0, r), 1]); if (this.sprites.size > v + 2 || ++c % 600 === 0) { v = this.sprites.size; yield; } }
      if (this.sprites.size < antes) return; // a folha encheu e recomeçou: fica para a próxima
      this.p.sobe(n, L);
    }
  }
  // Ícones que se encostam abrem espaço entre si, para nenhum ficar escondido embaixo do outro. O lugar de verdade (x, y) não muda, só o desenho (vx, vy).
  *afasta(lista, s) {
    const D = this.raio(s) * 1.7 / s, V = D * 1.7, M = 22 / s, grade = new Map(), A = [], B = []; let c = 0;
    fora: for (let i = 0; i < lista.length; i++) {
      const o = lista[i], cx = Math.floor(o.x / V), cy = Math.floor(o.y / V); o.vx = o.x; o.vy = o.y; if (++c % 500 === 0) yield;
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const v = grade.get((cx + a + 32768) * 65536 + cy + b + 32768); if (v) for (const j of v) if ((lista[j].x - o.x) ** 2 + (lista[j].y - o.y) ** 2 < V * V) { A.push(i); B.push(j); if (A.length > 60000) break fora; } }
      const k = (cx + 32768) * 65536 + cy + 32768, v = grade.get(k); v ? v.push(i) : grade.set(k, [i]);
    }
    for (let q = 0; q < 12; q++) { let mexeu = false;
      for (let k = 0; k < A.length; k++) {
        const o = lista[A[k]], p = lista[B[k]]; let dx = o.vx - p.vx, dy = o.vy - p.vy, d = Math.hypot(dx, dy); if (d >= D) continue; mexeu = true;
        if (d < D * .02) { const a = A[k] * 2.4; dx = Math.cos(a); dy = Math.sin(a); d = 1; } const f = (D - Math.min(d, D)) * .5 / d || D * .25; o.vx += dx * f; o.vy += dy * f; p.vx -= dx * f; p.vy -= dy * f;
        for (const u of [o, p]) { const x = u.vx - u.x, y = u.vy - u.y, m = Math.hypot(x, y); if (m > M) { u.vx = u.x + x / m * M; u.vy = u.y + y / m * M; } }
        if (k % 6000 === 5999) yield;
      }
      if (!mexeu) break; yield;
    }
    for (; c < lista.length; c++) if (lista[c].vx === undefined) { lista[c].vx = lista[c].x; lista[c].vy = lista[c].y; }
  }
  agora(n) { for (let i = 0; i < 2 && !this.p.niveis.has(n); i++) for (const _ of this.monta(n)); return n; }
  usa(move) { // qual nível desenhar agora, sem nunca parar o quadro para montar um inteiro
    const n = this.nivel(), N = this.p.niveis; if (N.has(n)) { if (this.p.velho) { this.p.largaVelho(); this.gvelho = null; } return n; }
    if (!this.p.velho && !N.size) return this.agora(n);
    if (!this.obra || this.obra.n !== n) this.obra = { n, g: this.monta(n) }; const fim = performance.now() + (move ? 4 : 9); let ok = false; while (performance.now() < fim && !(ok = this.obra.g.next().done)); if (ok) { this.obra = null; if (N.has(n)) return this.usa(move); } this.pede();
    let m = null; for (const k of N.keys()) if (m === null || Math.abs(k - n) < Math.abs(m - n)) m = k; return m === null ? 'velho' : m;
  }
  adianta() { // prepara os outros zooms nas folgas do navegador
    if (this.folga) return; this.folga = true; let g = null;
    const passo = t => {
      if (!this.W || document.hidden) { this.folga = false; return; } if (this.an || this.alvo || this.vel || this.dedo) { this.folga = false; return this.volta ||= setTimeout(() => { this.volta = 0; this.adianta(); }, 260); }
      const fim = performance.now() + Math.max(3, Math.min(9, t.timeRemaining()));
      while (performance.now() < fim) { if (!g) { const n = this.nivel(), a = Math.round(Math.log2(this.min || .02) * 2); let m = null; for (let k = a; k <= 5; k++) if (!this.p.niveis.has(k) && (m === null || Math.abs(k - n) < Math.abs(m - n))) m = k; if (m === null) { this.folga = false; return; } g = this.monta(m); } if (g.next().done) g = null; }
      calma(passo);
    }; calma(passo);
  }
  modo(p) { return p.ok ? '' : (p.pl && p.facil ? 'facil' : '') + (p.seq ? '#' : p.top ? '*' : ''); }
  cola(o, X, Y, a) { const d = this.d; this.p.img(o, 0, 0, o.width, o.height, X * d - o.width / 2, Y * d - o.height / 2, o.width, o.height, a); }
  mede(t) { // aparelho fraco: baixa a nitidez do mapa aos poucos até o movimento ficar liso, e guarda a escolha
    if (this.chega || document.hidden) return; const dt = t - this.tm; this.tm = t; if (!(dt > 0 && dt < 120)) return; const m = this.ms ||= []; m.push(dt); if (m.length < 45) return;
    const p = [...m].sort((a, b) => a - b)[27], novo = f => { this.freio = f; this.baixa = true; try { localStorage.setItem('leonida100-freio', f); } catch {} }; m.length = 0;
    if (this.prova) { const antes = this.prova; this.prova = null; if (p > antes[0] * .87) { this.chega = true; return novo(antes[1]); } } // não ajudou (economia de bateria, por exemplo): volta à nitidez de antes
    this.ruins = p > 23 ? (this.ruins | 0) + 1 : 0; if (this.ruins < 2 || this.freio <= .55) return; this.ruins = 0; this.prova = [p, this.freio]; novo(Math.max(.55, this.freio * .8));
  }
  quadro(t) {
    if (!this.W || this.perdeu) return; const P = this.p, dt = Math.min(50, t - (this.tq || t - 16)); this.tq = t; let move = false;
    if (this.an) { const a = this.an, k = Math.min(1, (t - a.t) / a.d), e = 1 - (1 - k) ** 3; if (k >= 1) { Object.assign(this, { x: a.x, y: a.y, s: a.s, an: null }); } else { this.s = a.s0 * (a.s / a.s0) ** e; const q = Math.abs(a.s - a.s0) < 1e-9 ? e : (1 / a.s0 - 1 / this.s) / (1 / a.s0 - 1 / a.s); this.x = a.x0 + (a.x - a.x0) * (a.s > a.s0 ? q : e); this.y = a.y0 + (a.y - a.y0) * (a.s > a.s0 ? q : e); } this.limita(); move = true; }
    else if (this.alvo) { const a = this.alvo, k = 1 - Math.exp(-dt / 65), fim = Math.abs(Math.log(a.s / this.s)) < .004; this.zoom(fim ? a.s / this.s : (a.s / this.s) ** k, a.px, a.py); if (fim) this.alvo = null; else move = true; }
    else if (this.vel) { const q = dt / 16.7, at = .94 ** q; this.x -= this.vel[0] * q / this.s; this.y += this.vel[1] * q / this.s; this.vel[0] *= at; this.vel[1] *= at; if (Math.hypot(...this.vel) < .25) this.vel = null; else move = true; this.limita(); }
    const mexe = move || this.dedo, d = this.d; if (mexe) this.mede(t); else { this.tm = 0; if (this.baixa) { this.baixa = false; return this.tamanho(); } }
    for (let i = 0; this.chegou.length && i < (mexe ? 1 : 3); i++) { const [k, b] = this.chegou.shift(); this.guarda(k, P.bloco(b)); } // poucos blocos novos por quadro
    P.comeca(this.cv.width, this.cv.height, this.t.mar); this.desenhaBase(); if (this.nu) P.recorta(0, 0); else if (this.mE || this.mD) P.recorta(Math.round((this.mE || 0) * d), Math.round((this.W - (this.mE || 0) - (this.mD || 0)) * d));
    if (this.rota) { const l = this.rota.map(p => this.px(p.x, p.y).map(v => v * d)); P.linha(l, 6 * d, this.t.halo2); P.linha(l, 2.6 * d, this.t.rota); }
    if (this.circ) for (const [x, y, r] of this.circ) { const l = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, [X, Y] = this.px(x + Math.cos(a) * r, y + Math.sin(a) * r); l.push([X * d, Y * d]); } P.linha(l, 2.2 * d, this.t.rota, this.circ.length > 1 ? .55 : .9); }
    this.desenhaNomes(mexe); P.pontos(this.nv = this.usa(mexe), this.x, this.y, this.s * d, mexe);
    if (this.rota) this.rota.forEach((p, k) => { const [X, Y] = this.px(p.x, p.y); if (X < -20 || Y < -20 || X > this.W + 20 || Y > this.H + 20) return; this.cola(this.sprite(p.c, Math.max(9.5, this.raio()), ''), X, Y, p.ok ? .5 : 1); if (this.s >= .06 || this.rotaN) { const i = this.rotaN ? this.rotaN[k] : k + 1, o = this.numero(i); this.cola(o, X + 6 + o.t0 / 2, Y - 12.5); } });
    if (this.sel?.zonas) for (const [x, y, r] of this.sel.zonas) { const [X, Y] = this.px(x, y), q = Math.max(6, r * this.s) * d * 2.05, o = this.zona(); P.img(o, 0, 0, o.width, o.height, X * d - q / 2, Y * d - q / 2, q, q); }
    if (this.sel) { const [X, Y] = this.px(...this.ondeSel()); this.cola(this.aro(), X, Y); this.cola(this.sprite(this.sel.c, 16, this.modo(this.sel)), X, Y, this.sel.ok ? .6 : 1); }
    P.fim(); this.on.quadro?.(); if (move || this.chegou.length) this.pede();
  }
  ondeSel() { // onde o ponto escolhido está desenhado neste zoom
    const n = this.nv, p = this.sel, L = n === 'velho' ? this.gvelho : this.grupos.get(n), q = this._os; if (q && q.p === p && q.L === L) return q.v;
    const o = L?.find(o => o.p.length === 1 && o.p[0] === p), v = o ? [o.vx ?? o.x, o.vy ?? o.y] : [p.x, p.y]; this._os = { p, L, v }; return v;
  }
  alvoEm(px, py, lim) { // o ponto debaixo do dedo
    const L = (this.nv === 'velho' ? this.gvelho : this.grupos.get(this.nv)) || []; let m = null, e = lim; const [x, y] = this.mundo(px, py), R = (lim + 12) / this.s; for (const o of L) { const ox = o.vx ?? o.x, oy = o.vy ?? o.y; if (Math.abs(ox - x) > R || Math.abs(oy - y) > R) continue; const q = Math.hypot(ox - x, oy - y) * this.s - (o.p.length > 1 ? 6 : 0); if (q <= e) { e = q; m = o; } } return m;
  }
  perto(px, py) { // um ponto, a lista de um grupo que não abre mais, ou nada (o grupo se abre com zoom)
    if (this.rota) { let m = null, e = 22; for (const p of this.rota) { const [X, Y] = this.px(p.x, p.y), q = Math.hypot(X - px, Y - py); if (q < e) { e = q; m = p; } } if (m) return [m]; }
    const o = this.alvoEm(px, py, Math.max(20, this.raio() + 9)); if (!o) return []; if (o.p.length === 1) return o.p;
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of o.p) { a = Math.min(a, p.x); b = Math.max(b, p.x); c = Math.min(c, p.y); d = Math.max(d, p.y); }
    const s = Math.min(this.vis * .55 / Math.max(1, b - a), this.H * .5 / Math.max(1, d - c), 2.4);
    if (s > this.s * 1.3) { this.leva((a + b) / 2, (c + d) / 2, s); return null; }
    return o.p;
  }
  // ---- toque, mouse e teclado
  gestos() {
    const cv = this.cv, P = new Map(); let ini, mov, pin, longo, ult = 0, hist = [];
    const loc = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', e => {
      try { cv.setPointerCapture(e.pointerId); } catch {} this.an = this.vel = this.alvo = null; this.on.passa?.(null); P.set(e.pointerId, loc(e)); clearTimeout(longo); this.dedo = false;
      if (P.size === 1) { ini = loc(e); mov = false; hist = [[performance.now(), ...ini]]; if (e.pointerType !== 'mouse') longo = setTimeout(() => { if (!mov && P.size === 1) { mov = true; this.on.longo && this.on.longo(...this.mundo(...ini)); } }, 560); }
      if (P.size === 2) { const [a, b] = [...P.values()]; pin = [Math.hypot(a[0] - b[0], a[1] - b[1]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; mov = true; this.dedo = true; }
    });
    cv.addEventListener('pointerleave', () => this.on.passa?.(null));
    cv.addEventListener('pointermove', e => {
      if (!P.size && e.pointerType === 'mouse') { const q = loc(e), a = this.alvoEm(...q, 16); cv.style.cursor = a ? 'pointer' : ''; return this.on.passa?.(a, ...q); }
      if (!P.has(e.pointerId)) return; const q = loc(e), o = P.get(e.pointerId); P.set(e.pointerId, q);
      if (P.size === 1) { if (!mov && Math.hypot(q[0] - ini[0], q[1] - ini[1]) < 7) { P.set(e.pointerId, o); return; } mov = true; this.fixo = true; this.dedo = true; this.x -= (q[0] - o[0]) / this.s; this.y += (q[1] - o[1]) / this.s; hist.push([performance.now(), ...q]); if (hist.length > 6) hist.shift(); this.limita(); this.pede(); }
      else if (P.size === 2) { const [a, b] = [...P.values()], n = [Math.hypot(a[0] - b[0], a[1] - b[1]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; this.x -= (n[1] - pin[1]) / this.s; this.y += (n[2] - pin[2]) / this.s; this.zoom(n[0] / (pin[0] || 1), n[1], n[2]); pin = n; }
    });
    const fim = e => {
      if (!P.has(e.pointerId)) return; const n = P.size; P.delete(e.pointerId); clearTimeout(longo); if (!P.size && this.dedo) { this.dedo = false; this.pede(); this.adianta(); }
      if (n === 1 && !mov && e.type === 'pointerup' && e.button === 0) {
        const agora = performance.now(), q = loc(e), a = this.perto(...q);
        if (!a) { ult = 0; return; } if (!a.length && agora - ult < 320) { ult = 0; return this.zoom(2, ...q, true); }
        ult = agora; this.on.toque && this.on.toque(a);
      } else if (n === 1 && mov && hist.length > 2 && !this.reduz.matches) { const a = hist[0], b = hist.at(-1), dt = b[0] - a[0]; if (dt > 0 && performance.now() - b[0] < 60) { this.vel = [(b[1] - a[1]) / dt * 14, (b[2] - a[2]) / dt * 14]; this.pede(); } }
      if (P.size === 1) { ini = [...P.values()][0]; hist = []; }
    };
    cv.addEventListener('pointerup', fim); cv.addEventListener('pointercancel', fim);
    cv.addEventListener('wheel', e => { e.preventDefault(); this.fixo = true; this.vel = null; this.on.passa?.(null); this.zoom(Math.exp(-Math.max(-240, Math.min(240, e.deltaY * (e.deltaMode ? 33 : 1))) * (e.ctrlKey ? .01 : .0021)), ...loc(e), !e.ctrlKey); }, { passive: false });
    cv.addEventListener('contextmenu', e => { e.preventDefault(); if (!P.size || e.button === 2) this.on.longo && this.on.longo(...this.mundo(...loc(e))); });
    cv.addEventListener('keydown', e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (k) { this.vai(this.x + k[0] * 120 / this.s, this.y + k[1] * 120 / this.s, this.s); this.an && (this.an.d = 180); } else if (e.key === '+' || e.key === '=') this.zoom(1.6, undefined, undefined, true); else if (e.key === '-') this.zoom(1 / 1.6, undefined, undefined, true); else if (e.key === 'Enter') { const a = this.perto(this.W / 2 + this.meio, this.H / 2); a && this.on.toque?.(a); } else return; e.preventDefault(); });
  }
};
}
}
