// Módulo da aba Conectar, só no site: entrar, criar conta, sair e colocar o mapa na tela inicial.
(window.MODULOS ||= []).push((() => {
  const N = window.NUVEM; let modo = 'entrar', email = '', msg = '', indo = false, certeza = false, convite = null;
  const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return {
    id: 'conta', conectar: 1,
    inicia(c) { addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; c.redesenhaSe('dados'); }); N.mudou(() => c.redesenha()); },
    html(c) {
      const p = N.pessoa, criar = modo === 'criar';
      const conta = !N.ligado ? '' : p ? `<div class="passo"><h3>Sua conta</h3><p>Você entrou como <b>${c.esc(p.email || '')}</b>. Entre com ela no PC e no celular: o progresso é o mesmo em todos.</p>
        <div class="fila"><button class="bt" id="ct-sai">Sair deste aparelho</button></div>
        <details class="socorro"><summary>Trocar senha ou apagar a conta</summary><div class="mod"><form id="ct-tr" class="mod"><input type="email" autocomplete="username" value="${c.esc(p.email || '')}" hidden><input id="ct-n" type="password" autocomplete="new-password" minlength="8" required placeholder="Senha nova" aria-label="Senha nova"><button class="bt" style="justify-self:start">Trocar senha</button></form><button class="ver" id="ct-ap" type="button" style="justify-self:start;color:var(--ruim)">${certeza ? 'Toque de novo para apagar a conta e o progresso dela' : 'Apagar minha conta'}</button></div></details>${msg ? `<p class="erro" role="alert">${c.esc(msg)}</p>` : ''}</div>`
      : `<div class="passo"><h3>${N.saiu ? 'Entre de novo' : 'Use em todos os seus aparelhos'}</h3><p>${N.saiu ? 'O acesso deste aparelho venceu. Seu progresso continua aqui e volta a sincronizar quando você entrar.' : 'Entre com a mesma conta no PC, Android ou iPhone e o progresso aparece igual. O que você já marcou aqui vai junto.'}</p>
        <form id="ct-f" class="mod"><input id="ct-e" type="email" name="email" autocomplete="username" autocapitalize="off" spellcheck="false" required placeholder="Seu e-mail" aria-label="Seu e-mail" value="${c.esc(email)}"><input id="ct-s" type="password" name="password" autocomplete="${criar ? 'new-password' : 'current-password'}" ${criar ? 'minlength="8"' : ''} required placeholder="${criar ? 'Crie uma senha, com 8 ou mais' : 'Sua senha'}" aria-label="Senha">
        <div class="fila"><button class="bt p" id="ct-ok" ${indo ? 'disabled' : ''}>${indo ? 'Um momento…' : criar ? 'Criar conta' : 'Entrar'}</button><button class="ver" type="button" id="ct-m">${criar ? 'Já tenho conta' : 'Criar conta'}</button></div></form>
        ${msg ? `<p class="erro" role="alert">${c.esc(msg)}</p>` : ''}<p class="m">${criar ? 'Use uma senha só daqui e guarde bem: o mapa não manda e-mail para recuperar.' : 'Esqueceu a senha? Troque num aparelho em que você ainda está na conta.'}</p></div>`;
      return conta + (app ? '' : `<div class="passo"><h3>Deixe como app</h3>${ios ? `<ol class="como-p"><li><span>Abra este endereço no Safari e toque em <b>Compartilhar</b>.</span></li><li><span>Escolha <b>Adicionar à Tela de Início</b>.</span></li><li><span>Abra pelo ícone novo${N.ligado ? ' e entre na sua conta por lá' : ''}.</span></li></ol>` : convite ? `<p>O mapa ganha um ícone e abre em tela cheia.</p><div class="fila"><button class="bt" id="ct-i">${c.ic('download')}Instalar</button></div>` : '<p>No menu do navegador, escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>. O mapa ganha um ícone e abre em tela cheia.</p>'}</div>`);
    },
    liga(c, el) {
      const q = s => el.querySelector(s), G = c.G; if (!el) return;
      if (q('#ct-e')) q('#ct-e').oninput = e => { email = e.target.value; };
      if (q('#ct-m')) q('#ct-m').onclick = () => { modo = modo === 'criar' ? 'entrar' : 'criar'; msg = ''; c.redesenha(); };
      if (q('#ct-f')) q('#ct-f').onsubmit = async e => { e.preventDefault(); if (indo) return; const s = q('#ct-s').value; email = q('#ct-e').value.trim(); if (modo === 'criar' && s.length < 8) { msg = 'A senha precisa ter 8 ou mais letras e números.'; return c.redesenha(); } indo = true; msg = ''; c.redesenha(); msg = await N.entra(modo, email, s, G); indo = false; if (!msg) { modo = 'entrar'; c.aviso('Pronto. Seu progresso agora vai com você.'); } c.redesenha(); };
      if (q('#ct-sai')) q('#ct-sai').onclick = async e => { e.target.disabled = true; e.target.textContent = 'Saindo…'; await N.sai(G); };
      if (q('#ct-tr')) q('#ct-tr').onsubmit = async e => { e.preventDefault(); msg = await N.senha(q('#ct-n').value); if (!msg) c.aviso('Senha trocada.'); c.redesenha(); };
      if (q('#ct-ap')) q('#ct-ap').onclick = async () => { if (!certeza) { certeza = true; q('#ct-ap').textContent = 'Toque de novo para apagar a conta e o progresso dela'; return; } certeza = false; msg = await N.apaga(G); if (msg) c.redesenha(); };
      if (q('#ct-i')) q('#ct-i').onclick = async () => { const p = convite; convite = null; await p.prompt(); c.redesenha(); };
    },
  };
})());
