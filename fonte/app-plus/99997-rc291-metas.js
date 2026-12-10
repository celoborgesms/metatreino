// ============================================================================================
// RC 29.1 — Previsão das metas.
// Meta de peso: antes o ritmo era a reta entre a 1ª e a última pesagem dos últimos 35 dias — uma pesagem fora da
// curva (depois de um churrasco, por exemplo) mudava a previsão inteira. Agora:
//  • tendência por Theil–Sen (mediana das inclinações entre pares de pesagens com 3+ dias de distância) nas
//    últimas 8 semanas: uma pesagem isolada não move a mediana;
//  • "peso de tendência" de hoje (a reta robusta no dia de hoje), em vez da última pesagem crua;
//  • faixa de datas (inclinações do 25º ao 75º percentil) e nível de confiança (poucos dados × muita variação);
//  • diferença entre a data prevista e a data desejada — sem nunca sugerir acelerar: se não dá no prazo, o texto
//    sugere rever a data;
//  • aviso de segurança quando o ritmo OBSERVADO passa de 1% do peso por semana (além do aviso antigo do ritmo
//    EXIGIDO pelo prazo).
// Metas de desempenho (RC 26): a regressão semanal continua; ganha a faixa de datas (± erro da inclinação).
// O mesmo cálculo alimenta o Perfil, o Início, a lista de metas e o Meta Assistente. Nenhum dado novo é gravado.
// ============================================================================================
const MP_DIA = 86400000, MP_SEM = 7 * MP_DIA;
function _mpQuantil(arr, q){ const a = arr.slice().sort((x,y)=>x - y); if(!a.length) return 0; const p = (a.length - 1) * q, i = Math.floor(p), f = p - i; return a[i] + ((a[i+1] != null ? a[i+1] : a[i]) - a[i]) * f; }
const _mpKg = (v, d)=>(Math.round(v * Math.pow(10, d == null ? 1 : d)) / Math.pow(10, d == null ? 1 : d)).toFixed(d == null ? 1 : d).replace('.', ',');
// tendência robusta do peso: { n, dias, kgSem, kgSemLo, kgSemHi, nivel, conf, ruido }
function mtPesoTendencia(agora){
  agora = agora || Date.now();
  const W = (state.weights||[]).filter(w=>+w.weight > 0 && +w.date > 0 && w.date <= agora && w.date >= agora - 56*MP_DIA).map(w=>({ t:+w.date, y:+w.weight })).sort((a,b)=>a.t - b.t);
  // várias pesagens no mesmo dia: vale a mediana do dia
  const porDia = {}; W.forEach(p=>{ const k = Math.floor(p.t / MP_DIA); (porDia[k] = porDia[k] || []).push(p); });
  const P = Object.values(porDia).map(L=>({ t: L[0].t, y: _mpQuantil(L.map(p=>p.y), 0.5) })).sort((a,b)=>a.t - b.t);
  const out = { n: P.length, dias: P.length ? Math.round((P[P.length-1].t - P[0].t) / MP_DIA) : 0 };
  if(P.length < 3 || out.dias < 14) return Object.assign(out, { ok:false });
  const sl = [];
  for(let i = 0; i < P.length; i++) for(let j = i + 1; j < P.length; j++){ const dt = (P[j].t - P[i].t) / MP_SEM; if(dt >= 3/7) sl.push((P[j].y - P[i].y) / dt); }
  if(sl.length < 3) return Object.assign(out, { ok:false });
  const kgSem = _mpQuantil(sl, 0.5);
  const inter = _mpQuantil(P.map(p=>p.y - kgSem * (p.t - agora) / MP_SEM), 0.5);   // nível hoje
  const res = P.map(p=>Math.abs(p.y - (inter + kgSem * (p.t - agora) / MP_SEM)));
  const ruido = _mpQuantil(res, 0.5) * 1.4826;   // desvio robusto (MAD)
  const lo = _mpQuantil(sl, 0.25), hi = _mpQuantil(sl, 0.75);
  // confiança: quantidade e duração dos registros + quanto a variação do dia a dia "esconde" a tendência
  const sinal = Math.abs(kgSem) * out.dias / 7;
  let conf = 'baixa';
  if(P.length >= 6 && out.dias >= 28 && sinal >= 2 * ruido) conf = 'boa';
  else if(P.length >= 4 && out.dias >= 21 && sinal >= ruido) conf = 'media';
  return Object.assign(out, { ok:true, kgSem, kgSemLo:lo, kgSemHi:hi, nivel:inter, conf, ruido });
}
// previsão para um peso desejado: { estavel, chega, dataMeio, dataCedo, dataTarde, semMeio, foraFaixa }
function mtPesoPrevisao(T, alvo, agora){
  agora = agora || Date.now();
  if(!T || !T.ok) return null;
  const falta = alvo - T.nivel; const sentido = Math.sign(falta);
  if(Math.abs(falta) < 0.3) return { chega:true, jaPerto:true };
  if(Math.abs(T.kgSem) < 0.05 || Math.sign(T.kgSem) !== sentido) return { estavel: Math.abs(T.kgSem) < 0.05, contra: Math.sign(T.kgSem) !== sentido && Math.abs(T.kgSem) >= 0.05 };
  const sem = v=>(v && Math.sign(v) === sentido && Math.abs(v) >= 0.02) ? falta / v : null;
  const sM = sem(T.kgSem); const rap = sentido > 0 ? T.kgSemHi : T.kgSemLo; const len = sentido > 0 ? T.kgSemLo : T.kgSemHi;
  const sC = sem(rap) != null ? Math.min(sem(rap), sM) : sM, sT = sem(len);
  const d = s=>s == null ? null : agora + s * MP_SEM;
  return { chega:true, semMeio:sM, dataMeio:d(sM), dataCedo:d(sC), dataTarde: sT != null ? d(Math.max(sT, sM)) : null, longe: sM > 78 };
}
const _mpMes = t=>new Date(t).toLocaleDateString('pt-BR', { day:'numeric', month:'short' }).replace('.', '');
const _mpMesAno = t=>{ const d = new Date(t); return d.toLocaleDateString('pt-BR', { month:'short', year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined }).replace('.', ''); };

