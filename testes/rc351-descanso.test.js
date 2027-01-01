#!/usr/bin/env node
// RC 35.1 — lógica pura + fiação simulada da vibração/notificação do descanso.
// Não prova notificação real do Android nem que o motor vibra: prova payload,
// decisão, dedupe, persistente, ações e limites no código entregue.
// Uso: node testes/rc351-descanso.test.js
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const M = require('../fonte/app-plus/999999-rc351-descanso-notificacao.js');
let ok = 0; const falhas = [];
function conf(nome, fn){ try{ fn(); ok++; console.log('  ok  ', nome); }
  catch(e){ falhas.push(nome); console.log('  FALHA', nome, '—', e.message); } }
const assincronos = [];
function confAsync(nome, fn){ assincronos.push(Promise.resolve().then(fn)
  .then(()=>{ ok++; console.log('  ok  ', nome); })
  .catch(e=>{ falhas.push(nome); console.log('  FALHA', nome, '—', e.message); })); }
const T0 = new Date(2026, 11, 16, 12, 36, 0).getTime();

console.log('Payload final: mesmo caminho do teste que vibrou');
conf('final visível e escondido: silent=false, padrão forte repetido, renotify, tag por fimEm', () => {
  for(const visivel of [true, false]){
    const d = M.decisaoFim({ atrasoMs:500, ligado:true, permissao:'granted', visivel, fimEm:T0 });
    assert.strictEqual(d.notificar, true);
    assert.strictEqual(d.vibrarReserva, false);
  }
  const p = M.payloadFinal({ nome:'Supino Reto', proximaSerie:3, fimEm:T0, maxActions:3, icone:'i.png' });
  assert.strictEqual(p.titulo, 'Descanso acabou');
  assert.strictEqual(p.opcoes.silent, false);
  assert.strictEqual(p.opcoes.renotify, true);
  assert.deepStrictEqual(p.opcoes.vibrate, [450,150,450,150,650]);
  assert.strictEqual(p.opcoes.tag, 'mt-descanso-fim-' + T0);
  assert.ok(p.opcoes.body.includes('3ª') && p.opcoes.body.includes('Supino Reto'));
  assert.deepStrictEqual(p.opcoes.actions.map(a=>a.action), ['abrir']);
});
conf('teste usa o mesmo payload essencial do fim real', () => {
  const real = M.payloadFinal({ nome:'Remada', fimEm:T0, maxActions:3 });
  const teste = M.payloadFinal({ fimEm:T0, teste:true, maxActions:3 });
  for(const k of ['silent','renotify','vibrate','requireInteraction'])
    assert.deepStrictEqual(teste.opcoes[k], real.opcoes[k], k);
  assert.strictEqual(teste.titulo, real.titulo);
  assert.ok(teste.opcoes.body.includes('teste'));
});
conf('sem permissão: reserva navigator.vibrate; escondido guarda pendente', () => {
  const vis = M.decisaoFim({ atrasoMs:500, ligado:true, permissao:'denied', visivel:true, fimEm:T0 });
  assert.deepStrictEqual([vis.notificar, vis.vibrarReserva, vis.guardarPendente], [false,true,false]);
  const esc = M.decisaoFim({ atrasoMs:500, ligado:true, permissao:'default', visivel:false, fimEm:T0 });
  assert.deepStrictEqual([esc.notificar, esc.vibrarReserva, esc.guardarPendente], [false,true,true]);
});
conf('vibrar desligado, dedupe e janela de volta de 5 min', () => {
  assert.strictEqual(M.decisaoFim({ atrasoMs:0, ligado:false, permissao:'granted', visivel:true, fimEm:T0 }).motivo,
    'vibracao-desligada');
  assert.strictEqual(M.decisaoFim({ atrasoMs:0, ligado:true, permissao:'granted', visivel:true,
    fimEm:T0, jaAvisadoFimEm:T0 }).motivo, 'ja-avisado');
  assert.strictEqual(M.deveAvisarAoVoltar(T0, T0 + 4*60000, 0, true), true);
  assert.strictEqual(M.deveAvisarAoVoltar(T0, T0 + 5*60000, 0, true), false);
  assert.strictEqual(M.deveAvisarAoVoltar(T0, T0 + 3600000, 0, true), false);
  assert.strictEqual(M.decisaoFim({ atrasoMs:3600000, ligado:true, permissao:'granted',
    visivel:true, fimEm:T0 }).motivo, 'tarde-demais');
});

