// =====================================================================
// 2027.5 — FIM DO DESCANSO COM A TELA APAGADA E VIBRAÇÃO SEM O "FEEDBACK TÁTIL" (01/01/2027)
//  Por que falhava: com a tela bloqueada o Android congela a página, e o relógio do descanso para junto. Notificação parada na barra não
//  segura a página. O que segura é áudio tocando: aí o Chrome mantém o app vivo e mostra o controle na tela de bloqueio.
//  • "bloqueada": toca um áudio do tamanho exato do descanso, quase todo inaudível (20 Hz, bem baixo), com o alarme gravado no fim. Mesmo que
//    a página congele, o alarme sai, porque faz parte do áudio. Custo: música de outro app pausa (o Android só deixa um áudio principal).
//  • desligado (padrão, "acesa"): o app só impede a tela de apagar sozinha durante o descanso. Não mexe na música. Se a pessoa apertar o
//    botão de bloquear, o aviso pode não sair.
//  • Vibração: o Android trata pulso de até 1 s como "toque" e obedece ao Feedback tátil. Pulso maior entra como mídia. Por isso 1,2 s.
//  Não confirmado em aparelho por quem escreveu: o comportamento bloqueado depende do fabricante e da economia de bateria.
// =====================================================================
const MT_GUARDA = (function(){
  const MODOS = ['bloqueada', 'acesa'], TAXA = 8000, CAUDA = 2.6;
  // áudio: silêncio audível só para o navegador + três toques no fim. bip = false: descanso sem som
  function amostras(seg, bip){
    const n = Math.max(1, Math.round((Math.max(0, seg) + CAUDA) * TAXA)), a = new Int16Array(n), t0 = Math.max(0, seg), W = 2 * Math.PI;
    for(let i = 0; i < n; i++) a[i] = Math.round(66 * Math.sin(W * 20 * i / TAXA));   // ~-57 dBFS: acima do corte do Chrome (-72), fora do que o ouvido percebe
    if(bip) [[0, 784], [.42, 988], [.84, 1318]].forEach(([d, f], k) => { const dur = k === 2 ? 1.1 : .36, i0 = Math.round((t0 + d) * TAXA), m = Math.round(dur * TAXA);
      for(let i = 0; i < m && i0 + i < n; i++){ const t = i / TAXA, e = Math.min(1, t / .012) * Math.pow(1 - i / m, 1.6); a[i0 + i] = Math.max(-32767, Math.min(32767, Math.round(26000 * e * (.78 * Math.sin(W * f * t) + .22 * Math.sin(W * 2 * f * t))))); } });
    return a;
  }
  function wav(a){ const b = new ArrayBuffer(44 + a.length * 2), v = new DataView(b), s = (p, t) => { for(let i = 0; i < t.length; i++) v.setUint8(p + i, t.charCodeAt(i)); };
    s(0, 'RIFF'); v.setUint32(4, 36 + a.length * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, TAXA, true); v.setUint32(28, TAXA * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, a.length * 2, true); new Int16Array(b, 44).set(a); return b; }
  // o que aconteceu com o áudio enquanto a tela esteve apagada (2027.5.1). d: fim previsto, escondeu, voltou, tocou até (último sinal), acabou, parou, negado
  function laudo(d){
    if(!d || !d.escondeu) return null; const s = x => Math.max(0, Math.round((x - d.escondeu) / 1000));
    if(d.negado) return { k:'negado', t:'O navegador não deixou o áudio começar. Toque na tela e tente de novo.' };
    if(d.voltou && d.voltou < d.fim - 500) return null;   // voltou antes do fim: não dá para concluir nada
    if(d.parou && d.parou < d.fim) return { k:'parou', t:`O celular parou o áudio ${s(d.parou)} s depois de bloquear. Costuma ser outro app de música ou uma ligação tomando o som.` };
    if(d.alarme && Math.abs(d.alarme - d.fim) <= 3000) return { k:'ok', t:'O alarme tocou na hora, com a tela bloqueada. Se você não ouviu, confira o volume de mídia e se o som não foi para um fone.' };
    return { k:'congelou', t:`O Android congelou o app ${s(d.sinal || d.escondeu)} s depois de bloquear. Nas configurações do celular, em Apps, abra o MetaTreino (e o Chrome) e deixe a bateria em “Sem restrições”.` };
  }
  return { MODOS, TAXA, CAUDA, laudo, FORTE:[1200, 250, 1200], amostras, wav, modo:v => MODOS.includes(v) ? v : 'acesa' };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MT_GUARDA;
if(typeof window !== 'undefined') window.MT_GUARDA = MT_GUARDA;

(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined' || typeof mtGancho !== 'function') return;
  const G = MT_GUARDA, CH = 'mt_descanso_bloqueio', $i = id => document.getElementById(id);
  const le = k => { try{ return localStorage.getItem(k); }catch(e){ return null; } }, poe = (k, v) => { try{ localStorage.setItem(k, v); }catch(e){} };
  const modo = () => G.modo(le(CH)), rodando = () => typeof restTimerInt !== 'undefined' && !!restTimerInt, pausado = () => typeof restPausaRestante !== 'undefined' && restPausaRestante != null, fim = () => typeof restFimEm !== 'undefined' ? +restFimEm || 0 : 0;

  // ---------- vibração forte ----------
  window.mtVibraForte = () => { try{ return !!(navigator.vibrate && navigator.vibrate(G.FORTE)); }catch(e){ return false; } };

  // ---------- tela acesa ----------
  let trava = null, pedindo = false;
  async function acende(){ if(trava || pedindo || !('wakeLock' in navigator) || !rodando() || pausado() || document.visibilityState !== 'visible') return;
    pedindo = true; try{ const t = await navigator.wakeLock.request('screen'); if(!rodando()) t.release().catch(() => {}); else { trava = t; t.addEventListener('release', () => { if(trava === t) trava = null; }); } }catch(e){} pedindo = false; }
  function apaga(){ const t = trava; trava = null; if(t) t.release().catch(() => {}); }

  // ---------- guardião de áudio ----------
  let som = null, url = '', alvo = 0, D = null, trocando = false, teste = false;
  function largaUrl(){ if(url){ const u = url; url = ''; setTimeout(() => URL.revokeObjectURL(u), 1000); } }
  function midia(){
    const m = navigator.mediaSession; if(!m) return;
    try{ m.metadata = new MediaMetadata({ title:'Descanso', artist:(typeof restNomeEx !== 'undefined' && restNomeEx) || 'MetaTreino', album:'MetaTreino', artwork:[{ src:'./icon-512.png', sizes:'512x512', type:'image/png' }] }); }catch(e){}
    const on = (a, f) => { try{ m.setActionHandler(a, f); }catch(e){} };
    on('play', () => { if(rodando() && pausado()) restPausa(); else if(som) som.play().catch(() => {}); }); on('pause', () => { if(rodando() && !pausado()) restPausa(); });
    on('seekbackward', () => { if(rodando()) restAjusta(-15); }); on('seekforward', () => { if(rodando()) restAjusta(15); }); on('nexttrack', () => { if(rodando()) rtPular(); }); on('stop', () => { if(rodando()) rtPular(); });
  }
  function solta(){
    alvo = 0; if(som){ try{ som.pause(); som.removeAttribute('src'); som.load(); }catch(e){} } largaUrl();
    const m = navigator.mediaSession; if(m) try{ m.metadata = null; m.playbackState = 'none'; ['play', 'pause', 'seekbackward', 'seekforward', 'nexttrack', 'stop'].forEach(a => { try{ m.setActionHandler(a, null); }catch(e){} }); }catch(e){}
  }
  function toca(){
    if(modo() !== 'bloqueada' || !rodando()) return; if(pausado()){ if(som) som.pause(); alvo = 0; const m = navigator.mediaSession; if(m) m.playbackState = 'paused'; return; }
    const f = fim(), resta = (f - Date.now()) / 1000; if(resta < .4 || f === alvo) return;
    try{
      if(!som){ som = new Audio(); som.preload = 'auto'; som.addEventListener('ended', () => { if(!rodando()) solta(); });
        // o áudio avisa a posição mesmo com os relógios da página atrasados: é ele que encerra o descanso na hora
        som.addEventListener('timeupdate', () => { const t = Date.now(); if(D && alvo){ D.sinal = t; if(t >= alvo && !D.alarme) D.alarme = t; } if(alvo && t >= alvo && rodando() && !pausado() && fim() === alvo && typeof restTermina === 'function') restTermina(); });
        som.addEventListener('pause', () => { if(alvo && rodando() && !pausado() && !som.ended && Date.now() < alvo && D && !trocando) { D.parou = Date.now(); const a = alvo; setTimeout(() => { if(alvo === a && som && som.paused && rodando() && !pausado()) som.play().then(() => { if(D) D.parou = 0; }).catch(() => {}); }, 1500); } }); }
      const mudo = typeof restMuted !== 'undefined' && !!restMuted, antes = url; url = URL.createObjectURL(new Blob([G.wav(G.amostras(resta, !mudo))], { type:'audio/wav' })); if(antes) setTimeout(() => URL.revokeObjectURL(antes), 1500);
      trocando = true; setTimeout(() => { trocando = false; }, 300); som.src = url; alvo = f; D = { fim:f, escondeu:document.hidden ? Date.now() : 0 }; const p = som.play(); if(p && p.catch) p.catch(e => { if(e && e.name === 'AbortError') return; alvo = 0; if(D) D.negado = 1; console.log('guardião do descanso:', e && e.name); });
      if(!mudo && typeof restCancelaSom === 'function') try{ restCancelaSom(); restSomAgendado = { nodes:[], fim:f }; }catch(e){}   // um alarme só: o do áudio
      midia(); const m = navigator.mediaSession; if(m) m.playbackState = 'playing';
    }catch(e){ alvo = 0; console.log('guardião do descanso:', e); }
  }
  const seguro = () => !!(alvo && som && !som.paused);
  window.mtGuarda = { modo, ativo:() => modo() === 'bloqueada' && rodando(), seguro };

  const muda = () => { acende(); if(pausado()) apaga(); toca(); };
  ['startRestTimer', 'restAjusta', 'restPausa', 'restRetomar', 'toggleRestMute'].forEach(f => { if(typeof window[f] === 'function') mtGancho(f, { depois(){ if(f === 'toggleRestMute') alvo = 0; muda(); } }); });
  // no fim certo o áudio segue até terminar o alarme; pular ou trocar encerra na hora
  mtGancho('stopRestTimer', { depois(){ apaga(); if(!alvo) return solta(); if(Date.now() >= alvo - 400) setTimeout(() => { if(!rodando()) solta(); }, 3200); else solta(); } });
  document.addEventListener('visibilitychange', () => {
    if(document.hidden){ if(D && !D.escondeu) D.escondeu = Date.now(); return; }
    acende(); if(!D || !D.escondeu) return; const d = D; d.voltou = Date.now();
    const L = G.laudo(d); if(!L){ if(Date.now() < d.fim) d.escondeu = 0; else teste = false; return; } D = null; poe('mt_descanso_laudo', JSON.stringify({ k:L.k, t:L.t, em:Date.now() }));
    if(teste || L.k !== 'ok'){ const t = teste; teste = false; setTimeout(() => { if(t && typeof appAlert === 'function') appAlert(L.t, { title:L.k === 'ok' ? 'Funcionou' : 'Não tocou' }); else if(typeof toast === 'function') toast(L.t, 9000); }, 700); }
  });
  window.mtGuardaTeste = function(){ if(rodando()) return toast('Espere o descanso atual acabar para testar.'); poe(CH, 'bloqueada'); teste = true; closeModal(); startRestTimer(20, 'Teste do aviso'); toast('Bloqueie a tela agora. O alarme toca em 20 segundos.', 8000); };

  // ---------- fim do descanso: vibração que não depende do Feedback tátil, e o convite quando o aviso chegou tarde ----------
  const termina0 = window.restTermina;
  if(typeof termina0 === 'function') window.restTermina = function(){
    const atraso = fim() ? Date.now() - fim() : 0, vib = typeof restVibrarLigado !== 'function' || restVibrarLigado(), r = termina0.apply(this, arguments);
    if(vib && atraso < 15000) window.mtVibraForte();
    if(atraso > 4000 && atraso < 1800000 && modo() !== 'bloqueada' && !le('mt_descanso_bloqueio_perg')) setTimeout(convida, 900);
    return r;
  };
  function convida(){
    if(typeof appConfirm !== 'function' || (document.querySelector('#modal-back.on') && !document.querySelector('#modal-inner.tt'))) return; if(document.querySelector('#modal-inner.tt')) return avisa();
    poe('mt_descanso_bloqueio_perg', '1');
    appConfirm('O descanso terminou com a tela apagada e o celular não deixou o app avisar. Posso tocar o alarme mesmo com a tela bloqueada. Só que, durante o descanso, a música de outros apps pausa.', () => window.mtGuardaModo('bloqueada'), { title:'Avisar com a tela bloqueada?', okLabel:'Ligar' });
  }
  // dentro da tela de treino não abre janela por cima do registro: diz onde liga
  function avisa(){ if(typeof toast === 'function') toast('O descanso acabou com a tela apagada. Para avisar mesmo bloqueado, ligue na linha de baixo do cronômetro.', 7000); }

  // ---------- escolha: em Notificações e no "Mais" do cronômetro ----------
  window.mtGuardaModo = function(v){ v = G.modo(v); poe(CH, v); if(v !== 'bloqueada') solta(); alvo = 0; muda();
    const c = $i('gd-op'); if(c){ c.classList.toggle('on', v === 'bloqueada'); c.setAttribute('aria-checked', v === 'bloqueada'); } noCronometro();
    if(typeof toast === 'function') toast(v === 'bloqueada' ? 'O fim do descanso vai tocar mesmo com a tela bloqueada.' : 'Com a tela bloqueada, o fim do descanso pode não tocar.'); };
  // cópia do interruptor de "Fim do descanso", para ficar igual aos outros
  if(typeof window.mt359ConfigNotificacoes === 'function') mtGancho('mt359ConfigNotificacoes', { depois(){
    const a = document.querySelector('#modal-inner .mt359-switch'); if(!a || $i('gd-op')) return; const b = a.cloneNode(true), on = modo() === 'bloqueada', t = b.querySelector('b,strong'), d = b.querySelector('small,em');
    b.id = 'gd-op'; b.classList.toggle('on', on); ['onclick', 'data-k', 'aria-pressed', 'aria-label'].forEach(x => b.removeAttribute(x)); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', on);
    if(t) t.textContent = 'Tocar com a tela bloqueada'; if(d) d.textContent = 'Toca o alarme do descanso mesmo bloqueado. A música de outros apps pausa durante o descanso.';
    b.onclick = () => window.mtGuardaModo(modo() === 'bloqueada' ? 'acesa' : 'bloqueada'); a.insertAdjacentElement('afterend', b);
    let u = null; try{ u = JSON.parse(le('mt_descanso_laudo') || 'null'); }catch(e){}
    b.insertAdjacentHTML('afterend', `<div class="gd-teste"><button type="button" class="btn btn-ghost btn-block" onclick="mtGuardaTeste()">Testar com a tela bloqueada</button>${u && u.t ? `<p>Último resultado: ${u.t}</p>` : ''}</div>`);
  } });
  // sempre à vista no cronômetro: avisa ou não com a tela bloqueada, e muda num toque
  const rot = () => modo() === 'bloqueada' ? '<span>Avisa com a tela bloqueada</span><b>Ligado</b>' : '<span>Tela bloqueada: pode não avisar</span><b>Ligar</b>';
  function noCronometro(){ const e = $i('rest-timer-banner'); if(!e) return; let b = e.querySelector('.gd-rt'); if(!b){ b = document.createElement('button'); b.type = 'button'; b.className = 'gd-rt'; b.onclick = () => window.mtGuardaModo(modo() === 'bloqueada' ? 'acesa' : 'bloqueada'); e.appendChild(b); } b.innerHTML = rot(); b.setAttribute('aria-pressed', modo() === 'bloqueada'); }
  mtGancho('startRestTimer', { depois:noCronometro });

  const st = document.createElement('style'); st.id = 'rc3703a'; st.textContent = `
.gd-rt{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;min-height:44px;margin-top:6px;padding:0 4px;border:0;border-top:1px solid var(--border);background:none;color:var(--text-dim);font:inherit;font-size:13.5px;text-align:left;cursor:pointer}.gd-rt b{color:var(--primary-2,var(--primary));font-size:14px}.rt2.min .gd-rt{display:none!important}
.gd-teste{padding:0 0 12px;border-bottom:1px solid var(--border)}.gd-teste p{margin:8px 0 0;font-size:13px;line-height:1.45;color:var(--text-dim)}`;
  document.head.appendChild(st);
})();