(function(){
  const _st = window.mtMetaPesoStatus; if(typeof _st !== 'function') return;
  window.mtMetaPesoStatus = function(){
    const R = _st.apply(this, arguments); if(!R) return R;
    try{
      const m = R.m; const T = mtPesoTendencia(); R.tend = T;
      if(R.status === 'Meta atingida' || R.status === 'Prazo encerrado') return R;
      const fmt = v=>(v >= 0 ? '+' : '−') + _mpKg(Math.abs(v), 2);
      const precisa = R.sem > 0 ? R.falta / R.sem : 0;
      if(!T.ok){
        R.status = `Faltam ${_mpKg(Math.abs(R.falta))} kg · para prever, registre o peso 1–2× por semana durante 3 semanas (agora: ${T.n} pesage${T.n === 1 ? 'm' : 'ns'} em ${T.dias} dias)`;
        R.prev = { ok:false };
        return R;
      }
      const PV = mtPesoPrevisao(T, m.kg);
      R.prev = Object.assign({ ok:true, conf:T.conf, kgSem:T.kgSem, nivel:T.nivel }, PV || {});
      const ritmo = `ritmo ${fmt(T.kgSem)} kg/sem`;
      if(PV && PV.jaPerto){ R.status = `Pela tendência você já está a menos de 0,3 kg da meta · ${ritmo}`; }
      else if(!PV || !PV.chega){
        R.status = PV && PV.contra ? `Nas últimas semanas o peso foi no sentido contrário da meta (${ritmo})` : `Peso estável nas últimas semanas (${ritmo}) — nesse ritmo a meta não chega`;
      } else if(PV.longe){ R.status = `No ritmo atual (${fmt(T.kgSem)} kg/sem) levaria mais de 1 ano e meio`; }
      else {
        const faixa = PV.dataTarde && Math.abs(PV.dataTarde - PV.dataCedo) > 10*MP_DIA ? `entre ${_mpMes(PV.dataCedo)} e ${_mpMes(PV.dataTarde)}` : `por volta de ${_mpMes(PV.dataMeio)}`;
        const dif = Math.round((PV.dataMeio - m.ate) / MP_SEM);
        const prazo = dif <= 0 ? (dif < -1 ? `${-dif} semanas antes do prazo` : 'dentro do prazo') : `${dif === 1 ? '1 semana' : dif + ' semanas'} depois do prazo`;
        R.status = `Previsão: ${faixa} · ${prazo} · ${ritmo}`;
        R.prev.difSem = dif;
        if(dif > 1) R.prev.dica = 'Se o prazo puder mudar, ajustar a data é mais seguro do que apertar o ritmo.';
      }
      R.prev.confTxt = { boa:'confiança boa', media:'confiança média', baixa:'confiança baixa (poucas pesagens ou muita variação)' }[T.conf];
      // segurança: ritmo observado acima de 1% do peso por semana (perda ou ganho)
      if(Math.abs(T.kgSem) > T.nivel * 0.01){
        R.prev.alerta = T.kgSem < 0
          ? `Você está perdendo ${_mpKg(-T.kgSem, 2)} kg por semana, acima de 1% do seu peso. Não tente acelerar: um ritmo assim por várias semanas pede acompanhamento de um nutricionista ou médico.`
          : `Você está ganhando ${_mpKg(T.kgSem, 2)} kg por semana, acima de 1% do seu peso. Vale conversar com um nutricionista ou médico sobre esse ritmo.`;
      }
      R.precisa = precisa;
    }catch(e){ console.log('meta de peso (previsão):', e); }
    return R;
  };
})();
(function(){
  const _h = window.mtMetaPesoHTML; if(typeof _h !== 'function') return;
  window.mtMetaPesoHTML = function(){
    let t = _h.apply(this, arguments);
    try{
      const S = mtMetaPesoStatus(); if(!S || !S.prev || !S.prev.ok) return t;
      const extra = [S.prev.confTxt ? `<span class="mp-conf mp-conf-${S.tend.conf}">${S.prev.confTxt}</span>` : '', S.prev.dica ? `<span>${S.prev.dica}</span>` : ''].filter(Boolean).join(' · ');
      if(extra) t = t.replace(/(<p class="mp-st">[\s\S]*?<\/p>)/, `$1<p class="mp-st2">${extra}</p>`);
      if(S.prev.alerta) t = t.replace(/(<div class="mp-bt">)/, `<p class="mp-av mp-av-ritmo">⚠️ ${S.prev.alerta}</p>$1`);
      // "Agora" mostra a pesagem e, se a tendência diferir, o peso de tendência
      if(S.tend && S.tend.ok && Math.abs(S.tend.nivel - S.atual) >= 0.4) t = t.replace(/Agora: ([\d,]+) kg/, `Agora: $1 kg (tendência ${_mpKg(S.tend.nivel)} kg)`);
    }catch(e){}
    return t;
  };
})();