console.log('Persistente do cronômetro');
conf('silenciosa, horário exato de término, restante e ações por maxActions', () => {
  const p = M.payloadCronometro({ nome:'Agachamento', fimEm:T0 + 90000, restanteSeg:90,
    maxActions:3, agora:T0 });
  assert.strictEqual(p.opcoes.silent, true);
  assert.strictEqual(p.opcoes.vibrate, undefined);
  assert.strictEqual(p.opcoes.renotify, false);
  assert.strictEqual(p.opcoes.requireInteraction, true);
  assert.strictEqual(p.opcoes.tag, 'mt-descanso-cronometro');
  assert.ok(p.opcoes.body.includes('Faltam 1:30'));
  assert.ok(p.opcoes.body.includes('termina às ' + M.horaTermino(T0 + 90000)));
  assert.deepStrictEqual(p.opcoes.actions.map(a=>a.action), ['abrir','mais30','pular']);
  assert.deepStrictEqual(M.payloadCronometro({ fimEm:T0, restanteSeg:60, maxActions:2 }).opcoes.actions.map(a=>a.action),
    ['abrir','mais30']);
  assert.strictEqual(M.payloadCronometro({ fimEm:T0, restanteSeg:60, maxActions:0 }).opcoes.actions, undefined);
  const pz = M.payloadCronometro({ nome:'Supino', fimEm:T0, restanteSeg:45, pausado:true, maxActions:3 });
  assert.strictEqual(pz.titulo, 'Descanso pausado');
  assert.ok(pz.opcoes.body.includes('Pausado com 0:45'));
});
conf('atualiza em marcos de 15 s; interruptor padrão ligado', () => {
  assert.strictEqual(M.deveAtualizarCronometro(T0, T0 + 14999, false), false);
  assert.strictEqual(M.deveAtualizarCronometro(T0, T0 + 15000, false), true);
  assert.strictEqual(M.deveAtualizarCronometro(T0, T0 + 1, true), true);
  assert.strictEqual(M.cronometroLigado(null), true);
  assert.strictEqual(M.cronometroLigado('1'), true);
  assert.strictEqual(M.cronometroLigado('0'), false);
});
conf('trigger só com suporte real; intenção só para o descanso exato válido', () => {
  assert.strictEqual(M.suporteTrigger({ timestampTrigger:true, showTrigger:true }), true);
  assert.strictEqual(M.suporteTrigger({ timestampTrigger:true, showTrigger:false }), false);
  assert.strictEqual(M.suporteTrigger(null), false);
  assert.strictEqual(M.intencaoValida('mais30', T0, { fim:T0, pausa:null }, T0 - 1000), true);
  assert.strictEqual(M.intencaoValida('pular', T0, { fim:T0, pausa:45 }, T0 + 999999), true);
  assert.strictEqual(M.intencaoValida('mais30', T0, { fim:T0 + 30000, pausa:null }, T0 - 1000), false);
  assert.strictEqual(M.intencaoValida('mais30', T0, { fim:T0, pausa:null }, T0 + 1000), false);
  assert.strictEqual(M.intencaoValida('abrir', T0, { fim:T0, pausa:null }, T0 - 1000), false);
});
conf('ligação no código entregue: hooks, SW com ações, versão 35.x/36.x, camada 35.1 sem código da RC36', () => {
  const raiz = path.join(__dirname, '..');
  const fonte = fs.readFileSync(path.join(raiz, 'fonte/app-plus/999999-rc351-descanso-notificacao.js'), 'utf8');
  ['startRestTimer','stopRestTimer','restAjusta','restPausa','openSomFim'].forEach(n =>
    assert.ok(fonte.includes("mtGancho('" + n + "'"), 'sem gancho ' + n));
  assert.ok(fonte.includes('window.restTermina = function()'), 'fim não substituído explicitamente');
  assert.ok(!/rc36/i.test(fonte), 'camada RC36 vazou');
  const sw = fs.readFileSync(path.join(raiz, 'service-worker.js'), 'utf8');
  assert.ok(sw.includes("mt351-descanso-acao") && sw.includes("acao === 'mais30'"), 'SW sem ações');
  const v = (/const APP_VERSION = '(20\d\d\.[\w.-]+)'/.exec(sw) || [])[1];
  assert.ok(v, 'SW sem versão');
  const idx = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
  assert.ok(idx.includes('app.js?v=' + v), 'index e SW com versões diferentes');
});

