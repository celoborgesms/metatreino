// =====================================================================
// RC 36.49 — FALHAS À VISTA: salvar, sincronizar e IA
//  • Antes, quando a nuvem recusava um envio, o erro ia para uma chave que nenhuma tela mostrava. A pessoa achava que estava salvo.
//  • Agora: registro das últimas falhas (só neste aparelho, sem e-mail, treino ou chave), nova tentativa sozinha com intervalo crescente,
//    aviso no Início quando algo não chegou à nuvem e o motivo em Sincronização, com botão para copiar o relatório.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const K = 'mt_falhas', MAX = 30, esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
  const ler = () => { try{ const a = JSON.parse(localStorage.getItem(K) || '[]'); return Array.isArray(a) ? a : []; }catch(e){ return []; } };
  const limpo = t => String(t || '').replace(/[^\s@]+@[^\s@]+/g, '(e-mail)').replace(/https?:\/\/\S+\/(\S*)/g, '$1').replace(/[A-Za-z0-9_-]{24,}/g, '(…)').slice(0, 120);
  // a mesma falha repetida em menos de uma hora soma, para uma pane não encher o registro
  window.mtFalha = function(tipo, codigo, detalhe){
    try{ const a = ler(), u = a[a.length - 1], d = limpo(detalhe), agora = Date.now();
      if(u && u.tipo === tipo && u.codigo === codigo && u.d === d && agora - u.em < 3600000){ u.n = (u.n || 1) + 1; u.em = agora; } else a.push({ em:agora, tipo, codigo, d, n:1, v: typeof APP_VERSION === 'string' ? APP_VERSION.replace('2027-rc.', '') : '' });
      localStorage.setItem(K, JSON.stringify(a.slice(-MAX))); }catch(e){}
  };
  function classe(e){
    const c = String(e && e.code || '').replace(/^.*\//, ''), m = String(e && e.message || e || '').toLowerCase();
    if(/exceeds the maximum|maximum allowed size|too large|longer than 1048/.test(m)) return 'grande';
    if(c === 'permission-denied' || /insufficient permissions/.test(m)) return 'permissao';
    if(c === 'unauthenticated') return 'sessao'; if(c === 'resource-exhausted' || /quota/.test(m)) return 'cota';
    if(c === 'invalid-argument' || /unsupported field|invalid data/.test(m)) return 'invalido';
    if(['unavailable', 'deadline-exceeded', 'aborted', 'cancelled', 'internal'].includes(c) || /timeout|network|offline|fetch/.test(m)) return 'rede';
    return 'outro';
  }
  const TXT = { grande:'Seus dados passaram do tamanho que a nuvem aceita. Abra "Espaço e arquivo dos dados" para arquivar os antigos.', permissao:'A nuvem recusou a gravação desta conta. Fale com o suporte.', sessao:'Sua entrada venceu. Saia e entre de novo.',
    cota:'A nuvem chegou ao limite de uso do dia. O app tenta de novo sozinho.', invalido:'Um dado não pôde ser gravado na nuvem. Copie o relatório e envie ao suporte.', rede:'A nuvem não respondeu. O app tenta de novo sozinho.', outro:'A nuvem não aceitou o envio. O app tenta de novo sozinho.' };
  const NOME = { nuvem:{ grande:'Dados grandes demais', permissao:'Gravação recusada', sessao:'Entrada vencida', cota:'Limite do dia da nuvem', invalido:'Dado inválido', rede:'Nuvem sem resposta', outro:'Envio não aceito', sem_resposta:'Envio sem confirmação' }, aparelho:{ memoria:'Memória do navegador cheia' } };
  const TIPO = { nuvem:'Nuvem', aparelho:'Aparelho', ia:'IA', app:'App' }, DEFINITIVA = ['grande', 'permissao', 'invalido'], ESPERA = [15, 60, 300, 900];
  const S = { seguidas:0, codigo:'', t:0 };
  function tenta(){ clearTimeout(S.t); S.t = setTimeout(() => { if(navigator.onLine === false) return tenta(); try{ syncToCloud(); }catch(e){} }, ESPERA[Math.min(S.seguidas - 1, ESPERA.length - 1)]*1000*(window.__mtFalhaRapida || 1)); }
  window.mtNuvemFalhou = function(e, onde){ const c = classe(e); S.codigo = c; S.seguidas++; window.mtFalha('nuvem', c, (e && e.code || '') + (onde === 'preparo' ? ' preparo' : '')); if(!DEFINITIVA.includes(c)) tenta(); aviso(); };
  window.mtNuvemOk = function(){ clearTimeout(S.t); const havia = S.seguidas; S.seguidas = 0; S.codigo = ''; if(havia) aviso(); };
  window.mtNuvemMotivo = () => (TXT[S.codigo] || TXT.outro) + ' Está salvo neste aparelho.';
  // true: a nuvem confirmou o último envio · false: recusou · null: sem resposta no prazo
  window.mtNuvemFim = ms => {
    const envio = window.__mtUltimoEnvio, uid = uidDados(), revisao = state._savedAt;
    return Promise.race([Promise.resolve(envio).then(() => !!uid && uid===uidDados() && envio===window.__mtUltimoEnvio && revisao===state._savedAt && !S.seguidas && !mtPendente73(uid), () => false), new Promise(r=>setTimeout(()=>r(null),ms||12000))]);
  };
  const conta = () => { try{ return !!(fbUser && state && state.user); }catch(e){ return false; } };
  const confirmado = () => { try{ return +localStorage.getItem('mt_nuvem_ok_' + uidDados()) || 0; }catch(e){ return 0; } };
  // com internet e sem resposta da nuvem por mais de 10 minutos também é falha (o envio não erra, só não termina)
  const vigia = () => { try{ if(!conta() || document.hidden || navigator.onLine === false || S.seguidas) return; const a = confirmado(), s = +state._savedAt || 0; if(a && s > a && Date.now() - s > 600000 && !S.parado){ S.parado = 1; window.mtFalha('nuvem', 'sem_resposta'); aviso(); } else if(s <= a && S.parado){ S.parado = 0; aviso(); } }catch(e){} };
  setInterval(vigia, 60000);
  // ---------- aviso no Início: só quando há mesmo o que resolver (falha definitiva, 3 seguidas ou envio parado) ----------
  const preciso = () => conta() && navigator.onLine !== false && (DEFINITIVA.includes(S.codigo) || S.codigo === 'sessao' || S.seguidas >= 3 || S.parado);
  function aviso(){
    const v = document.getElementById('mt49-aviso'), h = document.getElementById('home-goal') || document.querySelector('#scr-home'); if(!preciso()){ if(v) v.remove(); return; } if(!h || !h.parentNode) return;
    const t = S.parado && !S.codigo ? 'O último envio ainda não foi confirmado.' : TXT[S.codigo] || TXT.outro, html = `<b>Ainda não chegou à nuvem</b><span>${esc(t)} Está salvo neste aparelho.</span><button type="button" class="btn btn-ghost" onclick="openSincronizacao()">Ver detalhes</button>`;
    if(v){ if(v.dataset.c !== S.codigo){ v.dataset.c = S.codigo; v.innerHTML = html; } return; }
    const d = document.createElement('div'); d.id = 'mt49-aviso'; d.className = 'card'; d.setAttribute('role', 'status'); d.dataset.c = S.codigo; d.innerHTML = html;
    const alvo = document.getElementById('today-slot') || h; alvo.parentNode.insertBefore(d, alvo.nextSibling);   // logo abaixo do cartão de hoje
  }
  if(typeof mtGancho === 'function') mtGancho('renderHome', { depois(){ aviso(); } });
  // ---------- Sincronização: o que falhou e quando ----------
  const nomeDe = f => f.tipo === 'ia' ? ((window.MT_IA_MOTIVO || {})[f.codigo] || f.codigo) : f.tipo === 'app' ? 'Erro interno' : (NOME[f.tipo] || {})[f.codigo] || f.codigo;
  const hora = t => new Date(t).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' });
  window.mtFalhasHtml = function(){
    const a = ler().reverse(), at = S.codigo ? `<div class="note note-warn mt49-nota" role="alert">${esc(window.mtNuvemMotivo())}</div>` : ''; if(!a.length) return at;
    return at + `<details class="mt49-falhas"><summary>Falhas registradas neste aparelho (${a.reduce((s, f) => s + (f.n || 1), 0)})</summary>${a.slice(0, 12).map(f => `<div><span>${esc(TIPO[f.tipo] || f.tipo)} · ${esc(nomeDe(f))}${f.n > 1 ? ` (${f.n} vezes)` : ''}</span><b>${hora(f.em)}</b></div>`).join('')}
      <small>Não inclui e-mail, treinos nem chave da IA.</small><p><button type="button" class="btn btn-ghost" onclick="mtFalhasCopia()">Copiar relatório</button><button type="button" class="btn btn-ghost" onclick="mtFalhasApaga()">Limpar registro</button></p></details>`; };
  window.mtFalhasRelatorio = function(){
    let tam = 0; try{ tam = Math.round(arqTamanhoDoc()/1024); }catch(e){}
    return ['MetaTreino ' + (typeof APP_VERSION === 'string' ? APP_VERSION : ''), navigator.userAgent, 'Internet: ' + (navigator.onLine === false ? 'não' : 'sim'), 'Última confirmação da nuvem: ' + (confirmado() ? hora(confirmado()) : 'nunca'), 'Documento: ' + tam + ' KB de 1024', ''].concat(ler().reverse().map(f => `${hora(f.em)} | ${f.v || ''} | ${f.tipo} | ${f.codigo}${f.d ? ' | ' + f.d : ''} | ${f.n || 1}x`)).join('\n'); };
  window.mtFalhasCopia = async function(){ const t = window.mtFalhasRelatorio(); try{ await navigator.clipboard.writeText(t); toast('Relatório copiado.'); }catch(e){ const x = document.createElement('textarea'); x.value = t; document.body.appendChild(x); x.select(); let ok = false; try{ ok = document.execCommand('copy'); }catch(_){} x.remove(); toast(ok ? 'Relatório copiado.' : 'Não foi possível copiar neste navegador.'); } };
  window.mtFalhasApaga = function(){ try{ localStorage.removeItem(K); }catch(e){} openSincronizacao(); };
  // erros do próprio app: só a mensagem técnica, sem dados
  window.addEventListener('error', e => { if(e && e.message && !/ResizeObserver|Script error/.test(e.message)) window.mtFalha('app', 'erro', e.message + ' ' + (e.lineno || '')); });
  window.addEventListener('unhandledrejection', e => { const r = e && e.reason; if(!r || r.name === 'AbortError' || /^(auth|unavailable)/.test(r.code || '')) return; window.mtFalha('app', 'promessa', (r.code || '') + ' ' + (r.message || r)); });
  // endereço barrado pela proteção do site (index.html): fica no registro só o nome do endereço
  document.addEventListener('securitypolicyviolation', e => { let h = String(e.blockedURI || ''); try{ h = new URL(h).host || h; }catch(x){} if(/^(chrome|moz|safari)[\w-]*-extension|^about/.test(h)) return; window.mtFalha('app', 'bloqueio', (e.effectiveDirective || '') + ' ' + h); });
  const s = document.createElement('style'); s.textContent = `#mt49-aviso{order:10!important;display:flex;flex-direction:column;gap:6px;padding:14px 16px;margin:0 0 12px;border-left:4px solid var(--warn,#e0a020)}#mt49-aviso b{color:var(--text-strong);font-size:15px}#mt49-aviso span{font-size:13.5px;line-height:1.45;color:var(--text-dim)}#mt49-aviso .btn{align-self:flex-start;min-height:44px}
.mt49-nota{margin-top:10px;font-size:13.5px;line-height:1.45}.mt49-falhas{margin-top:12px;border:1px solid var(--border);border-radius:14px;padding:4px 14px}.mt49-falhas summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:600;font-size:14px;color:var(--text)}.mt49-falhas div{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-top:1px solid var(--border);font-size:13px;color:var(--text)}.mt49-falhas b{font-weight:500;color:var(--text-dim);white-space:nowrap}.mt49-falhas small{display:block;padding:8px 0 4px;color:var(--text-dim)}.mt49-falhas p{display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 10px}.mt49-falhas .btn{flex:1 1 130px;min-height:44px}`; document.head.appendChild(s);
})();
