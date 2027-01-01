// =====================================================================
// 994. RC 21 — prontidão do dia, sequência única, início enxuto, quem está sumindo e meta de peso
// ---------------------------------------------------------------------
// 1) PRONTIDÃO DO DIA (mtProntidao): regra transparente, só com dado registrado (RC 22: sem sono) — cansaço
//    relatado (2 dias), avisos de recuperação de hoje do motor, esforço 9–10 nas 2 últimas sessões (4 dias) e
//    6+ dias seguidos ativos. Resultado: "boa" (siga o plano / pode progredir), "manter cargas" ou "pegue leve",
//    sempre com o porquê. Aparece no Início (bloco #home-pront, antes do treino de hoje, só em dia de treino ainda
//    não feito; dá para esconder em Personalizar início), na abertura do assistente e na dica da janela de
//    registro (prontidão baixa → não sugere subir carga hoje). Nunca muda plano nem carga sozinho.
// 2) SEQUÊNCIA ÚNICA: calcStreak/calcBestStreak passam a contar dias ativos em QUALQUER modalidade. Antes o
//    Início dizia "4 dias de sequência" (musculação + corrida) e o Progresso/Histórico "0" (só a modalidade
//    ativa) para a mesma pessoa no mesmo dia.
// 3) INÍCIO ENXUTO POR PADRÃO: quem nunca mexeu em Personalizar início deixa de ver "Frase do dia", a lista
//    "Seus treinos" (repetida na aba Treinos). "Tudo" em Personalizar início traz de volta. (RC 22: os blocos de
//    Sono e Alimentação saíram do app.)
//    Quem já personalizou continua exatamente como escolheu.
// 4) PAINEL — QUEM ESTÁ SUMINDO: alunos com acesso ativo e último treino há 7 a 90 dias, do mais parado para o
//    menos, com "Copiar e-mails". Usa os dados que o painel já carrega (sem leitura nova no Firestore).
// 5) META DE PESO COM PRAZO (Perfil › Meu progresso corporal): alvo e data, barra de progresso e se o ritmo das
//    últimas 4 semanas chega lá. Avisa quando o ritmo exigido passa de 1% do peso por semana. Fica em
//    state.user.profile.metaPeso = { kg, ate, iniKg, iniEm }.
// 6) ASSISTENTE: abertura mais curta (saem "Já concluiu N de M treinos" e "Está no MetaTreino há N dias") e
//    linha de prontidão quando há treino hoje.
// =====================================================================

// ---------- 2. sequência única ----------
function _mtHistTodas(){ return [...(((state.modules||{}).lift||{}).history||[]), ...(((state.modules||{}).run||{}).history||[])]; }
function _mtUneSeModulo(h){
  try{
    if(!Array.isArray(h) || !h.length) return h;
    const L = new Set([...(((state.modules.lift||{}).history)||[]), ...(((state.modules.run||{}).history)||[])]);
    return h.every(x=>L.has(x)) ? _mtHistTodas() : h;   // só troca quando é histórico de modalidade; outras listas ficam
  }catch(e){ return h; }
}
['calcStreak','calcBestStreak'].forEach(nome=>{
  const f = window[nome]; if(typeof f !== 'function') return;
  window[nome] = function(h){ const a = [...arguments]; a[0] = _mtUneSeModulo(h); return f.apply(this, a); };
});

// ---------- 1. prontidão ----------
const MT_PRONT = { boa:{ cor:'#3fb27f', rot:'Boa' }, manter:{ cor:'#e0a63a', rot:'Manter cargas' }, leve:{ cor:'#e07a3a', rot:'Pegue leve' } };
// RC 21: o motor chama a dica de progressão, que chama a prontidão, que chama o motor — sem a trava abaixo isso
// virava uma recursão sem fim (tela travada). A trava devolve "sem prontidão" para a chamada de dentro, e o
// resultado fica guardado por 20 s (a mesma tela pede a prontidão uma vez por exercício).
let _ptDentro = false, _ptCache = null;
function _ptChave(){ const H = _mtHistTodas(); const u = H.reduce((m,x)=>Math.max(m, +x.at||0), 0);
  return [mtDia0(), H.length, u, (state.relatosCansaco||[]).length, (state.skips||[]).length, state.active].join('|'); }
