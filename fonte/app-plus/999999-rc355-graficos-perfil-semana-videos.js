// =====================================================================
// RC 35.5 — gráficos honestos, Perfil alcançável, fechamento semanal
// musculação+corrida e diagnóstico dos vídeos automáticos.
// Camada nova sobre a 35.4: nada muda plano/carga sozinho; proposta só
// entra com aceite. Sem regra nova de Firestore.
// =====================================================================
const MT355 = (function(){
  const DIA = 86400000;
  const num = v => { const n = +v; return isFinite(n) ? n : 0; };
  function mediana(vals){
    const a = (vals || []).map(num).filter(v => v > 0).sort((x, y) => x - y);
    if(!a.length) return null;
    const m = Math.floor(a.length / 2);
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }
  // Comparação justa: período atual (ainda aberto) × mesmo trecho do anterior.
  // Percentual com base pequena engana: abaixo da base mínima, só o absoluto.
  function comparacao(o){
    o = o || {};
    const atual = num(o.atual), trecho = num(o.anteriorTrecho);
    const baseMinima = o.baseMinima == null ? 10 : num(o.baseMinima);
    const dif = atual - trecho;
    const rel = trecho > 0 ? dif / trecho : null;
    const mostrarPct = rel != null && Math.abs(trecho) >= baseMinima;
    return { atual, anteriorTrecho: trecho, dif, rel, mostrarPct,
      parcial: !!o.parcial,
      direcao: Math.abs(rel || 0) < 0.05 && Math.abs(dif) < 1 ? 'estavel' : dif > 0 ? 'subiu' : dif < 0 ? 'caiu' : 'estavel' };
  }
  // Ritmo: menor min/km é mais rápido. Tendência por mediana das pontas
  // (um treino fora da curva não vira "piorando").
  function tendenciaPace(pontos){
    const ps = (pontos || []).filter(p => p && num(p.v) > 0)
      .slice().sort((a, b) => num(a.t) - num(b.t));
    if(ps.length < 2) return { suficiente:false, n:ps.length };
    const ini = mediana(ps.slice(0, 3).map(p => p.v));
    const fim = mediana(ps.slice(-3).map(p => p.v));
    const difSeg = Math.round((ini - fim) * 60); // positivo = ficou mais rápido
    return { suficiente:true, n:ps.length, ini, fim, difSeg,
      leitura: Math.abs(difSeg) < 5 ? 'estavel' : difSeg > 0 ? 'mais-rapido' : 'mais-lento',
      nota:'No ritmo, menor é mais rápido (min/km).' };
  }
  // Volume: uma fonte só. Entradas reais do progresso + resumo antigo apenas
  // nos dias sem entrada real (sem dobrar). O cálculo de kg fica com o motor
  // existente (mtVolumeEntradas), injetado aqui para o núcleo ser testável.
  function volumeEntre(progress, progResumo, ini, fim, calcular){
    let total = 0; const diasComEntrada = new Set();
    Object.entries(progress || {}).forEach(([exId, lista]) => {
      (lista || []).forEach(p => {
        if(!p || !(+p.date >= ini && +p.date < fim) || !(p.sets || []).length) return;
        diasComEntrada.add(+p.date);
        const r = calcular ? calcular([{ exId, sets:p.sets }]) : null;
        total += r ? num(r.kg) + num(r.kgExtra) : 0;
      });
    });
    Object.values(progResumo || {}).forEach(lista => (lista || []).forEach(r => {
      if(r && +r.d >= ini && +r.d < fim && !diasComEntrada.has(+r.d)) total += num(r.v);
    }));
    return Math.round(total);
  }
  function janelaSemana(t, desloc){
    const d = new Date(t == null ? Date.now() : t); d.setHours(0, 0, 0, 0);
    const wd = d.getDay() === 0 ? 7 : d.getDay();
    d.setDate(d.getDate() - (wd - 1) + (desloc || 0) * 7);
    const ini = d.getTime();
    return { ini, fim: ini + 7 * DIA, id: new Date(ini).toISOString().slice(0, 10) };
  }
  // Fecha uma modalidade na semana seg–dom a partir do histórico real (h.at).
  function fecharModalidade(o){
    o = o || {};
    const workouts = o.workouts || [], history = o.history || [];
    const jan = o.janela || janelaSemana(Date.now(), 0);
    if(!workouts.length && !o.diasPlano) return null;
    const planejados = workouts.length || Math.max(0, Math.floor(num(o.diasPlano)));
    const ks = new Set(workouts.map(w => String(w.k)));
    const feitosK = new Set(); let extras = 0, cross = 0, kmFeito = 0, minFeito = 0;
    const rpes = []; let exaustos = 0;
    history.forEach(h => {
      if(!h || !(+h.at >= jan.ini && +h.at < jan.fim)) return;
      const act = String(h.activity || '');
      if(o.tipo === 'run' && act && act !== 'corrida'){ cross++; return; }
      const doPlano = !h.adicional && ks.has(String(h.id));
      if(doPlano && !feitosK.has(String(h.id))){
        feitosK.add(String(h.id));
        if(num(h.distance) > 0) kmFeito += num(h.distance);
        minFeito += num(h.duration);
        if(num(h.rpe) > 0) rpes.push(num(h.rpe));
        if(/exausto/i.test(String(h.feel || ''))) exaustos++;
      } else {
        extras++;
        if(num(h.rpe) > 0) rpes.push(num(h.rpe));
        if(/exausto/i.test(String(h.feel || ''))) exaustos++;
      }
    });
    const kmPlanejado = workouts.reduce((s, w) => s + num(w.targetKm || w.distance), 0);
    return { planejados, feitos: feitosK.size,
      faltaram: workouts.filter(w => !feitosK.has(String(w.k))).map(w => w.name || w.k),
      extras, cross, cumprimento: planejados ? Math.min(1, feitosK.size / planejados) : null,
      rpeMedio: rpes.length ? Math.round(rpes.reduce((a, b) => a + b, 0) / rpes.length * 10) / 10 : null,
      rpeN: rpes.length, exaustos,
      kmFeito: Math.round(kmFeito * 10) / 10, kmPlanejado: Math.round(kmPlanejado * 10) / 10,
      minFeito: Math.round(minFeito) };
  }
  // Uma decisão principal da semana. Prioridade: dor > deload > esforço/carga
  // > cumprimento baixo repetido > equilíbrio > progressão pronta > manter.
  function decisaoSemana(o){
    o = o || {};
    const lift = o.lift || null, run = o.run || null;
    if(!lift && !run) return { decisao:'sem-dados', proposta:null,
      texto:'Ainda não há plano nem registros para fechar a semana. Nada foi inventado.' };
    const rpes = [lift, run].filter(x => x && x.rpeMedio != null);
    const rpeMedio = rpes.length
      ? Math.round(rpes.reduce((s, x) => s + x.rpeMedio * Math.max(1, x.rpeN), 0) /
          rpes.reduce((s, x) => s + Math.max(1, x.rpeN), 0) * 10) / 10 : null;
    const exaustos = (lift ? lift.exaustos : 0) + (run ? run.exaustos : 0);
    const kmPico = !!(run && run.kmPlanejado > 0 && run.kmFeito >= run.kmPlanejado * 1.3);
    if(num(o.dorRepetida) >= 2) return { decisao:'cuidar-dor', rpeMedio, exaustos,
      proposta:{ tipo:'dor' },
      texto:'Dor repetida nos registros: cuidar disso vem antes de subir carga ou volume. Se persistir, procure um profissional de saúde.' };
    if(o.deload) return { decisao:'manter-deload', rpeMedio, exaustos, proposta:null,
      texto:'Semana de recuperação em curso: manter leve, sem propor avanço.' };
    const esforcoAlto = rpes.some(x => x.rpeMedio >= 8.5);
    if(esforcoAlto || exaustos >= 2 || o.cargaPico || kmPico)
      return { decisao:'recuar', rpeMedio, exaustos, proposta:{ tipo:'semana-leve' },
        texto:'Esforço/carga altos nesta semana' +
          (rpeMedio != null ? ' (RPE médio ' + String(rpeMedio).replace('.', ',') + ')' : '') +
          (kmPico ? ', com corrida acima do planejado' : '') +
          ': a proposta é uma semana leve, não avançar.' };
    const cump = lift && lift.cumprimento != null ? lift.cumprimento
      : run && run.cumprimento != null ? run.cumprimento : null;
    if(cump != null && cump < 0.5 && num(o.semanasBaixas) >= 1)
      return { decisao:'recuar', rpeMedio, exaustos, proposta:{ tipo:'volume-menos' },
        texto:'Segunda semana abaixo da metade do planejado: vale deixar o plano mais leve para caber na rotina.' };
    if(cump != null && cump < 0.5)
      return { decisao:'manter-sem-compensar', rpeMedio, exaustos, proposta:null,
        texto:'Semana abaixo do planejado. O que faltou não se empilha na semana que vem: repetir o plano como está.' };
    if(o.equilibrioFora) return { decisao:'equilibrar', rpeMedio, exaustos,
      proposta:{ tipo:'equilibrio' },
      texto:'O equilíbrio do plano está fora da faixa: uma troca concreta resolve, com o seu aceite.' };
    if(o.progressaoPronta && !kmPico && !o.cargaPico)
      return { decisao:'avancar', rpeMedio, exaustos, proposta:{ tipo:'progressao' },
        texto:'Semana cumprida com esforço controlado e progressão pronta: há espaço para avançar, só com o seu aceite.' };
    if(o.volumePronto && !kmPico && !o.cargaPico)
      return { decisao:'avancar', rpeMedio, exaustos, proposta:{ tipo:'volume-mais' },
        texto:'Semana cumprida com esforço controlado: cabe a proposta de volume que já existe, só com o seu aceite.' };
    return { decisao:'manter', rpeMedio, exaustos, proposta:null,
      texto:'Semana dentro do esperado: manter o plano e seguir registrando.' };
  }
  // Diagnóstico de vídeo: classifica sem nunca expor a chave nem a mensagem crua.
  function videoStatus(o){
    o = o || {};
    const bruto = [o.code, o.reason, o.status, o.message].filter(Boolean).join(' ');
    const t = bruto.toLowerCase();
    const mapa = [
      ['sem-chave', /sem[-_ ]?chave|no[-_ ]?key|api key not|missing.*key/,
        'Nenhuma chave salva foi encontrada.', 'Cole a chave no painel e salve de novo.'],
      ['api-nao-ativada', /service_disabled|accessnotconfigured|api.*not.*enabled|has not been used|disabled/,
        'A YouTube Data API v3 não está ativada no projeto da chave.',
        'Ative a YouTube Data API v3 no mesmo projeto Google da chave.'],
      ['restricao', /referer|referrer|http_referrer|blocked|restriction/,
        'O Google recusou pelo endereço do site (restrição da chave).',
        'Confira a restrição de sites: metatreino.app/* e só a YouTube Data API v3.'],
      ['chave-recusada', /api_key_invalid|keyinvalid|invalid.*key|badrequest.*key|400/,
        'O Google recusou a chave salva.',
        'Confira se a chave foi copiada inteira e se é do projeto certo.'],
      ['cota', /quota|dailylimit|ratelimit|429|403/,
        'A cota diária de buscas do YouTube acabou ou foi limitada.',
        'Amanhã volta sozinho. Vídeos já encontrados continuam funcionando.'],
      ['firestore-negado', /permission-denied|permission_denied|insufficient permissions/,
        'O Firestore negou a leitura/escrita dos vídeos automáticos.',
        'Confira se as regras completas vigentes estão publicadas.'],
      ['sem-video-bom', /sem[-_ ]?video|no[-_ ]?result|nenhum/,
        'A busca respondeu, mas nenhum vídeo passou no filtro de qualidade/duração.',
        'Cadastre um vídeo manual para esse exercício ou tente outro exercício.'],
      ['limite-aparelho', /limite[-_ ]?aparelho|local[-_ ]?limit/,
        'Este aparelho atingiu o limite diário de buscas automáticas.',
        'Amanhã volta sozinho, ou cadastre o vídeo manualmente.'],
      ['rede', /network|failed to fetch|offline|timeout/,
        'Sem conexão para falar com o YouTube/Firestore.',
        'Tente de novo com internet.'],
      ['funcionando', /ok|funcionando|success/,
        'Vídeos automáticos funcionando.', 'Abra um exercício sem vídeo e confira o selo “automático” no painel.']
    ];
    for(const [id, re, titulo, proximo] of mapa)
      if(re.test(t)) return { id, titulo, proximo };
    return { id:'desconhecido', titulo:'Não deu para identificar o erro com segurança.',
      proximo:'Use “Testar vídeos automáticos” no painel; ele separa chave, API e Firestore.' };
  }
  function perfilAtalhos(admin){
    const base = ['plano', 'notificacoes', 'aparencia', 'personalizar', 'conta', 'sair'];
    return admin ? base.concat(['admin']) : base;
  }
  return { mediana, comparacao, tendenciaPace, volumeEntre, janelaSemana,
    fecharModalidade, decisaoSemana, videoStatus, perfilAtalhos };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MT355;

// ---------- gráficos: eixo temporal, ritmo invertido, parcial marcado ----------
(function(){
  if(typeof document === 'undefined') return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g,
    c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const fmtN = (v, dec) => (+v).toLocaleString('pt-BR',
    { maximumFractionDigits: dec == null ? 1 : dec, minimumFractionDigits:0 });

  // mtChart novo: mesmo contrato, com t (tempo real), inverter (ritmo) e
  // parcialUltimo (barra da semana/mês em curso, hachurada por classe).
  window.mtChart = function(cfg){
    cfg = cfg || {};
    const W = 340, H = 176, L = 40, R = 10, T = 14, B = 30;
    const pts = cfg.pts || [];
    const vals = pts.map(p => p.v).filter(v => v != null && isFinite(v));
    if(!vals.length) return '';
    let max = Math.max.apply(null, vals.concat([cfg.meta || 0]));
    let min = cfg.tipo === 'line' ? Math.min.apply(null, vals) : 0;
    if(cfg.tipo === 'line'){
      const pad = Math.max((max - min) * 0.15, cfg.dec === 0 ? 1 : 0.25);
      max += pad; min = Math.max(0, min - pad);
    } else {
      const p = Math.pow(10, Math.floor(Math.log10(max || 1)));
      const n = (max || 1) / p;
      max = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
      if(cfg.dec === 0 && max > 1 && max % 2) max += 1;
    }
    const rng = (max - min) || 1;
    const fmt = cfg.fmt || (v => fmtN(v, cfg.dec));
    const axf = cfg.axFmt || fmt;
    const temporal = pts.some(p => p.t != null) && cfg.ini != null && cfg.fim != null && cfg.fim > cfg.ini;
    const xTempo = t => L + Math.min(1, Math.max(0, (t - cfg.ini) / (cfg.fim - cfg.ini))) * (W - L - R);
    const xIdx = i => L + (pts.length === 1 ? (W - L - R) / 2 : i * (W - L - R) / (pts.length - 1));
    const x = (p, i) => temporal && p.t != null ? xTempo(p.t) : xIdx(i);
    const y = v => {
      const f = (v - min) / rng;
      return T + (cfg.inverter ? f : 1 - f) * (H - T - B);
    };
    let g = '';
    [0, 0.5, 1].forEach(f => {
      const v = min + rng * f, yy = y(v);
      g += `<line x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}" class="ch-grid"/>` +
        `<text x="${L - 5}" y="${yy + 3.5}" class="ch-ax" text-anchor="end">${esc(axf(cfg.tipo === 'line' ? v : Math.round(v * 10) / 10))}</text>`;
    });
    // no máximo ~4 rótulos no eixo X: não aperta em 320px nem com fonte maior
    const step = Math.max(1, Math.ceil(pts.length / 4));
    pts.forEach((p, i) => {
      if(!(i % step === 0 || i === pts.length - 1)) return;
      if(i === pts.length - 1 && pts.length > 2 && (pts.length - 1) % step === 0 && i - step >= 0 && false) return;
      const bx = cfg.tipo === 'bar' ? L + (i + 0.5) * (W - L - R) / pts.length : x(p, i);
      g += `<text x="${bx}" y="${H - 8}" class="ch-ax" text-anchor="middle">${esc(p.rot || '')}</text>`;
    });
    if(cfg.meta){
      const ym = y(cfg.meta);
      g += `<line x1="${L}" x2="${W - R}" y1="${ym}" y2="${ym}" class="ch-meta"/>` +
        `<text x="${W - R}" y="${ym - 4}" class="ch-ax" text-anchor="end">meta ${esc(fmt(cfg.meta))}</text>`;
    }
    let marks = '';
    if(cfg.tipo === 'bar'){
      const bw = (W - L - R) / pts.length;
      pts.forEach((p, i) => {
        const v = p.v || 0;
        const h = Math.max(v > 0 ? 2 : 0, (H - T - B) * (v - min) / rng);
        const parcial = cfg.parcialUltimo && i === pts.length - 1;
        marks += `<rect x="${L + i * bw + bw * 0.18}" y="${H - B - h}" width="${bw * 0.64}" height="${h}" rx="${Math.min(7, bw * 0.2, h / 2)}" class="ch-bar${i === pts.length - 1 ? ' cur' : ''}${parcial ? ' mt355-parcial' : ''}"/>` +
          (v > 0 && pts.length <= 8 ? `<text x="${L + (i + 0.5) * bw}" y="${Math.max(T + 8, H - B - h - 5)}" class="ch-val" text-anchor="middle">${esc(axf(v))}</text>` : '') +   // RC 36.18: valor em cima da barra
          `<rect x="${L + i * bw}" y="${T}" width="${bw}" height="${H - T - B}" class="ch-hit" data-tip="${esc(p.tip || '')}"/>`;
      });
    } else {
      const ok = pts.map((p, i) => p.v == null ? null : [x(p, i), y(p.v)]).filter(Boolean);
      if(ok.length > 1) marks += (cfg.inverter ? '' : `<path d="M${ok[0][0]} ${H - B}L${ok.map(c => c.join(' ')).join('L')}L${ok[ok.length - 1][0]} ${H - B}Z" class="ch-area2"/>`) + `<path d="M${ok.map(c => c.join(' ')).join('L')}" class="ch-line"/>`;
      pts.forEach((p, i) => {
        if(p.v == null) return;
        marks += `<circle cx="${x(p, i)}" cy="${y(p.v)}" r="3.2" class="ch-dot"/>` +
          `<circle cx="${x(p, i)}" cy="${y(p.v)}" r="14" class="ch-hit" data-tip="${esc(p.tip || '')}"/>`;
      });
    }
    const rotulo = cfg.rotulo || 'Gráfico. Toque para ver os valores.';
    return `<div class="ch-tip" aria-live="polite">Toque no gráfico para ver os valores</div>` +
      `<svg class="mt-ch" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(rotulo)}" onclick="mtChartTip(event)">${g}${marks}</svg>`;
  };
  try{ mtChart = window.mtChart; }catch(e){}

  // volume: fonte única (motor mtVolumeEntradas), sem dobrar resumo antigo
  if(typeof window._volumeEntre === 'function' || true){
    window._volumeEntre = function(a, b){
      try{
        return MT355.volumeEntre(state.progress || {}, state.progResumo || {}, a, b,
          entradas => (typeof mtVolumeEntradas === 'function' ? mtVolumeEntradas(entradas) : null));
      }catch(e){ return 0; }
    };
    try{ _volumeEntre = window._volumeEntre; }catch(e){}
  }
  if(typeof window.calcVolumeBetween === 'function'){
    window.calcVolumeBetween = function(a, b){ return window._volumeEntre(a, b); };
    try{ calcVolumeBetween = window.calcVolumeBetween; }catch(e){}
  }
  // ritmo só de corrida com distância mínima (curta demais distorce)
  if(typeof window._pontosLinha === 'function'){
    const _pontos = window._pontosLinha;
    window._pontosLinha = function(k, a, b){
      const ps = _pontos.apply(this, arguments);
      return k === 'pace' ? ps.filter(x => x.v >= 2 && x.v <= 15) : ps;
    };
    try{ _pontosLinha = window._pontosLinha; }catch(e){}
  }
  // mês da evolução usa a mesma fonte do gráfico de volume
  if(typeof window.mtEvolucaoMes === 'function'){
    const _mes = window.mtEvolucaoMes;
    window.mtEvolucaoMes = function(){
      const r = _mes.apply(this, arguments);
      try{
        const d = new Date();
        const ini = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
        const fim = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
        const iniA = new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime();
        if(r && r.atual) r.atual.vol = window._volumeEntre(ini, fim);
        if(r && r.anterior) r.anterior.vol = window._volumeEntre(iniA, ini);
      }catch(e){}
      return r;
    };
    try{ mtEvolucaoMes = window.mtEvolucaoMes; }catch(e){}
  }
  // equilíbrio sem régua universal: faixa some, texto contextualiza
  if(typeof window.mtEvolucaoAbrir === 'function'){
    const _abrir = window.mtEvolucaoAbrir;
    window.mtEvolucaoAbrir = function(){
      const r = _abrir.apply(this, arguments);
      try{
        document.querySelectorAll('#ev .ev-eq u').forEach(u => u.remove());
        document.querySelectorAll('#ev .ev-eq em.baixo').forEach(em => em.classList.remove('baixo'));
        document.querySelectorAll('#ev p, #ev .ev-lock').forEach(p => {
          if(/10–20|abaixo do ideal|abaixo da faixa/.test(p.textContent))
            p.textContent = 'Séries por semana treinada, só dos seus registros. Não há um número ideal único: objetivo, nível, histórico, dor e recuperação mudam a leitura. Use para comparar grupos entre si e com as suas semanas anteriores.';
        });
      }catch(e){}
      return r;
    };
    try{ mtEvolucaoAbrir = window.mtEvolucaoAbrir; }catch(e){}
  }

  // Evolução: comparação com o mesmo trecho, parcial marcado, ritmo invertido
  window.renderEvolucao = function(){
    const el = document.getElementById('perf-evo'); if(!el) return;
    try{
      const M = mtMetricas();
      let k = mtLS('mt_evo_k') || 'freq';
      if(!M.some(m => m.k === k)) k = M[0].k;
      const m = M.find(x => x.k === k);
      let per = mtLS('mt_evo_p') || 'mes';
      if(!m.pers.includes(per)) per = m.pers.includes('mes') ? 'mes' : m.pers[0];
      const P = MT_PER[per];
      const fmt = m.fmt || (v => fmtN(v, m.dec));
      const chips = M.map(x => `<button type="button" class="nxchip ${x.k === k ? 'on' : ''}" onclick="mtLS('mt_evo_k','${x.k}');renderEvolucao()">${esc(x.lbl)}</button>`).join('');
      const pers = Object.keys(MT_PER).map(p => `<button type="button" class="${p === per ? 'on' : ''}" ${m.pers.includes(p) ? '' : 'disabled'} onclick="mtLS('mt_evo_p','${p}');renderEvolucao()">${esc(MT_PER[p].lbl)}</button>`).join('');
      const bs = _buckets(per), ant = _buckets(per, true);
      const ini = bs[0].a, fim = bs[bs.length - 1].b;
      const agora = Date.now();
      const parcial = agora < fim;
      let corpo = '', comp = '', nota = '';
      if(m.pontos){
        const ps = _pontosLinha(k, ini, fim).slice().sort((a, b) => a.t - b.t);
        if(ps.length < 2) corpo = _vazio(m, ps.length);
        else {
          const pts = ps.map(p => ({ v:p.v, t:p.t,
            rot: per === 'ano' ? MT_MESES[new Date(p.t).getMonth()] : mtFmtData(p.t),
            tip:`<b>${esc(fmt(p.v))} ${esc(m.un)}</b> · ${new Date(p.t).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit', year:'2-digit' })}${p.extra ? ' · ' + esc(p.extra) : ''}` }));
          corpo = window.mtChart({ tipo:'line', pts, ini, fim, un:m.un, dec:m.dec, fmt,
            inverter: !!m.menorMelhor,
            rotulo: m.lbl + (m.menorMelhor ? '. Menor é mais rápido.' : '') });
          if(m.k === 'pace'){
            const t = MT355.tendenciaPace(ps);
            comp = `<div class="ch-comp"><span class="ch-trend ${t.leitura === 'mais-rapido' ? 'up' : t.leitura === 'mais-lento' ? 'dn' : 'neu'}">` +
              `${t.leitura === 'mais-rapido' ? 'Mais rápido' : t.leitura === 'mais-lento' ? 'Mais lento' : 'Estável'} no período</span>` +
              ` (${esc(mtPaceStr(t.ini))} → ${esc(mtPaceStr(t.fim))}, mediana das pontas)</div>`;
            nota = 'No ritmo, menor é mais rápido (min/km): a linha sobe quando você acelera. Mistura treinos leves e fortes; compare semanas parecidas.';
          } else {
            const d = ps[ps.length - 1].v - ps[0].v;
            comp = `<div class="ch-comp"><b>${d > 0 ? '+' : d < 0 ? '−' : ''}${esc(fmtN(Math.abs(d), m.dec))} ${esc(m.un)}</b> no período (${esc(fmt(ps[0].v))} → ${esc(fmt(ps[ps.length - 1].v))} ${esc(m.un)})</div>`;
          }
        }
      } else {
        const s = m.serie(bs);
        const naoZero = s.filter(x => x.v > 0).length;
        if(naoZero < 2) corpo = _vazio(m, naoZero);
        else {
          const meta = (m.meta && P.passo === m.metaPasso) ? m.meta() : null;
          const pts = s.map(x => ({ v:x.v, rot:x.b.rot, tip:`<b>${esc(fmt(x.v))} ${esc(m.un)}</b> · ${esc(x.b.nome)}` }));
          corpo = window.mtChart({ tipo:'bar', pts, un:m.un, dec:m.dec, fmt, meta,
            axFmt:m.axFmt, parcialUltimo: parcial, rotulo:m.lbl });
          const tot = s.reduce((a, x) => a + x.v, 0);
          // mesmo trecho do período anterior (não o período inteiro fechado)
          const decorrido = Math.min(fim, agora) - ini;
          const trecho = { a: ant[0].a, b: ant[0].a + Math.max(0, decorrido), rot:'', nome:'' };
          const totTrecho = m.serie([trecho]).reduce((a, x) => a + x.v, 0);
          const desde = _desdeQuando(k);
          if(!desde || desde >= ant[0].a + decorrido)
            comp = `<div class="ch-comp"><b>${esc(fmt(tot))} ${esc(m.un)}</b> no período${parcial ? ' (ainda em curso)' : ''} · sem registros do mesmo trecho anterior para comparar</div>`;
          else {
            const c = MT355.comparacao({ atual:tot, anteriorTrecho:totTrecho, parcial,
              baseMinima: m.k === 'freq' ? 10 : m.k === 'volume' ? 1000 : 5 });
            const pct = c.mostrarPct
              ? ` <span class="ch-trend ${c.direcao === 'subiu' ? 'up' : c.direcao === 'caiu' ? 'dn' : 'neu'}">${c.rel > 0 ? '+' : c.rel < 0 ? '−' : ''}${Math.round(Math.abs(c.rel) * 100)}%</span>` : '';
            comp = `<div class="ch-comp"><b>${esc(fmt(tot))} ${esc(m.un)}</b> no período${parcial ? ' (ainda em curso)' : ''} · ` +
              `${c.dif > 0 ? '+' : c.dif < 0 ? '−' : ''}${esc(fmt(Math.abs(c.dif)))} vs. mesmo trecho anterior (${esc(fmt(totTrecho))})${pct}</div>`;
          }
          if(meta) nota = 'Linha tracejada: sua meta de ' + meta + ' dias por semana.';
          if(parcial) nota = (nota ? nota + ' ' : '') + 'A última barra é o período em curso (hachurada): ainda pode subir.';
          if(m.k === 'volume') nota = (nota ? nota + ' ' : '') + 'Volume = carga × repetições registradas (mesma conta do histórico e do PDF).';
        }
      }
      el.innerHTML = `<div class="chart-head" style="margin-bottom:8px"><div class="chart-title">Evolução</div></div>
        <div class="nxchips evo-chips">${chips}</div>
        <div class="seg-nav seg-sm">${pers}</div>
        <div class="ch-wrap">${corpo}</div>${comp}
        ${nota ? `<div class="mt-muted" style="font-size:12px;margin-top:6px">${esc(nota)}</div>` : ''}`;
    }catch(e){ console.log('evolução 35.5:', e); }
  };
  try{ renderEvolucao = window.renderEvolucao; }catch(e){}
})();

// ---------- Perfil: atalhos alcançáveis, sem resíduo do assistente ----------
(function(){
  if(typeof document === 'undefined') return;
  // a categoria deixa de nascer "Meta Assistente" para ser renomeada depois
  try{
    if(typeof CFG_SECOES !== 'undefined'){
      const s = CFG_SECOES.find(x => x.k === 'assistente');
      if(s){ s.t = 'Notificações'; s.d = 'descanso, treino do dia, comunidade e conquistas'; }
    }
  }catch(e){}
  function limparResiduo(){
    // RC 36: não reescreve mais "Meta Assistente" para "Avisos do treino" — o assistente
    // voltou com tela própria (rc36-c) e esta troca alternava com a 35.9 nas Configurações.
    // Os rótulos das Configurações têm um dono só: arrumarConfig() da 35.9.
  }
  window.mt355PerfilAtalhos = function(){
    try{
      const vista = document.getElementById('pf-vista');
      if(!vista || document.getElementById('mt355-perfil-atalhos')) { limparResiduo(); return; }
      const adminBtn = document.getElementById('pf-admin-btn');
      const admin = !!(adminBtn && adminBtn.offsetParent !== null);
      const botoes = [
        ['plano', 'Meu plano', 'Básico/Premium e cupom', "openPlanos()"],
        ['notificacoes', 'Notificações e som', 'descanso, vibração e avisos', "cfgIr('sons',false,'pf')"],
        ['aparencia', 'Aparência e temas', 'tema, fundo e ícones', "cfgIr('aparencia',false,'pf')"],
        ['personalizar', 'Personalizar telas', 'Início e Progresso', 'mt355Personalizar()'],
        ['conta', 'Conta e privacidade', 'dados, comunidade e exclusão', "cfgIr('conta',false,'pf')"],
        ['sair', 'Sair da conta', 'neste aparelho', 'doLogout()']
      ];
      if(admin) botoes.push(['admin', 'Administração', 'só para admin', 'goAdmin()']);
      const div = document.createElement('div');
      div.id = 'mt355-perfil-atalhos';
      div.className = 'mt355-atalhos';
      div.innerHTML = '<div class="mt355-atalhos-tit">Acesso rápido</div>' +
        '<div class="mt355-atalhos-grade">' + botoes.map(b =>
          `<button type="button" class="mt355-atalho${b[0] === 'sair' ? ' perigo' : ''}" data-atalho="${b[0]}" onclick="${b[3]}">` +
          `<b>${b[1]}</b><span>${b[2]}</span></button>`).join('') + '</div>';
      const ref = vista.querySelector('.profile-head') || vista.firstElementChild;
      if(ref) ref.after(div); else vista.prepend(div);
      limparResiduo();
    }catch(e){ console.log('perfil 35.5:', e); }
  };
  window.mt355Personalizar = function(){
    const mi = document.getElementById('modal-inner'), mb = document.getElementById('modal-back');
    if(!mi || !mb){ if(typeof openPersonalizarInicio === 'function') openPersonalizarInicio(); return; }
    mi.innerHTML = '<h3>Personalizar telas</h3>' +
      '<p class="mt-muted" style="font-size:13px;line-height:1.55">Escolha a tela. Nada some sem você confirmar; dá para voltar ao padrão dentro de cada tela.</p>' +
      '<button type="button" class="btn btn-primary btn-block" onclick="closeModal();openPersonalizarInicio()">Personalizar Início</button>' +
      '<button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal();openPersonalizarProgresso()">Personalizar Progresso</button>';
    mb.classList.add('on');
  };
  if(typeof mtGancho === 'function'){
    mtGancho('renderProfile', { depois(){ window.mt355PerfilAtalhos(); } });
    mtGancho('cfgIr', { depois(){ limparResiduo(); } });
  }
})();

// ---------- fechamento semanal musculação + corrida ----------
(function(){
  if(typeof document === 'undefined') return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g,
    c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const fmt1 = v => v == null ? '—' : String(v).replace('.', ',');
  function mod(k){ return state && state.modules && state.modules[k]; }
  function semanasBaixasAntes(){
    const lift = mod('lift'); if(!lift) return 0;
    let baixas = 0;
    for(let d = -1; d >= -2; d--){
      const f = MT355.fecharModalidade({ tipo:'lift', workouts:(lift.plan && lift.plan.workouts) || [],
        history:lift.history || [], diasPlano:lift.setup && lift.setup.days,
        janela:MT355.janelaSemana(Date.now(), d) });
      if(f && f.cumprimento != null && f.cumprimento < 0.5) baixas++; else break;
    }
    return baixas;
  }
  function dorRepetida(){
    const corte = Date.now() - 28 * 86400000;
    return (state.exFalhas || []).filter(f => f && f.motivo === 'dor' && +f.at >= corte).length;
  }
  function equilibrioFora(){
    try{
      const d = typeof mt34DiagnosticoPlano === 'function' ? mt34DiagnosticoPlano() : null;
      return !!(d && ((d.razaoEmpurrarPuxar && d.razaoEmpurrarPuxar >= 1.4) ||
        (d.razaoQuadPost && d.razaoQuadPost >= 1.7) || (d.zerados || []).includes('obliquos')));
    }catch(e){ return false; }
  }
  window.mt355Fechamento = function(){
    const lift = mod('lift'), run = mod('run');
    const jan = MT355.janelaSemana(Date.now(), 0);
    const fl = lift ? MT355.fecharModalidade({ tipo:'lift',
      workouts:(lift.plan && lift.plan.workouts) || [], history:lift.history || [],
      diasPlano:lift.setup && lift.setup.days, janela:jan }) : null;
    const fr = run ? MT355.fecharModalidade({ tipo:'run',
      workouts:(run.plan && run.plan.workouts) || [], history:run.history || [],
      diasPlano:run.setup && run.setup.days, janela:jan }) : null;
    let deload = false, fase = '';
    try{
      const c = typeof cicloAtual === 'function' ? cicloAtual() : null;
      if(c){ fase = c.nome || c.fase || ''; deload = /deload|leve|recupera/i.test(fase); }
      if(lift && lift.setup && +lift.setup.deloadAte > Date.now()) deload = true;
    }catch(e){}
    let cargaPico = false;
    try{
      const motor = typeof mtMotor === 'function' ? mtMotor() : null;
      const sinais = (motor && motor.sinais) || [];
      cargaPico = sinais.some(s => /carga_pico|corrida_volume|esforco_seguido/.test(String(s.tipo || s.id || s)));
    }catch(e){}
    let progressaoPronta = false;
    try{
      const r = typeof mtProgResumo === 'function' ? mtProgResumo() : null;
      progressaoPronta = !!(r && ((r.subir || []).length || (r.prontos || []).length));
    }catch(e){}
    const decisao = MT355.decisaoSemana({ lift:fl, run:fr, deload, cargaPico,
      dorRepetida:dorRepetida(), semanasBaixas:semanasBaixasAntes(),
      equilibrioFora:equilibrioFora(), progressaoPronta });
    return { jan, lift:fl, run:fr, decisao, fase, deload };
  };
  function bloco(titulo, f, extra){
    if(!f) return `<div class="mt355-sem-bloco"><b>${titulo}</b><span>Sem plano ativo — nada inventado.</span></div>`;
    return `<div class="mt355-sem-bloco"><b>${titulo}: ${f.feitos}/${f.planejados} treinos</b>` +
      `<span>${f.faltaram.length ? 'Faltaram: ' + esc(f.faltaram.join(', ')) + '. ' : 'Plano da semana cumprido. '}` +
      `${f.extras ? f.extras + ' extra(s) à parte. ' : ''}` +
      `${f.rpeMedio != null ? 'RPE médio ' + fmt1(f.rpeMedio) + '. ' : 'Sem RPE registrado. '}${extra || ''}</span></div>`;
  }
  function decisaoJaTomada(semanaId, tipo){
    const lista = (state.rc355Semana && state.rc355Semana.decisoes) || [];
    return lista.find(d => d.semanaId === semanaId && d.propostaTipo === tipo);
  }
  function registrar(decisao, acao, snapshot){
    state.rc355Semana = state.rc355Semana || { decisoes:[] };
    state.rc355Semana.decisoes = (state.rc355Semana.decisoes || []).slice(-25);
    const item = { semanaId:MT355.janelaSemana(Date.now(), 0).id,
      decisao:decisao.decisao, propostaTipo:decisao.proposta ? decisao.proposta.tipo : 'nenhuma',
      acao, em:Date.now() };
    if(snapshot) item.snapshot = snapshot;
    state.rc355Semana.decisoes.push(item);
    if(typeof saveData === 'function') saveData();
    return item;
  }
  window.mt355DecidirSemana = function(acao){
    const f = window.mt355Fechamento();
    const d = f.decisao, tipo = d.proposta && d.proposta.tipo;
    if(!tipo) return;
    if(acao === 'recusar'){
      registrar(d, 'recusou');
      if(tipo === 'equilibrio' && typeof mt34RecusarEquilibrio === 'function') mt34RecusarEquilibrio();
      if(typeof toast === 'function') toast('Tudo bem — não proponho de novo nesta semana.');
      window.mt353ResumoSemana();
      return;
    }
    // snapshot mínimo antes do aceite, para desfazer de verdade
    let snapshot = null;
    try{
      const lift = mod('lift');
      if(lift && lift.setup) snapshot = {
        volumeAjuste: lift.setup.volumeAjuste || null,
        deloadAte: lift.setup.deloadAte || null,
        retomadaAte: lift.setup.retomadaAte || null };
    }catch(e){}
    registrar(d, 'aceitou', snapshot);
    if(tipo === 'semana-leve' && typeof rc32AtivarLeve === 'function') rc32AtivarLeve('deload');
    else if(tipo === 'volume-mais' || tipo === 'volume-menos'){
      if(typeof rc32AceitarVolume === 'function') rc32AceitarVolume();
      else if(typeof toast === 'function') toast('Abra Treinos para aceitar a proposta de volume.');
    }
    else if(tipo === 'equilibrio'){
      if(typeof goTab === 'function') goTab('sessions');
      if(typeof toast === 'function') toast('A troca concreta está no topo de Treinos, para você aceitar lá.');
    }
    else if(tipo === 'dor'){
      if(typeof goTab === 'function') goTab('sessions');
      if(typeof toast === 'function') toast('Use “Estou com dor” em Treinos para adaptar hoje sem forçar.');
    }
    else if(typeof goTab === 'function') goTab('sessions');
  };
  window.mt355DesfazerSemana = function(){
    const lista = (state.rc355Semana && state.rc355Semana.decisoes) || [];
    const item = lista.slice().reverse().find(d => d.acao === 'aceitou' && d.snapshot);
    if(!item){ if(typeof toast === 'function') toast('Nada para desfazer nesta semana.'); return; }
    try{
      const lift = mod('lift');
      if(lift && lift.setup){
        if(item.snapshot.volumeAjuste) lift.setup.volumeAjuste = item.snapshot.volumeAjuste;
        else delete lift.setup.volumeAjuste;
        if(item.snapshot.deloadAte) lift.setup.deloadAte = item.snapshot.deloadAte;
        else delete lift.setup.deloadAte;
        if(item.snapshot.retomadaAte) lift.setup.retomadaAte = item.snapshot.retomadaAte;
        else delete lift.setup.retomadaAte;
        if(typeof regenLiftExercises === 'function') regenLiftExercises();
      }
    }catch(e){ console.log('desfazer semana:', e); }
    item.acao = 'desfez';
    if(typeof saveData === 'function') saveData();
    if(typeof toast === 'function') toast('Decisão da semana desfeita.');
    window.mt353ResumoSemana();
  };
  function deltoideTxt(){
    try{
      const lift = mod('lift');
      if(lift && lift.plan && typeof mt352DeltoideVolume === 'function'){
        const d = mt352DeltoideVolume(lift.plan.workouts);
        if(d) return `Deltoide anterior/lateral/posterior: ${fmt1(Math.round((d.anterior||0)*10)/10)}/${fmt1(Math.round((d.lateral||0)*10)/10)}/${fmt1(Math.round((d.posterior||0)*10)/10)} séries. `;
      }
    }catch(e){}
    return '';
  }
  const _resumoAnterior = window.mt353ResumoSemana;
  window.mt353ResumoSemana = function(){
    try{
      const f = window.mt355Fechamento();
      const d = f.decisao;
      const ja = d.proposta ? decisaoJaTomada(f.jan.id, d.proposta.tipo) : null;
      const diag = typeof mt34DiagnosticoPlano === 'function' ? mt34DiagnosticoPlano() : null;
      const falhas = {};
      (state.exFalhas || []).filter(x => +x.at >= Date.now() - 28 * 86400000)
        .forEach(x => { const m = x.motivo === 'sem-tempo' ? 'tempo' : (x.motivo || 'outro');
          falhas[m] = (falhas[m] || 0) + 1; });
      const falhasTxt = Object.entries(falhas).map(([m, n]) => m + ' ' + n).join(' · ');
      let html = '<div class="mt355-semana">' +
        `<p class="mt-muted" style="font-size:12px;line-height:1.55">Semana de segunda a domingo, dos seus registros reais. Extras não inflam o cumprimento e nada muda sem o seu aceite.</p>` +
        bloco('Musculação', f.lift,
          diag ? `Empurrar:puxar ${fmt1(diag.razaoEmpurrarPuxar && Math.round(diag.razaoEmpurrarPuxar*100)/100)} · quadríceps:posteriores ${fmt1(diag.razaoQuadPost && Math.round(diag.razaoQuadPost*100)/100)}. ` +
            deltoideTxt() : '') +
        bloco('Corrida', f.run, f.run
          ? `${fmt1(f.run.kmFeito)} km feitos${f.run.kmPlanejado ? ' de ' + fmt1(f.run.kmPlanejado) + ' km planejados' : ''}${f.run.cross ? ' · ' + f.run.cross + ' caminhada/bike à parte' : ''}. ` : '') +
        (falhasTxt ? `<div class="mt355-sem-bloco"><b>Falhas (28 dias)</b><span>${esc(falhasTxt)}</span></div>` : '') +
        `<div class="mt355-sem-bloco destaque"><b>Decisão da semana</b><span>${esc(d.texto)}</span>`;
      if(d.proposta && !ja)
        html += '<div class="mt355-sem-acoes">' +
          '<button type="button" class="btn btn-primary" onclick="mt355DecidirSemana(\'aceitar\')">Aceitar</button>' +
          '<button type="button" class="btn btn-ghost" onclick="mt355DecidirSemana(\'recusar\')">Agora não</button></div>';
      else if(ja)
        html += `<span>Você já decidiu nesta semana (${esc(ja.acao)}).</span>` +
          (ja.acao === 'aceitou' && ja.snapshot
            ? '<div class="mt355-sem-acoes"><button type="button" class="btn btn-ghost" onclick="mt355DesfazerSemana()">Desfazer</button></div>' : '');
      html += '</div></div>';
      const mi = document.getElementById('modal-inner'), mb = document.getElementById('modal-back');
      if(mi && mb){
        mi.innerHTML = '<h3>Fechamento da semana</h3>' + html +
          '<button type="button" class="btn btn-ghost btn-block" style="margin-top:14px" onclick="closeModal()">Fechar</button>';
        mb.classList.add('on');
      } else if(_resumoAnterior) _resumoAnterior();
    }catch(e){
      console.log('fechamento 35.5:', e);
      if(_resumoAnterior) _resumoAnterior();
    }
  };
  try{ mt353ResumoSemana = window.mt353ResumoSemana; }catch(e){}
  // linha "Semana:" de Treinos passa a ler o fechamento real (h.at)
  window.mt354Semana = function(){
    const f = window.mt355Fechamento();
    return { decisao:f.decisao.decisao, texto:f.decisao.texto,
      extrasTexto:(f.lift && f.lift.extras) ? f.lift.extras + ' extra(s) à parte.' : '' };
  };
  if(typeof mtGancho === 'function') mtGancho('renderSessions', { depois(){ setTimeout(() => {
    try{
      const el = document.querySelector('.mt354-semana');
      if(el){
        const f = window.mt355Fechamento();
        el.innerHTML = '<b>Semana:</b> ' + esc(f.decisao.texto) +
          ' <button type="button" class="mt355-link" onclick="mt353ResumoSemana()">Fechamento da semana</button>';
      }
    }catch(e){}
  }, 90); }});
})();

// ---------- vídeos automáticos: diagnóstico sem expor a chave ----------
// Correções sobre a RC34: config lida fresca (cache de 7 dias podia guardar
// chave velha), erro HTTP lido e classificado (antes engolido), status
// visível no painel admin e teste de 1 unidade só com clique do admin.
(function(){
  if(typeof document === 'undefined') return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g,
    c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const STATUS_KEY = 'mt355_video_status';
  function gravarStatus(st, detalhe){
    const item = { id:st.id, titulo:st.titulo, proximo:st.proximo,
      detalhe:detalhe || '', em:Date.now() };
    try{ localStorage.setItem(STATUS_KEY, JSON.stringify(item)); }catch(e){}
    return item;
  }
  function lerStatus(){
    try{ return JSON.parse(localStorage.getItem(STATUS_KEY) || 'null'); }catch(e){ return null; }
  }
  async function lerConfigFresca(){
    if(typeof db === 'undefined' || !db) throw { code:'firestore-negado' };
    const snap = await db.collection('config').doc('youtube').get();
    if(!snap.exists) return { apiKey:'', limiteDiario:40 };
    const d = snap.data() || {};
    return { apiKey:String(d.apiKey || ''), limiteDiario:+d.limiteDiario || 40 };
  }
  async function apiYT(caminho, params, apiKey){
    const qs = new URLSearchParams(Object.assign({}, params, { key:apiKey }));
    let r;
    try{ r = await fetch('https://www.googleapis.com/youtube/v3/' + caminho + '?' + qs.toString()); }
    catch(e){ throw { code:'network' }; }
    let corpo = null;
    try{ corpo = await r.json(); }catch(e){}
    if(!r.ok){
      const err = (corpo && corpo.error) || {};
      const reason = err.errors && err.errors[0] && err.errors[0].reason;
      throw { status:r.status, reason:reason || err.status || '',
        message:String(err.message || '').replace(/key=[^&\s]+/gi, 'key=…') };
    }
    return corpo;
  }
  function limiteHoje(limite){
    try{
      const hoje = new Date().toDateString();
      const c = JSON.parse(localStorage.getItem('mt34_yt_cota') || '{}');
      return c.dia === hoje ? (+c.n || 0) >= limite : false;
    }catch(e){ return false; }
  }
  function registrarBusca(){
    try{
      const hoje = new Date().toDateString();
      const c = JSON.parse(localStorage.getItem('mt34_yt_cota') || '{}');
      const n = c.dia === hoje ? (+c.n || 0) + 1 : 1;
      localStorage.setItem('mt34_yt_cota', JSON.stringify({ dia:hoje, n }));
    }catch(e){}
  }
  // busca automática com diagnóstico (aluno continua vendo só o discreto)
  window.mt34BuscarVideoAuto = async function(nome, id){
    try{
      if(typeof videoLinks !== 'undefined' && videoLinks && videoLinks[id]) return null; // admin vence
      try{
        const cache0 = JSON.parse(localStorage.getItem('mt34_videos_auto') || '{}');
        if(cache0[id] && cache0[id].removido) return null; // removido pelo admin não volta
        if(cache0[id] && cache0[id].videoId) return cache0[id];
      }catch(e){}
      let cfg;
      try{ cfg = await lerConfigFresca(); }
      catch(e){ gravarStatus(MT355.videoStatus(e), 'ler config/youtube'); return null; }
      if(!cfg.apiKey){ gravarStatus(MT355.videoStatus({ code:'sem-chave' })); return null; }
      if(limiteHoje(cfg.limiteDiario)){
        gravarStatus(MT355.videoStatus({ code:'limite-aparelho' })); return null;
      }
      const D = typeof MT34D !== 'undefined' ? MT34D : null;
      if(!D) return null;
      let escolhido = null;
      for(const consulta of D.consultas(nome).slice(0, 3)){
        if(limiteHoje(cfg.limiteDiario)) break;
        registrarBusca();
        const busca = await apiYT('search', { part:'snippet', type:'video', maxResults:8,
          videoEmbeddable:'true', videoSyndicated:'true',
          relevanceLanguage:'pt', regionCode:'BR', q:consulta }, cfg.apiKey);
        const ids = (busca.items || []).map(i => i.id && i.id.videoId).filter(Boolean);
        if(!ids.length) continue;
        const vids = await apiYT('videos', { part:'contentDetails,statistics',
          id:ids.join(',') }, cfg.apiKey);
        const canais = {};
        try{
          const chIds = (busca.items || []).map(i => i.snippet && i.snippet.channelId).filter(Boolean);
          if(chIds.length){
            const ch = await apiYT('channels', { part:'statistics', id:[...new Set(chIds)].join(',') }, cfg.apiKey);
            (ch.items || []).forEach(c => { canais[c.id] = +(c.statistics && c.statistics.subscriberCount) || 0; });
          }
        }catch(e){ /* inscritos são só desempate */ }
        const candidatos = (vids.items || []).map(v => {
          const sn = (busca.items || []).find(i => i.id && i.id.videoId === v.id);
          return { videoId:v.id, titulo:sn && sn.snippet && sn.snippet.title,
            canal:sn && sn.snippet && sn.snippet.channelTitle,
            inscritos:canais[sn && sn.snippet && sn.snippet.channelId] || 0,
            duracaoSeg:D.duracaoISO(v.contentDetails && v.contentDetails.duration),
            visualizacoes:+(v.statistics && v.statistics.viewCount) || 0 };
        });
        const cand = D.escolher(candidatos, nome);
        // piso de relevância: título precisa conter metade dos termos do nome
        if(cand){
          const tokens = D.norm(String(nome || '').replace(/\([^)]*\)/g, ''))
            .split(' ').filter(t => t.length > 2);
          const titulo = D.norm(cand.titulo);
          const presentes = tokens.filter(t => titulo.includes(t)).length;
          if(!tokens.length || presentes / tokens.length >= 0.5) escolhido = cand;
        }
        if(escolhido && D.videoBom(escolhido)) break;
      }
      if(!escolhido){
        gravarStatus(MT355.videoStatus({ code:'sem-video' }), nome);
        return null;
      }
      const registro = { nome, videoId:escolhido.videoId, titulo:escolhido.titulo || '',
        canal:escolhido.canal || '', inscritos:escolhido.inscritos || 0,
        duracaoSeg:escolhido.duracaoSeg || 0, pontos:escolhido.pontos || 0,
        automatico:true, criadoEm:Date.now() };
      try{
        await db.collection('videosAutomaticos').doc(id).set(registro);
        gravarStatus(MT355.videoStatus({ code:'ok' }), nome);
      }catch(e){
        gravarStatus(MT355.videoStatus(e), 'gravar videosAutomaticos');
      }
      try{
        const cache = JSON.parse(localStorage.getItem('mt34_videos_auto') || '{}');
        cache[id] = registro;
        localStorage.setItem('mt34_videos_auto', JSON.stringify(cache));
        if(typeof videoLinks !== 'undefined' && videoLinks && !videoLinks[id])
          videoLinks[id] = 'https://www.youtube.com/watch?v=' + registro.videoId;
      }catch(e){}
      return registro;
    }catch(e){
      // erro de API/rede não queima o limite do aparelho
      try{
        const hoje = new Date().toDateString();
        const c = JSON.parse(localStorage.getItem('mt34_yt_cota') || '{}');
        if(c.dia === hoje && +c.n > 0)
          localStorage.setItem('mt34_yt_cota', JSON.stringify({ dia:hoje, n:+c.n - 1 }));
      }catch(_e){}
      gravarStatus(MT355.videoStatus(e), nome);
      return null;
    }
  };
  try{ mt34BuscarVideoAuto = window.mt34BuscarVideoAuto; }catch(e){}

  // teste do admin: menor chamada segura (videos.list = 1 unidade), sem search
  window.mt355TestarVideos = async function(){
    const box = document.getElementById('mt355-video-diag');
    const mostrar = st => {
      gravarStatus(st);
      if(box) box.innerHTML = htmlDiag();
    };
    try{
      let cfg;
      try{ cfg = await lerConfigFresca(); }
      catch(e){ mostrar(MT355.videoStatus(e)); return; }
      if(!cfg.apiKey){ mostrar(MT355.videoStatus({ code:'sem-chave' })); return; }
      try{ await db.collection('videosAutomaticos').limit(1).get(); }
      catch(e){ mostrar(MT355.videoStatus(e)); return; }
      try{
        await apiYT('videos', { part:'id', id:'dQw4w9WgXcQ' }, cfg.apiKey);
        mostrar(MT355.videoStatus({ code:'ok' }));
      }catch(e){ mostrar(MT355.videoStatus(e)); }
    }catch(e){ mostrar(MT355.videoStatus(e)); }
  };
  function htmlDiag(){
    const st = lerStatus();
    const quando = st && st.em
      ? new Date(st.em).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' })
      : '';
    return '<b>Diagnóstico dos vídeos automáticos</b>' +
      (st
        ? `<p>${esc(st.titulo)}${quando ? ' <span class="mt-muted">(' + esc(quando) + ')</span>' : ''}</p>` +
          `<p class="mt-muted">Próximo passo: ${esc(st.proximo)}</p>`
        : '<p class="mt-muted">Ainda sem teste neste aparelho. A chave salva nunca é mostrada aqui.</p>') +
      '<button type="button" class="btn btn-ghost" onclick="mt355TestarVideos()">Testar vídeos automáticos</button>' +
      '<p class="mt-muted" style="font-size:12px">O teste faz a menor chamada possível (não gasta busca). Confira também: API ativada no projeto certo, chave restrita a metatreino.app/* e só à YouTube Data API v3.</p>';
  }
  function injetarDiag(){
    const status = document.getElementById('mt34-yt-status');
    if(!status || document.getElementById('mt355-video-diag')) return;
    const div = document.createElement('div');
    div.id = 'mt355-video-diag';
    div.className = 'mt355-video-diag';
    div.innerHTML = htmlDiag();
    status.after(div);
  }
  if(typeof mtGancho === 'function'){
    mtGancho('openVideoAdmin', { depois(){ setTimeout(injetarDiag, 60); } });
    mtGancho('renderVideoAdmin', { depois(){ setTimeout(injetarDiag, 60); } });
  }
  const obs = new MutationObserver(() => injetarDiag());
  obs.observe(document.documentElement, { childList:true, subtree:true });
})();
