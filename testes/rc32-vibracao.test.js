#!/usr/bin/env node
// RC 32 — testes da lógica pura de vibração/notificação (Node, sem navegador, sem rede).
// Uso: node testes/rc32-vibracao.test.js   (código de saída 0 = tudo passou)
// A parte de navegador (showNotification, permissão, DOM) não roda aqui: o que se prova
// é a decisão — validade do "não senti", janela de volta, dedupe/tag da comunidade.
// NOTA RC35.1: a decisão antiga (notificação silenciosa com app visível) foi
// substituída no caminho real do descanso pela camada RC35.1; este teste
// preserva o contrato histórico da RC32 e o espelho da comunidade.
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const V = require('../fonte/app-plus/99999-rc32-a-vibracao.js');
let ok = 0, falhas = [];
function conf(nome, fn){ try{ fn(); ok++; console.log('  ok  ', nome); }
  catch(e){ falhas.push(nome); console.log('  FALHA', nome, '—', e.message); } }
const D = 86400000, T0 = 1700000000000;

console.log('Armadilha do "não senti" (validade de 30 dias)');
conf('sem API de vibração: sem-api, não oferece', () => {
  assert.strictEqual(V.estado(false, '1', T0, T0), 'sem-api');
  assert.strictEqual(V.oferecer('sem-api'), false);
});
conf('sentiu: ok e oferece (não vence)', () => {
  assert.strictEqual(V.estado(true, '1', T0, T0 + 365 * D), 'ok');
  assert.strictEqual(V.oferecer('ok'), true);
  assert.strictEqual(V.expirado('1', T0, T0 + 365 * D), false);
});
conf('não senti recente: nao-sentiu, não oferece', () => {
  assert.strictEqual(V.estado(true, '0', T0, T0 + 29 * D), 'nao-sentiu');
  assert.strictEqual(V.oferecer('nao-sentiu'), false);
  assert.strictEqual(V.expirado('0', T0, T0 + 29 * D), false);
});
conf('não senti há 30 dias: vence, reteste oferecido', () => {
  assert.strictEqual(V.estado(true, '0', T0, T0 + 30 * D), 'nao-testado');
  assert.strictEqual(V.oferecer(V.estado(true, '0', T0, T0 + 30 * D)), true);
  assert.strictEqual(V.expirado('0', T0, T0 + 30 * D), true);
});
conf('registro antigo sem instante (quem já estava preso): desarma na hora', () => {
  assert.strictEqual(V.estado(true, '0', 0, T0), 'nao-testado');
  assert.strictEqual(V.estado(true, '0', null, T0), 'nao-testado');
  assert.strictEqual(V.expirado('0', 0, T0), true);
});
conf('nunca testou: nao-testado e oferece', () => {
  assert.strictEqual(V.estado(true, null, 0, T0), 'nao-testado');
  assert.strictEqual(V.oferecer('nao-testado'), true);
});