function mtProntidao(){
  if(_ptDentro) return { nivel:'boa', tem:false, motivos:[], titulo:'', txt:'', dentro:true };
  let k = ''; try{ k = _ptChave(); }catch(e){}
  if(_ptCache && _ptCache.k === k && Date.now() - _ptCache.t < 20000) return JSON.parse(JSON.stringify(_ptCache.R));
  _ptDentro = true;
  try{ const R = _mtProntidaoCalc(); _ptCache = { k, t:Date.now(), R }; return JSON.parse(JSON.stringify(R)); } finally { _ptDentro = false; }
}
function mtProntidaoLimpa(){ _ptCache = null; }
function _mtProntidaoCalc(){
  const R = { nivel:'boa', tem:false, motivos:[], titulo:'', txt:'' };
  try{
    const th = typeof _maTreinoHoje === 'function' ? _maTreinoHoje() : null;
    const feito = typeof _maTreinouHoje === 'function' && _maTreinouHoje();
    R.tem = !!th && !feito && !(typeof vacationActive === 'function' && vacationActive());
    let leve = 0, manter = 0;
    try{ if(_mtRelatouCansaco(2)){ leve++; R.motivos.push('você contou que estava cansado nos últimos 2 dias'); } }catch(e){}
    let M = null; try{ M = mtMotor(); }catch(e){}
    const at = M ? M.sinais.filter(x=>x.nivel === 'atencao' && x.hoje) : [];
    if(at.length){ manter++; at.slice(0,2).forEach(x=>R.motivos.push('recuperação: ' + String(x.titulo).toLowerCase())); }   // RC 21: aviso do motor = não subir carga hoje; "pegue leve" fica para cansaço relatado e noites ruins
    const H = _mtHistTodas().filter(x=>x.at >= Date.now() - 4*86400000 && +x.rpe).sort((a,b)=>b.at - a.at).slice(0,2);
    if(H.length === 2 && H.every(x=>+x.rpe >= 9)){ manter++; R.motivos.push(`esforço: as 2 últimas sessões foram ${H[1].rpe} e ${H[0].rpe}/10`); }
    let seq = 0; try{ seq = calcStreak(_mtHistTodas()); }catch(e){}
    if(seq >= 6){ manter++; R.motivos.push(`${seq} dias seguidos com atividade: um dia mais leve ajuda a recuperar`); }
    if(!leve && !manter){   // RC 21: o "Por quê" também explica o dia bom
      if(H.length) R.motivos.push(`esforço das últimas sessões: ${H.map(x=>x.rpe).reverse().join(' e ')}/10, dentro do normal`);
      R.motivos.push(seq ? `${seq} ${seq === 1 ? 'dia seguido' : 'dias seguidos'} com atividade (o alerta é a partir de 6)` : 'sem sequência longa de dias ativos');
      R.motivos.push('nenhum aviso de recuperação para hoje');
    }
    R.nivel = leve ? 'leve' : manter ? 'manter' : 'boa';
    // RC 36.1: com estimativa de recuperação, a prontidão do app inteiro segue a recomendação do dia
    // (nota geral × músculos do treino planejado). Sem dados de recuperação, fica a regra antiga.
    try{
      const REC = typeof window.mt36Recuperacao === 'function' ? window.mt36Recuperacao() : null;
      if(REC && REC.temDados && REC.recomendacao){
        const rc = REC.recomendacao;
        R.nivel = rc.prontidao || R.nivel;
        R.titulo = rc.titulo; R.txt = rc.texto;
        R.motivos = [REC.soMusculos ? 'músculos ' + REC.ind.mus.rot.toLowerCase() + ' (sem registro de sono)' : 'recuperação ' + REC.nota + '/100 (' + REC.faixa.rotulo.toLowerCase() + ', confiança ' + ({ alta:'alta', media:'média', baixa:'baixa' })[REC.confianca] + ')']
          .concat(REC.fatores.filter(f => f.tipo === 'neg').map(f => f.t.charAt(0).toLowerCase() + f.t.slice(1)));
        R.rec = true;
        return R;
      }
    }catch(e){ console.log('prontidão × recuperação:', e); }
    const sobe = M && M.sinais.find(x=>x.id === 'evolucao_cargas');
    if(R.nivel === 'boa' && th && th.mod === 'lift' && sobe){ R.titulo = 'Boa — dia para progredir'; R.txt = 'Nada nos registros pede cautela, e há exercícios prontos para subir carga (a janela de registro mostra quanto).'; }
    else if(R.nivel === 'boa'){ R.titulo = 'Boa — siga o plano'; R.txt = 'Nada nos registros pede ajuste hoje.'; }
    else if(R.nivel === 'manter'){ R.titulo = 'Manter cargas'; R.txt = 'Faça o treino normal, sem tentar subir carga hoje.'; }
    else { R.titulo = 'Pegue leve'; R.txt = 'Treine no esforço mais baixo da faixa ou faça a versão leve. Descansar também é uma escolha válida.'; }
  }catch(e){ console.log('prontidão:', e); }
  return R;
}
function mtProntidaoHTML(P){
  const c = MT_PRONT[P.nivel];
  return `<div class="pt-cab"><i style="background:${c.cor}" aria-hidden="true"></i><span><small>Prontidão de hoje</small><b>${P.titulo}</b></span></div>
    <p>${P.txt}</p>
    <details><summary>Por quê</summary><ul>${P.motivos.map(m=>`<li>${mtEsc(m)}</li>`).join('')}</ul><p class="pt-nota">Regra simples com os seus registros: esforço dos últimos treinos, dias seguidos, avisos de recuperação e cansaço que você contou. Não é avaliação médica.</p></details>`;
}
function mtProntidaoHome(){
  try{
    const slot = document.getElementById('today-slot'); if(!slot) return;
    let el = document.getElementById('home-pront');
    // RC 36.1: a recuperação (rc36-f) substitui a prontidão no Início e aparece todo dia, compacta.
    if(typeof window.mt36RecCartao === 'function'){
      if(!el){ el = document.createElement('div'); el.id = 'home-pront'; el.className = 'card'; }
      const c = window.mt36RecCartao(); el.dataset.nivel = c.nivel; el.innerHTML = c.html;
      if(el.nextElementSibling !== slot) slot.before(el);
      return;
    }
    const P = mtProntidao();
    if(!P.tem){ if(el) el.remove(); return; }
    if(!el){ el = document.createElement('div'); el.id = 'home-pront'; el.className = 'card'; }
    el.dataset.nivel = P.nivel; el.innerHTML = mtProntidaoHTML(P);
    if(el.nextElementSibling !== slot) slot.before(el);
  }catch(e){ console.log('prontidão (início):', e); }
}
mtGancho('renderHome', { depois(){ mtProntidaoHome(); try{ aplicaInicio(); }catch(e){} } });
try{ if(Array.isArray(INICIO_BLOCOS) && !INICIO_BLOCOS.some(b=>b.k === 'prontidao')) INICIO_BLOCOS.splice(0, 0, { k:'prontidao', nome:'Recuperação de hoje', desc:'nota de recuperação e o que fazer no treino de hoje', sel:['#home-pront'] }); }catch(e){}
// dica da janela de registro: com prontidão baixa, não sugere subir carga hoje
if(typeof window.smartProgressionHint === 'function'){
  const _hintE3 = window.smartProgressionHint;
  window.smartProgressionHint = function(exId){
    const h = _hintE3.apply(this, arguments);
    try{
      if(!h || h.cls !== 'card-ok' || _ptDentro) return h;
      const P = mtProntidao(); if(P.nivel === 'boa') return h;
      const m = P.motivos[0] || '';
      return { cls:'card-info', txt:`🔋 Você está pronto para subir neste exercício, mas a prontidão de hoje está em “${MT_PRONT[P.nivel].rot.toLowerCase()}”${m ? ` (${mtEsc(m)})` : ''}. Hoje mantenha a carga da última vez; a subida fica para o próximo treino.` };
    }catch(e){ return h; }
  };
}

