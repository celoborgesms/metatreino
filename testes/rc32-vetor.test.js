#!/usr/bin/env node
// RC 32 — testes do núcleo puro do Vetor (Node, sem navegador, sem rede, sem dependências).
// Uso: node testes/rc32-vetor.test.js   (código de saída 0 = tudo passou)
// Cobre: sinônimos, erro de digitação, desambiguação, contexto de 2–3 turnos,
// memória registrar→persistir→recarregar→usar (round-trip), série por texto,
// resumo semanal a partir de histórico sintético, foto 60+ dias e Home enxuta.
'use strict';
const assert = require('assert');
const V = require('../fonte/app-plus/99999-rc32-b-vetor.js');
let ok = 0; const falhas = [];
function conf(nome, fn){ try{ fn(); ok++; console.log('  ok  ', nome); }
  catch(e){ falhas.push(nome); console.log('  FALHA', nome, '—', e.message); } }
const D = 86400000, T0 = 1700000000000;

console.log('Sinônimos PT-BR de academia');
conf('malhar = treinar, pegar peso = musculação, cardio = corrida, perna = inferiores', () => {
  assert.strictEqual(V.canon('quero malhar hoje'), 'quero treinar hoje');
  assert.ok(V.canon('pegar peso').includes('musculacao'));
  assert.strictEqual(V.canon('fazer cardio'), 'fazer corrida');
  assert.strictEqual(V.canon('treino de perna'), 'treino de inferiores');
  assert.ok(V.canon('subir o peso').includes('aumentar a carga'));
});
conf('sinônimo leva à intenção certa com confiança alta', () => {
  const r = V.interpretar('quero um plano de cardio');
  assert.strictEqual(r.intencao, 'corrida_plano');
  assert.strictEqual(r.confianca, 'alta');
  assert.strictEqual(V.interpretar('resumo da minha semana e consistência').intencao, 'resumo');
  assert.strictEqual(V.interpretar('resumo da minha semana e consistência').confianca, 'alta');
});

console.log('Erro de digitação (distância de edição ≤2 em palavra longa)');
conf('distancia: corida~corrida=1, joelhu~joelho=1, longe>2', () => {
  assert.strictEqual(V.distancia('corida', 'corrida'), 1);
  assert.strictEqual(V.distancia('joelhu', 'joelho'), 1);
  assert.ok(V.distancia('banana', 'corrida') > 2);
});
conf('typo em palavra-chave não executa no escuro: vira desambiguação com a certa no topo', () => {
  const r = V.interpretar('quero corida');
  assert.strictEqual(r.confianca, 'media');
  assert.strictEqual(r.candidatos[0].id, 'corrida_plano');
});
conf('corrigir: dor no joelhu → dor no joelho (fluxo antigo passa a reconhecer)', () => {
  const c = V.corrigir('estou com dor no joelhu');
  assert.ok(c.includes('joelho'), c);
  assert.strictEqual(V.legadoReconhece(c), true);
  assert.ok(V.corrigir('quero malhar em casa').includes('treinar em casa'));
});

console.log('Desambiguação e não-entendido (botões executáveis)');
conf('confiança média devolve 3 candidatos com pergunta/ação executável', () => {
  const r = V.interpretar('corrida');
  assert.strictEqual(r.confianca, 'media');
  assert.strictEqual(r.candidatos.length, 3);
  assert.ok(r.candidatos.every(c => c.pergunta || c.acao));
});
conf('não entendeu devolve 3 comandos próximos (nunca só desculpa)', () => {
  const r = V.interpretar('xyzzy plugh');
  assert.strictEqual(r.confianca, 'baixa');
  assert.strictEqual(r.candidatos.length, 3);
  assert.ok(r.candidatos.every(c => c.pergunta || c.acao));
});
conf('ações novas com confiança alta: iniciar, pular, remarcar, semana de corrida', () => {
  assert.strictEqual(V.interpretar('bora treinar').candidatos[0].acao, 'iniciar');
  assert.strictEqual(V.interpretar('não vou treinar hoje').candidatos[0].acao, 'pular');
  assert.strictEqual(V.interpretar('quero remarcar o treino').candidatos[0].acao, 'remarcar');
  assert.strictEqual(V.interpretar('semana de corrida').candidatos[0].acao, 'semana_corrida');
});
conf('comando antigo é reconhecido como legado (não é roubado pela camada nova)', () => {
  for(const t of ['estou pesando 80kg', 'corri 5km em 30 minutos', 'estou com dor no joelho',
                  'quero treinar em casa', 'só tenho halteres', 'minha prova é dia 15/08',
                  'como fazer supino reto', 'estou cansado', 'treinei peito', 'sim'])
    assert.strictEqual(V.legadoReconhece(t), true, t);
});

