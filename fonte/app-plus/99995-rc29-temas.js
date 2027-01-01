// ============================================================================================
// RC 29 · Etapa E — temas: de 13 para 11 (9 permanentes + Natal e Ano Novo, sazonais).
//  • Oceano → Clássico: mesma estrutura (azul-noite, destaque frio, segunda cor dourada); só mudava o tom.
//  • Aurora → Ametista: os dois violetas. Fica o Ametista (o mais trabalhado: cartões e contraste próprios),
//    que passa a ser GRÁTIS — assim quem usava a Aurora de graça não perde nada nem cai num tema pago.
// Migração segura com o mecanismo da RC 25.1 (MT_TEMA_SAIU + mtTemaMigra): troca no aparelho
// (metatreino_theme, metatreino_tema_fora_natal, mt_tema_conf) e na conta (prefs.tema, prefs.temaForaNatal,
// prefs.temaPremium). Além disso, normalizaTema entende os nomes antigos: qualquer leitura de "oceano" ou
// "aurora" (cópia antiga, outro aparelho, abertura antes da conta responder) vira o tema unificado — nunca o
// padrão. A escolha antiga fica em prefs.temaUnificado (de, para, data) e a pessoa vê um aviso UMA vez.
// O CSS de aurora/oceano continua no index.html nesta versão: uma página antiga em cache que ainda aplique
// o nome antigo não fica sem cores. Pode sair numa versão futura.
// ============================================================================================
const RC29_TEMAS_SAIRAM = { oceano:'classico', aurora:'ametista' };
try{ Object.assign(MT_TEMA_SAIU, RC29_TEMAS_SAIRAM); }catch(e){ console.log('temas (rc29):', e); }
(function(){
  const _n = window.normalizaTema; if(typeof _n !== 'function') return;
  window.normalizaTema = function(t){ return _n.call(this, (t && MT_TEMA_SAIU[t]) || t); };
})();
try{
  Object.keys(RC29_TEMAS_SAIRAM).forEach(k=>{ delete THEMES[k]; });
  [typeof TEMAS_GRATIS !== 'undefined' && TEMAS_GRATIS, typeof TEMAS_NOTURNOS !== 'undefined' && TEMAS_NOTURNOS, typeof TEMA_ORDEM_CAD !== 'undefined' && TEMA_ORDEM_CAD]
    .forEach(L=>{ if(Array.isArray(L)) Object.keys(RC29_TEMAS_SAIRAM).forEach(k=>{ const i = L.indexOf(k); if(i >= 0) L.splice(i, 1); }); });
  if(THEMES.ametista){ THEMES.ametista.premium = false; THEMES.ametista.sub = 'Escuro · ametista e menta'; }
  if(typeof TEMAS_GRATIS !== 'undefined' && !TEMAS_GRATIS.includes('ametista')) TEMAS_GRATIS.push('ametista');
  if(typeof TEMA_ORDEM_CAD !== 'undefined' && !TEMA_ORDEM_CAD.includes('ametista')) TEMA_ORDEM_CAD.push('ametista');
  if(THEMES.classico) THEMES.classico.sub = 'Escuro · verde e âmbar';
}catch(e){ console.log('temas (rc29):', e); }
// guarda a escolha antiga e avisa uma vez
let _rc29TemaDe = null;
(function(){
  const _m = window.mtTemaMigra; if(typeof _m !== 'function') return;
  window.mtTemaMigra = function(){
    let de = null;
    try{
      const P = state && state.prefs;
      de = (P && ['tema', 'temaForaNatal', 'temaPremium'].map(k=>P[k]).find(v=>RC29_TEMAS_SAIRAM[v]))
        || ['metatreino_theme', 'mt_tema_conf'].map(k=>{ try{ return localStorage.getItem(k); }catch(e){ return null; } }).find(v=>RC29_TEMAS_SAIRAM[v]) || null;
      if(de) _rc29TemaDe = de; else de = _rc29TemaDe;
      if(de && P && state.user && !P.temaUnificado) P.temaUnificado = { de, para:RC29_TEMAS_SAIRAM[de], em:Date.now() };
    }catch(e){}
    const r = _m.apply(this, arguments);
    try{
      const u = state && state.prefs && state.prefs.temaUnificado;
      if(u && !u.avisado && state.user){
        u.avisado = Date.now();
        const nome = { oceano:'Oceano', aurora:'Aurora' }[u.de] || u.de, novo = (THEMES[u.para] || {}).nome || u.para;
        setTimeout(()=>{ try{ toast(`O tema ${nome} foi unificado ao ${novo}. Dá para trocar em Perfil › Aparência.`, 5000); }catch(e){} }, 2500);
        try{ saveData(); }catch(e){}
      }
    }catch(e){}
    return r;
  };
})();
try{ mtTemaMigra(); }catch(e){}
Object.assign(window, { RC29_TEMAS_SAIRAM });