// ---------- 6. assistente: abertura mais curta + prontidão ----------
if(typeof window.maOpeningSummary === 'function'){
  const _maAberturaE3 = window.maOpeningSummary;
  window.maOpeningSummary = function(){
    const t = _maAberturaE3.apply(this, arguments);
    try{
      if(typeof t !== 'string') return t;
      let L = t.split('<br>').filter(l=>!/^📋 Já concluiu <b>/.test(l) && !/^📅 Está no MetaTreino há <b>/.test(l));
      const P = mtProntidao();
      // RC 21: com prontidão (dia de treino) o "Percebi isso sobre você" sai — a abertura fica em poucas linhas
      if(P.tem){ const i = L.findIndex(l=>/^🔎 <b>Percebi isso sobre você:<\/b>$/.test(l)); if(i >= 0) L.splice(i, 2); }
      if(P.tem){ const i = Math.max(1, L.findIndex(l=>/Hoje/.test(l) && /<b>/.test(l)) + 1); L.splice(i, 0, `🔋 Prontidão: <b>${P.titulo.toLowerCase()}</b>. ${P.txt}`); }
      return L.join('<br>');
    }catch(e){ return t; }
  };
}

// ---------- 3. início enxuto por padrão ----------
const MT_INICIO_PADRAO_OCULTOS = ['frase', 'treinos'];
function mtInicioPadraoOcultos(){ return MT_INICIO_PADRAO_OCULTOS.slice(); }   // RC 22: sono e alimentação saíram do app
if(typeof window.inicioOcultos === 'function'){
  const _inicioOcultosE3 = window.inicioOcultos;
  window.inicioOcultos = function(){
    try{ if(state && !Array.isArray(state.inicioOcultos) && !state.inicioEnxuto) return mtInicioPadraoOcultos(); }catch(e){}
    return _inicioOcultosE3.apply(this, arguments);
  };
}