console.log('Fim do descanso (decisão sem duplicar o núcleo)');
conf('vibração desligada: nem vibra nem notifica', () => {
  const d = V.decisaoFim({ atrasoMs: 1000, ligado: false, permissao: 'granted', visivel: true });
  assert.deepStrictEqual([d.vibrarAgora, d.notificar, d.guardarPendente], [false, false, false]);
});
conf('recente e visível: núcleo já vibrou; notifica sem buzz duplicado', () => {
  const d = V.decisaoFim({ atrasoMs: 2000, ligado: true, permissao: 'granted', visivel: true });
  assert.strictEqual(d.vibrarAgora, false);
  assert.strictEqual(d.notificar, true);
  assert.strictEqual(d.notifVibrar, false);
  assert.strictEqual(d.guardarPendente, false);
});
conf('recente, escondido e com permissão: notificação vibra', () => {
  const d = V.decisaoFim({ atrasoMs: 2000, ligado: true, permissao: 'granted', visivel: false });
  assert.strictEqual(d.notificar, true);
  assert.strictEqual(d.notifVibrar, true);
  assert.strictEqual(d.guardarPendente, false);
});
conf('recente, escondido e sem permissão: guarda pendente p/ avisar ao voltar', () => {
  const d = V.decisaoFim({ atrasoMs: 2000, ligado: true, permissao: 'default', visivel: false });
  assert.deepStrictEqual([d.vibrarAgora, d.notificar, d.guardarPendente], [false, false, true]);
});
conf('voltou 30 s depois (janela de volta): vibra agora e notifica', () => {
  const d = V.decisaoFim({ atrasoMs: 30000, ligado: true, permissao: 'granted', visivel: true });
  assert.deepStrictEqual([d.vibrarAgora, d.notificar, d.notifVibrar], [true, true, false]);
  const sem = V.decisaoFim({ atrasoMs: 30000, ligado: true, permissao: 'denied', visivel: true });
  assert.deepStrictEqual([sem.vibrarAgora, sem.notificar], [true, false]);
});
conf('60 s ou mais: tarde demais, não apita do nada', () => {
  const d = V.decisaoFim({ atrasoMs: 60000, ligado: true, permissao: 'granted', visivel: true });
  assert.deepStrictEqual([d.vibrarAgora, d.notificar, d.guardarPendente], [false, false, false]);
  assert.strictEqual(V.decisaoFim({ atrasoMs: -5000, ligado: true, permissao: 'granted', visivel: true }).motivo, 'ainda-nao-acabou');
});
conf('aviso ao voltar: uma vez só, dentro da janela, respeitando o interruptor', () => {
  assert.strictEqual(V.deveAvisarAoVoltar(T0, T0 + 30000, 0, true), true);
  assert.strictEqual(V.deveAvisarAoVoltar(T0, T0 + 30000, T0, true), false);   // já avisado
  assert.strictEqual(V.deveAvisarAoVoltar(T0, T0 + 61000, 0, true), false);    // passou da janela
  assert.strictEqual(V.deveAvisarAoVoltar(T0, T0 + 30000, 0, false), false);   // desligado
  assert.strictEqual(V.deveAvisarAoVoltar(0, T0, 0, true), false);
});

console.log('Comunidade: espelho sem duplicar e sem auto-notificação');
const notif = (id, extra) => Object.assign({ id, lida: false, de: 'outro', emMs: T0 - 60000 }, extra || {});
conf('só não lidas novas, teto de 3, mais recentes primeiro', () => {
  const L = [notif('a'), notif('b', { emMs: T0 - 1000 }), notif('c'), notif('d'),
             notif('e', { lida: true }), notif('f')];
  const novas = V.selecionarNovas(L, ['f'], 'eu', T0);
  assert.deepStrictEqual(novas.map(n => n.id), ['b', 'a', 'c']);
});
conf('nunca espelha a própria ação nem backlog velho (>48 h)', () => {
  assert.deepStrictEqual(V.selecionarNovas([notif('x', { de: 'eu' })], [], 'eu', T0), []);
  assert.deepStrictEqual(V.selecionarNovas([notif('y', { emMs: T0 - 49 * 3600e3 })], [], 'eu', T0), []);
  assert.strictEqual(V.selecionarNovas([notif('z', { emMs: T0 - 47 * 3600e3 })], [], 'eu', T0).length, 1);
});
conf('tag por id e registro de vistas com dedupe e teto', () => {
  assert.strictEqual(V.tagComunidade('abc'), 'mt-comunidade-abc');
  assert.deepStrictEqual(V.registrarVistas(['a', 'b'], ['b', 'c']), ['a', 'b', 'c']);
  const muitas = V.registrarVistas([], Array.from({ length: 150 }, (_, i) => 'n' + i));
  assert.strictEqual(muitas.length, 100);
  assert.strictEqual(muitas[99], 'n149');
  // segunda checagem com as vistas gravadas: nada de novo (sem duplicar)
  const L = [notif('a'), notif('b')];
  assert.deepStrictEqual(V.selecionarNovas(L, V.registrarVistas([], ['a', 'b']), 'eu', T0), []);
});