// ---------- metas de desempenho: faixa de datas ----------
(function(){
  const _p = window.mdPrevisao; if(typeof _p !== 'function') return;
  window.mdPrevisao = function(m, S){
    const PV = _p.apply(this, arguments);
    try{
      if(!PV || !PV.ok || PV.semTendencia || !PV.quando) return PV;
      S = S || mdSerie(m);
      const desde = Math.min(m.criadaEm || Date.now(), Date.now() - 56*MP_DIA);
      const sem = {}; S.filter(p=>p.t >= desde).forEach(p=>{ const k = Math.floor(p.t / MP_SEM); if(!sem[k] || mdMelhor(m, p.v, sem[k].v) === p.v && p.v !== sem[k].v) sem[k] = p; });
      const P = Object.values(sem).sort((a,b)=>a.t - b.t); const n = P.length; if(n < 4) return PV;
      const xs = P.map(p=>(p.t - P[0].t) / MP_DIA), ys = P.map(p=>p.v);
      const mx = xs.reduce((a,b)=>a + b, 0) / n; const sxx = xs.reduce((s,x)=>s + (x - mx) ** 2, 0);
      const res = xs.map((x,i)=>ys[i] - (PV.b + PV.a * x)); const s2 = res.reduce((s,r)=>s + r*r, 0) / Math.max(1, n - 2);
      const se = sxx ? Math.sqrt(s2 / sxx) : 0;
      const quando = a=>P[0].t + ((m.alvo - PV.b) / a) * MP_DIA;
      const melhora = a=>m.tipo === 'forca' ? a > 0.0005 : a < -0.0005;
      const aR = PV.a + (m.tipo === 'forca' ? se : -se), aL = PV.a - (m.tipo === 'forca' ? se : -se);
      PV.cedo = Math.max(Date.now(), quando(aR));
      PV.tarde = melhora(aL) ? Math.max(PV.quando, quando(aL)) : null;   // null = pode nem chegar no ritmo mais lento
    }catch(e){}
    return PV;
  };
  const _t = window.mdPrevisaoTxt; if(typeof _t !== 'function') return;
  window.mdPrevisaoTxt = function(m, PV){
    const t = _t.apply(this, arguments);
    try{
      if(!PV || !PV.ok || PV.semTendencia || PV.longe || !PV.cedo) return t;
      const faixa = PV.tarde && PV.tarde - PV.cedo > 20*MP_DIA ? `entre <b>${_mpMesAno(PV.cedo)}</b> e <b>${PV.tarde - Date.now() > 540*MP_DIA ? 'mais de 1 ano e meio' : _mpMesAno(PV.tarde)}</b>` : null;
      if(!faixa && PV.tarde) return t;
      return t.replace(/por volta de <b>[^<]+<\/b>/, `por volta de <b>${_mdMes(PV.quando)}</b> (${faixa || 'no ritmo mais lento das últimas semanas, talvez não chegue'})`);
    }catch(e){ return t; }
  };
})();