// ---------- 4. painel: quem está sumindo ----------
function mtAdmSumindo(){
  const out = []; const now = Date.now();
  try{
    Object.entries(typeof usuariosCache === 'object' && usuariosCache ? usuariosCache : {}).forEach(([email, u])=>{
      const a = (typeof allowCache === 'object' && allowCache) ? (allowCache[email] || allowCache[String(email).toLowerCase()]) : null;
      if(!a || !a.active || (a.expiresAt && a.expiresAt <= now)) return;
      const E = u.estadoApp || {}; const mods = E.modules || {};
      const H = [...((mods.lift||{}).history||[]), ...((mods.run||{}).history||[])]; if(!H.length) return;
      const ult = H.reduce((m,x)=>(+x.at||0) > (+m.at||0) ? x : m, H[0]);
      const dias = Math.floor((now - (+ult.at||0)) / 86400000);
      if(dias < 7 || dias > 90) return;
      const nome = (E.user && ((E.user.profile||{}).nickname || E.user.name)) || u.nome || u.name || email;
      out.push({ email, nome, dias, ult: ult.name || '' });
    });
  }catch(e){ console.log('quem está sumindo:', e); }
  return out.sort((x,y)=>y.dias - x.dias);
}
function mtAdmSumindoCopia(){
  const t = mtAdmSumindo().map(x=>x.email).join(', ');
  try{ navigator.clipboard.writeText(t).then(()=>toast('E-mails copiados'), ()=>toast(t)); }catch(e){ toast(t); }
}
mtGancho('renderAdminStats', { depois(){
  try{
    const ref = document.getElementById('adm-total'); if(!ref) return;
    const bloco = ref.closest('.card') || ref.parentElement && ref.parentElement.parentElement; if(!bloco) return;
    let el = document.getElementById('adm-sumindo');
    if(!el){ el = document.createElement('details'); el.id = 'adm-sumindo'; el.className = 'card'; bloco.after(el); }
    const L = mtAdmSumindo();
    el.innerHTML = `<summary><b>Quem está sumindo</b> <span class="adm-sm-n">${L.length}</span><small>acesso ativo e sem treinar há 7 a 90 dias</small></summary>
      ${L.length ? `<ul>${L.slice(0,30).map(x=>`<li><b>${mtEsc(x.nome)}</b><span>${mtEsc(x.email)}</span><em>parado há ${x.dias} dias${x.ult ? ' · último: ' + mtEsc(String(x.ult).split(' — ')[0]) : ''}</em></li>`).join('')}</ul>
        <button type="button" class="btn btn-outline btn-block" onclick="mtAdmSumindoCopia()">Copiar e-mails</button>` : '<p class="integ-mini">Ninguém com acesso ativo está parado há 7 dias ou mais.</p>'}`;
  }catch(e){ console.log('painel (sumindo):', e); }
}});