console.log('Contexto de 2–3 turnos');
conf('extrai exercício/modalidade/grupo e resolve continuações', () => {
  const exs = ['Supino Reto com Barra', 'Supino Inclinado com Barra', 'Agachamento Livre'];
  const ctx = V.extrairContexto('como está meu supino reto com barra?', exs);
  assert.strictEqual(ctx.exercicio, 'Supino Reto com Barra');
  assert.strictEqual(V.followUp('e amanhã?', ctx).tipo, 'amanha');
  assert.strictEqual(V.followUp('troca esse', ctx).tipo, 'troca');
  assert.strictEqual(V.followUp('troca esse', ctx).semContexto, false);
  assert.strictEqual(V.followUp('sobe quanto?', ctx).tipo, 'carga');
});
conf('continuação sem contexto pede esclarecimento (não inventa exercício)', () => {
  assert.strictEqual(V.followUp('troca esse', {}).semContexto, true);
  assert.strictEqual(V.followUp('sobe quanto?', {}).semContexto, true);
  assert.strictEqual(V.followUp('qual a capital da França?', {}), null);
});

console.log('Memória: falar → gravar → recarregar → usar (round-trip)');
conf('extrai dor/região, cansaço, equipamento, prova e preferência', () => {
  const fatos = V.extrairFatos('estou com dor no joelho');
  assert.deepStrictEqual(fatos.map(f => [f.tipo, f.valor]), [['dor', 'joelho']]);
  assert.strictEqual(V.extrairFatos('dor no joelhu')[0].valor, 'joelho');
  assert.strictEqual(V.extrairFatos('estou muito cansado')[0].tipo, 'cansaco');
  assert.strictEqual(V.extrairFatos('só tenho halteres em casa')[0].valor, 'halteres');
  assert.strictEqual(V.extrairFatos('quero treinar em casa')[0].valor, 'casa');
  assert.strictEqual(V.extrairFatos('minha prova é dia 15/08')[0].valor, '15/08');
  assert.strictEqual(V.extrairFatos('prefiro treinar de manhã')[0].valor, 'manha');
});
conf('round-trip: registra, serializa (localStorage), recarrega e a resposta usa', () => {
  let mem = [];
  for(const f of V.extrairFatos('estou com dor no joelho')) mem = V.registrarMemoria(mem, f, T0);
  const gravado = JSON.stringify(mem);                 // o que vai para o localStorage
  const recarregado = JSON.parse(gravado);              // "reabriu o app"
  const nota = V.notaMemoria(recarregado, 'posso correr hoje?', T0 + D);
  assert.ok(nota && nota.includes('joelho') && nota.includes('sem impacto'), nota);
  // fato repetido renova a data sem duplicar; teto de 30
  mem = V.registrarMemoria(recarregado, { tipo:'dor', valor:'joelho', fato:'Dor no(a) joelho relatada pelo aluno' }, T0 + 5 * D);
  assert.strictEqual(mem.length, 1);
  assert.strictEqual(mem[0].em, T0 + 5 * D);
  for(let i = 0; i < 40; i++) mem = V.registrarMemoria(mem, { tipo:'x' + i, valor:'v', fato:'fato ' + i }, T0);
  assert.strictEqual(mem.length, 30);
});
conf('memória velha não vira sermão; equipamento lembrado orienta a sugestão', () => {
  const mem = V.registrarMemoria([], { tipo:'dor', valor:'joelho', fato:'Dor' }, T0);
  assert.strictEqual(V.notaMemoria(mem, 'posso correr hoje?', T0 + 30 * D), null);
  const casa = V.registrarMemoria([], { tipo:'equipamento', valor:'casa', fato:'Casa' }, T0);
  assert.ok(V.notaMemoria(casa, 'que exercício faço hoje?', T0 + 90 * D).includes('peso do corpo'));
  const cansado = V.registrarMemoria([], { tipo:'cansaco', valor:'recente', fato:'Cansaço' }, T0);
  assert.ok(V.notaMemoria(cansado, 'posso aumentar a carga?', T0 + D).includes('cansado'));
  assert.strictEqual(V.notaMemoria(cansado, 'posso aumentar a carga?', T0 + 5 * D), null);
});

