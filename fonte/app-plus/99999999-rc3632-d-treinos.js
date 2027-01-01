// =====================================================================
// RC 36.32 — AJUSTE FINAL DO PLANO DE MUSCULAÇÃO (depois do gerador e das camadas antigas).
// Não é outro gerador: recebe o plano pronto e corrige só o que não serve para aquela pessoa. Teste: testes/rc3632-treinos.test.js
//  1. exercício marcado como avançado não vai para quem não é avançado (Nordic Curl, Hollow Hold, Flexão Arqueiro…);
//  2. iniciante na academia faz puxada na polia, não barra fixa;
//  3. na academia, mesa e cadeira flexora entram no rodízio do posterior (antes nunca eram escolhidas); a extensora reveza com o afundo;
//  4. peito não passa muito de costas na semana (a menos que a pessoa tenha pedido prioridade em peito): as séries mudam de
//     lugar, sem aumentar o tempo de treino;
//  5. prioridade pedida sempre aparece: ocupa o lugar de um exercício acessório.
// O plano desta semana não muda; vale quando o app monta a próxima semana ou um plano novo.
// =====================================================================
const MT32P = (function(){
  const FACIL = {   // trocas por equipamento, em ordem de preferência
    'Nordic Curl': { academia:['Mesa Flexora', 'Cadeira Flexora Sentada'], halteres:['Stiff com Halteres', 'Stiff Unilateral (peso corporal)', 'Ponte com uma perna'], casa:['Stiff Unilateral (peso corporal)', 'Ponte com uma perna', 'Ponte de Glúteo'] },
    'Hollow Hold': { todos:['Prancha (Plank)', 'Prancha Lateral'] },
    'Flexão Arqueiro': { todos:['Flexão Diamante', 'Flexão de Braço', 'Flexão com Mãos Elevadas', 'Flexão Inclinada (pés elevados)', 'Flexão Fechada (diamante)'] },
    'Flexão Pike Elevada': { casa:['Pike Push-up', 'Elevação Lateral com Garrafas', 'Elevação Frontal com Garrafas'], todos:['Pike Push-up', 'Elevação Lateral com Halteres', 'Elevação Posterior Curvado'] }
  };
  const BARRA = ['Barra Fixa', 'Barra Fixa Pegada Neutra', 'Chin-up (barra pegada supinada)'], PUXADA = ['Puxada Aberta (Pulldown)', 'Puxada Frontal no Pulley', 'Puxada com Triângulo'];
  const FLEXORA = ['Cadeira Flexora Sentada', 'Mesa Flexora'], ACESSORIO = ['Trapézio', 'Core', 'Panturrilha', 'Tríceps', 'Bíceps', 'Ombro'];
  // o = { banco:EX_BANK, slug, semana:número da semana, pode:(item)=>bool }
  function ajusta(plano, setup, o){
    if(!plano || !Array.isArray(plano.workouts) || !setup) return plano;
    const eq = setup.equip || 'academia', nivel = setup.level || 'iniciante', av = nivel === 'avancado', W = plano.workouts.filter(w => w && Array.isArray(w.exercises)), par = (o.semana || 0) % 2 === 0;
    const acha = nome => { for(const c of o.banco) for(const i of c.items || []) if(i.name === nome) return { i, g:c.name }; return null; };
    const pode = i => o.pode ? o.pode(i) : (i.equip || []).includes(eq) || (eq !== 'casa' && eq !== 'academia' && (i.equip || []).includes('casa'));
    const avancado = nome => { const a = acha(nome); return !!(a && /avan[cç]ado/i.test(a.i.sub || '')); };
    const tem = (w, nome) => w.exercises.some(e => e.name === nome);
    const poe = (w, k, nome) => { const a = acha(nome), e = w.exercises[k]; w.exercises[k] = Object.assign({}, e, { id:o.slug(nome), name:nome, sub:a.i.sub, part:a.g, equip:(a.i.equip || []).slice() }); };
    // de preferência, um exercício que não esteja em outro dia da semana
    const troca = (w, k, lista) => { const serve = x => { const a = acha(x); return a && !tem(w, x) && pode(a.i); }, n = lista.find(x => serve(x) && !W.some(z => tem(z, x))) || lista.find(serve); if(n) poe(w, k, n); return !!n; };
    W.forEach(w => { if(!w || !Array.isArray(w.exercises)) return;
      w.exercises.forEach((e, k) => {
        const F = FACIL[e.name];
        if(F && (!av && avancado(e.name))){ let L = F[eq] || F.todos || F[eq === 'custom' ? 'academia' : 'halteres'] || []; if(e.name === 'Nordic Curl' && !par) L = L.slice(0, 2).reverse().concat(L.slice(2)); troca(w, k, L); }
        else if(e.name === 'Nordic Curl' && av && eq === 'academia' && !par) troca(w, k, ['Mesa Flexora']);
        else if(nivel === 'iniciante' && eq !== 'casa' && BARRA.includes(e.name)) troca(w, k, PUXADA);
        else if(nivel === 'iniciante' && eq === 'academia' && par && e.name === 'Stiff com Halteres') troca(w, k, FLEXORA);
        else if(eq === 'academia' && e.name === 'Afundo com Halteres' && (o.semana || 0) % 3 === 1) troca(w, k, ['Cadeira Extensora']);
      });
    });
    const pri = Array.isArray(setup.prioridades) ? setup.prioridades : [], todos = () => W.flatMap(w => w.exercises || []), series = g => todos().filter(e => e.part === g).reduce((t, e) => t + (+e.sets || 0), 0);
    // 4. peito × costas
    if(!pri.includes('Peito')) for(let v = 0; v < 12 && series('Peito') - series('Costas') > 3; v++){
      const de = todos().filter(e => e.part === 'Peito' && e.sets >= 3).sort((a, b) => b.sets - a.sets)[0], pa = todos().filter(e => e.part === 'Costas' && e.sets <= 4).sort((a, b) => a.sets - b.sets)[0];
      if(!de || !pa) break; de.sets--; pa.sets++;
    }
    // 5. prioridade que ficou de fora
    pri.forEach(g => {
      if(series(g)) return;
      const cat = o.banco.find(c => c.name === g); if(!cat) return;
      const cand = cat.items.filter(i => pode(i) && !/avan[cç]ado/i.test(i.sub || '') && !BARRA.includes(i.name) && !/paralel/i.test(i.name)); if(!cand.length) return;
      for(const ac of ACESSORIO){ if(pri.includes(ac)) continue;
        for(const w of W){ const k = (w.exercises || []).map(e => e.part).lastIndexOf(ac); if(k < 0 || w.exercises.length < 3) continue;
          const mod = w.exercises.find(e => e.unit === 'reps' && !['Core', 'Panturrilha'].includes(e.part)), uni = w.exercises[k].unit;
          const livres = cand.filter(c => !W.some(z => tem(z, c.name))), L = livres.length ? livres : cand; poe(w, k, L[(o.semana || 0) % L.length].name); if(mod && (uni !== 'reps' || ['Core', 'Panturrilha'].includes(ac))) Object.assign(w.exercises[k], { unit:'reps', reps:mod.reps, rest:'60-75s' });
          if(Array.isArray(w.parts)) w.parts = [...new Set(w.exercises.map(e => e.part))]; return; } }
    });
    return plano;
  }
  return { ajusta };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MT32P;

if(typeof window !== 'undefined' && typeof window.generatePlan === 'function') (function(){
  const sem = () => typeof semanaLocalId === 'function' ? semanaLocalId() : 0;
  function aplica(p, setup){
    MT32P.ajusta(p, setup, { banco:EX_BANK, slug, semana:sem(), pode: setup.equip === 'custom' && typeof podeFazerCom === 'function' ? i => podeFazerCom(i, setup.equipList || []) : null });
    p.mt32 = sem(); return p;
  }
  // toda semana outra parte do app troca os acessórios sem passar pelo gerador; o mesmo ajuste vale para o resultado, uma
  // vez por semana, antes de desenhar. Plano que já existia (sem a marca) só recebe a marca: a semana em curso não muda.
  function semanal(){
    try{
      const L = (state.modules || {}).lift, S = L && L.setup, p = L && L.plan;
      if(!p || !S || S.modalidade === 'calistenia' || (typeof mtFichaAtiva === 'function' && mtFichaAtiva())) return;
      if(p.mt32 === sem() || (state.lastVarWeek != null && state.lastVarWeek !== sem())) return;
      if(p.mt32 == null){ p.mt32 = sem(); return; }
      const antes = JSON.stringify(p.workouts); aplica(p, S); saveData();
      if(JSON.stringify(p.workouts) !== antes && !document.querySelector('#modal-back.on')){ const a = document.querySelector('.screen.active'); if(a && a.id === 'scr-home') renderHome(); else if(a && a.id === 'scr-sessions') renderSessions(); }
    }catch(e){ console.log('ajuste da semana:', e); }
  }
  if(typeof mtGancho === 'function'){ ['renderHome', 'renderSessions', 'saveData', 'goTab'].forEach(f => mtGancho(f, { depois: agenda })); }
  // o Início pode ser desenhado antes de este arquivo carregar (abertura rápida): confere na chegada, até a conta estar pronta
  let vezes = 0; function chegada(){ semanal(); const p = ((((typeof state !== 'undefined' && state) || {}).modules || {}).lift || {}).plan; if(++vezes < 12 && !(p && p.mt32 === sem())) setTimeout(chegada, 1500); }
  setTimeout(chegada, 600);
  // a troca marca a semana, salva e só depois mexe no plano: o ajuste espera ela terminar
  // (a segunda conferência cobre a abertura do app, em que a troca não passa por nenhum destes ganchos)
  let t0 = 0, t1 = 0; function agenda(){ clearTimeout(t0); clearTimeout(t1); t0 = mtLogo(semanal, 0); t1 = setTimeout(semanal, 1200); }
  const _g = window.generatePlan;
  window.generatePlan = function(module, setup){
    const p = _g.apply(this, arguments);
    try{
      if(module === 'lift' && setup && setup.modalidade !== 'calistenia' && p && typeof EX_BANK !== 'undefined')
        return aplica(p, setup);
    }catch(e){ console.log('ajuste do plano:', e); }
    return p;
  };

  // ---------- RC 36.43: semana leve (retomada ou deload) no plano PRONTO ----------
  // Antes a série a menos entrava no meio do gerador, e o teto da sessão devolvia o que ela tirava: a tela dizia "1 a menos por
  // exercício" e o total da ficha ficava igual. Além disso, aplicar remontava os treinos. Agora os exercícios continuam os mesmos:
  // cada um com 3 séries ou mais perde uma, o número cheio fica guardado (leve:{de,para}) e volta sozinho no fim da semana leve.
  const doPlano = () => ((((state.modules || {}).lift || {}).plan || {}).workouts || []).flatMap(w => (w && w.exercises) || []);
  function tira1(exs){ let n = 0; exs.forEach(e => { const s = +e.sets; if(e.leve || !Number.isInteger(s) || s < 3) return; e.leve = { de:s, para:s - 1 }; e.sets = s - 1; n++; }); return n; }
  function devolve(exs){ let n = 0; exs.forEach(e => { if(!e.leve) return; if(+e.sets === e.leve.para) e.sets = e.leve.de; delete e.leve; n++; }); return n; }   // séries que a pessoa editou nesse meio-tempo ficam como ela deixou
  const ligada = su => typeof MT32T !== 'undefined' ? MT32T.modoLeve(su || {}, Date.now()) : null;
  // confere o plano com a semana leve do cadastro; semana leve aplicada por versão antiga (sem leveV) não é mexida
  window.mt3643Leve = function(){
    try{ const L = (state.modules || {}).lift; if(!L || !L.plan || !L.setup) return 0; if(ligada(L.setup)) return L.setup.leveV === 2 ? tira1(doPlano()) : 0;
      const n = devolve(doPlano()); if(L.setup.leveV === 2){ L.setup = MT32T.encerrarLeve(L.setup); delete L.setup.leveV; return n + 1; }   // acabou o prazo: volta sozinho, sem pedir toque
      return n; }catch(e){ console.log('semana leve:', e); return 0; }
  };
  window.mt3643LeveAplica = function(tipo){ const L = state.modules.lift; devolve(doPlano()); L.setup = Object.assign(MT32T.ativarLeve(L.setup || {}, tipo), { leveV:2 }); return window.mt3643Leve(); };
  window.mt3643LeveEncerra = function(){ const L = state.modules.lift, antiga = !!ligada(L.setup) && L.setup.leveV !== 2; L.setup = MT32T.encerrarLeve(L.setup || {}); delete L.setup.leveV; window.mt3643Leve(); if(antiga && typeof regenLiftExercises === 'function') regenLiftExercises(); };
  // treinos remontados durante a semana leve: só o que o gerador acabou de criar perde a série
  ['regenLiftExercises', 'variarLiftExercises', 'rotacionarBlocoLift'].forEach(n => { const f = window[n]; if(typeof f !== 'function') return;
    window[n] = function(){ const antes = new Set(doPlano()), r = f.apply(this, arguments);
      try{ const L = (state.modules || {}).lift; if(L && L.setup && ligada(L.setup)){ tira1(doPlano().filter(e => !antes.has(e))); L.setup.leveV = 2; } }catch(e){ console.log('semana leve:', e); }
      return r; }; });
  const _gLeve = window.generatePlan;
  window.generatePlan = function(module, setup){ const p = _gLeve.apply(this, arguments);
    try{ if(module === 'lift' && p && setup && ligada(setup)){ tira1((p.workouts || []).flatMap(w => (w && w.exercises) || [])); setup.leveV = 2; } }catch(e){ console.log('semana leve:', e); } return p; };
  if(typeof mtGancho === 'function') ['renderHome', 'renderSessions'].forEach(f => mtGancho(f, { antes(){ if(window.mt3643Leve()) setTimeout(() => { try{ saveData(); }catch(e){} }, 0); } }));

  // ---------- longão curto demais para a prova ----------
  // O longão respeita o tempo que a pessoa disse ter. Para meia e maratona, "o mesmo dos outros dias" deixa o treino mais
  // longo bem abaixo do tempo de prova, e o app não dizia nada.
  const PROVA = { '21km':{ min:105, novo:130, rot:'2h10', nome:'a meia maratona' }, '42km':{ min:150, novo:200, rot:'3h20', nome:'a maratona' } };
  const txt = m => Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0');
  function longaoCurto(){
    const S = ((state.modules || {}).run || {}).setup, P = S && PROVA[S.goal]; if(!P || !S.aval || S.logOnly || S.longaoVisto === S.goal) return null;
    const t = +S.aval.tempo || 45, max = Math.max(t, +S.aval.tempoLongo || Math.round(t * 1.35)); return max < P.min ? Object.assign({ max }, P) : null;
  }
  window.mt32Longao = function(sim){
    const S = state.modules.run.setup, P = longaoCurto(); if(!P) return;
    if(sim) S.aval = Object.assign({}, S.aval, { tempoLongo:P.novo }); else S.longaoVisto = S.goal;
    try{ saveData(); toast(sim ? 'Combinado. O longão cresce aos poucos a partir da próxima semana, até ' + P.rot + ' no máximo.' : 'Certo, o longão continua até ' + txt(P.max) + '.', 4200); }catch(e){}
    const el = document.getElementById('mt32-longao'); if(el) el.remove();
  };
  if(typeof mtGancho === 'function') mtGancho('renderSessions', { depois(){ try{
    const v = document.getElementById('mt32-longao'); if(v) v.remove(); if(state.active !== 'run') return;
    const P = longaoCurto(), s = document.getElementById('session-detail-slot'); if(!P || !s) return;
    s.insertAdjacentHTML('beforebegin', `<div class="card" id="mt32-longao"><b>Seu longão tem um limite de ${txt(P.max)}</b><p style="margin:6px 0 12px;font-size:14px;line-height:1.45;color:var(--text-dim)">É o tempo que você disse ter no dia mais longo. Para ${P.nome}, costuma ajudar ir além disso, crescendo aos poucos. Se der, reserve até ${P.rot} em um dia da semana.</p><button type="button" class="btn btn-primary btn-block" onclick="mt32Longao(1)">Posso reservar mais tempo</button><button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="mt32Longao(0)">Manter como está</button></div>`);
  }catch(e){ console.log('longão:', e); } } });
})();

// ---------- excluir um treino de outro dia leva junto as séries dele ----------
// Antes só o registro do histórico saía: "Última vez", gráficos de carga, recordes e a dica de progressão continuavam usando
// um treino que não existia mais. (Atividade importada já limpava as próprias séries.)
if(typeof window !== 'undefined' && typeof window.deleteHistoryEntry === 'function') (function(){
  const _del = window.deleteHistoryEntry; let alvo = null;
  window.deleteHistoryEntry = function(i){
    const L = ((state.modules || {}).lift || {}).history || [], h = state.active === 'lift' ? L[i] : null;
    const x = h && new Date(h.at).toDateString() !== new Date().toDateString() ? h : null; alvo = x;   // treino de hoje: o app já pergunta se limpa as séries
    const r = _del.apply(this, arguments);
    if(x) setTimeout(() => { try{ const b = document.getElementById('appconfirm-ok'); if(!b) return; const c = b.closest('[role="dialog"]') || b.parentElement.parentElement;
      const t = [...c.querySelectorAll('*')].find(e => !e.children.length && /^N[ãa]o pode ser desfeito\.?$/.test(e.textContent.trim())); if(t) t.textContent = 'O treino e as séries dele saem do histórico, dos gráficos e dos recordes. Não pode ser desfeito.'; }catch(e){} }, 30);
    return r;
  };
  function limpa(){
    const x = alvo; if(!x) return; const L = ((state.modules || {}).lift || {}).history || []; if(L.some(h => h === x || h.at === x.at)) return;   // ainda não confirmou
    alvo = null;
    try{
      const dia = t => new Date(t).toDateString(), ids = new Set((x.exercisesDone || []).map(e => e.id)), outro = L.some(h => h && dia(h.at) === dia(x.at));
      let mudou = false;
      Object.keys(state.progress || {}).forEach(k => {
        const a = state.progress[k] || [], b = a.filter(p => !(p && (x.sid ? p.sid === x.sid : !p.sid && !outro && ids.has(k) && dia(p.date) === dia(x.at))));
        if(b.length === a.length) return; mudou = true; if(b.length) state.progress[k] = b; else delete state.progress[k];
        try{ if(typeof mtPrRecalcularEx === 'function') mtPrRecalcularEx(k); }catch(e){}
      });
      if(mudou) saveData();
    }catch(e){ console.log('séries do treino excluído:', e); }
  }
  if(typeof mtGancho === 'function') mtGancho('saveData', { depois(){ if(alvo) mtLogo(limpa, 0); } });
})();
