// =====================================================================
// RC 36.55 — SAÚDE E TRANSPARÊNCIA
// 1) Perguntas de saúde antes do primeiro plano (e um cartão para quem já usa o app).
//    Não é o PAR-Q oficial nem uma avaliação: só separa quem deve falar com um médico antes.
//    O que a pessoa marca NÃO é salvo. Fica só o resultado: 'ok', 'cautela' ou 'parar', e se ela já foi liberada por um médico.
// 2) "Como montamos seu treino": regras, limites e o aviso de que ainda não há revisão profissional.
// 3) Sem liberação, o plano sai com o volume de iniciante ('cautela') ou não é montado ('parar').
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const $i = id => document.getElementById(id), DIA = 864e5;
  // [chave, texto, grave]
  const P = [
    ['peito',   'Sinto dor ou aperto no peito, parado ou fazendo esforço', 1],
    ['tontura', 'Tive desmaio ou tontura forte nos últimos 12 meses', 1],
    ['coracao', 'Tenho problema de coração', 1],
    ['medico',  'Um médico já disse para eu só me exercitar com acompanhamento', 1],
    ['pressao', 'Tenho pressão alta, diabetes ou outra doença crônica', 0],
    ['osso',    'Tenho problema de coluna, osso ou articulação que o exercício pode piorar', 0],
    ['gestante','Estou grávida ou tive bebê há menos de 6 meses', 0]
  ];
  const guardado = () => { try{ return (state.ui && state.ui.mtSaude) || null; }catch(e){ return null; } };
  const nivelDe = L => L.some(k => (P.find(p => p[0] === k) || [])[2]) ? 'parar' : L.length ? 'cautela' : 'ok';
  // sem autorização no termo, a resposta vale só enquanto o app está aberto (mem) e não é gravada
  let mem = null; const quem = () => { try{ return (fbUser && fbUser.uid) || ''; }catch(e){ return ''; } }, atual = () => guardado() || (mem && mem.de === quem() ? mem.s : null);
  const situacao = () => { const s = atual(); return !s ? null : s.nivel === 'ok' || s.lib ? 'ok' : s.nivel; };

  // ---------- o formulário (o mesmo no cadastro e na janela) ----------
  const html = homem => `<div class="sd-lista" role="group" aria-label="Situações de saúde">${P.filter(p => !(homem && p[0] === 'gestante')).map(p => `<label class="sd-op"><input type="checkbox" value="${p[0]}" onchange="mtSaudeMuda(this)"><span>${p[1]}</span></label>`).join('')}
    <label class="sd-op sd-nada"><input type="checkbox" value="nada" onchange="mtSaudeMuda(this)"><span><b>Nenhuma dessas situações</b></span></label></div>
    <div class="sd-resp" aria-live="polite"></div>
    <p class="sd-priv">As situações que você marca não são salvas. O resultado (se você precisa ou não falar com um médico) só é guardado se você autorizar no termo de ciência.</p>`;
  const raiz = el => el.closest('.sd-form');
  // o que a pessoa estava confirmando quando as perguntas abriram: segue sozinho depois de Salvar
  let retoma = null; window.mtSaudeAoSalvar = fn => { retoma = typeof fn === 'function' ? fn : null; };
  const marcadas = r => [...r.querySelectorAll('.sd-lista input:checked')].map(x => x.value);
  window.mtSaudeMuda = function(el){
    const r = raiz(el), L = [...r.querySelectorAll('.sd-lista input')];
    if(el.checked) L.forEach(x => { if(x !== el && (el.value === 'nada') !== (x.value === 'nada')) x.checked = false; });
    const M = marcadas(r).filter(k => k !== 'nada'), n = nivelDe(M), box = r.querySelector('.sd-resp'), ant = (r.querySelector('.sd-resp input:checked') || {}).value;
    box.innerHTML = n === 'ok' ? '' : `<div class="sd-aviso"><b>Fale com um médico antes de começar.</b> ${n === 'parar' ? 'Com essa resposta, o app só monta o plano depois da liberação.' : 'Até a liberação, o app monta um plano leve, com o volume de iniciante.'}${M.includes('peito') || M.includes('tontura') ? ' Se estiver sentindo isso agora, não treine: ligue 192 (SAMU).' : ''}</div>
      <div class="sd-lib" role="radiogroup" aria-label="Você já falou com um médico?"><label class="sd-op"><input type="radio" name="sd-lib-${r.id}" value="sim"><span>Já falei com um médico e estou liberado(a) para treinar</span></label><label class="sd-op"><input type="radio" name="sd-lib-${r.id}" value="nao"><span>Ainda não falei</span></label></div>`;
    if(ant){ const x = box.querySelector(`input[value="${ant}"]`); if(x) x.checked = true; }
    r.dataset.mexeu = '1';
  };
  const le = r => { const T = marcadas(r), M = T.filter(k => k !== 'nada'), lib = (r.querySelector('.sd-resp input:checked') || {}).value; return { respondeu: T.length > 0, nivel: nivelDe(M), lib }; };
  function erro(r){
    const x = le(r); if(!x.respondeu) return atual() && !r.dataset.mexeu ? '' : 'Marque as situações que você tem ou "Nenhuma dessas situações"';
    if(x.nivel !== 'ok' && !x.lib) return 'Diga se você já falou com um médico';
    return '';
  }
  function guarda(r){ const x = le(r); if(!x.respondeu) return; const s = { v:1, em: Date.now(), nivel: x.nivel, lib: x.nivel !== 'ok' && x.lib === 'sim' }; state.ui = state.ui || {};
    if(window.mtTermoSaude && mtTermoSaude() === true){ state.ui.mtSaude = s; mem = null; } else { delete state.ui.mtSaude; mem = { de: quem(), s }; } }

  // ---------- cadastro ----------
  const cad = $i('q-saude'); if(cad){ cad.classList.add('sd-form'); cad.innerHTML = html(); }
  window.mtSaudeErroCadastro = function(){
    const r = $i('q-saude'); if(!r) return ''; const e = erro(r); if(e) return e;
    const x = le(r); if(x.nivel === 'parar' && x.lib !== 'sim') return 'Por segurança, o plano só é montado depois da liberação médica. Quando tiver, volte aqui e marque "Já falei com um médico".';
    return '';
  };
  if(typeof mtGancho === 'function') try{ mtGancho('saveQuiz', { antes(){ try{ if(window.mtTermoGuardaCadastro) mtTermoGuardaCadastro(); if(cad && !mtSaudeErroCadastro()) guarda(cad); }catch(e){} } }); }catch(e){}

  // ---------- janela (quem já usa o app, e Configurações) ----------
  window.mtSaudeAbrir = function(){
    retoma = null; $i('modal-back').classList.remove('mt367-tela-chat', 'mt367-teclado');
    const s = atual(), t = situacao();
    $i('modal-inner').innerHTML = `<h3>Sua saúde</h3><p class="sd-intro">Marque o que vale para você hoje. Isso não é uma avaliação médica: serve para o app saber quando ir com calma.</p>
      ${s ? `<p class="sd-atual">Resposta de ${new Date(s.em).toLocaleDateString('pt-BR')}: ${s.nivel === 'ok' ? 'nenhuma situação informada.' : s.lib ? 'liberado(a) por um médico.' : t === 'parar' ? 'falar com um médico antes de treinar.' : 'plano leve até falar com um médico.'}</p>` : ''}
      <div class="sd-form" id="sd-jan">${html(((state.user || {}).profile || {}).sex === 'm')}</div><div class="sd-erro" role="alert"></div>
      <button type="button" class="btn btn-primary btn-block" onclick="mtSaudeSalvar()">Salvar</button><button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="mtComoMontamos()">Como montamos seu treino</button>`;
    $i('modal-back').classList.add('on');
  };
  window.mtSaudeSalvar = function(){
    const r = $i('sd-jan'); if(!r) return; let e = erro(r); if(!le(r).respondeu) e = e || 'Marque as situações que você tem ou "Nenhuma dessas situações"';
    if(e){ document.querySelector('#modal-inner .sd-erro').textContent = e; return; }
    guarda(r); try{ saveData(); }catch(x){} const t = situacao(), segue = retoma; retoma = null; closeModal();
    if(segue && t !== 'parar'){ try{ renderHome(); }catch(x){} segue(t); return; }
    try{ toast(!guardado() ? 'Resposta usada só agora, sem salvar. Pode montar o plano.'.replace(t === 'parar' ? / Pode montar o plano\./ : /$^/, ' Fale com um médico antes de treinar.') : t === 'ok' ? 'Resposta salva.' : t === 'parar' ? 'Resposta salva. Fale com um médico antes de treinar.' : 'Resposta salva. Os próximos planos saem leves até você ser liberado(a).'); }catch(x){}
    try{ renderHome(); }catch(x){}
  };
  window.mtSaudeDepois = function(){ state.ui = state.ui || {}; state.ui.mtSaudeDepois = Date.now(); try{ saveData(); }catch(e){} cartao(); };
  function cartao(){
    const ref = $i('card-missed'); if(!ref) return; let c = $i('mt-saude-card');
    const s = atual(), t = situacao(), termo = !window.mtTermoAceito || mtTermoAceito(), temPlano = Object.values((state && state.modules) || {}).some(m => m && m.plan), adiou = state.ui && Date.now() - (state.ui.mtSaudeDepois || 0) < 7*DIA;
    const tipo = !temPlano ? '' : !termo ? 'termo' : t === 'parar' ? 'parar' : !s && !adiou && mtTermoSaude() === true ? 'perguntar' : '';
    if(!tipo){ if(c) c.remove(); return; }
    if(!c){ c = document.createElement('div'); c.id = 'mt-saude-card'; c.className = 'card'; ref.before(c); }
    if(c.dataset.t === tipo) return; c.dataset.t = tipo;
    c.innerHTML = tipo === 'termo' ? '<b>Leia e aceite o termo de ciência</b><p>É curto e explica o que o app faz e o que ele não faz. Seu plano e seu histórico não mudam.</p><div class="sd-bts"><button type="button" class="btn btn-primary" onclick="mtTermoAbrir()">Ler o termo</button></div>'
      : tipo === 'parar' ? '<b>Fale com um médico antes de treinar</b><p>Você informou uma situação que pede liberação médica. Seus registros continuam aqui.</p><div class="sd-bts"><button type="button" class="btn btn-primary" onclick="mtSaudeAbrir()">Atualizar resposta</button></div>'
      : '<b>Uma pergunta sobre a sua saúde</b><p>Leva menos de um minuto e ajuda o app a saber quando ir com calma.</p><div class="sd-bts"><button type="button" class="btn btn-primary" onclick="mtSaudeAbrir()">Responder</button><button type="button" class="btn btn-ghost" onclick="mtSaudeDepois()">Depois</button></div>';
  }
  if(typeof mtGancho === 'function') try{ mtGancho('renderHome', { depois(){ try{ cartao(); }catch(e){} } }); }catch(e){}

  // ---------- o plano ----------
  const _g = window.generatePlan;
  if(typeof _g === 'function') window.generatePlan = function(module, setup){
    const t = situacao(); if(!setup || t === 'ok' || t === null) return _g.apply(this, arguments);
    const s = Object.assign({}, setup, { level:'iniciante' }); if(s.caliNivelDecl) s.caliNivelDecl = 1;
    const p = _g.call(this, module, s); ['leveV'].forEach(k => { if(s[k] !== undefined) setup[k] = s[k]; }); return p;
  };
  // pedir um plano novo (pelo cadastro, pela IA ou pelo Perfil) sem a liberação: explica e não monta
  const barra = () => {
    // não autorizou guardar: a pergunta volta antes de cada plano novo
    if(!atual() && window.mtTermoAceito && mtTermoAceito() && mtTermoSaude() === false){ try{ mtSaudeAbrir(); toast('Responda antes de montar o plano. A resposta não será salva.'); }catch(e){} return true; }
    if(situacao() !== 'parar') return false; try{ mtSaudeAbrir(); toast('Fale com um médico antes: o plano novo só sai depois da liberação.'); }catch(e){} return true; };
  const _f = window.finishSetup; if(typeof _f === 'function') window.finishSetup = function(){ if(barra()){ const a = arguments; window.mtSaudeAoSalvar(() => window.finishSetup.apply(this, a)); return; } return _f.apply(this, arguments); };
  const _a = window.mt369Aplicar; if(typeof _a === 'function') window.mt369Aplicar = function(p){ if(p && p.tipo === 'plano_semanal' && barra()) return { ok:false, saude:true, porque: situacao() === 'parar' ? 'Fale com um médico antes: o plano novo só sai depois da liberação.' : 'Responda às perguntas de saúde e confirme de novo.' }; return _a.apply(this, arguments); };

  // ---------- como montamos seu treino ----------
  window.mtComoMontamos = function(){
    $i('modal-inner').innerHTML = `<h3>Como montamos seu treino</h3><div class="cm">
      <div class="sd-aviso"><b>Ainda sem revisão profissional.</b> Os treinos são montados por regras do próprio app. Nenhum profissional de educação física revisou essas regras até agora. O MetaTreino é uma ferramenta de apoio e não substitui médico nem personal.</div>
      <h4>O que o app leva em conta</h4><p>Seu objetivo, nível, dias, tempo, equipamentos, as dores que você informa e o que você registra em cada treino.</p>
      <h4>As regras de hoje</h4><ul>
        <li><b>Iniciante:</b> menos exercícios por treino e 3 séries em cada um.</li>
        <li><b>Repetições:</b> variam com o objetivo. Para ganhar massa, costumam ficar entre 8 e 15.</li>
        <li><b>Carga:</b> você escolhe a primeira. O app sugere subir quando você completa as repetições.</li>
        <li><b>Corrida:</b> quem está começando alterna caminhada e corrida.</li>
        <li><b>Dor:</b> ao informar onde dói, os exercícios dessa região são trocados ou evitados.</li>
        <li><b>Pausa:</b> depois de 7 dias parado, a volta é com carga menor.</li></ul>
      <h4>O que o app não faz</h4><ul><li>Não vê a sua execução nem corrige a sua postura.</li><li>Não avalia a sua saúde nem trata lesão.</li><li>Os vídeos mostram o movimento. Eles não validam o plano.</li><li>A IA, se você ligar, também não é um profissional.</li></ul>
      <h4>Quando parar</h4><p>Dor forte, dor no peito, tontura ou falta de ar fora do normal: pare e procure atendimento. Em emergência, ligue <b>192 (SAMU)</b>.</p>
      <h4>Para saber mais</h4><p><a href="https://acsm.org/resistance-training-guidelines-update-2026/" target="_blank" rel="noopener">Recomendações de musculação para adultos saudáveis, da ACSM (2026, em inglês)</a>. Ainda não comparamos cada regra do app com elas.</p></div>
      <button type="button" class="btn btn-primary btn-block" style="margin-top:14px" onclick="closeModal()">Entendi</button>`;
    $i('modal-back').classList.add('on');
  };
  // Configurações › Treino e plano
  function linha(){ const S = $i('cfg-s-treino'); if(!S || $i('cfg-saude-row')) return; (S.querySelector('.cfg-lista') || S).insertAdjacentHTML('beforeend', '<div class="list-row" id="cfg-saude-row" onclick="mtSaudeAbrir()"><span class="sd-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 20s-7.500-4.600-7.500-10.200A4.300 4.300 0 0 1 12 7.200a4.300 4.300 0 0 1 7.500 2.600C19.500 15.400 12 20 12 20z"/><path d="M7.500 12.500h2.300l1.400-2.500 1.800 4 1.200-1.500h2.300"/></svg></span> <span>Sua saúde</span><span class="cfg-val">›</span></div><div class="list-row" id="cfg-como-row" onclick="mtComoMontamos()"><span>📋</span> <span>Como montamos seu treino</span><span class="cfg-val">›</span></div>'); }
  if(typeof mtGancho === 'function') ['cfgIr', 'renderProfile'].forEach(f => { try{ mtGancho(f, { depois(){ try{ linha(); }catch(e){} } }); }catch(e){} });

  const st = document.createElement('style'); st.id = 'rc3655'; st.textContent = `
.sd-ico svg{width:22px;height:22px;display:block;fill:none;stroke:var(--accent-2,var(--primary));stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.apoio{display:flex;gap:10px;align-items:flex-start;padding:12px 14px;border-radius:16px;border:1.5px solid var(--accent);background:var(--surface);color:var(--text);font-size:14px;line-height:1.45;text-align:left}
.apoio svg{flex:0 0 22px;width:22px;height:22px;color:var(--accent-2);margin-top:1px}.apoio b{font-weight:700}.apoio a{display:inline-block;color:var(--accent-2);font-weight:650;padding:4px 0}
#scr-auth .apoio{margin:0 0 14px}#scr-quiz .apoio{margin:0 0 16px}
.sd-lista,.sd-lib{display:flex;flex-direction:column;gap:8px}.sd-op{display:flex!important;gap:12px;align-items:center;min-height:52px;padding:10px 14px;margin:0!important;border:1px solid var(--border);border-radius:14px;background:var(--surface);color:var(--text)!important;font-size:15px!important;font-weight:450!important;line-height:1.35;letter-spacing:0!important;text-transform:none!important;cursor:pointer}
.sd-op input{flex:0 0 22px;width:22px;height:22px;margin:0;accent-color:var(--accent)}.sd-op:has(input:checked){border-color:var(--accent)}
#scr-quiz:has(#q-sex .opt[data-val="m"].on) .sd-op:has(input[value="gestante"]){display:none!important}
.sd-aviso{margin:12px 0;padding:12px 14px;border-radius:14px;border:1px solid var(--line-warn);background:var(--tint-warn);color:var(--text);font-size:14px;line-height:1.5}
.sd-priv,.sd-atual{font-size:13px;line-height:1.45;color:var(--text-dim);margin:10px 0}.sd-intro{font-size:14px;line-height:1.5;color:var(--text-dim);margin:0 0 12px}.sd-erro{color:var(--danger-soft);font-size:14px;margin:0 0 10px}.sd-erro:empty{display:none}
#scr-home .wrap > #mt-saude-card{order:11!important}#mt-saude-card p{margin:4px 0 12px;font-size:14px;line-height:1.45;color:var(--text-dim)}.sd-bts{display:flex;gap:8px;flex-wrap:wrap}.sd-bts .btn{flex:1 1 9em}
.cm h4{margin:16px 0 4px;font-size:15px}.cm p,.cm li{font-size:14px;line-height:1.5;color:var(--text-dim)}.cm p{margin:0}.cm ul{margin:0;padding-left:18px}.cm li{margin:4px 0}.cm b{color:var(--text)}.cm a{color:var(--accent-2)}`;
  document.head.appendChild(st);
})();
