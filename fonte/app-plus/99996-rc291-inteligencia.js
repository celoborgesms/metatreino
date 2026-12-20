// ============================================================================================
// RC 29.1 — Inteligência: coerência da progressão, prontidão e respostas do Meta Assistente.
// Auditoria com 13 alunos simulados (testes/rc291-auditoria.py) mostrou, no código real da RC 29:
//  P1. "Posso aumentar a carga?" respondia sempre a mesma regra de livro, sem olhar os registros — inclusive para
//      quem estava exausto, estagnado, em retomada ou com prontidão baixa (contradizia a janela de registro).
//  P2. Semana de DELOAD do ciclo (a cada 4ª semana): o cartão do treino dizia "reduza ~40%", mas a dica do
//      registro dizia "suba para 44,5 kg" e a prontidão dizia "Boa — dia para progredir".
//  P3. Esforço 9–10 repetido: bastava a última sessão ter esforço 8 para a dica voltar a mandar subir, mesmo com
//      9 e 10 nas duas anteriores. A prontidão só olhava as 2 últimas atividades de QUALQUER modalidade (uma
//      corrida leve no meio "apagava" duas musculações no limite).
//  P4. "Estou cansado" dizia "hoje já é seu dia de descanso" olhando só a modalidade ativa — com uma corrida
//      intervalada no plano de hoje.
//  P5. Pausa curta (7 dias) era tratada como retomada longa: 70% das cargas e uma série a menos. A força cai pouco
//      em 1–2 semanas; agora o percentual depende do tamanho da pausa (90% / 80% / regra de antes a partir de 3 sem.).
//  P6. "Como estou indo?" não falava de evolução: só treinos, km e recuperação.
//  P7. Prontidão sem dizer quando há poucos registros.
// Tudo continua sendo regra explícita sobre os registros (não há IA externa nem aprendizado automático): o
// "aprender" é a dica olhar o esforço registrado das últimas sessões do MESMO exercício.
// Nada muda no plano sozinho: toda mudança continua pedindo confirmação.
// ============================================================================================
const RC291_DIA = 86400000;
function _rc291Deload(){ try{ const c = cicloAtual(); return !!(c && c.nome === 'Deload'); }catch(e){ return false; } }
// esforço registrado (fato) da sessão em que o exercício foi feito
function _rc291RpeSessao(exId, t){
  try{
    const d = mtDia0(t); const H = (state.modules.lift && state.modules.lift.history) || [];
    const s = H.filter(x=>mtDia0(x.at) === d && (!(x.exercisesDone||[]).length || (x.exercisesDone||[]).some(e=>e.id === exId))).slice(-1)[0];
    const r = s && +s.rpe; return r >= 1 && r <= 10 ? r : null;
  }catch(e){ return null; }
}
function rc291EsforcoEx(exId){
  const L = _pgSessoes(exId).slice(-3);
  const rpes = L.map(p=>_rc291RpeSessao(exId, p.date)).filter(v=>v != null);
  return { rpes, altos: rpes.filter(v=>v >= 9).length, n: L.length };
}
const _rc291Kg = n=>String(Math.round(n * 10) / 10).replace('.', ',');

// ---------- P2 + P3: a última palavra da dica do registro ----------
(function(){
  const _h = window.smartProgressionHint; if(typeof _h !== 'function') return;
  window.smartProgressionHint = function(exId){
    const h = _h.apply(this, arguments);
    try{
      if(!h || h.cls !== 'card-ok' || ehCali(exId)) return h;
      const L = _pgSessoes(exId); const ult = L[L.length-1]; const kg = ult ? _pgTopo(ult).kg : 0;
      if(_rc291Deload()){
        return { cls:'card-info', deload:true, txt:`😌 Semana leve do seu ciclo (deload): hoje não suba. ${kg ? `Use ${_rc291Kg(kg)}kg ou um pouco menos` : 'Faça as repetições de sempre'} e, se quiser, uma série a menos. Você está pronto para subir — a subida fica para a próxima semana.` };
      }
      const E = rc291EsforcoEx(exId);
      if(E.altos >= 2){
        return { cls:'card-info', esforco:true, txt:`⚖️ Você fechou a faixa, mas o esforço ficou em 9–10 em ${E.altos} das ${E.rpes.length} últimas sessões deste exercício (${E.rpes.join(', ')}/10). Hoje mantenha ${kg ? _rc291Kg(kg) + 'kg' : 'o mesmo'} e suba quando fechar a faixa com esforço 8 ou menos.` };
      }
    }catch(e){}
    return h;
  };
})();