// ---------- 5. meta de peso com prazo ----------
function _mpPesoAtual(){ const w = (state.weights||[]).slice().sort((a,b)=>a.date - b.date); if(w.length) return { kg:+w[w.length-1].weight, at:w[w.length-1].date }; const p = ((state.user||{}).profile||{}).currentWeight; return p ? { kg:+p, at:null } : null; }
function mtMetaPesoStatus(){
  const m = (((state.user||{}).profile||{}).metaPeso); if(!m || !(+m.kg) || !(+m.ate)) return null;
  const at = _mpPesoAtual(); if(!at) return null;
  const sobe = m.kg > m.iniKg, falta = +(m.kg - at.kg).toFixed(1);
  const R = { m, atual:at.kg, falta, pct:0, sem:Math.max(0, (m.ate - Date.now()) / (7*86400000)), status:'', aviso:'' };
  const tot = m.kg - m.iniKg; R.pct = tot ? Math.max(0, Math.min(100, Math.round((at.kg - m.iniKg) / tot * 100))) : 100;
  if(sobe ? at.kg >= m.kg : at.kg <= m.kg){ R.status = 'Meta atingida'; R.pct = 100; return R; }
  if(R.sem <= 0){ R.status = 'Prazo encerrado'; return R; }
  const precisa = falta / R.sem;   // kg por semana
  if(Math.abs(precisa) > at.kg * 0.01) R.aviso = `O ritmo exigido (${Math.abs(precisa).toFixed(2).replace('.', ',')} kg por semana) passa de 1% do seu peso por semana. Um prazo maior é mais seguro.`;
  const ws = (state.weights||[]).filter(w=>w.date >= Date.now() - 35*86400000).sort((a,b)=>a.date - b.date);
  if(ws.length < 2 || ws[ws.length-1].date - ws[0].date < 14*86400000){ R.status = `Faltam ${Math.abs(falta).toFixed(1).replace('.', ',')} kg · registre o peso por algumas semanas para eu ver o ritmo`; return R; }
  const ritmo = (ws[ws.length-1].weight - ws[0].weight) / ((ws[ws.length-1].date - ws[0].date) / (7*86400000));
  const ok = Math.sign(ritmo) === Math.sign(precisa) && Math.abs(ritmo) >= Math.abs(precisa) * 0.8;
  R.status = `${ok ? 'No ritmo' : 'Abaixo do ritmo'} · últimas semanas: ${ritmo >= 0 ? '+' : ''}${ritmo.toFixed(2).replace('.', ',')} kg/sem · precisa de ${precisa >= 0 ? '+' : ''}${precisa.toFixed(2).replace('.', ',')} kg/sem`;
  return R;
}
function mtMetaPesoHTML(){
  const S = mtMetaPesoStatus(); const m = (((state.user||{}).profile||{}).metaPeso);
  if(!m) return `<button type="button" class="btn btn-outline btn-block" onclick="mtMetaPesoEditar()">🎯 Definir meta de peso com prazo</button>`;
  if(!S) return `<div class="mp-card"><b>Meta: ${String(m.kg).replace('.', ',')} kg</b><p class="integ-mini">Registre o peso para acompanhar.</p></div>`;
  return `<div class="mp-card"><div class="mp-l"><b>Meta: ${String(m.kg).replace('.', ',')} kg até ${new Date(m.ate).toLocaleDateString('pt-BR')}</b><span>${S.pct}%</span></div>
    <div class="mp-bar"><i style="width:${S.pct}%"></i></div>
    <p class="mp-st">Agora: ${String(S.atual).replace('.', ',')} kg · ${S.status}</p>${S.aviso ? `<p class="mp-av">⚠️ ${S.aviso}</p>` : ''}
    <div class="mp-bt"><button type="button" class="btn btn-ghost" onclick="mtMetaPesoEditar()">Editar</button><button type="button" class="btn btn-ghost" onclick="mtMetaPesoRemover()">Remover</button></div></div>`;
}
function mtMetaPesoEditar(){
  const m = (((state.user||{}).profile||{}).metaPeso) || {}; const at = _mpPesoAtual();
  const min = chaveDia(new Date(Date.now() + 7*86400000));
  $('modal-inner').innerHTML = `<h3>🎯 Meta de peso</h3>
    <p class="integ-mini">Peso atual: ${at ? String(at.kg).replace('.', ',') + ' kg' : 'sem registro'}. Um ritmo seguro costuma ficar entre 0,25% e 1% do peso por semana.</p>
    <label class="mp-lab">Peso desejado (kg)<input id="mp-kg" class="input mono" type="number" inputmode="decimal" step="0.1" min="30" max="300" value="${m.kg || ''}"></label>
    <label class="mp-lab">Até quando<input id="mp-ate" class="input mono" type="date" min="${min}" value="${m.ate ? chaveDia(new Date(m.ate)) : ''}"></label>
    <button class="btn btn-primary btn-block" style="margin-top:12px" onclick="mtMetaPesoSalvar()">Salvar meta</button>
    <button class="btn btn-ghost btn-block" style="margin-top:6px" onclick="closeModal()">Cancelar</button>`;
  $('modal-back').classList.add('on');
}
function mtMetaPesoSalvar(kg, ate){
  kg = +(kg != null ? kg : String(($('mp-kg')||{}).value||'').replace(',', '.'));
  const dt = ate != null ? +ate : (($('mp-ate')||{}).value ? new Date(($('mp-ate').value) + 'T12:00:00').getTime() : 0);
  if(!(kg >= 30 && kg <= 300)){ toast('Informe um peso entre 30 e 300 kg'); return false; }
  if(!(dt > Date.now() + 6*86400000)){ toast('Escolha uma data a pelo menos 1 semana de hoje'); return false; }
  const at = _mpPesoAtual(); if(!at){ toast('Registre seu peso primeiro'); return false; }
  state.user.profile = state.user.profile || {};
  const ant = state.user.profile.metaPeso;
  state.user.profile.metaPeso = { kg, ate:dt, iniKg: ant && ant.kg === kg ? ant.iniKg : at.kg, iniEm: ant && ant.kg === kg ? ant.iniEm : Date.now() };
  saveData(); try{ closeModal(); }catch(e){} try{ if((state.ui||{}).tab === 'profile') renderProfile(); }catch(e){}
  toast('🎯 Meta salva'); return true;
}
function mtMetaPesoRemover(){ try{ delete state.user.profile.metaPeso; saveData(); renderProfile(); toast('Meta removida'); }catch(e){} }
mtGancho('renderProfile', { depois(){
  try{
    const bt = [...document.querySelectorAll('#scr-profile button')].find(b=>/Registrar peso hoje/.test(b.textContent)); if(!bt) return;
    let el = document.getElementById('meta-peso'); if(!el){ el = document.createElement('div'); el.id = 'meta-peso'; }
    el.innerHTML = mtMetaPesoHTML(); if(el.previousElementSibling !== bt) bt.after(el);
  }catch(e){ console.log('meta de peso:', e); }
}});

