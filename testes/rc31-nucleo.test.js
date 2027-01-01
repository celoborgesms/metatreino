#!/usr/bin/env node
// RC 31 — testes automatizados da lógica pura (Node, sem navegador, sem rede).
// Uso: node testes/rc31-nucleo.test.js   (código de saída 0 = tudo passou)
'use strict';
const assert = require('assert');
global.MT32T = { incrementoCarga: c => ({ acao:'subir', novaCarga: c + 1 }) };   // passo fixo: o cálculo real do passo é conferido em rc32-treino.test.js
const MT31 = require('../fonte/app-plus/99999-rc31-a-nucleo.js');
let ok = 0, falhas = [];
function conf(nome, fn){ try{ fn(); ok++; console.log('  ok  ', nome); }
  catch(e){ falhas.push(nome); console.log('  FALHA', nome, '—', e.message); } }
const H = 3600e3, D = 86400000, T0 = 1700000000000;

console.log('Expiração 48h');
conf('expira exatamente em 48h (47:59 vivo, 48:00 expirado)', () => {
  const p = { criadoEm: T0, expiraEm: T0 + 48 * H };
  assert.strictEqual(MT31.postExpirado(p, T0 + 48 * H - 60000), false);
  assert.strictEqual(MT31.postExpirado(p, T0 + 48 * H), true);
});
conf('legado sem expiraEm expira por criadoEm+48h (bug dos 3 dias)', () => {
  assert.strictEqual(MT31.postExpirado({ criadoEm: T0 }, T0 + 3 * D), true);
  assert.strictEqual(MT31.postExpirado({ criadoEm: T0 }, T0 + 47 * H), false);
});
conf('sem data: não exibe, mas não é apagável automaticamente', () => {
  assert.strictEqual(MT31.postExpirado({}, T0), true);
  assert.strictEqual(MT31.postApagavel({}, T0), false);
  assert.strictEqual(MT31.postApagavel({ criadoEm: T0 }, T0 + 49 * H), true);
});
conf('filtro do feed remove expiradas e mantém vivas', () => {
  const lista = [{ id:'a', criadoEm: T0 }, { id:'b', criadoEm: T0 + 40 * H }];
  assert.deepStrictEqual(MT31.filtrarVivos(lista, T0 + 49 * H).map(p=>p.id), ['b']);
});

console.log('Curtidas e comentários');
conf('curtida idempotente (toggle não duplica)', () => {
  let r = MT31.toggleCurtida([], 'u1'); assert.deepStrictEqual(r.curtidas, ['u1']);
  r = MT31.toggleCurtida(r.curtidas, 'u1'); assert.deepStrictEqual(r.curtidas, []);
  r = MT31.toggleCurtida(['u1','u1'], 'u2'); assert.strictEqual(r.total, 2);
});
conf('árvore: respostas aninhadas, órfão preservado, duplicado removido', () => {
  const arv = MT31.arvoreComentarios([
    { id:'c1', em:1, texto:'oi' }, { id:'c2', em:2, parentId:'c1', texto:'resposta' },
    { id:'c2', em:2, parentId:'c1', texto:'duplicado' }, { id:'c3', em:3, parentId:'sumiu', texto:'órfão' },
    { id:'c4', em:4, parentId:'c2', texto:'resposta da resposta' }]);
  assert.strictEqual(arv.length, 2);
  assert.strictEqual(arv[0].respostas.length, 2);
  assert.strictEqual(arv[1].id, 'c3');
});

console.log('Notificações');
conf('id determinístico anti-duplicação e sem auto-notificação', () => {
  assert.strictEqual(MT31.notifId('curtida','p1','u2'), MT31.notifId('curtida','p1','u2'));
  assert.notStrictEqual(MT31.notifId('curtida','p1','u2'), MT31.notifId('curtida','p1','u3'));
  assert.strictEqual(MT31.deveNotificar('u1','u1'), false);
  assert.strictEqual(MT31.deveNotificar('u1','u2'), true);
  assert.strictEqual(MT31.naoLidas([{lida:false},{lida:true},{}]), 2);
  assert.match(MT31.notifTexto({tipo:'resposta',deNome:'Bia'}), /Bia respondeu/);
});