// ---------- P2 + P3 + P7: prontidão ----------
(function(){
  const _p = window.mtProntidao; if(typeof _p !== 'function') return;
  window.mtProntidao = function(){
    const R = _p.apply(this, arguments);
    try{
      if(R.dentro) return R;
      const rank = { boa:0, manter:1, leve:2 };
      const sobe = (nv, motivo)=>{ if(rank[nv] > rank[R.nivel]) R.nivel = nv; R.motivos.unshift(motivo); R.mudou = true; };
      // musculação: as 2 últimas sessões (em 10 dias) com esforço registrado 9–10
      const L = (((state.modules.lift||{}).history)||[]).filter(x=>x.at >= Date.now() - 10*RC291_DIA && +x.rpe).sort((a,b)=>b.at - a.at).slice(0,2);
      if(L.length === 2 && L.every(x=>+x.rpe >= 9) && !R.motivos.some(m=>/^esforço: as 2 últimas/.test(m))) sobe('manter', `esforço: as 2 últimas musculações foram ${L[1].rpe} e ${L[0].rpe}/10`);
      const th = typeof _maTreinoHoje === 'function' ? _maTreinoHoje() : null;
      if(_rc291Deload() && th && th.mod === 'lift') sobe('manter', 'semana leve do ciclo (deload) — a cada 4 semanas o plano alivia para consolidar');
      if(R.mudou){
        R.motivos = R.motivos.filter(m=>!/dentro do normal|o alerta é a partir|nenhum aviso de recuperação/.test(m));
        if(R.nivel === 'manter'){ R.titulo = _rc291Deload() && th && th.mod === 'lift' ? 'Manter cargas — semana leve' : 'Manter cargas'; R.txt = 'Faça o treino normal, sem tentar subir carga hoje.'; }
      }
      let M = null; try{ M = mtMotor(); }catch(e){}
      if(M && M.dados && M.dados.pouco) R.motivos.push('poucos registros nos últimos 14 dias: a leitura fica mais precisa com 2–3 semanas de treinos');
    }catch(e){ console.log('prontidão (rc29.1):', e); }
    return R;
  };
})();

// ---------- P5: retomada proporcional ao tamanho da pausa ----------
(function(){
  const _e = window.estadoTreino; if(typeof _e !== 'function') return;
  window.estadoTreino = function(){
    const E = _e.apply(this, arguments);
    try{
      if(E && E.rc36) return E;   // RC 36: a regra única (MT36.pausaInfo) já aplica estes números
      if(!E || E.tipo !== 'retomada' || !(E.pausa < 21)) return E;
      // 7–13 dias: ~90% e séries normais; 14–20 dias: ~80% e, na 1ª semana, uma série a menos
      const base = E.pausa < 14 ? 90 : 80;
      return Object.assign({}, E, { pctBase: base, pct: E.semana === 1 ? base : Math.min(95, base + 10), menosSeries: E.pausa >= 14 && E.semana === 1, rc291:true });
    }catch(e){ return E; }
  };
})();

(function(){
  const _t = window.textoRetomada; if(typeof _t !== 'function') return;
  window.textoRetomada = function(est){
    if(!est || !est.rc291) return _t.apply(this, arguments);
    if(est.pausa < 14) return `Pausa de ${est.pausa} dias: ${est.semana === 1 ? 'nesta semana' : 'nesta 2ª semana'} use cerca de <b>${est.pct}%</b> das cargas de antes, com o número normal de séries, e não suba a carga ainda. Em 1–2 semanas a força quase não cai — o cuidado é com a articulação e o fôlego.`;
    return _t.apply(this, arguments);
  };
})();

// ---------- P4: cansaço olha o plano de hoje das duas modalidades ----------
(function(){
  const _t = window.maTired; if(typeof _t !== 'function') return;
  window.maTired = function(){
    const ativo = state.active; let r;
    try{
      const di = getDayIdx(); const tem = m=>{ const mod = state.modules[m]; return !!(mod && mod.plan && (mod.plan.workouts||[]).some(w=>w.dayIdx === di)); };
      const outra = ativo === 'lift' ? 'run' : 'lift';
      if(!tem(ativo) && tem(outra)) state.active = outra;   // só para a checagem de "dia de descanso"
      r = _t.apply(this, arguments);
    } finally { state.active = ativo; }
    return r;
  };
})();