// ---------- fiação simulada (vm): entradas reais start/ajusta/pausa/stop/fim ----------
const fonte = fs.readFileSync(path.join(__dirname, '..',
  'fonte/app-plus/999999-rc351-descanso-notificacao.js'), 'utf8');
function ambiente(opcoes){
  opcoes = opcoes || {};
  const store = new Map(), session = new Map(), timers = [], listeners = {};
  const chamadas = { vibrate:[], toast:[], beep:0 };
  const notificacoes = [];
  const reg = { maxActions: opcoes.maxActions == null ? 3 : opcoes.maxActions,
    showNotification: async (titulo, opts)=>{
      const n = { titulo, tag:opts.tag, opcoes:opts, fechada:false, close(){ this.fechada = true; } };
      notificacoes.push(n); return n;
    },
    getNotifications: async (q)=> notificacoes.filter(n=> !n.fechada && (!q || !q.tag || n.opcoes.tag === q.tag))
  };
  const sb = {};
  let agora = Date.now();
  sb.Date = class extends Date {
    constructor(...args){ super(...(args.length ? args : [agora])); }
    static now(){ return agora; }
  };
  sb.window = sb; sb.console = console;
  sb.setTimeout = (fn, ms)=>{ timers.push({ fn, ms }); return timers.length; };
  sb.clearTimeout = ()=>{};
  sb.setInterval = (fn, ms)=>{ timers.push({ fn, ms, intervalo:true }); return timers.length; };
  sb.clearInterval = ()=>{};
  sb.localStorage = { getItem:k=> store.has(k) ? store.get(k) : null,
    setItem:(k,v)=> store.set(k, String(v)), removeItem:k=> store.delete(k) };
  sb.sessionStorage = { getItem:k=> session.has(k) ? session.get(k) : null,
    setItem:(k,v)=> session.set(k, String(v)), removeItem:k=> session.delete(k) };
  sb.navigator = { vibrate:p=>{ chamadas.vibrate.push(p); return true; },
    serviceWorker:{ ready:Promise.resolve(reg), getRegistrations: async ()=> [reg],
      addEventListener:(t, fn)=>{ listeners['sw:' + t] = fn; } } };
  sb.Notification = function(){}; sb.Notification.permission = opcoes.permissao || 'granted';
  sb.Notification.requestPermission = async ()=> sb.Notification.permission;
  if(opcoes.trigger){
    sb.TimestampTrigger = class { constructor(ts){ this.timestamp = ts; } };
    sb.Notification.prototype.showTrigger = null;
  }
  sb.document = { visibilityState: opcoes.visivel === false ? 'hidden' : 'visible',
    baseURI:'https://metatreino.app/',
    getElementById:()=> null,
    createElement:()=> ({ className:'', setAttribute(){}, remove(){} }),
    body:{ appendChild(){} },
    addEventListener:(t, fn)=>{ listeners[t] = fn; } };
  sb.location = { href:'https://metatreino.app/' };
  sb.history = { replaceState(){} };
  sb.addEventListener = (t, fn)=>{ listeners['win:' + t] = fn; };
  sb.toast = t=> chamadas.toast.push(t);
  sb.mtEsc = s=> String(s == null ? '' : s);
  sb.mtGancho = (nome, g)=>{
    const orig = sb[nome]; if(typeof orig !== 'function') return;
    sb[nome] = function(){
      if(g.antes) g.antes.apply(this, arguments);
      const r = orig.apply(this, arguments);
      if(g.depois) g.depois.apply(this, arguments);
      return r;
    };
  };
  // núcleo simulado com a mesma semântica de estado do app.js
  sb.restTimerInt = null; sb.restFimEm = 0; sb.restPausaRestante = null;
  sb.restNomeEx = ''; sb.restTotalSeg = 0; sb.restMuted = false;
  sb.restSomAgendado = null; sb.restAudioCtx = null; sb.curLog = null;
  sb.mtAvisoReg = async ()=> reg;   // o registro do service worker de avisos vive na parte rc32 desde a 36.61
  sb.restVibrarLigado = ()=> store.get('mt_descanso_vibrar') !== '0';
  sb.restRestante = ()=> sb.restPausaRestante != null ? sb.restPausaRestante
    : Math.max(0, Math.ceil((sb.restFimEm - Date.now()) / 1000));
  sb.startRestTimer = (seg, nome)=>{ sb.stopRestTimer();
    sb.restTotalSeg = seg; sb.restNomeEx = nome || ''; sb.restPausaRestante = null;
    sb.restFimEm = Date.now() + seg * 1000; sb.restTimerInt = 1; };
  sb.stopRestTimer = ()=>{ sb.restTimerInt = null; sb.restPausaRestante = null;
    store.delete('mt_descanso'); };
  sb.restAjusta = d=>{ if(!sb.restTimerInt) return;
    if(sb.restPausaRestante != null) sb.restPausaRestante = Math.max(5, sb.restPausaRestante + d);
    else sb.restFimEm += d * 1000; };
  sb.restPausa = ()=>{ if(!sb.restTimerInt) return;
    if(sb.restPausaRestante == null) sb.restPausaRestante = sb.restRestante();
    else { sb.restFimEm = Date.now() + sb.restPausaRestante * 1000; sb.restPausaRestante = null; } };
  sb.restTermina = ()=>{ chamadas.fimAntigo = (chamadas.fimAntigo || 0) + 1; };
  sb.playRestBeep = ()=>{ chamadas.beep++; };
  sb.openSomFim = ()=>{};
  vm.createContext(sb);
  vm.runInContext(fonte, sb);
  const espera = ()=> new Promise(r=> setImmediate(r));
  return { sb, store, session, timers, listeners, chamadas, notificacoes, reg, espera,
    setAgora:v=>{ agora = v; }, agora:()=>agora };
}
const finais = ns => ns.filter(n=> String(n.opcoes.tag).startsWith('mt-descanso-fim-'));
const cronos = ns => ns.filter(n=> n.opcoes.tag === 'mt-descanso-cronometro');

