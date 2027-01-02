// =====================================================================
// RC 36.11 — RESUMO INTELIGENTE DA SEMANA (Meta Assistente local)
// Substitui a folha "Resumo da semana" (mt353ResumoSemana) por um resumo curto feito pela
// inteligência central (MTIntel): atividades por modalidade, evolução de cada uma com o seu
// critério, sono (com a cobertura real), pontos positivos, pontos de atenção e UMA recomendação.
// Funciona sem internet e sem chave. Com IA conectada, "Analisar com a IA" manda a pergunta só
// quando o aluno toca (nada é enviado sozinho). O resumo antigo (fechamento e progressão, com as
// ações de aceitar progressão) continua acessível dentro de "Fechamento e progressão".
// No domingo e na segunda, "Para você" mostra um atalho discreto para o resumo (some depois de aberto).
// =====================================================================
(function(){
  if(typeof window === 'undefined') return;
  const $id = id => document.getElementById(id);
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c])));
  const NOME = { musculacao:'Musculação', corrida:'Corrida', caminhada:'Caminhada', ciclismo:'Ciclismo' };
  const TEND = { subindo:'subindo', melhorando:'melhorando', estavel:'estável', piorando:'caindo', caindo:'caindo', 'poucos-dados':'poucos dados para comparar' };
  function semanaChave(){ const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.toISOString().slice(0, 10); }

  function linhaCardio(mod, c){
    if(!c || !c.temDados) return '';
    const u = c.ultimas4Semanas;
    const crit = mod === 'ciclismo' ? 'velocidade média ' + String(u.media).replace('.', ',') : 'ritmo médio ' + u.media;
    return `<li><b>${NOME[mod]}</b><span>${c.estaSemana.atividades} na semana · ${String(c.estaSemana.km).replace('.', ',')} km · ${crit || 'sem distância registrada'}${c.tendencia ? ' · ' + TEND[c.tendencia] + (c.variacaoPct != null && c.tendencia !== 'estavel' ? ' (' + (c.variacaoPct > 0 ? '+' : '') + String(c.variacaoPct).replace('.', ',') + '%)' : '') : ''}</span></li>`;
  }
  function html(I){
    const S = I.semana, M = I.musculacao, So = I.sono;
    const mods = Object.entries(S.atividades).filter(([k, v]) => v || (I[k] && I[k].temDados) || (k === 'musculacao' && M.temDados));
    const ant = S.totalSemanaAnterior;
    const evol = [];
    if(M.temDados) evol.push(`<li><b>Musculação</b><span>${S.atividades.musculacao} ${S.atividades.musculacao === 1 ? 'treino' : 'treinos'} · ${M.subindo.length} ${M.subindo.length === 1 ? 'exercício' : 'exercícios'} subindo${M.estagnados.length ? ', ' + M.estagnados.length + ' sem evoluir há 3+ semanas' : ''}${M.ultimas4Semanas.esforcoMedio ? ' · esforço médio ' + String(M.ultimas4Semanas.esforcoMedio).replace('.', ',') + '/10 (4 semanas)' : ''}</span></li>`);
    ['corrida', 'caminhada', 'ciclismo'].forEach(m => evol.push(linhaCardio(m, I[m])));
    const sono = So.temDados
      ? `${So.registros.ultimos7dias} registro(s) nos últimos 7 dias${So.mediaUltimos7dias ? ', média ' + So.mediaUltimos7dias : ''}${typeof So.regularidadeHorarios === 'object' ? (So.regularidadeHorarios.irregular ? ' · horários variando bastante' : ' · horários regulares') : ''}`
      : 'Sem registros de sono: o resumo usa os treinos.';
    const metas = (I.metasSemanais || []).map(m => `<li><b>Meta de ${m.modalidade}</b><span>${m.alvoMinutos ? m.feitoMinutos + ' de ' + m.alvoMinutos + ' min' : ''}${m.alvoMinutos && m.alvoVezes ? ' · ' : ''}${m.alvoVezes ? m.feitoVezes + ' de ' + m.alvoVezes + ' vezes' : ''}</span></li>`).join('');
    const ia = typeof window.mt367IaPronta === 'function' && window.mt367IaPronta();
    let antigo = '';
    try{ if(typeof mt352ResumoTreinadorHtml === 'function') antigo = mt352ResumoTreinadorHtml() || ''; }catch(e){ antigo = ''; }
    return `<div class="mt311-sem">
      <h3>Sua semana</h3><p class="mt311-sem-sub">Últimos 7 dias · Meta Assistente local, só com o que você registrou</p>
      <div class="mt311-sem-num"><b>${S.totalAtividades}</b><span>${S.totalAtividades === 1 ? 'atividade' : 'atividades'}${ant || S.totalAtividades ? ' · semana anterior: ' + ant : ''}</span></div>
      ${mods.length ? `<div class="mt311-sem-mods">${mods.map(([k, v]) => `<span>${NOME[k]} <b>${v}</b></span>`).join('')}</div>` : ''}
      ${evol.filter(Boolean).length ? `<div class="mt311-sem-sec">Evolução</div><ul class="mt311-sem-l">${evol.join('')}</ul>` : ''}
      <div class="mt311-sem-sec">Sono</div><p class="mt311-sem-t">${esc(sono)}</p>
      ${metas ? `<div class="mt311-sem-sec">Metas da semana</div><ul class="mt311-sem-l">${metas}</ul>` : ''}
      ${S.pontosPositivos.length ? `<div class="mt311-sem-sec">Pontos positivos</div><ul class="mt311-sem-p">${S.pontosPositivos.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${S.pontosDeAtencao.length ? `<div class="mt311-sem-sec">Merece atenção</div><ul class="mt311-sem-a">${S.pontosDeAtencao.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      <div class="mt311-sem-rec"><small>Para a próxima semana</small><b>${esc(S.recomendacao)}</b></div>
      ${ia ? `<button type="button" class="btn btn-primary btn-block" onclick="mt3611AnalisarSemana()">Analisar com a IA</button><small class="mt311-sem-nota">A pergunta só é enviada quando você toca. Precisa de internet.</small>` : ''}
      ${antigo ? `<details class="mt311-sem-ant"><summary>Fechamento e progressão</summary><div>${antigo}</div></details>` : ''}
      <div class="mt311-sem-mais"><button type="button" class="btn btn-ghost" onclick="mt353CargaSemana()">Carga da semana</button><button type="button" class="btn btn-ghost" onclick="mt353Porque()">Prontidão de hoje</button></div>
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:10px" onclick="closeModal()">Fechar</button></div>`;
  }
  window.mt3611ResumoSemana = function(){
    const mi = $id('modal-inner'), mb = $id('modal-back'); if(!mi || !mb) return;
    const I = window.mtIntel && window.mtIntel(true);
    if(!I){ mi.innerHTML = '<div class="mt311-sem"><h3>Sua semana</h3><p>Não foi possível montar o resumo agora.</p><button type="button" class="btn btn-ghost btn-block" onclick="closeModal()">Fechar</button></div>'; mb.classList.add('on'); return; }
    // nome do exercício no lugar do código ("supino-reto-com-barra")
    const nomes = t => String(t).replace(/(^|[\s>])([a-z0-9]+(?:-[a-z0-9]+)+)(?=[\s,.:;<]|$)/g, (m, e, id) => { try{ const n = nomeDoEx(id); return n && n !== id ? e + esc(n) : m; }catch(x){ return m; } });
    mi.innerHTML = html(I).split(/(<[^>]*>)/).map((x, i) => i % 2 ? x : nomes(x)).join(''); mi.dataset.tela = 'mt311-semana'; mb.classList.add('on');
    try{ state.resumoSemVisto = semanaChave(); if(typeof saveData === 'function') saveData(); }catch(e){}
  };
  window.mt353ResumoSemana = window.mt3611ResumoSemana;   // o atalho "Resumo da semana" passa a abrir o novo resumo
  window.mt3611AnalisarSemana = function(){
    try{ closeModal(); }catch(e){}
    window.mt3611PerguntarIA('Como foi minha semana? Use o resumo da semana, aponte o que melhorou, o que merece atenção e o que fazer na próxima.');
  };
  // abre a conversa já com a pergunta enviada (só quando o aluno pediu)
  window.mt3611PerguntarIA = function(pergunta){
    if(typeof window.mt367IaPronta !== 'function' || !window.mt367IaPronta()){ try{ toast('Conecte a sua IA em Configurações › Inteligência Artificial.', 3200); }catch(e){} return; }
    try{ window.mt36Central('ia'); }catch(e){ return; }
    setTimeout(() => { try{ if(typeof window.mt367Nova === 'function') window.mt367Nova(); const i = $id('mt367-entrada'); if(i){ i.value = pergunta; if(typeof window.mt367Enviar === 'function') window.mt367Enviar(); } }catch(e){} }, 60);
  };
  // perguntar à IA sobre UMA atividade específica (detalhe de atividade importada)
  window.mt3611PerguntarAtividade = function(mk, idx){
    const x = (((state.modules[mk] || {}).history) || [])[idx]; if(!x) return;
    const tipo = x.activity === 'bike' || x.activity === 'ciclismo' ? 'pedal' : x.activity === 'caminhada' ? 'caminhada' : x.activity === 'forca' || mk === 'lift' ? 'treino' : 'corrida';
    const d = new Date(+x.at), data = String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
    const km = x.distance ? ', ' + String(Math.round(x.distance * 100) / 100).replace('.', ',') + ' km' : '';
    window.mt3611PerguntarIA('Como foi minha ' + tipo + ' de ' + data + ' (' + Math.round(+x.duration || 0) + ' min' + km + ')? Compare com as anteriores da mesma modalidade.');
  };
  if(typeof window.openAtividade === 'function' && !window.openAtividade.__mt311){
    const _abre = window.openAtividade;
    window.openAtividade = async function(mk, idx){
      const r = await _abre.apply(this, arguments);
      try{
        const box = $id('integ-det');
        if(box && !box.querySelector('.mt311-perg') && typeof window.mt367IaPronta === 'function' && window.mt367IaPronta()){
          const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-ghost btn-block mt311-perg'; b.style.marginTop = '12px';
          b.textContent = 'Perguntar à IA sobre esta atividade'; b.onclick = () => window.mt3611PerguntarAtividade(mk, idx);
          const h = box.querySelector('.ip-cards'); if(h && h.parentNode) h.parentNode.insertBefore(b, h.nextSibling); else box.appendChild(b);
        }
      }catch(e){}
      return r;
    };
    window.openAtividade.__mt311 = true;
  }
  // atalho discreto em "Para você" no domingo e na segunda (até abrir)
  if(typeof window.mt36ParaVoceHtml === 'function' && !window.mt36ParaVoceHtml.__mt311){
    const orig = window.mt36ParaVoceHtml;
    window.mt36ParaVoceHtml = function(foco){
      let h = orig.apply(this, arguments);
      try{
        const d = new Date().getDay();
        if((d === 0 || d === 1) && state.resumoSemVisto !== semanaChave()){
          const I = window.mtIntel && window.mtIntel();
          if(I && (I.semana.totalAtividades || I.semana.totalSemanaAnterior)){
            const box = `<button type="button" class="mt311-sem-atalho" onclick="mt3611ResumoSemana()"><b>Resumo da semana pronto</b><span>${I.semana.totalAtividades} ${I.semana.totalAtividades === 1 ? 'atividade' : 'atividades'} · ${esc(I.semana.recomendacao)}</span></button>`;
            h = h.replace('<div class="mt36-assist">', '<div class="mt36-assist">' + box);
          }
        }
      }catch(e){}
      return h;
    };
    window.mt36ParaVoceHtml.__mt311 = true;
  }
  if(!$id('mt311-css')){
    const st = document.createElement('style'); st.id = 'mt311-css';
    st.textContent = `.mt311-sem h3{margin:0}.mt311-sem-sub{font-size:12px;color:var(--text-mute);margin:2px 0 12px}
.mt311-sem-num{display:flex;align-items:baseline;gap:8px}.mt311-sem-num b{font-size:28px;color:var(--text-strong)}.mt311-sem-num span{font-size:13px;color:var(--text-dim)}
.mt311-sem-mods{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 4px}.mt311-sem-mods span{font-size:12px;padding:5px 10px;border-radius:999px;border:1px solid var(--border);color:var(--text-dim)}.mt311-sem-mods b{color:var(--text-strong);margin-left:2px}
.mt311-sem-sec{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-mute);font-weight:800;margin:14px 0 6px}
.mt311-sem-l{list-style:none;margin:0;padding:0}.mt311-sem-l li{display:flex;flex-direction:column;padding:7px 0;border-bottom:1px solid var(--border)}.mt311-sem-l li:last-child{border-bottom:0}
.mt311-sem-l b{font-size:13px;color:var(--text-strong)}.mt311-sem-l span{font-size:12px;color:var(--text-dim)}
.mt311-sem-t{font-size:13px;color:var(--text-dim);margin:0}
.mt311-sem-p,.mt311-sem-a{margin:0;padding-left:18px;font-size:13px;color:var(--text)}.mt311-sem-p li,.mt311-sem-a li{margin:3px 0}
.mt311-sem-a li::marker{color:var(--warning,#e0a63a)}.mt311-sem-p li::marker{color:var(--success,#3fb27f)}
.mt311-sem-rec{margin:14px 0 12px;padding:10px 12px;border-radius:12px;background:var(--surface-2);border-left:3px solid var(--primary)}.mt311-sem-rec small{display:block;font-size:12px;color:var(--text-mute)}.mt311-sem-rec b{font-size:14px;color:var(--text-strong)}
.mt311-sem-nota{display:block;text-align:center;font-size:12px;color:var(--text-mute);margin-top:6px}
.mt311-sem-ant{margin-top:12px;font-size:13px}.mt311-sem-ant summary{cursor:pointer;color:var(--text-dim);font-weight:700}
.mt311-sem-atalho{display:flex;flex-direction:column;align-items:flex-start;width:100%;text-align:left;margin:0 0 10px;padding:10px 12px;border-radius:12px;border:1px solid var(--border);background:var(--surface);cursor:pointer}
.mt311-sem-atalho b{font-size:13px;color:var(--text-strong)}.mt311-sem-atalho span{font-size:12px;color:var(--text-dim)}`;
    document.head.appendChild(st);
  }
})();