// ---------- P1: "posso aumentar a carga?" com os registros ----------
const _RC291_SIT = { subir:'pronto para subir', manter:'manter', aliviar:'segurar hoje', rever:'parado há semanas', novo:'primeira vez' };
function _rc291Curto(h){ return String((h && h.txt) || '').replace(/<button[\s\S]*?<\/button>/g, '').replace(/<[^>]+>/g, '').replace(/^\s*\S+\s/, '').trim(); }
function rc291RespostaCarga(){
  try{
    if(!state.modules.lift || !state.modules.lift.plan) return `Sem plano de musculação ainda, então não tenho cargas suas para avaliar. A regra que eu uso: quando você fecha <b>todas as séries no topo da faixa</b> com boa técnica (2 sessões seguidas, ou 1 com esforço até 7/10), a carga sobe um degrau pequeno.`;
    const E = estadoTreino();
    if(E.tipo === 'retomada') return `🔁 <b>Agora não.</b> Você está em retomada (pausa de ${E.pausa} dias): ${E.semana === 1 ? 'nesta semana' : 'nesta 2ª semana'} a regra é cerca de <b>${E.pct}%</b> das cargas de antes${E.menosSeries ? ' e uma série a menos' : ''}, sem subir. Depois disso a progressão volta com base no que você fizer agora.`;
    const R = mtProgResumo(); const P = mtProntidao();
    const comDados = R.lista.filter(x=>x.k !== 'novo');
    if(!comDados.length) return `Ainda não tenho uma sessão anterior de nenhum exercício do seu plano para comparar. Faça os treinos desta semana registrando carga e repetições: a partir da 2ª vez de cada exercício eu digo se é hora de subir, manter ou segurar — exercício por exercício.`;
    const grupo = k=>R.lista.filter(x=>x.k === k);
    const nome = x=>mtEsc(x.name || nomeDoEx(x.id));
    const L = [];
    const hojeNao = P.nivel !== 'boa' && P.tem;
    if(_rc291Deload()) L.push(`😌 <b>Esta é a semana leve do seu ciclo (deload).</b> Nesta semana ninguém sobe carga: mantenha ou reduza e, se quiser, tire uma série. A subida volta na próxima semana.`);
    else if(hojeNao) L.push(`🔋 <b>Hoje não é dia de subir carga</b> — prontidão “${MT_PRONT[P.nivel].rot.toLowerCase()}”${P.motivos[0] ? ` (${mtEsc(P.motivos[0])})` : ''}. O que está pronto fica para o próximo treino.`);
    const sub = grupo('subir');
    if(sub.length) L.push(`📈 <b>Prontos para subir (${sub.length}):</b><br>` + sub.slice(0, 4).map(x=>`• ${nome(x)} — última: ${mtEsc(x.ult.txt)}. ${mtEsc(_rc291Curto(x.h))}`).join('<br>') + (sub.length > 4 ? `<br>• e mais ${sub.length - 4}` : ''));
    const seg = grupo('aliviar');
    if(seg.length){
      const motivo = x=>{ const t = String((x.h && x.h.txt) || ''); return /exaust/i.test(t) ? 'o último treino terminou em exaustão' : /esforço ficou em 9–10/.test(t) ? 'esforço 9–10 repetido' : /deload|semana leve/i.test(t) ? 'semana leve' : /prontidão/.test(t) ? 'prontidão de hoje' : /limite|−10%/.test(t) ? 'duas sessões no limite' : 'cautela'; };
      const porM = {}; seg.forEach(x=>{ (porM[motivo(x)] = porM[motivo(x)] || []).push(x); });
      L.push(`⚖️ <b>Segurar hoje (${seg.length}):</b> mantenha a carga da última vez (ou um pouco menos) e capriche na execução.<br>` + Object.keys(porM).map(m=>`• ${m}: ` + porM[m].slice(0, 4).map(x=>`${nome(x)} (${mtEsc(x.ult.txt)})`).join(', ') + (porM[m].length > 4 ? ` e mais ${porM[m].length - 4}` : '')).join('<br>'));
    }
    const rev = grupo('rever');
    if(rev.length) L.push(`🔁 <b>Parados há semanas (${rev.length}):</b> ` + rev.slice(0, 3).map(nome).join(', ') + `. Subir carga aqui não resolve: vale aliviar ~10% e reconstruir, ou trocar por uma variação por 4–6 semanas (o app explica na janela de registro).`);
    const man = grupo('manter');
    if(man.length) L.push(`🎯 <b>Manter e buscar +1 repetição (${man.length}):</b> ` + man.slice(0, 5).map(nome).join(', ') + (man.length > 5 ? '…' : '') + '.');
    L.push(`<span style="font-size:12px;opacity:.85">Como eu decido: a carga sobe quando você fecha o topo da faixa em todas as séries (2 sessões seguidas, ou 1 com esforço até 7/10) — e não sobe com esforço 9–10 repetido, prontidão baixa, retomada ou semana leve. É a mesma regra da janela de registro.</span>`);
    L.push(`<button class="btn btn-primary" style="padding:9px 16px;font-size:13px" onclick="closeModal(); setTimeout(openProgressaoCargas, 150)">Ver exercício por exercício</button>`);
    return L.join('<br><br>');
  }catch(e){ console.log('carga (assistente):', e); return null; }
}
(function(){
  const _orig = MA_ANSWERS.aumentar_carga;
  MA_ANSWERS.aumentar_carga = function(){ const r = rc291RespostaCarga(); return r || (_orig ? _orig.apply(this, arguments) : ''); };
})();