console.log('Ligação (a parte nova alcança as entradas reais, não é código morto)');
const fonte = fs.readFileSync(path.join(__dirname, '..', 'fonte', 'app-plus', '99999-rc32-a-vibracao.js'), 'utf8');
conf('ganchos nas entradas do usuário: som, fim do descanso, comunidade, perfil', () => {
  ['openSomFim', 'restTermina', 'socRender', 'socUiNotificacoes', 'renderProfile']
    .forEach(n => assert.ok(fonte.includes(`mtGancho('${n}'`), 'sem gancho em ' + n));
  assert.ok(fonte.includes('showNotification'), 'sem showNotification');
  assert.ok(fonte.includes("tag: 'mt-descanso'"), 'sem tag do descanso');
  assert.ok(fonte.includes('visibilitychange'), 'sem visibilitychange');
  assert.ok(fonte.includes('mt32PedirPermissao'), 'sem pedido de permissão em gesto');
});
conf('service worker trata o toque na notificação', () => {
  const sw = fs.readFileSync(path.join(__dirname, '..', 'service-worker.js'), 'utf8');
  assert.ok(sw.includes('notificationclick'), 'SW sem notificationclick');
});

// ---------- entradas reais em ambiente simulado (vm + DOM mínimo) ----------
// Não é navegador de verdade: prova a fiação (embrulhos, ganchos, estado gravado e lido),
// não que o motor do celular gira nem que o Chrome entrega a notificação.
const vm = require('vm');
const assincronos = [];
function confAsync(nome, fn){ assincronos.push(Promise.resolve().then(fn)
  .then(()=>{ ok++; console.log('  ok  ', nome); })
  .catch(e=>{ falhas.push(nome); console.log('  FALHA', nome, '—', e.message); })); }

function ambiente(){
  const store = new Map();
  const chamadas = { vibrate: [], notif: [], toast: [] };
  const fechar = { textContent: 'Fechar', html: '', insertAdjacentHTML(pos, html){ this.html += html; } };
  const modal = { querySelectorAll: sel => sel === 'button' ? [fechar] : [] };
  const sb = {};
  sb.window = sb; sb.console = console; sb.setTimeout = setTimeout; sb.clearTimeout = clearTimeout;
  sb.localStorage = { getItem: k => store.has(k) ? store.get(k) : null,
    setItem: (k, v)=> store.set(k, String(v)), removeItem: k=> store.delete(k) };
  sb.navigator = { vibrate: p=>{ chamadas.vibrate.push(p); return true; },
    userActivation: { hasBeenActive: true },
    serviceWorker: (()=>{ const r = { active:{ scriptURL:'https://metatreino.app/service-worker.js' }, showNotification: async (t, o)=>{ chamadas.notif.push({ t, o }); } }; return { ready: Promise.resolve(r), getRegistration: async ()=> r, register: async ()=> r }; })() };
  sb.Notification = { permission: 'granted', requestPermission: async ()=> 'granted' };
  sb.document = { visibilityState: 'visible', baseURI: 'https://metatreino.app/',
    getElementById: id => id === 'modal-inner' ? modal : null,
    querySelector: ()=> null, addEventListener: ()=>{} };
  sb.toast = t=> chamadas.toast.push(t);
  sb.mtEsc = s=> String(s == null ? '' : s);
  // gancho igual ao da base (antes/depois em volta da função global)
  sb.mtGancho = (nome, g)=>{
    const orig = sb[nome]; if(typeof orig !== 'function') return;
    sb[nome] = function(){ if(g.antes) g.antes.apply(this, arguments);
      const r = orig.apply(this, arguments); if(g.depois) g.depois.apply(this, arguments); return r; };
  };
  // legado simulado: restVibrarLigado já embrulhado por mtVibOferecer (parte 71)
  sb.restVibrarLigado = ()=> sb.mtVibOferecer() && sb.localStorage.getItem('mt_descanso_vibrar') !== '0';
  sb.restTermina = ()=>{ chamadas.terminou = true; };
  sb.openSomFim = ()=>{};
  sb.restFimEm = 0; sb.restNomeEx = 'Supino'; sb.restTimerInt = null;
  sb.socUid = ()=> 'eu';
  sb.MT31 = { notifTexto: n=> 'Alguém curtiu sua publicação' };
  sb.soc31Notificacoes = async ()=> [
    { id: 'n1', lida: false, de: 'outro', emMs: Date.now() - 60000, trecho: 'boa!' },
    { id: 'n2', lida: true, de: 'outro', emMs: Date.now() - 60000 },
    { id: 'n3', lida: false, de: 'eu', emMs: Date.now() - 60000 } ];
  vm.createContext(sb);
  vm.runInContext(fonte, sb);
  return { sb, store, chamadas, fechar };
}

