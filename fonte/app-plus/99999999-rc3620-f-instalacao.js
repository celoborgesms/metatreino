// =====================================================================
// RC 36.20 — INSTALAÇÃO E USO SEM INTERNET (Configurações › Ajuda e sobre)
//  • "Instalar o app": instala com um toque quando o navegador permite; quando não, mostra o caminho certo daquele aparelho.
//  • "Uso sem internet": confere de verdade o que está guardado neste aparelho (não promete nada que não achou no cache).
//  • destino novo para os atalhos do ícone (segurar o ícone do app no Android): check-in. Treino, conquistas e progresso já existiam.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined' || !document.getElementById) return;
  const $id = i => document.getElementById(i);
  const ic = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = { cel:'<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.3h2"/>', nuvem:'<path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 9.3 4.4 4.4 0 0 0 7 18z"/><path d="m9.5 13 2 2 3.5-3.7"/>', ok:'<path d="m5 12.5 4.5 4.5L19 7.5"/>', nao:'<path d="M6 12h12"/>' };
  const android = () => /android/i.test(navigator.userAgent);
  const instalado = () => { try{ return isInstalled(); }catch(e){ return false; } };
  const pedido = () => { try{ return deferredInstall || null; }catch(e){ return null; } };
  function janela(html, tela){ const mi = $id('modal-inner'), mb = $id('modal-back'); if(!mi || !mb) return; mi.innerHTML = `<div class="mt3620">${html}</div>`; mi.dataset.tela = tela; mb.classList.add('on'); mi.scrollTop = 0; }

  // ---------------- instalar ----------------
  function passos(){
    let ios = false, safari = false; try{ ios = isIOS(); safari = isSafari(); }catch(e){}
    if(ios) return safari ? ['Toque em <b>Compartilhar</b>, o quadrado com a seta para cima.', 'Escolha <b>Adicionar à Tela de Início</b>.', 'Toque em <b>Adicionar</b>.'] : ['Abra este mesmo endereço no <b>Safari</b>. No iPhone, é por ele que o app entra na tela de início.', 'Toque em <b>Compartilhar</b> e em <b>Adicionar à Tela de Início</b>.'];
    if(android()) return ['Abra o menu do navegador, os <b>três pontinhos</b>.', 'Toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.', 'Confirme em <b>Instalar</b>.'];
    return ['No Chrome ou no Edge, clique no <b>ícone de instalar</b>, no fim da barra de endereço.', 'Confirme em <b>Instalar</b>.'];
  }
  window.mt3620Instalar = function(){
    if(instalado()) return janela(`<h3>App instalado</h3><p>Você já está usando o MetaTreino instalado neste aparelho. Ele se atualiza sozinho quando há internet.</p>${android() ? '<p>Segure o ícone do app na tela inicial para abrir direto o treino, o check-in, as conquistas ou o progresso.</p>' : ''}<button type="button" class="btn btn-primary btn-block" onclick="closeModal()">Entendi</button>`, 'mt3620-instalar');
    const p = pedido();
    janela(`<h3>Instalar o app</h3><p>O MetaTreino passa a abrir pela tela inicial, em tela cheia. Seus dados continuam na mesma conta.</p>${p ? '<button type="button" class="btn btn-primary btn-block" id="mt3620-go">Instalar agora</button>' : `<ol class="mt3620-passos">${passos().map(x => `<li><span>${x}</span></li>`).join('')}</ol><button type="button" class="btn btn-primary btn-block" onclick="closeModal()">Entendi</button>`}`, 'mt3620-instalar');
    const go = $id('mt3620-go'); if(go) go.onclick = async () => {
      try{ p.prompt(); const r = await p.userChoice; deferredInstall = null; closeModal(); if(r && r.outcome === 'accepted'){ const c = $id('card-install'); if(c) c.classList.add('hidden'); } }
      catch(e){ try{ deferredInstall = null; }catch(x){} window.mt3620Instalar(); }
    };
  };

  // ---------------- sem internet ----------------
  async function confere(){
    const r = { suporte:'serviceWorker' in navigator && 'caches' in window, app:false, imagens:0, precisa:0 }; if(!r.suporte) return r;
    try{
      const tem = async u => !!(await caches.match(new URL(u, document.baseURI).href, { ignoreSearch:true }));
      r.app = (await Promise.all(['./index.html', './app.js', './app-plus.js', './letras/archivo.woff2'].map(tem))).every(Boolean);
      const l = window.mt3617 && window.mt3617.lista ? window.mt3617.lista() : []; r.precisa = l.length; r.imagens = (await Promise.all(l.map(tem))).filter(Boolean).length;
    }catch(e){}
    return r;
  }
  window.mt3620Confere = confere;
  window.mt3620SemInternet = async function(){
    const r = await confere(), falta = r.precisa - r.imagens;
    const li = (on, t, d) => `<li class="${on ? 'on' : ''}"><i>${ic(on ? IC.ok : IC.nao)}</i><span><b>${t}</b><small>${d}</small></span></li>`;
    janela(`<h3>Uso sem internet</h3>
      <p>${!r.suporte ? 'Este navegador não guarda o app para uso sem internet.' : r.app ? 'Este aparelho está pronto para abrir o MetaTreino sem internet.' : 'O app ainda não terminou de ser guardado neste aparelho. Deixe aberto com internet por um minuto e confira de novo.'}</p>
      <h4>Funciona sem internet</h4><ul class="mt3620-l">
        ${li(true, 'Treinos, séries e descanso', 'Fica salvo aqui e vai para a sua conta quando a internet voltar.')}
        ${li(true, 'Check-in, histórico, progresso e conquistas', 'Com os dados que já estavam neste aparelho.')}
        ${li(!!r.precisa && !falta, 'Exercícios e mapa muscular', falta ? `${r.imagens} de ${r.precisa} guardadas. O resto baixa sozinho com internet.` : `Todos guardados: ${r.precisa} imagens, incluindo a Biblioteca.`)}
        ${li(true, 'Meta Assistente do aparelho', 'As análises e sugestões que não usam a sua chave de IA.')}
      </ul><h4>Precisa de internet</h4><ul class="mt3620-l">
        ${li(false, 'Comunidade, vídeos, mapas de percurso e clima', 'Vêm da internet na hora.')}
        ${li(false, 'Conversa com IA pela sua chave', 'A resposta vem do provedor que você escolheu.')}
        ${li(false, 'Entrar na conta pela primeira vez', 'Depois disso, o app abre sem internet.')}
      </ul>${falta > 0 && navigator.onLine !== false && r.app ? '<button type="button" class="btn btn-primary btn-block" id="mt3620-img">Guardar as imagens agora</button>' : ''}<button type="button" class="btn btn-ghost btn-block" onclick="closeModal()">Fechar</button>`, 'mt3620-off');
    const b = $id('mt3620-img'); if(b) b.onclick = async () => { b.disabled = true; b.textContent = 'Guardando…'; try{ await window.mt3617.guardar(true); await window.mt3617.guardar(true, (n, t) => { const x = $id('mt3620-img'); if(x) x.textContent = 'Guardando ' + n + ' de ' + t; }); }catch(e){} if($id('mt3620-img')) window.mt3620SemInternet(); };
  };

  // ---------------- linhas em Configurações › Ajuda e sobre ----------------
  function linhas(){
    const L = $id('cfg-l-ajuda'); if(!L) return;
    const linha = (id, fn, i, t, v) => `<div class="list-row" id="${id}" role="button" tabindex="0" onclick="${fn}()" onkeydown="if(event.key==='Enter')this.click()"><span>${ic(i)}</span> <span>${t}</span><span class="cfg-val">${v}</span></div>`;
    if(!$id('cfg-instalar-row')){ const h = linha('cfg-instalar-row', 'mt3620Instalar', IC.cel, 'Instalar o app', '') + linha('cfg-offline-row', 'mt3620SemInternet', IC.nuvem, 'Uso sem internet', 'ver ›'), a = L.querySelector('.pf-ajuda'); if(a) a.insertAdjacentHTML('afterend', h); else L.insertAdjacentHTML('afterbegin', h); }
    const v = document.querySelector('#cfg-instalar-row .cfg-val'); if(v) v.textContent = instalado() ? 'instalado ›' : 'ver como ›';
  }
  if(typeof window.cfgRender === 'function'){ const a = window.cfgRender; window.cfgRender = function(){ const r = a.apply(this, arguments); try{ linhas(); }catch(e){} return r; }; try{ cfgRender = window.cfgRender; }catch(e){} }

  // ---------------- atalhos do ícone ----------------
  const antes = window.mt359AbrirDestino;
  window.mt359AbrirDestino = function(d){
    if(d === 'checkin'){ try{ closeModal(); }catch(e){} try{ goTab('home'); }catch(e){} setTimeout(() => { try{ window.mt36CheckIn(); }catch(e){} }, 150); return; }
    return antes ? antes.apply(this, arguments) : undefined;
  };

  // ---------------- orientação (RC 36.43) ----------------
  // Celular: em pé, pelo manifesto (vale desde a abertura). O manifesto não distingue aparelho; por isso, com o app instalado em
  // tablet (menor lado da tela de 600 px ou mais), a tela é liberada aqui. Computador ignora o manifesto. No celular, o pedido abaixo só
  // adianta a trava para quem já tem o app instalado e ainda não recebeu o manifesto novo. Se o navegador recusar, nada muda.
  window.mt3643Orienta = function(){
    try{
      const o = screen.orientation; if(!o || !o.lock || document.fullscreenElement || !instalado()) return '';
      const alvo = Math.min(screen.width, screen.height) >= 600 ? 'any' : 'portrait'; const r = o.lock(alvo); if(r && r.catch) r.catch(() => {}); return alvo;
    }catch(e){ return ''; }
  };
  window.mt3643Orienta(); document.addEventListener('fullscreenchange', () => { if(!document.fullscreenElement) setTimeout(window.mt3643Orienta, 60); });   // vídeo em tela cheia pode deitar; ao sair, volta

  const s = document.createElement('style'); s.id = 'mt3620-css'; s.textContent = `
.mt3620 p{margin:0 0 14px;color:var(--text-dim);font-size:15px;line-height:1.5}.mt3620 h4{margin:18px 0 4px;font-size:15px}
.mt3620-passos{list-style:none;counter-reset:p;margin:0 0 18px;padding:0;display:grid;gap:14px}.mt3620-passos li{counter-increment:p;display:grid;grid-template-columns:34px 1fr;gap:12px;align-items:center;font-size:15px;line-height:1.45}
.mt3620-passos li::before{content:counter(p);width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,var(--primary) 20%,transparent);color:var(--text);font-weight:800}
.mt3620-l{list-style:none;margin:0;padding:0}.mt3620-l li{display:grid;grid-template-columns:28px 1fr;gap:10px;padding:10px 0;border-bottom:1px solid var(--border)}.mt3620-l li:last-child{border:0}
.mt3620-l i{color:var(--text-mute);line-height:0;padding-top:1px}.mt3620-l li.on i{color:var(--primary)}.mt3620-l b{display:block;font-size:15px}.mt3620-l small{display:block;color:var(--text-dim);font-size:13.5px;line-height:1.4;margin-top:2px}
.mt3620 .btn-block + .btn-block{margin-top:8px}.mt3620-l + .btn{margin-top:14px}
#card-install{cursor:default!important}#card-install .btn{min-height:44px!important;padding:10px 18px!important;font-size:14.5px!important}`;
  document.head.appendChild(s);
})();
