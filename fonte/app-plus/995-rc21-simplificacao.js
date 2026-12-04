// =====================================================================
// 995. RC 21 — menos coisa na tela, registro mais rápido
// ---------------------------------------------------------------------
// 1) PROGRESSO ENXUTO POR PADRÃO: quem nunca mexeu em "Personalizar progresso" deixa de ver "Metas" (os mesmos
//    anéis de semana/mês/sequência do Início) e "Distribuição das atividades" (rosca com 2 fatias). Aplicado uma vez por modalidade (marca rc21 na config);
//    "Tudo" em Personalizar progresso traz de volta. Nada é apagado.
// 2) "COPIAR A ÚLTIMA VEZ" NO REGISTRO: com o registro vazio e um registro anterior do exercício, um toque
//    preenche as séries com as cargas e repetições da última vez (a dica logo acima diz o que mudar hoje).
//    As séries preenchidas ficam marcadas como "a confirmar": só entram no histórico se você confirmar (✓) ou
//    editar a série. Salvar ou voltar sem mexer descarta o que foi só preenchido. Isométricos ficam de fora.
// 3) SUGESTÕES DO ASSISTENTE: eram 37 atalhos numa fila só. Agora aparecem os 9 mais úteis da modalidade ativa
//    + "O que mais posso perguntar?". Todas as outras perguntas continuam respondidas quando digitadas.
// =====================================================================

// ---------- 1. progresso enxuto ----------
function mtPerfPadraoOcultos(){ return ['metas', 'distribuicao']; }
if(typeof window.perfOcultos === 'function'){
  const _perfOcultosRC21 = window.perfOcultos;
  window.perfOcultos = function(){
    let r = _perfOcultosRC21.apply(this, arguments);
    try{
      const c = _pfCfg();
      if(_pfPremium()){
        if(!c.rc21){ c.rc21 = 1; if(Array.isArray(c.ocultos) && !c.ocultos.length && !c.ordem) c.ocultos = mtPerfPadraoOcultos(); r = _perfOcultosRC21.apply(this, arguments); }
      } else if(!c.basico){ r = [...new Set([...(r||[]), ...mtPerfPadraoOcultos()])]; }
    }catch(e){ console.log('progresso enxuto:', e); }
    return r;
  };
}

// ---------- 2. copiar a última vez ----------
function _slUltima(exId){
  const h0 = mtDia0();
  const L = (state.progress[exId]||[]).filter(p=>p.sets && p.sets.length && mtDia0(p.date) < h0);
  return L.length ? L[L.length - 1] : null;
}
function mtSlCopiaUltima(){
  try{
    if(!curLog || curLog.entry.sets.length) return;
    const u = _slUltima(curLog.exId); if(!u) return;
    curLog.entry.sets = u.sets.filter(s=>(+s.reps||0) > 0).map(s=>({ peso:+s.peso||0, reps:+s.reps||0, __pre:true }));
    curLog.feitas = curLog.entry.sets.map(()=>false);
    renderSetLogModal();
  }catch(e){ console.log('copiar a última vez:', e); }
}
mtGancho('renderSetLogModal', { depois(){
  try{
    if(!curLog) return; const mi = $('modal-inner'); if(!mi || mi.querySelector('#sl-copia')) return;
    const pre = curLog.entry.sets.filter(s=>s.__pre).length;
    if(pre){
      const n = document.createElement('p'); n.id = 'sl-copia'; n.className = 'sl-copia-nota';
      n.textContent = `${pre === 1 ? '1 série preenchida' : pre + ' séries preenchidas'} com a última vez: ajuste o que mudar e confirme cada uma (✓). Série não confirmada não é salva.`;
      const lista = mi.querySelector('.set-row'); if(lista) lista.before(n);
      return;
    }
    if(curLog.entry.sets.length || exUsaTempo(curLog.exId)) return;
    const u = _slUltima(curLog.exId); if(!u) return;
    const ok = u.sets.filter(s=>(+s.reps||0) > 0); if(!ok.length) return;
    const resumo = ok.map(s=>(+s.peso ? String(s.peso).replace('.', ',') + 'kg×' : '') + s.reps).join(', ');
    const b = document.createElement('button'); b.type = 'button'; b.id = 'sl-copia'; b.className = 'btn btn-outline btn-block sl-copia';
    b.innerHTML = `↺ Copiar a última vez <small>${mtEsc(resumo)}</small>`; b.onclick = mtSlCopiaUltima;
    const dica = mi.querySelector('.card.card-info, .card.card-ok, .card.card-warn');
    if(dica) dica.after(b);
  }catch(e){ console.log('registro (copiar):', e); }
}});
// confirmar ou editar a série tira a marca de "a confirmar"
['concluirSerie', 'updateSet'].forEach(nome=>mtGancho(nome, { antes(i){ try{ const s = curLog && curLog.entry.sets[i]; if(s && s.__pre) delete s.__pre; }catch(e){} } }));
// salvar ou voltar: o que só foi preenchido e não confirmado não vira registro
mtGancho('closeSetLog', { antes(){ try{ if(curLog && curLog.entry && Array.isArray(curLog.entry.sets)) curLog.entry.sets = curLog.entry.sets.filter(s=>!s.__pre); }catch(e){} } });

// ---------- 3. sugestões do assistente ----------
const MA_SUGS_LIFT = ['visao','treino_hoje','proximo','cargas','evolucao','analise_semana','recuperacao','trocar_ex','persona'];
const MA_SUGS_RUN = ['visao','run_hoje','run_avancar','run_meta','run_ritmos','prova','analise_semana','recuperacao','persona'];
if(typeof window.maSugsHTML === 'function'){
  const _maSugsRC21 = window.maSugsHTML;
  window.maSugsHTML = function(){
    const html = _maSugsRC21.apply(this, arguments);
    try{
      if(/maAsk\('_(yes|no)'\)/.test(html)) return html;   // pergunta pendente: só Sim/Não
      const bts = {}; const re = /<button\b[^>]*maAsk\('([^']+)'\)[^>]*>[\s\S]*?<\/button>/g; let m;
      while((m = re.exec(html))) bts[m[1]] = m[0];
      const pref = state.active === 'run' ? MA_SUGS_RUN : MA_SUGS_LIFT;
      const out = [];
      if(bts._normal) out.push(bts._normal);
      pref.forEach(k=>{ if(bts[k]) out.push(bts[k]); });
      if(bts._comandos) out.push(bts._comandos.replace(/❓ O que mais posso perguntar\?/, '❓ Mais perguntas'));
      return out.length >= 4 ? out.join('') : html;
    }catch(e){ return html; }
  };
}

(function(){ if(document.getElementById('rc21-simp-css')) return; const s = document.createElement('style'); s.id = 'rc21-simp-css';
s.textContent = `
.sl-copia{margin:0 0 12px;display:flex;flex-direction:column;align-items:center;gap:2px;min-height:48px}
.sl-copia small{font-size:11.5px;font-weight:600;color:var(--text-dim)}
.sl-copia-nota{margin:0 0 8px;font-size:12px;line-height:1.4;color:var(--text-dim)}
`; document.head.appendChild(s); })();
Object.assign(window, { mtPerfPadraoOcultos, mtSlCopiaUltima, MA_SUGS_LIFT, MA_SUGS_RUN });