// ---------- P6: visão geral com evolução ----------
(function(){
  const _v = window.mtVisaoGeralHTML; if(typeof _v !== 'function') return;
  const nova = function(){
    let t = _v.apply(this, arguments);
    try{
      const L = [];
      if(state.modules.lift && state.modules.lift.plan){
        const R = mtProgResumo(); const n = R.lista.filter(x=>x.k !== 'novo').length;
        if(n){
          const p = [];
          if(R.subir) p.push(`${R.subir} pronto${R.subir > 1 ? 's' : ''} para subir carga`);
          if(R.manter) p.push(`${R.manter} em progressão de repetições`);
          if(R.aliviar) p.push(`${R.aliviar} para segurar hoje`);
          if(R.rever) p.push(`${R.rever} parado${R.rever > 1 ? 's' : ''} há 3+ semanas (${R.lista.filter(x=>x.k === 'rever').slice(0, 2).map(x=>mtEsc(x.name || nomeDoEx(x.id))).join(', ')})`);
          L.push(`<b>Evolução da musculação</b> · ${p.join('; ') || 'sem mudança'} <span style="font-size:11.5px;opacity:.75">(${n} exercício${n > 1 ? 's' : ''} com histórico)</span>`);
        }
      }
      try{ const C = mtMotorCorrida(); if(C.ritmo) L.push(`<b>Ritmo da corrida</b> · ${C.ritmo.melhorou ? `melhorou ${C.ritmo.seg} s/km` : C.ritmo.piorou ? `ficou ${-C.ritmo.seg} s/km mais lento` : 'estável'} nas corridas de ${C.ritmo.faixa} <span style="font-size:11.5px;opacity:.75">(últimas ${C.ritmo.nU} × ${C.ritmo.nA} anteriores)</span>`); }catch(e){}
      if(L.length) t = t.replace(/<br><br><span style="font-size:12px;opacity:\.8">Só uso/, '<br>' + L.join('<br>') + '<br><br><span style="font-size:12px;opacity:.8">Só uso');
    }catch(e){}
    return t;
  };
  window.mtVisaoGeralHTML = nova;
  try{ MA_ANSWERS.visao = nova; }catch(e){}
})();

// números de corrida no padrão brasileiro nas respostas sobre corrida (antes "6.2km" e "62km")
function rc291NumBR(t){ return typeof t === 'string' ? t.replace(/(\d)\.(\d+)(\s?)km\b/g, '$1,$2 km').replace(/(\d)km\b/g, '$1 km') : t; }
(function(){
  ['corrida', '_correndobem'].forEach(k=>{
    [typeof MA_ANSWERS !== 'undefined' ? MA_ANSWERS : null, typeof MA_SOCIAL !== 'undefined' ? MA_SOCIAL : null].forEach(O=>{
      if(O && typeof O[k] === 'function'){ const f = O[k]; O[k] = function(){ return rc291NumBR(f.apply(this, arguments)); }; }
    });
  });
})();

Object.assign(window, { rc291RespostaCarga, rc291EsforcoEx });