console.log('Progressão de carga');
const sess = (peso, reps, rpe) => ({ sets: [{peso,reps},{peso,reps},{peso,reps}], rpe });
conf('topo da faixa 2x com margem → subir ~2,5%', () => {
  const r = MT31.progressao([sess(40,12,7), sess(40,12,6)], {lo:8,hi:12});
  assert.strictEqual(r.acao, 'subir'); assert.strictEqual(r.cargaSugerida, 41);
});
conf('esforço 9-10 repetido → reduzir, nunca subir', () => {
  const r = MT31.progressao([sess(40,12,9), sess(40,12,10)], {lo:8,hi:12});
  assert.strictEqual(r.acao, 'reduzir'); assert.strictEqual(r.cargaSugerida, 36);
});
conf('carga igual há 3 sessões sem fechar faixa → trocar estímulo', () => {
  const r = MT31.progressao([sess(40,6,8), sess(40,6,8), sess(40,5,9)], {lo:8,hi:12});
  assert.strictEqual(r.acao, 'trocar-estimulo');
});
conf('sem dados → sem sugestão inventada', () => {
  assert.strictEqual(MT31.progressao([], {lo:8,hi:12}).acao, 'sem-dados');
});

console.log('Corrida');
conf('sem histórico → iniciante caminhada/corrida', () => {
  const p = MT31.planoCorrida([], T0);
  assert.strictEqual(p.nivel, 'iniciante');
  assert.ok(p.sessoes.every(s => s.tipo === 'caminhada-corrida'));
});
conf('intermediário: teto semanal = média real +10% no máximo', () => {
  const hist = [0,7,14,21].map(d => ({ _t:'corrida', at: T0 - d*D, distance: 8 }));
  const p = MT31.planoCorrida(hist, T0);
  assert.strictEqual(p.nivel, 'intermediario');
  assert.ok(p.tetoSemanaKm <= (32/4)*1.1 + 0.01);
  assert.ok(p.sessoes.some(s => s.tipo === 'intervalado'));
});

console.log('Personalização sem estereótipo');
conf('sexo é fator pequeno; experiência/limitações pesam mais', () => {
  const base = MT31.personalizacao({ experiencia:'intermediario', sexo:'masculino' });
  const fem = MT31.personalizacao({ experiencia:'intermediario', sexo:'feminino' });
  assert.ok(Math.abs(fem.seriesGrupoSemana - base.seriesGrupoSemana) <= 1);
  const lim = MT31.personalizacao({ experiencia:'intermediario', sexo:'feminino', limitacoes:true, idade:55 });
  assert.ok(lim.seriesGrupoSemana < fem.seriesGrupoSemana);
  assert.strictEqual(MT31.personalizacao({ diasDisponiveis:2 }).frequencia, 2);
});

console.log('Meta Assistente (motor local)');
conf('intenções reconhecidas sem acento', () => {
  assert.strictEqual(MT31.intencao('posso aumentar a carga?'), 'progressao');
  assert.strictEqual(MT31.intencao('como estou indo?'), 'analise');
  assert.strictEqual(MT31.intencao('quero começar a correr'), 'corrida');
  assert.strictEqual(MT31.intencao('quem é você?'), 'identidade');
  assert.strictEqual(MT31.intencao('qual a capital da França?'), null);
});
conf('análise usa só dados reais e percebe fadiga/pausa', () => {
  const hist = [0,1,2].map(d => ({ _t:'musculacao', at: T0 - d*D, rpe: 9 }));
  const a = MT31.analisar(hist, T0);
  assert.strictEqual(a.musc7, 3);
  assert.ok(a.observacoes.some(o => o.tipo === 'fadiga'));
  const pausa = MT31.analisar([{ _t:'corrida', at: T0 - 10*D, distance: 5 }], T0);
  assert.ok(pausa.observacoes.some(o => o.tipo === 'pausa'));
  assert.match(MT31.resposta('identidade', {}), /Meta Assistente/); // RC33: nome voltou
  assert.match(MT31.resposta('identidade', {}), /100% no seu aparelho/);
});
conf('memória contextual sem duplicar e com teto', () => {
  let m = MT31.memoriaRegistrar([], 'Prefere treinar de manhã', T0);
  m = MT31.memoriaRegistrar(m, 'prefere treinar de manha', T0);
  assert.strictEqual(m.length, 1);
  for(let i=0;i<40;i++) m = MT31.memoriaRegistrar(m, 'fato '+i, T0);
  assert.strictEqual(m.length, 30);
});

console.log(`\nRC31 núcleo: ${ok} ok / ${falhas.length} falhas`);
process.exit(falhas.length ? 1 : 0);