// ---------- Meta Assistente: "minha meta" inclui peso e desempenho ----------
function rc291MetasTexto(){
  const L = [];
  try{
    const S = mtMetaPesoStatus();
    if(S){
      let t = `⚖️ <b>Meta de peso:</b> ${_mpKg(S.atual)} → ${_mpKg(S.m.kg)} kg até ${new Date(S.m.ate).toLocaleDateString('pt-BR')} (${S.pct}%). ${mtEsc(S.status)}.`;
      if(S.prev && S.prev.confTxt) t += ` <span style="opacity:.8">(${S.prev.confTxt})</span>`;
      if(S.prev && S.prev.dica) t += ` ${S.prev.dica}`;
      if(S.prev && S.prev.alerta) t += `<br>⚠️ ${S.prev.alerta}`;
      if(S.aviso) t += `<br>⚠️ ${S.aviso}`;
      L.push(t);
    }
  }catch(e){}
  try{
    (typeof mdAtivas === 'function' ? mdAtivas() : []).slice(0, 3).forEach(m=>{
      const at = mdAtual(m); const PV = mdPrevisao(m);
      L.push(`🎯 <b>${_mdTitulo(m)}:</b> ${_mdValor(m, at)} → ${_mdValor(m, m.alvo)}. ${mdPrevisaoTxt(m, PV)}`);
    });
  }catch(e){}
  return L;
}
(function(){
  const _m = MA_ANSWERS.meta;
  MA_ANSWERS.meta = function(){
    const base = typeof _m === 'function' ? _m.apply(this, arguments) : '';
    const L = rc291MetasTexto();
    return L.length ? `${base}<br><br>${L.join('<br><br>')}` : base;
  };
  if(typeof maInterpret === 'function'){
    const _i = maInterpret;
    maInterpret = function(txt){
      const t = mtNorm(txt); const has = (...w)=>w.some(x=>t.includes(x));
      if(has('meta de peso','peso desejado','quando vou chegar','quando chego','previsao da meta','previsao do peso','vou bater a meta','vou atingir')) return 'meta';
      return _i(txt);
    };
  }
})();
(function(){ if(document.getElementById('rc291-metas-css')) return; const s = document.createElement('style'); s.id = 'rc291-metas-css';
s.textContent = `.mp-card .mp-st2{margin:2px 0 0;font-size:12px;color:var(--text-dim);line-height:1.4}
.mp-card .mp-conf{font-weight:600}.mp-card .mp-conf-boa{color:#3fb27f}.mp-card .mp-conf-media{color:#e0a63a}
.mp-card .mp-av-ritmo{margin-top:6px}`;
document.head.appendChild(s); })();
Object.assign(window, { mtPesoTendencia, mtPesoPrevisao, rc291MetasTexto });