console.log('Registrar série por texto');
conf('"supino 40 por 10" e variantes; rejeita o que não é série', () => {
  assert.deepStrictEqual(V.parseSerie('supino 40 por 10'), { exercicioTexto:'supino', peso:40, reps:10 });
  assert.deepStrictEqual(V.parseSerie('supino reto com barra 62,5kg x 8'),
    { exercicioTexto:'supino reto com barra', peso:62.5, reps:8 });
  assert.strictEqual(V.parseSerie('corri 5km em 30 minutos'), null);
  assert.strictEqual(V.parseSerie('estou pesando 80'), null);
  assert.strictEqual(V.parseSerie('supino 4000 por 10'), null);
});

console.log('Resumo semanal a partir de histórico sintético');
conf('semana ativa: consistência + conquista + ajuste + ação', () => {
  const hist = [0, 1, 3, 5].map(d => ({ _t:'musculacao', at: T0 - d * D, rpe: 7 }))
    .concat([{ _t:'corrida', at: T0 - 2 * D, distance: 6 }]);
  const R = V.resumoSemanal(hist, T0);
  assert.strictEqual(R.dias7, 5);
  assert.strictEqual(R.musc7, 4);
  assert.strictEqual(R.km7, 6);
  assert.ok(R.conquista.includes('dias ativos'));
  assert.ok(R.ajuste.length > 10);
  assert.strictEqual(R.acao, 'iniciar');
  assert.ok(R.texto.includes('Conquista:') && R.texto.includes('Ajuste:'));
});
conf('sem histórico: sem dado inventado, ação é começar', () => {
  const R = V.resumoSemanal([], T0);
  assert.strictEqual(R.total, 0);
  assert.strictEqual(R.acao, 'iniciar');
  assert.ok(R.texto.includes('Ainda não tenho registros'));
});
conf('esforço alto repetido pede segurar a progressão', () => {
  const hist = [0, 2, 4].map(d => ({ _t:'musculacao', at: T0 - d * D, rpe: 9 }));
  const R = V.resumoSemanal(hist, T0);
  assert.ok(/segur|sono|leve/i.test(R.ajuste), R.ajuste);
});

console.log('Foto de evolução e Home enxuta');
conf('lembrete só com 60+ dias, dispensável por 30', () => {
  assert.strictEqual(V.fotoLembrete(T0 - 61 * D, null, T0, null).mostrar, true);
  assert.strictEqual(V.fotoLembrete(T0 - 10 * D, null, T0, null).mostrar, false);
  assert.strictEqual(V.fotoLembrete(null, T0 - 90 * D, T0, null).mostrar, true);
  assert.strictEqual(V.fotoLembrete(null, T0 - 10 * D, T0, null).mostrar, false);
  assert.strictEqual(V.fotoLembrete(T0 - 90 * D, null, T0, T0 - 5 * D).mostrar, false);
});
conf('enxuta só para quem nunca personalizou; escolha salva é respeitada', () => {
  assert.strictEqual(V.homeEnxuta({}), true);
  assert.strictEqual(V.homeEnxuta({ inicioOcultos:['agua','frase','plano'], inicioBasico:'padrao' }), true);
  assert.strictEqual(V.homeEnxuta({ inicioOcultos:[] }), false);                 // mostrou tudo
  assert.strictEqual(V.homeEnxuta({ inicioOcultos:['frase'] }), false);          // ocultou algo
  assert.strictEqual(V.homeEnxuta({ inicioBasico:'essencial' }), false);
  assert.strictEqual(V.homeEnxuta({ inicioOrdem:['semana'] }), false);
});
conf('prontidão real vira recuperação (leve=baixa, manter=média, sem dado=vazio)', () => {
  assert.strictEqual(V.recuperacao({ tem:true, nivel:'leve' }), 'baixa');
  assert.strictEqual(V.recuperacao({ tem:true, nivel:'manter' }), 'media');
  assert.strictEqual(V.recuperacao({ tem:true, nivel:'boa' }), 'boa');
  assert.strictEqual(V.recuperacao({ tem:false, nivel:'boa' }), '');
  assert.strictEqual(V.recuperacao(null), '');
});

console.log(`\nRC32 Vetor: ${ok} ok / ${falhas.length} falhas`);
process.exit(falhas.length ? 1 : 0);