console.log('Entradas reais (simulado)');
confAsync('registro antigo "não senti" sem data: desarma e oferece reteste', async () => {
  const { sb, store } = ambiente();
  store.set('mt_vib_ok', '0');
  assert.strictEqual(sb.mtVibEstado(), 'nao-testado');
  assert.strictEqual(sb.mtVibOferecer(), true);
});
confAsync('responder ao teste grava validade; não senti NÃO desliga (RC33)', async () => {
  const { sb, store } = ambiente();
  sb.mtVibResposta(false);
  assert.strictEqual(store.get('mt_vib_ok'), '0');
  assert.ok(+store.get('mt_vib_ok_em') > 0, 'sem instante do teste');
  assert.notStrictEqual(store.get('mt_descanso_vibrar'), '0'); // RC33: sem trava
  assert.strictEqual(sb.mtVibEstado(), 'nao-sentiu');
  sb.mtVibResposta(true);
  assert.strictEqual(store.get('mt_vib_ok'), '1');
  assert.strictEqual(store.get('mt_descanso_vibrar'), '1');
  assert.strictEqual(sb.mtVibEstado(), 'ok');
});
confAsync('fim do descanso 30 s atrasado: vibra e notifica uma vez (tag mt-descanso)', async () => {
  const { sb, store, chamadas } = ambiente();
  store.set('mt_vib_ok', '1'); store.set('mt_descanso_vibrar', '1');
  sb.restFimEm = Date.now() - 30000;
  sb.restTermina();
  await new Promise(r=> setTimeout(r, 10));
  assert.ok(chamadas.vibrate.length >= 1, 'não vibrou na janela de volta');
  assert.strictEqual(chamadas.notif.length, 1);
  assert.strictEqual(chamadas.notif[0].t, 'Descanso acabou');
  assert.strictEqual(chamadas.notif[0].o.tag, 'mt-descanso');
});
confAsync('"Sem vibrar" desliga também a notificação do descanso', async () => {
  const { sb, store, chamadas } = ambiente();
  store.set('mt_vib_ok', '1'); store.set('mt_descanso_vibrar', '0');
  sb.restFimEm = Date.now() - 1000;
  sb.restTermina();
  await new Promise(r=> setTimeout(r, 10));
  assert.strictEqual(chamadas.notif.length, 0);
});
confAsync('comunidade: espelha só a nova não lida de outro, com tag e dedupe gravado', async () => {
  const { sb, store, chamadas } = ambiente();
  await sb.mt32ComunidadeChecar('teste');
  assert.strictEqual(chamadas.notif.length, 1);
  assert.strictEqual(chamadas.notif[0].o.tag, 'mt-comunidade-n1');
  assert.ok(JSON.parse(store.get('mt32_notif_vistas')).includes('n1'), 'dedupe não gravado');
});
confAsync('tela de som: testar sempre visível, permissão e diagnóstico honesto', async () => {
  const { sb, store, fechar } = ambiente();
  store.set('mt_vib_ok', '0'); store.set('mt_vib_ok_em', String(Date.now()));
  sb.openSomFim();
  assert.match(fechar.html, /Testar vibração de novo/);
  assert.match(fechar.html, /Notificações: permitidas/);
  assert.match(fechar.html, /Não vibrou\? Confira isto/);
  assert.match(fs.readFileSync(path.join(__dirname, '../fonte/app-plus/999999-rc359-ficha-avisos.js'), 'utf8'), /totalmente fechado, o navegador pode não entregar/);   // o limite é dito em Notificações
});

Promise.all(assincronos).then(()=>{
  console.log(`\nRC32 vibração: ${ok} ok / ${falhas.length} falhas`);
  process.exit(falhas.length ? 1 : 0);
});