(function(){ if(document.getElementById('rc20-e3-css')) return; const s = document.createElement('style'); s.id = 'rc20-e3-css';
s.textContent = `
#home-pront{padding:12px 14px;margin:0 0 12px}
#scr-home .wrap > #home-pront{order:21!important}
#home-pront .pt-cab{display:flex;align-items:center;gap:10px}
#home-pront .pt-cab i{flex:0 0 12px;width:12px;height:12px;border-radius:50%;box-shadow:0 0 0 4px rgba(255,255,255,.06)}
#home-pront .pt-cab small{display:block;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-mute)}
#home-pront .pt-cab b{display:block;font-size:16px;color:var(--text-strong)}
#home-pront p{margin:6px 0 0;font-size:13px;line-height:1.45;color:var(--text-dim)}
#home-pront details{margin-top:6px}
#home-pront summary{font-size:12px;font-weight:700;color:var(--primary);cursor:pointer;min-height:32px;display:flex;align-items:center}
#home-pront ul{margin:4px 0 0 18px;padding:0;font-size:12px;line-height:1.5;color:var(--text)}
#home-pront .pt-nota{font-size:12px;opacity:.8}
#adm-sumindo{padding:12px 14px;margin-top:12px}
#adm-sumindo summary{cursor:pointer;display:flex;flex-wrap:wrap;align-items:center;gap:6px}
#adm-sumindo summary small{flex-basis:100%;font-size:12px;color:var(--text-dim)}
#adm-sumindo .adm-sm-n{min-width:22px;padding:1px 7px;border-radius:999px;background:var(--surface-2);font-size:12px;font-weight:800;text-align:center}
#adm-sumindo ul{list-style:none;margin:10px 0;padding:0}
#adm-sumindo li{padding:8px 0;border-top:1px solid var(--border);display:flex;flex-direction:column;gap:1px;font-size:13px}
#adm-sumindo li span{font-size:12px;color:var(--text-dim);word-break:break-all}
#adm-sumindo li em{font-style:normal;font-size:12px;color:var(--text-mute)}
#meta-peso{margin-top:10px}
#meta-peso .mp-card{padding:12px;border-radius:16px;border:1px solid var(--border);background:var(--surface)}
#meta-peso .mp-l{display:flex;justify-content:space-between;gap:8px;font-size:13px}
#meta-peso .mp-l span{font-weight:800;color:var(--primary)}
#meta-peso .mp-bar{height:8px;border-radius:999px;background:var(--surface-2);margin:8px 0 6px;overflow:hidden}
#meta-peso .mp-bar i{display:block;height:100%;background:var(--cheio,var(--primary));border-radius:inherit}
#meta-peso .mp-st,#meta-peso .mp-av{margin:4px 0 0;font-size:12px;line-height:1.45;color:var(--text-dim)}
#meta-peso .mp-av{color:var(--text)}
#meta-peso .mp-bt{display:flex;gap:6px;margin-top:6px}
#meta-peso .mp-bt .btn{padding:7px 12px;font-size:12px}
.mp-lab{display:block;margin-top:10px;font-size:12px;color:var(--text-dim)}
.mp-lab input{width:100%;margin-top:4px}
`; document.head.appendChild(s); })();
Object.assign(window, { mtProntidaoLimpa, mtInicioPadraoOcultos, mtProntidao, mtProntidaoHTML, mtProntidaoHome, mtAdmSumindo, mtAdmSumindoCopia, mtMetaPesoStatus, mtMetaPesoEditar, mtMetaPesoSalvar, mtMetaPesoRemover, MT_INICIO_PADRAO_OCULTOS });