console.log('Fiação simulada');
confAsync('avisos de fim não se acumulam: só o último fica na barra', async () => {
  const a = ambiente();
  for(let k = 0; k < 4; k++){ a.sb.startRestTimer(60 + k, 'Supino'); a.setAgora(a.sb.restFimEm + 100); a.sb.restTermina(); for(let i = 0; i < 20; i++) await a.espera(); }
  assert.strictEqual(finais(a.notificacoes).length, 4); assert.strictEqual(finais(a.notificacoes).filter(n => !n.fechada).length, 1);
  a.sb.startRestTimer(60, 'Supino'); for(let i = 0; i < 20; i++) await a.espera();
  assert.strictEqual(finais(a.notificacoes).filter(n => !n.fechada).length, 0);
});
confAsync('iniciar cria persistente silenciosa; ajustar/pausar atualiza; pular fecha', async () => {
  const a = ambiente();
  a.sb.startRestTimer(90, 'Supino Reto'); await a.espera(); await a.espera();
  assert.strictEqual(cronos(a.notificacoes).length, 1);
  assert.strictEqual(cronos(a.notificacoes)[0].opcoes.silent, true);
  assert.ok(cronos(a.notificacoes)[0].opcoes.body.includes('termina às'));
  const fim1 = a.sb.restFimEm;
  a.sb.restAjusta(15); await a.espera(); await a.espera();
  assert.strictEqual(a.sb.restFimEm, fim1 + 15000);
  assert.ok(cronos(a.notificacoes).length >= 2, 'ajuste não atualizou a persistente');
  a.sb.restPausa(); await a.espera(); await a.espera();
  assert.ok(cronos(a.notificacoes).at(-1).titulo.includes('pausado'));
  a.sb.restPausa(); await a.espera(); await a.espera();
  assert.ok(cronos(a.notificacoes).at(-1).titulo.includes('andamento'));
  a.sb.stopRestTimer(); await a.espera(); await a.espera();
  assert.ok(cronos(a.notificacoes).every(n=> n.fechada), 'persistente não fechou ao pular');
});
confAsync('fim visível manda notificação vibrante uma vez e fecha a persistente', async () => {
  const a = ambiente();
  a.sb.curLog = { exName:'Supino Reto', entry:{ sets:[{}, {}, {}] }, feitas:[true, true, false] };
  a.sb.startRestTimer(60, 'Supino Reto'); await a.espera(); await a.espera();
  a.sb.restFimEm = Date.now() - 500;
  a.sb.restTermina(); await a.espera(); await a.espera(); await a.espera();
  assert.strictEqual(finais(a.notificacoes).length, 1);
  assert.strictEqual(finais(a.notificacoes)[0].opcoes.silent, false);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(finais(a.notificacoes)[0].opcoes.vibrate)), [450,150,450,150,650]);
  assert.ok(finais(a.notificacoes)[0].opcoes.body.includes('3ª'));
  assert.ok(cronos(a.notificacoes).every(n=> n.fechada));
  assert.strictEqual(a.chamadas.vibrate.length, 0, 'duplicou com navigator.vibrate');
  assert.strictEqual(a.chamadas.fimAntigo || 0, 0, 'decisão antiga competiu');
  a.sb.restTermina(); await a.espera(); await a.espera();
  assert.strictEqual(finais(a.notificacoes).length, 1, 'dedupe falhou');
  const diag = JSON.parse(a.store.get('mt351_notif_ultimo'));
  assert.strictEqual(diag.tipo, 'fim'); assert.strictEqual(diag.ok, true);
});
confAsync('teste usa o mesmo caminho; sem permissão o fim vibra pela reserva', async () => {
  const a = ambiente();
  await a.sb.mt32TestarNotificacao(); await a.espera();
  const t = a.notificacoes.find(n=> n.opcoes.tag === 'mt-descanso-teste');
  assert.ok(t && t.opcoes.silent === false && t.opcoes.renotify === true);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(t.opcoes.vibrate)), [450,150,450,150,650]);
  const b = ambiente({ permissao:'denied', visivel:false });
  b.sb.startRestTimer(60, 'Remada'); await b.espera();
  assert.strictEqual(cronos(b.notificacoes).length, 0, 'persistente sem permissão');
  b.sb.restFimEm = Date.now() - 1000;
  b.sb.restTermina(); await b.espera(); await b.espera();
  assert.strictEqual(finais(b.notificacoes).length, 0);
  assert.strictEqual(b.chamadas.vibrate.length, 1, 'reserva não vibrou');
  assert.ok(b.store.get('mt351_descanso_pendente'), 'pendente não guardado');
  b.sb.document.visibilityState = 'visible';
  await b.sb.mt351AvisarPendente(); await b.espera();
  assert.strictEqual(b.chamadas.vibrate.length, 2, 'volta não avisou');
  assert.strictEqual(b.store.get('mt351_descanso_pendente'), undefined);
});
confAsync('vibrar desligado: sem final vibrante; persistente segue interruptor próprio', async () => {
  const a = ambiente();
  a.store.set('mt_descanso_vibrar', '0');
  a.sb.startRestTimer(60, 'Supino'); await a.espera(); await a.espera();
  assert.strictEqual(cronos(a.notificacoes).length, 1, 'persistente silenciosa devia continuar');
  a.sb.restFimEm = Date.now() - 100;
  a.sb.restTermina(); await a.espera(); await a.espera();
  assert.strictEqual(finais(a.notificacoes).length, 0);
  assert.strictEqual(a.chamadas.vibrate.length, 0);
  const b = ambiente();
  b.store.set('mt_descanso_notif_cronometro', '0');
  b.sb.startRestTimer(60, 'Supino'); await b.espera(); await b.espera();
  assert.strictEqual(cronos(b.notificacoes).length, 0, 'interruptor desligado criou persistente');
  b.sb.mt351SetCronometroNotif(true); await b.espera(); await b.espera();
  assert.strictEqual(cronos(b.notificacoes).length, 1, 'ligar interruptor não criou persistente');
  b.sb.mt351SetCronometroNotif(false); await b.espera(); await b.espera();
  assert.ok(cronos(b.notificacoes).every(n=> n.fechada), 'desligar não fechou');
});
confAsync('ações +30s/pular só no descanso exato; mensagem do SW chega à página', async () => {
  const a = ambiente();
  a.sb.startRestTimer(90, 'Supino'); await a.espera(); await a.espera();
  const fim = a.sb.restFimEm;
  assert.strictEqual(a.sb.mt351AplicaAcao('mais30', fim - 1000), false, 'intenção velha aceita');
  a.listeners['sw:message']({ data:{ type:'mt351-descanso-acao', action:'mais30', fimEm:fim } });
  await a.espera(); await a.espera();
  assert.strictEqual(a.sb.restFimEm, fim + 30000);
  assert.strictEqual(a.sb.mt351AplicaAcao('pular', a.sb.restFimEm), true);
  assert.strictEqual(a.sb.restTimerInt, null);
  await a.espera(); await a.espera();
  assert.ok(cronos(a.notificacoes).every(n=> n.fechada));
});
confAsync('trigger com suporte: agenda ao minimizar, ajuste cancela a antiga, fim não duplica buzz', async () => {
  const a = ambiente({ trigger:true, visivel:false });
  a.sb.startRestTimer(90, 'Supino'); await a.espera(); await a.espera(); await a.espera();
  const agendadas = finais(a.notificacoes).filter(n=> n.opcoes.showTrigger);
  assert.strictEqual(agendadas.length, 1, 'não agendou com suporte');
  assert.strictEqual(agendadas[0].opcoes.renotify, false);
  assert.strictEqual(agendadas[0].opcoes.showTrigger.timestamp, a.sb.restFimEm);
  const fim1 = a.sb.restFimEm;
  a.sb.restAjusta(30); await a.espera(); await a.espera(); await a.espera();
  assert.ok(agendadas[0].fechada, 'agendada antiga não cancelada no ajuste');
  assert.ok(finais(a.notificacoes).some(n=> n.opcoes.showTrigger &&
    n.opcoes.showTrigger.timestamp === fim1 + 30000), 'não reagendou');
  a.setAgora(a.sb.restFimEm + 200);
  a.sb.restTermina(); await a.espera(); await a.espera(); await a.espera();
  const finaisPagina = finais(a.notificacoes).filter(n=> !n.opcoes.showTrigger);
  assert.strictEqual(finaisPagina.length, 1);
  assert.strictEqual(finaisPagina[0].opcoes.renotify, false, 'renotify duplicaria o buzz do trigger');
});

Promise.all(assincronos).then(()=>{
  console.log(`\nRC35.1 descanso (lógica + fiação simulada): ${ok} ok / ${falhas.length} falhas`);
  if(falhas.length){ console.log('Falhas:', falhas); process.exit(1); }
});
